import Link from "next/link"
import { eq } from "drizzle-orm"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { workspaceInvitations, workspaces } from "@/lib/db/schema"
import { hashInvitationToken, isInvitationTokenFormat } from "@/lib/workspaces/invitation-token"
import { InvitationAcceptance } from "@/components/kokonutui/invitation-acceptance"

export const dynamic = "force-dynamic"

type InvitePageProps = { params: Promise<{ token: string }> }

export default async function WorkspaceInvitationPage({ params }: InvitePageProps) {
  const { token } = await params
  const session = await auth.api.getSession({ headers: await headers() })
  const [invitation] = isInvitationTokenFormat(token)
    ? await db
        .select({
          workspaceId: workspaceInvitations.workspaceId,
          invitedEmail: workspaceInvitations.invitedEmail,
          invitedRole: workspaceInvitations.invitedRole,
          expiresAt: workspaceInvitations.expiresAt,
          acceptedAt: workspaceInvitations.acceptedAt,
          workspaceName: workspaces.name,
        })
        .from(workspaceInvitations)
        .innerJoin(workspaces, eq(workspaceInvitations.workspaceId, workspaces.id))
        .where(eq(workspaceInvitations.tokenHash, hashInvitationToken(token)))
        .limit(1)
    : [undefined]

  const isValid = !!invitation && !invitation.acceptedAt && invitation.expiresAt.getTime() > Date.now()
  const emailMatches = !!session?.user?.email && !!invitation && session.user.email.trim().toLowerCase() === invitation.invitedEmail.toLowerCase()

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 py-12 text-zinc-100">
      <section className="w-full max-w-[440px] rounded-xl border border-white/[0.09] bg-[#101013] p-6 shadow-2xl shadow-black/20 sm:p-8">
        <Link href="/" className="mb-7 flex items-center justify-center text-sm font-semibold tracking-tight text-zinc-100">devcommand<span className="text-violet-400">.</span></Link>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-violet-300">Workspace invitation</p>
        {isValid ? <>
          <h1 className="text-xl font-semibold tracking-tight">Join {invitation.workspaceName}</h1>
          <p className="mt-2 text-[12px] leading-5 text-zinc-400">You&apos;ve been invited as a {invitation.invitedRole}. This private link expires {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(invitation.expiresAt)}.</p>
          <div className="mt-6">
            {!session?.user ? <div className="flex flex-col gap-3">
              <p className="text-[11px] leading-5 text-zinc-500">Sign in or create an account with the invited email address to continue.</p>
              <Link href={`/sign-in?callbackURL=${encodeURIComponent(`/invite/${token}`)}`} className="inline-flex h-10 items-center justify-center rounded-md bg-violet-500 px-4 text-[12px] font-medium text-white hover:bg-violet-400">Sign in to accept</Link>
              <Link href={`/sign-up?callbackURL=${encodeURIComponent(`/invite/${token}`)}`} className="text-center text-[11px] text-violet-300 hover:text-violet-200">Create an account</Link>
            </div> : emailMatches ? <InvitationAcceptance token={token} /> : <p role="alert" className="rounded-md border border-amber-400/15 bg-amber-400/[0.04] px-3 py-2 text-[11px] leading-5 text-amber-200">This invitation was sent to a different email. Sign out and sign in with the invited address to continue.</p>}
          </div>
        </> : <>
          <h1 className="text-xl font-semibold tracking-tight">Invitation unavailable</h1>
          <p className="mt-2 text-[12px] leading-5 text-zinc-500">This invitation is invalid, expired, or has already been accepted. Ask a workspace owner for a new link.</p>
          <Link href="/sign-in" className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-md border border-white/[0.1] text-[12px] font-medium text-zinc-200 hover:bg-white/[0.04]">Return to sign in</Link>
        </>}
      </section>
    </main>
  )
}
