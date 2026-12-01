"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import useSWR from "swr"
import { ArrowUpRight, CircleAlert, Github, LoaderCircle, RefreshCw } from "lucide-react"
import { beginGitHubAuthorization } from "@/app/actions/github"
import type { GitHubRepositoryResult } from "@/lib/github/server"

type CacheKey = readonly [string, string]

async function fetchRepositories([url]: CacheKey): Promise<GitHubRepositoryResult> {
  const response = await fetch(url, { cache: "no-store" })
  if (!response.ok) throw new Error(response.status === 401 ? "Your session has expired. Sign in again to continue." : "GitHub repository data could not be loaded.")
  return response.json() as Promise<GitHubRepositoryResult>
}

function formatUpdatedDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value))
}

export function GitHubIntegrationPanel({ userId, initialResult }: { userId: string; initialResult: GitHubRepositoryResult }) {
  const searchParams = useSearchParams()
  const callbackStatus = searchParams.get("github")
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)
  const [connectNotice, setConnectNotice] = useState<string | null>(null)
  const { data, error, isLoading, mutate } = useSWR<GitHubRepositoryResult, Error>(
    ["/api/github/repositories", userId],
    fetchRepositories,
    { fallbackData: initialResult, revalidateOnFocus: true, revalidateOnReconnect: true, shouldRetryOnError: false },
  )

  const connect = async () => {
    setIsConnecting(true)
    setConnectError(null)
    setConnectNotice(null)

    try {
      const { url } = await beginGitHubAuthorization()
      if (window.self !== window.top) {
        window.open(url, "_blank", "noopener,noreferrer")
        setConnectNotice("Continue on GitHub to choose all or selected repositories. If the page did not open, allow pop-ups and try again.")
        setIsConnecting(false)
      } else {
        window.location.href = url
      }
    } catch {
      setConnectError("GitHub authorization could not be started. Refresh the page and try again.")
      setIsConnecting(false)
    }
  }

  const status = data?.status
  const showConnect = status === "not_connected" || !data

  return (
    <section className="overflow-hidden rounded-lg border border-white/[0.075] bg-[#101013]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-4 md:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.035] text-zinc-200">
            <Github className="size-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[13px] font-medium text-zinc-100">GitHub App</h2>
            <p className="mt-1 text-[10px] text-zinc-500">Read-only repository metadata, scoped to your account</p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2.5 py-1 text-[9px] font-medium uppercase tracking-wide text-emerald-300">
          Metadata only
        </span>
      </header>

      <div className="p-4 md:p-5">
        <p className="max-w-2xl text-[11px] leading-5 text-zinc-500">
          GitHub opens its native app-install screen so you can choose all repositories or select specific repositories. The DevCommand app requests repository metadata only; it does not request code contents or write access.
        </p>

        {isLoading && !data ? (
          <div className="mt-5 flex items-center gap-2 text-[11px] text-zinc-500" role="status">
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            Checking your GitHub connection…
          </div>
        ) : error ? (
          <div className="mt-5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3.5" role="alert">
            <p className="flex items-center gap-2 text-[11px] font-medium text-amber-200">
              <CircleAlert className="size-3.5" aria-hidden="true" />Connection status unavailable
            </p>
            <p className="mt-1.5 text-[10px] leading-5 text-zinc-400">{error.message}</p>
            <button type="button" onClick={() => void mutate()} className="mt-3 inline-flex h-8 items-center gap-2 rounded-md border border-white/[0.1] px-3 text-[10px] text-zinc-300 transition hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
              <RefreshCw className="size-3" aria-hidden="true" />Retry
            </button>
          </div>
        ) : data?.status === "connected" ? (
          <div className="mt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-zinc-300" role="status">
                {data.repositories.length} {data.repositories.length === 1 ? "repository" : "repositories"} available to this GitHub App installation
              </p>
              <button type="button" onClick={() => void mutate()} disabled={isLoading} className="inline-flex h-8 items-center gap-2 rounded-md border border-white/[0.08] px-2.5 text-[10px] text-zinc-400 transition hover:bg-white/[0.04] hover:text-zinc-200 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
                <RefreshCw className="size-3" aria-hidden="true" />Refresh
              </button>
            </div>

            {data.repositories.length ? (
              <ul className="divide-y divide-white/[0.055] rounded-lg border border-white/[0.06]">
                {data.repositories.map((repository) => (
                  <li key={repository.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-3.5 md:px-4">
                    <div className="min-w-0 flex-1">
                      <a href={repository.htmlUrl} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1.5 text-[11px] font-medium text-zinc-200 transition hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
                        <span className="truncate">{repository.fullName}</span>
                        <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
                      </a>
                      {repository.description && <p className="mt-1.5 truncate text-[10px] text-zinc-500">{repository.description}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-[9px] text-zinc-500">
                      <span>{repository.isPrivate ? "Private" : "Public"}</span>
                      {repository.primaryLanguage && <span>{repository.primaryLanguage}</span>}
                      {repository.updatedAt && <span className="hidden sm:inline">Updated {formatUpdatedDate(repository.updatedAt)}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-dashed border-white/[0.09] px-4 py-8 text-center text-[11px] text-zinc-500">No repositories are available to this installation yet. You can adjust its repository selection in GitHub.</p>
            )}
          </div>
        ) : status === "not_configured" ? (
          <p className="mt-5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3.5 text-[10px] leading-5 text-amber-100" role="status">
            The DevCommand GitHub App is not configured yet. Its owner must register the app and provide its credentials before repository access can be enabled.
          </p>
        ) : status === "permission_required" ? (
          <div className="mt-5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3.5" role="alert">
            <p className="text-[11px] font-medium text-amber-200">Approve repository access in GitHub</p>
            <p className="mt-1.5 text-[10px] leading-5 text-zinc-400">Reconnect and approve the requested read-only repository metadata access when GitHub prompts you. No code or write access is requested.</p>
            <button type="button" onClick={() => void connect()} disabled={isConnecting} className="mt-3 inline-flex h-8 items-center gap-2 rounded-md bg-white px-3 text-[10px] font-medium text-zinc-900 transition hover:bg-zinc-200 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
              {isConnecting ? <LoaderCircle className="size-3 animate-spin" aria-hidden="true" /> : <Github className="size-3" aria-hidden="true" />}
              Reconnect GitHub
            </button>
          </div>
        ) : status === "rate_limited" ? (
          <p className="mt-5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3.5 text-[10px] leading-5 text-amber-100" role="status">GitHub API rate limit reached. Try again later.</p>
        ) : showConnect ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/[0.06] bg-white/[0.02] p-4">
            <div>
              <p className="text-[11px] font-medium text-zinc-200">Connect your GitHub account</p>
              <p className="mt-1 text-[10px] leading-5 text-zinc-500">Open GitHub&apos;s native installation screen, approve repository metadata access, and choose all repositories or only selected repositories.</p>
            </div>
            <button type="button" onClick={() => void connect()} disabled={isConnecting} className="inline-flex h-9 items-center gap-2 rounded-md bg-violet-500 px-3.5 text-[10px] font-medium text-white transition hover:bg-violet-400 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">
              {isConnecting ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" /> : <Github className="size-3.5" aria-hidden="true" />}
              Connect GitHub
            </button>
          </div>
        ) : (
          <p className="mt-5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3.5 text-[10px] leading-5 text-amber-100" role="alert">GitHub is temporarily unavailable. Try again shortly.</p>
        )}

        {callbackStatus === "connected" && <p className="mt-3 text-[10px] leading-5 text-emerald-200" role="status">GitHub is connected. Repositories are limited to the installation&apos;s selected access.</p>}
        {callbackStatus === "cancelled" && <p className="mt-3 text-[10px] leading-5 text-zinc-400" role="status">GitHub authorization was cancelled. No installation was linked.</p>}
        {callbackStatus === "error" && <p className="mt-3 text-[10px] leading-5 text-rose-300" role="alert">GitHub could not verify this installation. Try again or check the GitHub App configuration.</p>}
        {connectNotice && <p className="mt-3 text-[10px] leading-5 text-violet-200" role="status">{connectNotice}</p>}
        {connectError && <p className="mt-3 text-[10px] text-rose-300" role="alert">{connectError}</p>}
      </div>
    </section>
  )
}
