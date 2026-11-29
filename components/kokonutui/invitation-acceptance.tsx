"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { acceptWorkspaceInvitation } from "@/app/actions/workspace-members"
import { switchWorkspace } from "@/app/actions/workspaces"
import { Button } from "@/components/ui/button"

export function InvitationAcceptance({ token }: { token: string }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function accept() {
    setError(null)
    setIsPending(true)
    try {
      const result = await acceptWorkspaceInvitation(token)
      await switchWorkspace(result.workspaceId)
      router.replace("/dashboard")
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not accept this invitation.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <p role="alert" className="text-[11px] text-rose-300">{error}</p>}
      <Button type="button" onClick={accept} disabled={isPending} className="h-10 bg-violet-500 text-[12px] text-white hover:bg-violet-400">
        {isPending ? "Joining workspace…" : "Accept invitation"}
      </Button>
    </div>
  )
}
