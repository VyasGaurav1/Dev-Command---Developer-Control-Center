import { describe, expect, it } from "vitest"
import { safeAuthRedirect } from "./auth-redirect"

describe("safeAuthRedirect", () => {
  it("allows internal invitation return paths", () => {
    expect(safeAuthRedirect("/invite/abc123?next=1")).toBe("/invite/abc123?next=1")
  })

  it("rejects external, protocol-relative, and malformed destinations", () => {
    expect(safeAuthRedirect("https://example.com")).toBe("/dashboard")
    expect(safeAuthRedirect("//example.com/path")).toBe("/dashboard")
    expect(safeAuthRedirect("/\\example.com")).toBe("/dashboard")
    expect(safeAuthRedirect(undefined)).toBe("/dashboard")
  })
})
