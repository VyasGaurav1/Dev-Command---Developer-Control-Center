import { and, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { z } from "zod"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { projects } from "@/lib/db/schema"
import { getCurrentWorkspaceContext } from "@/lib/workspaces/access"
import { ProjectDetail } from "@/components/kokonutui/project-detail"

type ProjectDetailPageProps = {
  params: Promise<{ projectId: string }>
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in")

  const { projectId } = await params
  const parsedId = z.string().uuid().safeParse(projectId)
  if (!parsedId.success) notFound()

  const workspaceContext = await getCurrentWorkspaceContext()
  const [project] = await db
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      status: projects.status,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .where(and(eq(projects.id, parsedId.data), eq(projects.workspaceId, workspaceContext.activeWorkspace.id)))
    .limit(1)

  if (!project) notFound()

  return <ProjectDetail project={project} />
}
