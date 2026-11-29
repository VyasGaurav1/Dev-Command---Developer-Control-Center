import { describe, expect, it } from "vitest"
import {
  canInviteRole,
  canManageMemberRole,
  canManageMembers,
  canManageProjects,
  canManageWorkspace,
  canRemoveWorkspaceMember,
} from "./permissions"
import type { WorkspaceRole } from "./permissions"

const roles: WorkspaceRole[] = ["owner", "admin", "developer", "viewer"]

describe("workspace role permissions", () => {
  it("allows owners, admins, and developers to manage projects", () => {
    for (const role of ["owner", "admin", "developer"] as const) {
      expect(canManageProjects(role)).toBe(true)
    }
  })

  it("keeps viewer access read-only", () => {
    expect(canManageProjects("viewer")).toBe(false)
  })

  it("limits workspace and member administration to owners and admins", () => {
    expect(roles.filter(canManageWorkspace)).toEqual(["owner", "admin"])
    expect(roles.filter(canManageMembers)).toEqual(["owner", "admin"])
  })

  it("prevents admins from inviting or promoting other admins", () => {
    expect(canInviteRole("admin", "developer")).toBe(true)
    expect(canInviteRole("admin", "viewer")).toBe(true)
    expect(canInviteRole("admin", "admin")).toBe(false)
    expect(canInviteRole("owner", "admin")).toBe(true)
    expect(canManageMemberRole("admin", "developer", "viewer")).toBe(true)
    expect(canManageMemberRole("admin", "viewer", "admin")).toBe(false)
    expect(canManageMemberRole("admin", "admin", "viewer")).toBe(false)
    expect(canManageMemberRole("owner", "admin", "viewer")).toBe(true)
    expect(canManageMemberRole("owner", "owner", "admin")).toBe(false)
  })

  it("protects workspace owners from removal and limits admin removals", () => {
    expect(canRemoveWorkspaceMember("admin", "developer")).toBe(true)
    expect(canRemoveWorkspaceMember("admin", "admin")).toBe(false)
    expect(canRemoveWorkspaceMember("owner", "admin")).toBe(true)
    expect(canRemoveWorkspaceMember("owner", "owner")).toBe(false)
  })
})
