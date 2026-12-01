import { NextResponse, type NextRequest } from "next/server"
import {
  completeGitHubInstallation,
  consumeGitHubInstallState,
} from "@/lib/github/server"
import { getAuthenticatedUserId } from "@/lib/workspaces/access"

export const dynamic = "force-dynamic"
export const revalidate = 0

const noStoreHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
}

function redirectToRepositories(status: "connected" | "cancelled" | "error") {
  const query = new URLSearchParams({ section: "Repositories", github: status })
  return new NextResponse(null, {
    status: 303,
    headers: { ...noStoreHeaders, Location: `/dashboard?${query.toString()}` },
  })
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const state = searchParams.get("state") ?? ""

  if (state.length > 128) return redirectToRepositories("error")

  let userId: string
  try {
    userId = await getAuthenticatedUserId()
  } catch {
    return redirectToRepositories("error")
  }

  const consumedUserId = await consumeGitHubInstallState(state, userId)
  if (!consumedUserId) return redirectToRepositories("error")

  if (searchParams.has("error")) return redirectToRepositories("cancelled")

  const setupAction = searchParams.get("setup_action")
  const code = searchParams.get("code") ?? ""
  const installationIdValue = searchParams.get("installation_id") ?? ""

  if (
    (setupAction !== "install" && setupAction !== "update") ||
    !code ||
    !installationIdValue
  ) {
    return redirectToRepositories("cancelled")
  }

  try {
    await completeGitHubInstallation({ userId: consumedUserId, code, installationIdValue })
    return redirectToRepositories("connected")
  } catch {
    return redirectToRepositories("error")
  }
}
