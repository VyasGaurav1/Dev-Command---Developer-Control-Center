import Link from "next/link"
import { ArrowLeft, ArrowUpRight, GitBranch, Globe2, Activity } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { ProjectSummary } from "@/lib/db/schema"

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(date))
}

const unavailableSources = [
  { label: "Repository", detail: "Unavailable until GitHub authorization is configured.", icon: GitBranch },
  { label: "Deployments", detail: "Unavailable until a deployment provider is configured.", icon: ArrowUpRight },
  { label: "Monitoring", detail: "Unavailable until a monitoring provider is configured.", icon: Activity },
]

export function ProjectDetail({ project }: { project: ProjectSummary }) {
  return (
    <main className="min-h-screen bg-[#09090b] px-4 py-6 text-zinc-100 sm:px-6 sm:py-9">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <Link href="/dashboard?section=Projects" className="inline-flex w-fit items-center gap-2 rounded-md text-[11px] text-zinc-400 transition hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
          <ArrowLeft aria-hidden="true" className="size-3.5" /> Back to projects
        </Link>

        <header className="flex flex-col gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg border border-violet-400/15 bg-violet-400/[0.07] text-violet-300"><Globe2 aria-hidden="true" className="size-4" /></span>
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">Project details</span>
              <Badge variant="outline" className={project.status === "active" ? "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300" : "border-zinc-500/20 bg-zinc-500/[0.07] text-zinc-400"}>
                {project.status === "active" ? "Active" : "Archived"}
              </Badge>
            </div>
            <h1 className="break-words text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">{project.name}</h1>
            <p className="mt-2 max-w-2xl whitespace-pre-wrap break-words text-sm leading-6 text-zinc-400">{project.description || "No description added."}</p>
          </div>
        </header>

        <section aria-labelledby="project-record-heading" className="rounded-xl border border-white/[0.075] bg-[#101013] p-5 sm:p-6">
          <h2 id="project-record-heading" className="text-sm font-medium text-zinc-100">Project record</h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-[0.1em] text-zinc-500">Status</dt>
              <dd className="mt-1.5 text-sm text-zinc-200">{project.status === "active" ? "Active" : "Archived"}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-[0.1em] text-zinc-500">Created</dt>
              <dd className="mt-1.5 text-sm text-zinc-200">{formatDate(project.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-[0.1em] text-zinc-500">Last updated</dt>
              <dd className="mt-1.5 text-sm text-zinc-200">{formatDate(project.updatedAt)}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="connected-sources-heading" className="rounded-xl border border-white/[0.075] bg-[#101013]">
          <div className="border-b border-white/[0.06] px-5 py-4 sm:px-6">
            <h2 id="connected-sources-heading" className="text-sm font-medium text-zinc-100">Connected sources</h2>
            <p className="mt-1 text-xs leading-5 text-zinc-500">No repository, deployment, or monitoring records are connected to this project yet.</p>
          </div>
          <ul className="divide-y divide-white/[0.055] px-5 sm:px-6">
            {unavailableSources.map(({ label, detail, icon: Icon }) => (
              <li key={label} className="flex items-start gap-3 py-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-white/[0.07] bg-white/[0.025] text-zinc-500"><Icon aria-hidden="true" className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs font-medium text-zinc-200">{label}</h3>
                  <p className="mt-1 text-[11px] leading-5 text-zinc-500">{detail}</p>
                </div>
                <Badge variant="secondary" className="shrink-0 text-[9px]">Unavailable</Badge>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-[10px] leading-5 text-zinc-600">Project details are scoped to your active workspace. Provider data will appear only after an authorized connection is configured.</p>
      </div>
    </main>
  )
}
