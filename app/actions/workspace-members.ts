"use server"

import { and, count, desc, eq, gt, ilike, isNull } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { z } from "zod"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user, workspaceInvitations, workspaceMembers } from "@/lib/db/schema"
import { createInvitationToken, hashInvitationToken, isInvitationTokenFormat } from "@/lib/workspaces/invitation-token"
import {
  canInviteRole,
  canManageMemberRole,
  canManageMembers,
  canRemoveWorkspaceMember,
  type WorkspaceInvitationRole,
  type WorkspaceRole,
} from "@/lib/workspaces/permissions"
import { requireWorkspaceRole } from "@/lib/workspaces/access"

const emailSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase())
const roleSchema = z.enum(["admin", "developer", "viewer"])
const idSchema = z.string().uuid()

export async function listWorkspaceMembers() {
  const { workspaceId } = await requireWorkspaceRole()

  return db
    .select({
      id: workspaceMembers.id,
      userId: workspaceMembers.userId,
      name: user.name,
      email: user.email,
      role: workspaceMembers.role,
      joinedAt: workspaceMembers.createdAt,
    })
    .from(workspaceMembers)
    .innerJoin(user, eq(workspaceMembers.userId, user.id))
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .orderBy(desc(workspaceMembers.createdAt))
}

export async function listWorkspaceInvitations() {
  const { workspaceId, role } = await requireWorkspaceRole()
  if (!canManageMembers(role)) throw new Error("You do not have permission to view invitations.")

  return db
    .select({
      id: workspaceInvitations.id,
      invitedEmail: workspaceInvitations.invitedEmail,
      invitedRole: workspaceInvitations.invitedRole,
      expiresAt: workspaceInvitations.expiresAt,
      createdAt: workspaceInvitations.createdAt,
    })
    .from(workspaceInvitations)
    .where(
      and(
        eq(workspaceInvitations.workspaceId, workspaceId),
        isNull(workspaceInvitations.acceptedAt),
        gt(workspaceInvitations.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(workspaceInvitations.createdAt))
}

export async function createWorkspaceInvitation(input: unknown) {
  const { userId, workspaceId, role: actorRole } = await requireWorkspaceRole()
  if (!canManageMembers(actorRole)) throw new Error("You do not have permission to invite members.")

  const parsed = z.object({ email: emailSchema, role: roleSchema }).parse(input)
  if (!canInviteRole(actorRole, parsed.role)) {
    throw new Error("Admins can invite developers and viewers. Only an owner can invite another admin.")
  }

  const [inviter] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId)).limit(1)
  if (!inviter) throw new Error("Your account could not be verified.")
  if (inviter.email.toLowerCase() === parsed.email) throw new Error("You are already a member of this workspace.")

  const [existingAccount] = await db
    .select({ id: user.id })
    .from(user)
    .where(ilike(user.email, parsed.email))
    .limit(1)

  if (existingAccount) {
    const [existingMembership] = await db
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, existingAccount.id)))
      .limit(1)
    if (existingMembership) throw new Error("That person is already a member of this workspace.")
  }

  const [pendingCount] = await db
    .select({ value: count() })
    .from(workspaceInvitations)
    .where(
      and(
        eq(workspaceInvitations.workspaceId, workspaceId),
        isNull(workspaceInvitations.acceptedAt),
        gt(workspaceInvitations.expiresAt, new Date()),
      ),
    )

  if (pendingCount.value >= 25) throw new Error("This workspace has reached its 25 pending-invitation limit.")

  const [existingInvite] = await db
    .select({ id: workspaceInvitations.id })
    .from(workspaceInvitations)
    .where(
      and(
        eq(workspaceInvitations.workspaceId, workspaceId),
        ilike(workspaceInvitations.invitedEmail, parsed.email),
        isNull(workspaceInvitations.acceptedAt),
        gt(workspaceInvitations.expiresAt, new Date()),
      ),
    )
    .limit(1)

  if (existingInvite) throw new Error("An active invitation already exists for this email.")

  const token = createInvitationToken()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  await db.insert(workspaceInvitations).values({
    workspaceId,
    invitedEmail: parsed.email,
    invitedRole: parsed.role as WorkspaceInvitationRole,
    tokenHash: hashInvitationToken(token),
    invitedBy: userId,
    expiresAt,
  })

  revalidatePath("/dashboard")
  return { token, expiresAt: expiresAt.toISOString() }
}

export async function revokeWorkspaceInvitation(invitationId: string) {
  const { workspaceId, role } = await requireWorkspaceRole()
  if (!canManageMembers(role)) throw new Error("You do not have permission to revoke invitations.")
  const id = idSchema.parse(invitationId)

  const [revoked] = await db
    .delete(workspaceInvitations)
    .where(
      and(
        eq(workspaceInvitations.id, id),
        eq(workspaceInvitations.workspaceId, workspaceId),
        isNull(workspaceInvitations.acceptedAt),
      ),
    )
    .returning({ id: workspaceInvitations.id })

  if (!revoked) throw new Error("Invitation not found or already accepted.")
  revalidatePath("/dashboard")
}

export async function updateWorkspaceMemberRole(memberId: string, nextRoleInput: unknown) {
  const { userId, workspaceId, role: actorRole } = await requireWorkspaceRole()
  if (!canManageMembers(actorRole)) throw new Error("You do not have permission to change member roles.")
  const id = idSchema.parse(memberId)
  const nextRole = roleSchema.parse(nextRoleInput)

  const [target] = await db
    .select({ id: workspaceMembers.id, userId: workspaceMembers.userId, role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.id, id), eq(workspaceMembers.workspaceId, workspaceId)))
    .limit(1)

  if (!target || !canManageMemberRole(actorRole, target.role as WorkspaceRole, nextRole)) {
    throw new Error("You do not have permission to assign that role.")
  }
  if (target.userId === userId) throw new Error("You cannot change your own workspace role.")

  await db
    .update(workspaceMembers)
    .set({ role: nextRole })
    .where(and(eq(workspaceMembers.id, id), eq(workspaceMembers.workspaceId, workspaceId)))
  revalidatePath("/dashboard")
}

export async function removeWorkspaceMember(memberId: string) {
  const { userId, workspaceId, role: actorRole } = await requireWorkspaceRole()
  if (!canManageMembers(actorRole)) throw new Error("You do not have permission to remove members.")
  const id = idSchema.parse(memberId)

  const [target] = await db
    .select({ id: workspaceMembers.id, userId: workspaceMembers.userId, role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.id, id), eq(workspaceMembers.workspaceId, workspaceId)))
    .limit(1)

  if (!target || !canRemoveWorkspaceMember(actorRole, target.role as WorkspaceRole)) {
    throw new Error("You do not have permission to remove that member.")
  }
  if (target.userId === userId) throw new Error("You cannot remove yourself from the active workspace.")

  await db.delete(workspaceMembers).where(and(eq(workspaceMembers.id, id), eq(workspaceMembers.workspaceId, workspaceId)))
  revalidatePath("/dashboard")
}

export async function acceptWorkspaceInvitation(token: string) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error("Sign in before accepting this invitation.")
  if (!isInvitationTokenFormat(token)) throw new Error("This invitation link is not valid.")

  const tokenHash = hashInvitationToken(token)
  const userId = session.user.id
  const accountEmail = session.user.email.trim().toLowerCase()

  const workspaceId = await db.transaction(async (tx) => {
    const [invitation] = await tx
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.tokenHash, tokenHash))
      .for("update")
      .limit(1)

    if (!invitation || invitation.invitedEmail.toLowerCase() !== accountEmail) {
      throw new Error("This invitation is invalid or was sent to a different email address.")
    }

    const [existingMembership] = await tx
      .select({ workspaceId: workspaceMembers.workspaceId })
      .from(workspaceMembers)
      .where(and(eq(workspaceMembers.workspaceId, invitation.workspaceId), eq(workspaceMembers.userId, userId)))
      .limit(1)

    if (invitation.acceptedAt) {
      if (existingMembership) return invitation.workspaceId
      throw new Error("This invitation has already been used.")
    }
    if (invitation.expiresAt.getTime() <= Date.now()) throw new Error("This invitation has expired.")

    await tx
      .insert(workspaceMembers)
      .values({ workspaceId: invitation.workspaceId, userId, role: invitation.invitedRole })
      .onConflictDoNothing()

    await tx
      .update(workspaceInvitations)
      .set({ acceptedAt: new Date() })
      .where(and(eq(workspaceInvitations.id, invitation.id), isNull(workspaceInvitations.acceptedAt)))

    return invitation.workspaceId
  })

  revalidatePath("/dashboard")
  return { workspaceId }
}
