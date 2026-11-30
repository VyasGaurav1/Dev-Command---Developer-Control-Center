import "server-only"

import {
  ConnectorInstallationRequiredError,
  deleteTokenCacheEntry,
  getTokenResponse,
  startAuthorization,
  UserAuthorizationRequiredError,
  type ConnectTokenParams,
} from "@vercel/connect"
import { Octokit } from "@octokit/rest"
import { headers } from "next/headers"

export const GITHUB_CONNECTOR_UID = "github/devcommand-github"

function getGitHubTokenParams(userId: string): ConnectTokenParams {
  return {
    subject: { type: "user", id: userId },
    scopes: [],
    authorizationDetails: [
      {
        type: "github_app_installation",
        permissions: ["metadata:read"],
      },
    ],
  }
}

async function getApplicationOrigin() {
  if (process.env.NODE_ENV !== "production" && process.env.V0_RUNTIME_URL) {
    return new URL(process.env.V0_RUNTIME_URL).origin
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }

  const requestHeaders = await headers()
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host")
  if (!host) throw new Error("Unable to determine the authorization callback host")

  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https"
  return new URL(`${protocol}://${host}`).origin
}

export async function startGitHubAuthorization(userId: string) {
  const origin = await getApplicationOrigin()
  const authorization = await startAuthorization(
    GITHUB_CONNECTOR_UID,
    getGitHubTokenParams(userId),
    { callbackUrl: `${origin}/dashboard?section=Repositories` },
  )

  return { url: authorization.url }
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
  | { status: "permission_required"; repositories: [] }
  | { status: "rate_limited"; repositories: [] }
  | { status: "unavailable"; repositories: [] }

export async function listGitHubRepositories(userId: string): Promise<GitHubRepositoryResult> {
  const params = getGitHubTokenParams(userId)

  try {
    const tokenResponse = await getTokenResponse(GITHUB_CONNECTOR_UID, params)
    const octokit = new Octokit({ auth: tokenResponse.token, userAgent: "DevCommand" })
    const repositories = await octokit.paginate(
      octokit.rest.apps.listReposAccessibleToInstallation,
      { per_page: 100 },
    )

    return {
      status: "connected",
      repositories: repositories.map((repository) => ({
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
      })),
    }
  } catch (error) {
    if (
      error instanceof UserAuthorizationRequiredError ||
      error instanceof ConnectorInstallationRequiredError
    ) {
      return { status: "not_connected", repositories: [] }
    }

    const providerError = error as {
      status?: number
      response?: { headers?: Record<string, string | undefined> }
    }

    if (providerError.status === 401) {
      deleteTokenCacheEntry(GITHUB_CONNECTOR_UID, params)
      return { status: "not_connected", repositories: [] }
    }

    if (providerError.status === 403) {
      return providerError.response?.headers?.["x-ratelimit-remaining"] === "0"
        ? { status: "rate_limited", repositories: [] }
        : { status: "permission_required", repositories: [] }
    }

    return { status: "unavailable", repositories: [] }
  }
}
