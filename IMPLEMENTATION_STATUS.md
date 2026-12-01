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
- Replaced Vercel Connect consent with a DevCommand-owned GitHub App installation link, using GitHub’s native all-repositories or selected-repositories chooser.
- Added short-lived, one-time OAuth state bound to the authenticated DevCommand user; the callback consumes state atomically, exchanges the GitHub authorization code server-side, verifies the installation is visible to that GitHub user, then persists only the user/install/account association.
- Repository reads mint short-lived installation tokens server-side and query only repositories available to the selected installation. Tokens and repository payloads are not persisted. All installation reads/deletes are scoped by the authenticated DevCommand user; the same GitHub installation may be independently linked to multiple DevCommand users.
- Added additive Neon tables for installations and hashed OAuth state, plus validation tests for state entropy/format, one-way state hashing, and installation identifier bounds. The Vercel Connect authorization dependency was removed.
- The native UI and callback are implemented, but live consent, selected-repository visibility, cross-user isolation, and revoked-install behavior are blocked until a DevCommand-owned GitHub App is registered and its credentials/callback are configured. Repository linking, code contents, branches, commits, PRs, issues, releases, Actions, and webhooks remain unavailable.

## Current checkpoint verification — 2026-11-30
- `pnpm install --frozen-lockfile` — passed; manifest and lockfile are consistent.
- `pnpm exec tsc --noEmit` — passed; `pnpm test` — passed, 7 tests across 2 files.
- `pnpm run lint` — passed with 4 pre-existing unused-variable warnings and no errors.
- `pnpm build` — passed with the project environment loaded; strict type checking is active.
- `git diff --check` — passed.
- Browser (desktop, 966×648, dark): synthetic signed-in QA account opened the Repositories section and saw the expected user-scoped connect CTA; anonymous `GET /api/github/repositories` returned 401. No GitHub authorization was started, so provider reads and granted-permission behavior remain unverified.

## Native GitHub App implementation — 2026-12-01
- Added user-scoped installation records and hashed, expiring OAuth state tables through additive Neon migrations. The installation uniqueness rule is composite by user and installation so separate DevCommand accounts do not share provider data.
- The callback requires the same authenticated DevCommand user that initiated installation, consumes state once, exchanges the GitHub code server-side, and verifies the installation is visible to that GitHub user before recording it.
- The Repositories panel now explains GitHub’s native all-or-selected repository chooser and reports when the DevCommand-owned app is not configured. No credentials or tokens are written to client code or the database.

## Current verification — 2026-12-01
- `pnpm install --frozen-lockfile` — passed after removing the unused Vercel Connect dependency.
- `pnpm exec tsc --noEmit` — passed; `pnpm test` — passed, 10 tests across 3 files, including GitHub state/hash and installation-ID validation.
- `pnpm run lint` — passed with 4 pre-existing unused-variable warnings and no errors.
- `pnpm build` with the project environment loaded — passed; the same 4 pre-existing lint warnings remain.
- Browser confirmed anonymous `GET /api/github/repositories` returns 401 and an unauthenticated callback with a valid-shaped unknown state returns to `/sign-in`. A full chooser/panel interaction and selected-repository read remain unverified because the DevCommand GitHub App credentials are not configured and no signed-in browser session was available.
- The new Neon tables and composite user/install index were verified on temporary migration branches before being applied to the connected database.

## Exact next task
Register the DevCommand-owned GitHub App with repository metadata read-only permission, enable user authorization during installation, configure `/api/github/callback`, and supply the app credentials securely. Then verify native consent, selected-repository listing, user isolation, and revoked-install cleanup with an authorized account; afterward add workspace-scoped project/repository linking. Continue Phase 2 authenticated project CRUD/detail/cross-workspace browser checks as a separate outstanding verification item.
