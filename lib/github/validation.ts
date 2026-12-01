import { createHash, randomBytes } from "node:crypto"

export function createGitHubOAuthState() {
  return randomBytes(32).toString("base64url")
}

export function isValidGitHubOAuthState(state: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(state)
}

export function hashGitHubOAuthState(state: string) {
  return createHash("sha256").update(state).digest("hex")
}

export function parseGitHubInstallationId(value: string) {
  if (!/^\d{1,16}$/.test(value)) return null
  const installationId = Number(value)
  return Number.isSafeInteger(installationId) && installationId > 0 ? installationId : null
}
