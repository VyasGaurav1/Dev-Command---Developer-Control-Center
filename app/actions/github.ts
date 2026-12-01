"use server"

import { getAuthenticatedUserId } from "@/lib/workspaces/access"
import { startGitHubAuthorization } from "@/lib/github/server"

export async function beginGitHubAuthorization() {
  const userId = await getAuthenticatedUserId()
  return startGitHubAuthorization(userId)
}
