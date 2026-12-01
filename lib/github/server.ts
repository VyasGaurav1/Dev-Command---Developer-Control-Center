import "server-only"

import { createPrivateKey, createSign } from "node:crypto"
import { and, desc, eq } from "drizzle-orm"
import { Octokit } from "@octokit/rest"
import { db } from "@/lib/db"
import { githubInstallationStates, githubInstallations } from "@/lib/db/schema"
import {
  createGitHubOAuthState,
  hashGitHubOAuthState,
  isValidGitHubOAuthState,
  parseGitHubInstallationId,
} from "@/lib/github/validation"

type GitHubAppConfig = {
  appId: string
  slug: string
  clientId: string
  clientSecret: string
  privateKey: string
}

class GitHubApiError extends Error {
  constructor(
    readonly status: number,
    readonly rateLimitRemaining?: string,
  ) {
    super("GitHub API request failed")
  }
}

function getGitHubAppConfig(): GitHubAppConfig | null {
  const appId = process.env.GITHUB_APP_ID
  const slug = process.env.GITHUB_APP_SLUG
  const clientId = process.env.GITHUB_APP_CLIENT_ID
  const clientSecret = process.env.GITHUB_APP_CLIENT_SECRET
  const privateKey = process.env.GITHUB_APP_PRIVATE_KEY?.replace(/\\n/g, "\n")

  if (!appId || !slug || !clientId || !clientSecret || !privateKey) return null
  if (!/^\d+$/.test(appId) || !/^[a-zA-Z0-9-]+$/.test(slug)) return null

  try {
    createPrivateKey(privateKey)
  } catch {
    return null
  }

  return { appId, slug, clientId, clientSecret, privateKey }
}

function getCallbackUrl() {
  const configuredUrl = process.env.GITHUB_APP_CALLBACK_URL
  let callbackUrl: URL

  if (configuredUrl) {
    callbackUrl = new URL(configuredUrl)
  } else {
    const configuredOrigin =
      process.env.NODE_ENV !== "production" && process.env.V0_RUNTIME_URL
        ? process.env.V0_RUNTIME_URL
        : process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : process.env.VERCEL_URL
            ? `https://${process.env.VERCEL_URL}`
            : null

    if (!configuredOrigin) throw new Error("GitHub callback URL is not configured")
    callbackUrl = new URL("/api/github/callback", configuredOrigin)
  }

  if (
    callbackUrl.pathname !== "/api/github/callback" ||
    callbackUrl.search ||
    callbackUrl.hash ||
    (callbackUrl.protocol !== "https:" && callbackUrl.hostname !== "localhost")
  ) {
    throw new Error("GitHub callback URL is invalid")
  }

  return callbackUrl
}

async function createGitHubAppJwt(config: GitHubAppConfig) {
  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url")
  const payload = Buffer.from(
    JSON.stringify({ iss: config.appId, iat: now - 60, exp: now + 9 * 60 }),
  ).toString("base64url")
  const unsignedToken = `${header}.${payload}`
  const signer = createSign("RSA-SHA256")
  signer.update(unsignedToken)
  signer.end()
  const signature = signer.sign(config.privateKey).toString("base64url")
  return `${unsignedToken}.${signature}`
}

async function exchangeOAuthCode(code: string, config: GitHubAppConfig) {
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code,
    redirect_uri: getCallbackUrl().toString(),
  })
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json" },
    body,
    cache: "no-store",
  })
  const result = (await response.json().catch(() => null)) as
    | { access_token?: unknown; error?: unknown }
    | null

  if (!response.ok || typeof result?.access_token !== "string") {
    throw new Error("GitHub authorization could not be verified")
  }

  return result.access_token
}

async function findAuthorizedInstallation(
  userAccessToken: string,
  installationId: number,
) {
  const octokit = new Octokit({ auth: userAccessToken, userAgent: "DevCommand" })
  const installations = await octokit.paginate(
    octokit.rest.apps.listInstallationsForAuthenticatedUser,
    { per_page: 100 },
  )
  return installations.find((installation) => installation.id === installationId) ?? null
}

function getGitHubApiFailure(error: unknown) {
  if (error instanceof GitHubApiError) {
    return { status: error.status, rateLimitRemaining: error.rateLimitRemaining }
  }
  if (typeof error !== "object" || error === null) return null

  const providerError = error as {
    status?: unknown
    response?: { headers?: Record<string, string | undefined> }
  }
  if (typeof providerError.status !== "number") return null
  return {
    status: providerError.status,
    rateLimitRemaining: providerError.response?.headers?.["x-ratelimit-remaining"],
  }
}

async function createInstallationToken(
  installationId: number,
  config: GitHubAppConfig,
) {
  const jwt = await createGitHubAppJwt(config)
  const response = await fetch(
    `https://api.github.com/app/installations/${installationId}/access_tokens`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${jwt}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    },
  )

  if (!response.ok) {
    throw new GitHubApiError(response.status, response.headers.get("x-ratelimit-remaining") ?? undefined)
  }

  const result = (await response.json()) as { token?: unknown }
  if (typeof result.token !== "string") throw new Error("GitHub token response was invalid")
  return result.token
}

export async function startGitHubAuthorization(userId: string) {
  const config = getGitHubAppConfig()
  if (!config) throw new Error("GitHub App is not configured")

  getCallbackUrl()
  const state = createGitHubOAuthState()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000)

  await db
    .delete(githubInstallationStates)
    .where(eq(githubInstallationStates.userId, userId))
  await db.insert(githubInstallationStates).values({
    stateHash: hashGitHubOAuthState(state),
    userId,
    expiresAt,
  })

  const installUrl = new URL(
    `https://github.com/apps/${encodeURIComponent(config.slug)}/installations/new`,
  )
  installUrl.searchParams.set("state", state)

  return { url: installUrl.toString() }
}

export async function consumeGitHubInstallState(state: string, userId: string) {
  if (!isValidGitHubOAuthState(state)) return null
  const [record] = await db
    .delete(githubInstallationStates)
    .where(
      and(
        eq(githubInstallationStates.stateHash, hashGitHubOAuthState(state)),
        eq(githubInstallationStates.userId, userId),
      ),
    )
    .returning({ userId: githubInstallationStates.userId, expiresAt: githubInstallationStates.expiresAt })

  return record && record.expiresAt.getTime() > Date.now() ? record.userId : null
}

export async function completeGitHubInstallation({
  userId,
  code,
  installationIdValue,
}: {
  userId: string
  code: string
  installationIdValue: string
}) {
  const config = getGitHubAppConfig()
  const installationId = parseGitHubInstallationId(installationIdValue)
  if (!config || !installationId || code.length > 2048) {
    throw new Error("GitHub installation could not be verified")
  }

  const userAccessToken = await exchangeOAuthCode(code, config)
  const installation = await findAuthorizedInstallation(userAccessToken, installationId)
  const account = installation?.account as
    | { login?: unknown; slug?: unknown; type?: unknown }
    | null
    | undefined
  const accountLogin =
    typeof account?.login === "string"
      ? account.login
      : typeof account?.slug === "string"
        ? account.slug
        : null
  const accountType =
    typeof account?.type === "string"
      ? account.type
      : typeof account?.slug === "string"
        ? "Organization"
        : accountLogin
          ? "User"
          : null
  if (!accountLogin || !accountType) {
    throw new Error("GitHub installation could not be verified")
  }

  await db
    .insert(githubInstallations)
    .values({
      userId,
      installationId,
      accountLogin,
      accountType,
    })
    .onConflictDoUpdate({
      target: [githubInstallations.userId, githubInstallations.installationId],
      set: {
        accountLogin,
        accountType,
        updatedAt: new Date(),
      },
    })
}

export type GitHubRepository = {
  id: number
  name: string
  fullName: string
  description: string | null
  htmlUrl: string
  isPrivate: boolean
  defaultBranch: string
  primaryLanguage: string | null
  updatedAt: string | null
  stars: number
}

export type GitHubRepositoryResult =
  | { status: "connected"; repositories: GitHubRepository[] }
  | { status: "not_connected"; repositories: [] }
  | { status: "not_configured"; repositories: [] }
  | { status: "permission_required"; repositories: [] }
  | { status: "rate_limited"; repositories: [] }
  | { status: "unavailable"; repositories: [] }

export async function listGitHubRepositories(userId: string): Promise<GitHubRepositoryResult> {
  const config = getGitHubAppConfig()
  if (!config) return { status: "not_configured", repositories: [] }

  const installations = await db
    .select()
    .from(githubInstallations)
    .where(eq(githubInstallations.userId, userId))
    .orderBy(desc(githubInstallations.createdAt))

  if (!installations.length) return { status: "not_connected", repositories: [] }

  const repositoriesById = new Map<number, GitHubRepository>()

  for (const installation of installations) {
    try {
      const installationToken = await createInstallationToken(installation.installationId, config)
      const octokit = new Octokit({ auth: installationToken, userAgent: "DevCommand" })
      const repositories = await octokit.paginate(
        octokit.rest.apps.listReposAccessibleToInstallation,
        { per_page: 100 },
      )

      for (const repository of repositories) {
        repositoriesById.set(repository.id, {
          id: repository.id,
          name: repository.name,
          fullName: repository.full_name,
          description: repository.description,
          htmlUrl: repository.html_url,
          isPrivate: repository.private,
          defaultBranch: repository.default_branch,
          primaryLanguage: repository.language,
          updatedAt: repository.updated_at,
          stars: repository.stargazers_count,
        })
      }
    } catch (error) {
      const apiFailure = getGitHubApiFailure(error)
      if (apiFailure?.status === 404) {
        await db
          .delete(githubInstallations)
          .where(
            and(
              eq(githubInstallations.userId, userId),
              eq(githubInstallations.installationId, installation.installationId),
            ),
          )
        continue
      }

      if (apiFailure?.status === 403) {
        return apiFailure.rateLimitRemaining === "0"
          ? { status: "rate_limited", repositories: [] }
          : { status: "permission_required", repositories: [] }
      }

      return { status: "unavailable", repositories: [] }
    }
  }

  const stillConnected = await db
    .select({ installationId: githubInstallations.installationId })
    .from(githubInstallations)
    .where(eq(githubInstallations.userId, userId))
    .limit(1)

  if (!stillConnected.length) return { status: "not_connected", repositories: [] }

  return { status: "connected", repositories: [...repositoriesById.values()] }
}
