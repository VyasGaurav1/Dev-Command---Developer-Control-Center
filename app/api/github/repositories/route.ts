import { NextResponse } from "next/server"
import { listGitHubRepositories } from "@/lib/github/server"
import { getAuthenticatedUserId } from "@/lib/workspaces/access"

export const dynamic = "force-dynamic"
export const revalidate = 0

const privateNoStoreHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
}

export async function GET() {
  let userId: string

  try {
    userId = await getAuthenticatedUserId()
  } catch {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: privateNoStoreHeaders },
    )
  }

  const result = await listGitHubRepositories(userId)
  return NextResponse.json(result, { headers: privateNoStoreHeaders })
}
