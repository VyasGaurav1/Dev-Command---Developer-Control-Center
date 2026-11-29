export type WorkspaceRole = "owner" | "admin" | "developer" | "viewer"
export type WorkspaceInvitationRole = Exclude<WorkspaceRole, "owner">
export type WorkspaceOption = {
  id: string
  name: string
  kind: "personal" | "team"
  role: WorkspaceRole
}

export type WorkspaceMemberSummary = {
  id: string
  userId: string
  name: string
  email: string
  role: WorkspaceRole
  joinedAt: Date
}

export type WorkspaceInvitationSummary = {
  id: string
  invitedEmail: string
  invitedRole: Exclude<WorkspaceRole, "owner">
  expiresAt: Date
  createdAt: Date
}

export function canManageProjects(role: WorkspaceRole) {
  return role === "owner" || role === "admin" || role === "developer"
}

export function canManageWorkspace(role: WorkspaceRole) {
  return role === "owner" || role === "admin"
}

export function canManageMembers(role: WorkspaceRole) {
  return role === "owner" || role === "admin"
}

export function canInviteRole(actorRole: WorkspaceRole, invitedRole: Exclude<WorkspaceRole, "owner">) {
  return actorRole === "owner" || (actorRole === "admin" && invitedRole !== "admin")
}

export function canManageMemberRole(
  actorRole: WorkspaceRole,
  currentRole: WorkspaceRole,
  nextRole: Exclude<WorkspaceRole, "owner">,
) {
  if (currentRole === "owner") return false
  if (actorRole === "owner") return true
  return actorRole === "admin" && currentRole !== "admin" && nextRole !== "admin"
}

export function canRemoveWorkspaceMember(actorRole: WorkspaceRole, memberRole: WorkspaceRole) {
  if (memberRole === "owner") return false
  return actorRole === "owner" || (actorRole === "admin" && memberRole !== "admin")
}
