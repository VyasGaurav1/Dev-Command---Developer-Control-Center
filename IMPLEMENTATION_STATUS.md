# Implementation Status

## Current phase
**Phase 3 — GitHub/project management**, in progress by explicit request to continue with integrations. Phase 2 project-detail and authenticated CRUD browser verification remain outstanding. Workspace isolation and membership administration are implemented; email delivery, account recovery/verification, and several authenticated adversarial tests remain outstanding.

## Audited baseline
- Next.js App Router, React 19, TypeScript, Tailwind/shadcn; connected Neon Postgres, Drizzle, Better Auth.
- Better Auth email/password sign-up/sign-in and server-side session lookup are present. GitHub OAuth, email verification, and password reset are not configured.
- `projects` records persist in `public.projects`; project CRUD is now scoped by a server-validated active workspace membership. Existing user-owned projects were assigned to their owners' personal workspaces through the additive migration.
- Dashboard navigation includes projects plus operational sections. Unsupported provider-backed sections now report unavailable/not configured states and no longer show simulated metrics; no deployment, monitoring, log, incident, or provider integration backend was found in the audited paths.
- `next.config.mjs` had `typescript.ignoreBuildErrors: true`; removed in the foundation checkpoint so build errors cannot be silently ignored.
- Baseline response headers include nosniff, referrer policy, HSTS, SAMEORIGIN, and a restrictive Permissions-Policy. No CSP or request-level rate limiting was found in reviewed configuration.
- The app uses its own `public` Better Auth tables; do not assume Neon Auth organizations are wired into this app.

## Completed in this checkpoint
- Added additive `workspaces` and `workspace_members` tables, personal workspace seeding, and project backfill; preserved existing project records.
- Added the `workspaceId` project index and required workspace scope to project list/create/update/archive/restore actions.
- Added owner/admin/developer/viewer roles, server-side membership validation for workspace switching, HttpOnly active-workspace cookie handling, and project-mutation authorization.
- Added personal/team workspace switching, team creation, and a Team members area with member listing, role changes, removal, invitation creation/revocation, and acceptance.
- Expanded the live role constraint to support owner/admin/developer/viewer. Browser verification created a disposable QA account in the connected database; it is retained for repeatable testing.
- Added role-policy and safe-auth-return-path tests; the test suite now covers invitation role limits and external redirect rejection.
- Updated roadmap, checklist, test matrix, blockers, decisions, and this resumable checkpoint.

## Phase 2 continuation completed
- Added `/dashboard/projects/[projectId]`; its server-side query requires an authenticated workspace member and matches both the project ID and the validated active workspace ID. Missing, malformed, and out-of-workspace IDs return not found.
- Added project detail navigation and a return link that restores the Projects section. Project create/edit/archive/restore controls are only shown to roles allowed by `canManageProjects`; server actions remain the authorization boundary.
- Updated dashboard cards, provider summaries, placeholders, connection prompts, and metadata to distinguish the configured database from unavailable provider features. No deployment, uptime, repository, or infrastructure health is asserted without provider data.
- Updated roadmap, checklist, decisions, blockers, and test matrix to reflect implementation and remaining verification.

## Verification
- `pnpm install --frozen-lockfile` — passed after adding Vitest.
- `pnpm test` — passed, 7 tests across 2 files.
- `pnpm exec tsc --noEmit` — passed.
- `pnpm run lint` — passed with 4 pre-existing unused-variable warnings; no errors.
- `pnpm build` — passed with the project environment loaded; strict type checking active. The build temporarily collided with the dev server manifests; restarting the preview restored service.
- Read-only live role count — one `owner` membership; migration retained existing workspace and project records.
- Browser verified sign-up → protected dashboard → reload → sign-out → sign-in. On Team members, invitation creation and revocation succeeded; the invite landing page rejected a signed-in account with a different email. Matched-email acceptance and role changes/removals still need end-to-end browser coverage.

## Current continuation verification — 2026-11-29
- `pnpm exec tsc --noEmit` — passed after the project detail route and dashboard changes.
- `pnpm test` — passed, 7 tests across 2 files.
- `pnpm run lint` — passed with 4 existing unused-variable warnings and no errors.
- `git diff --check` — passed.
- Browser opened a project detail URL while signed out and confirmed redirect to `/sign-in`. Authenticated record rendering, project CRUD, and cross-workspace denial were not browser-tested because the browser session had no signed-in test account.

## Phase 3 GitHub integration progress
- Reused the attached `github/devcommand-github` Vercel Connect GitHub App connector with per-user subjects; each authorization and repository read derives the stable subject from the Better Auth session.
- Added an explicit GitHub App authorization request limited to the repository `metadata:read` permission, an authenticated no-store repository API, and a dashboard panel that displays only repository metadata. Connect tokens remain server-only; no provider token or repository payload is persisted.
- Repository listing and the browser authorization flow are implemented but not yet exercised against a real GitHub account. Browser verification confirmed the signed-in dashboard shows the connect CTA without an authorization and that the anonymous API returns 401; no GitHub consent was initiated. A synthetic QA account was created and retained for browser checks. Pull requests, issues, Actions, releases, project-to-repository linking, and webhook event processing remain unimplemented.

## Current checkpoint verification — 2026-11-30
- `pnpm install --frozen-lockfile` — passed; manifest and lockfile are consistent.
- `pnpm exec tsc --noEmit` — passed; `pnpm test` — passed, 7 tests across 2 files.
- `pnpm run lint` — passed with 4 pre-existing unused-variable warnings and no errors.
- `pnpm build` — passed with the project environment loaded; strict type checking is active.
- `git diff --check` — passed.
- Browser (desktop, 966×648, dark): synthetic signed-in QA account opened the Repositories section and saw the expected user-scoped connect CTA; anonymous `GET /api/github/repositories` returned 401. No GitHub authorization was started, so provider reads and granted-permission behavior remain unverified.

## Exact next task
Have an authorized GitHub user complete the app installation from Repositories and verify metadata-only listing; then add workspace-scoped project/repository linking. Continue Phase 2 authenticated project CRUD/detail/cross-workspace browser checks as a separate outstanding verification item.
