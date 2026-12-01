import { describe, expect, it } from "vitest"
import {
  createGitHubOAuthState,
  hashGitHubOAuthState,
  isValidGitHubOAuthState,
  parseGitHubInstallationId,
} from "./validation"

describe("GitHub installation validation", () => {
  it("creates high-entropy, URL-safe OAuth state and rejects altered formats", () => {
    const state = createGitHubOAuthState()
    expect(isValidGitHubOAuthState(state)).toBe(true)
    expect(isValidGitHubOAuthState(`${state}x`)).toBe(false)
    expect(isValidGitHubOAuthState(state.replace(/.$/, "!"))).toBe(false)
  })

  it("stores a one-way hash rather than the OAuth state itself", () => {
    const state = createGitHubOAuthState()
    const stateHash = hashGitHubOAuthState(state)
    expect(stateHash).not.toBe(state)
    expect(stateHash).toMatch(/^[a-f0-9]{64}$/)
    expect(hashGitHubOAuthState(state)).toBe(stateHash)
    expect(hashGitHubOAuthState(`${state}x`)).not.toBe(stateHash)
  })

  it("accepts only positive safe integer installation identifiers", () => {
    expect(parseGitHubInstallationId("12345")).toBe(12345)
    expect(parseGitHubInstallationId("0")).toBeNull()
    expect(parseGitHubInstallationId("-1")).toBeNull()
    expect(parseGitHubInstallationId("1.2")).toBeNull()
    expect(parseGitHubInstallationId("9007199254740992")).toBeNull()
    expect(parseGitHubInstallationId("1".repeat(17))).toBeNull()
  })
})
