# Implementation Status

## Current phase
**Phase 1 — Authentication and security**, in progress. The baseline audit, workspace isolation, and the invitation/member-administration flow are implemented; email delivery, recovery, verification, and cross-workspace adversarial tests remain outstanding.

## Audited baseline
- Next.js App Router, React 19, TypeScript, Tailwind/shadcn; connected Neon Postgres, Drizzle, Better Auth.
- Better Auth email/password sign-up/sign-in and server-side session lookup are present. GitHub OAuth, email verification, and password reset are not configured.
- `projects` records persist in `public.projects`; project CRUD is now scoped by a server-validated active workspace membership. Existing user-owned projects were assigned to their owners' personal workspaces through the additive migration.
- Dashboard navigation includes projects plus many operational sections. Most non-project sections, provider status, integrations, and operational features remain placeholders/static presentation; no deployment, monitoring, log, incident, or provider integration backend was found in the audited paths.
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

## Verification
- `pnpm install --frozen-lockfile` — passed after adding Vitest.
- `pnpm test` — passed, 7 tests across 2 files.
- `pnpm exec tsc --noEmit` — passed.
- `pnpm run lint` — passed with 4 pre-existing unused-variable warnings; no errors.
- `pnpm build` — passed with the project environment loaded; strict type checking active. The build temporarily collided with the dev server manifests; restarting the preview restored service.
- Read-only live role count — one `owner` membership; migration retained existing workspace and project records.
- Browser verified sign-up → protected dashboard → reload → sign-out → sign-in. On Team members, invitation creation and revocation succeeded; the invite landing page rejected a signed-in account with a different email. Matched-email acceptance and role changes/removals still need end-to-end browser coverage.

## Exact next task
Phase 2 — make Projects a complete core workflow: add a project detail route backed by the active workspace, keep project mutations role-scoped, and replace static operational claims with explicit connected/unavailable states. Do not invent deployment, monitoring, or repository data; start a provider connection only after its access is configured.
