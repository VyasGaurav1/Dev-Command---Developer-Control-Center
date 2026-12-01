import { headers } from "next/headers"
import { redirect } from "next/navigation"
import Dashboard from "@/components/kokonutui/dashboard"
import { listProjects } from "@/app/actions/projects"
import { listWorkspaceInvitations, listWorkspaceMembers } from "@/app/actions/workspace-members"
import { auth } from "@/lib/auth"
import { getCurrentWorkspaceContext } from "@/lib/workspaces/access"
import { canManageMembers } from "@/lib/workspaces/permissions"
import { listGitHubRepositories } from "@/lib/github/server"

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in")

  const [{ section }, workspaceContext] = await Promise.all([searchParams, getCurrentWorkspaceContext()])
  const initialSection = section === "Projects" || section === "Repositories" || section === "Integrations" ? section : "Overview"
  const canManageTeam = canManageMembers(workspaceContext.activeWorkspace.role)
  const [projects, members, invitations, initialGitHubResult] = await Promise.all([
    listProjects(),
    listWorkspaceMembers(),
    canManageTeam ? listWorkspaceInvitations() : Promise.resolve([]),
    listGitHubRepositories(workspaceContext.userId),
  ])
  return (
    <Dashboard
      userName={session.user.name}
      userEmail={session.user.email}
      projects={projects}
      members={members}
      invitations={invitations}
      currentUserId={workspaceContext.userId}
      workspaces={workspaceContext.workspaces}
      activeWorkspaceId={workspaceContext.activeWorkspace.id}
      activeWorkspaceName={workspaceContext.activeWorkspace.name}
      activeWorkspaceRole={workspaceContext.activeWorkspace.role}
      initialSection={initialSection}
      initialGitHubResult={initialGitHubResult}
    />
  )
}

