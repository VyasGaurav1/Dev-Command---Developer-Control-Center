"use client"

import { useMemo, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Copy, MailPlus, Shield, UserMinus, X } from "lucide-react"
import {
  createWorkspaceInvitation,
  removeWorkspaceMember,
  revokeWorkspaceInvitation,
  updateWorkspaceMemberRole,
} from "@/app/actions/workspace-members"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { WorkspaceInvitationRole, WorkspaceInvitationSummary, WorkspaceMemberSummary, WorkspaceRole } from "@/lib/workspaces/permissions"

type Props = {
  workspaceName: string
  currentUserId: string
  role: WorkspaceRole
  members: WorkspaceMemberSummary[]
  invitations: WorkspaceInvitationSummary[]
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value))
}

export function WorkspaceMembersPanel({ workspaceName, currentUserId, role, members, invitations }: Props) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [inviteRole, setInviteRole] = useState<WorkspaceInvitationRole>("developer")
  const [inviteLink, setInviteLink] = useState("")
  const [formError, setFormError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [isInviting, setIsInviting] = useState(false)
  const canManage = role === "owner" || role === "admin"

  const canInviteAdmin = role === "owner"
  const roleOptions = useMemo<WorkspaceInvitationRole[]>(() => canInviteAdmin ? ["admin", "developer", "viewer"] : ["developer", "viewer"], [canInviteAdmin])

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setFeedback(null)
    setInviteLink("")
    setIsInviting(true)
    try {
      const result = await createWorkspaceInvitation({ email, role: inviteRole })
      const link = new URL(`/invite/${result.token}`, window.location.origin).toString()
      setInviteLink(link)
      setEmail("")
      router.refresh()
      try {
        await navigator.clipboard.writeText(link)
        setFeedback("Invite link copied. Share it with the invited person; it expires in 7 days.")
      } catch {
        setFeedback("Invite created. Copy the link below and share it with the invited person; it expires in 7 days.")
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not create the invitation.")
    } finally {
      setIsInviting(false)
    }
  }

  async function handleRoleChange(member: WorkspaceMemberSummary, nextRole: string) {
    if (!nextRole || nextRole === member.role) return
    setPendingId(member.id)
    setFormError(null)
    try {
      await updateWorkspaceMemberRole(member.id, nextRole)
      router.refresh()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not update this member.")
    } finally {
      setPendingId(null)
    }
  }

  async function handleRemove(member: WorkspaceMemberSummary) {
    if (!window.confirm(`Remove ${member.email} from ${workspaceName}?`)) return
    setPendingId(member.id)
    setFormError(null)
    try {
      await removeWorkspaceMember(member.id)
      router.refresh()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not remove this member.")
    } finally {
      setPendingId(null)
    }
  }

  async function handleRevoke(invitation: WorkspaceInvitationSummary) {
    if (!window.confirm(`Revoke the invitation for ${invitation.invitedEmail}?`)) return
    setPendingId(invitation.id)
    setFormError(null)
    try {
      await revokeWorkspaceInvitation(invitation.id)
      router.refresh()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not revoke this invitation.")
    } finally {
      setPendingId(null)
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(inviteLink)
      setFeedback("Invite link copied.")
    } catch {
      setFeedback("Clipboard access is unavailable. Select and copy the link manually.")
    }
  }

  return (
    <section className="rounded-xl border border-white/[0.075] bg-[#101013]">
      <header className="border-b border-white/[0.06] px-4 py-4 md:px-5">
        <div className="flex items-center gap-2">
          <Shield aria-hidden="true" className="size-4 text-violet-300" />
          <h2 className="text-[13px] font-medium text-zinc-100">Workspace members</h2>
          <Badge variant="secondary" className="ml-auto text-[10px]">{members.length} {members.length === 1 ? "member" : "members"}</Badge>
        </div>
        <p className="mt-1 text-[11px] text-zinc-500">Manage access to {workspaceName}. Roles are checked on the server for every change.</p>
      </header>

      {canManage && (
        <form onSubmit={handleInvite} className="flex flex-col gap-3 border-b border-white/[0.06] p-4 md:p-5">
          <div>
            <h3 className="text-[11px] font-medium text-zinc-200">Invite a teammate</h3>
            <p className="mt-1 text-[10px] leading-4 text-zinc-500">Create a private, single-use link. The invitee must sign in with the addressed email.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px_auto]">
            <label className="sr-only" htmlFor="invite-email">Invitee email</label>
            <Input id="invite-email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="teammate@example.com" className="h-9 border-white/[0.1] bg-[#09090b] text-[11px] text-zinc-100" />
            <Select value={inviteRole} onValueChange={(value) => setInviteRole(value as WorkspaceInvitationRole)}>
              <SelectTrigger aria-label="Invitation role" className="h-9 border-white/[0.1] bg-[#09090b] text-[11px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {roleOptions.map((option) => <SelectItem key={option} value={option}>{option[0].toUpperCase() + option.slice(1)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button type="submit" disabled={isInviting || !email.trim()} className="h-9 bg-violet-500 px-3 text-[11px] text-white hover:bg-violet-400">
              <MailPlus data-icon="inline-start" />{isInviting ? "Creating…" : "Create invite"}
            </Button>
          </div>
          {inviteLink && <div className="flex flex-col gap-2 sm:flex-row">
            <Input readOnly aria-label="Invitation link" value={inviteLink} onFocus={(event) => event.currentTarget.select()} className="h-9 min-w-0 border-white/[0.1] bg-[#09090b] font-mono text-[10px] text-zinc-300" />
            <Button type="button" variant="outline" onClick={copyLink} className="h-9 border-white/[0.1] bg-transparent text-[10px] text-zinc-300"><Copy data-icon="inline-start" />Copy link</Button>
          </div>}
          {feedback && <p role="status" className="text-[10px] text-emerald-300">{feedback}</p>}
          {formError && <p role="alert" className="text-[10px] text-rose-300">{formError}</p>}
        </form>
      )}

      {formError && !canManage && <p role="alert" className="m-4 text-[11px] text-rose-300">{formError}</p>}

      <div className="p-4 md:p-5">
        <h3 className="mb-3 text-[11px] font-medium text-zinc-300">People</h3>
        <div className="flex flex-col divide-y divide-white/[0.055] rounded-lg border border-white/[0.07]">
          {members.map((member) => {
            const isSelf = member.userId === currentUserId
            const canManageTarget = canManage && member.role !== "owner" && !isSelf && (role === "owner" || member.role !== "admin")
            return <div key={member.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[10px] font-medium text-zinc-300">{member.name.trim().charAt(0).toUpperCase() || "?"}</span>
                <div className="min-w-0"><p className="truncate text-[11px] font-medium text-zinc-200">{member.name}{isSelf ? <span className="ml-1.5 font-normal text-zinc-500">You</span> : null}</p><p className="truncate text-[10px] text-zinc-500">{member.email}</p></div>
              </div>
              <div className="flex items-center gap-2 sm:justify-end">
                {canManageTarget ? <Select value={member.role} disabled={pendingId === member.id} onValueChange={(value) => handleRoleChange(member, value)}>
                  <SelectTrigger aria-label={`Role for ${member.email}`} className="h-8 w-[130px] border-white/[0.09] bg-[#09090b] text-[10px]"><SelectValue /></SelectTrigger>
                  <SelectContent>{(role === "owner" ? ["admin", "developer", "viewer"] : ["developer", "viewer"]).map((option) => <SelectItem key={option} value={option}>{option[0].toUpperCase() + option.slice(1)}</SelectItem>)}</SelectContent>
                </Select> : <Badge variant="outline" className="min-w-[82px] justify-center border-white/[0.09] text-[9px] text-zinc-400">{member.role}</Badge>}
                {member.role === "owner" && <Badge variant="secondary" className="text-[9px]">Workspace owner</Badge>}
                {canManageTarget && <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${member.email}`} disabled={pendingId === member.id} onClick={() => handleRemove(member)} className="h-8 w-8 text-zinc-500 hover:text-rose-300"><UserMinus data-icon="inline-start" /></Button>}
              </div>
            </div>
          })}
          {members.length === 0 && <p className="p-4 text-[11px] text-zinc-500">No members are available.</p>}
        </div>
      </div>

      {canManage && <div className="border-t border-white/[0.06] p-4 md:p-5">
        <div className="mb-3 flex items-center gap-2"><h3 className="text-[11px] font-medium text-zinc-300">Pending invitations</h3><Badge variant="outline" className="text-[9px]">{invitations.length}</Badge></div>
        {invitations.length ? <div className="flex flex-col divide-y divide-white/[0.055] rounded-lg border border-white/[0.07]">
          {invitations.map((invitation) => <div key={invitation.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1"><p className="truncate text-[11px] text-zinc-200">{invitation.invitedEmail}</p><p className="mt-1 text-[10px] text-zinc-500">{invitation.invitedRole} · Expires {formatDate(invitation.expiresAt)}</p></div>
            <Button type="button" variant="ghost" size="sm" disabled={pendingId === invitation.id} onClick={() => handleRevoke(invitation)} className="h-8 text-[10px] text-zinc-500 hover:text-rose-300"><X data-icon="inline-start" />Revoke</Button>
          </div>)}
        </div> : <p className="rounded-lg border border-dashed border-white/[0.08] px-3 py-4 text-[10px] text-zinc-500">There are no active invitations.</p>}
      </div>}
    </section>
  )
}
