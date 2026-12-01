# Feature Checklist

Status key: **Complete and verified**, **Implemented but untested**, **Partially implemented**, **UI only**, **Missing**, **Broken**, **Blocked**. Statuses describe inspected source, not aspirations.

## Foundation and account security
- [x] Email/password sign-up and sign-in — **Complete and verified in local browser**; valid registration/login reach the protected dashboard, and invalid credentials remain generic.
- [x] Secure sessions and sign-out — **Complete and verified in local browser**; session survives reload and sign-out returns to the sign-in page.
- [ ] Password recovery and verified-email flow — **Missing**.
- [ ] GitHub sign-in — **Missing**; no provider configured.
- [ ] Server-side authorization for project actions — **Implemented but untested**; project reads and mutations require an authenticated workspace membership and scope to the validated active workspace; role gates protect mutations.
- [ ] Personal and team workspaces, workspace switching — **Implemented but untested**; personal workspace bootstrapping, team creation, membership-validated switching, and HttpOnly active-workspace selection are implemented.
- [ ] Workspace membership, invitations, role permissions, tenant isolation — **Partially implemented**; members can be listed, roles managed with owner/admin limits, members removed, and expiring single-use links created/revoked/accepted with server-side workspace scoping. Create/revoke and wrong-email rejection were browser-tested; matched-email acceptance and role mutations need end-to-end coverage. Email delivery is not configured; links are copied manually.
- [ ] Custom roles, audit trail, session/credential revocation — **Missing**.
- [ ] Credential encryption/redaction — **Missing**; provider tokens are not stored by the app, and Vercel Connect manages GitHub authorization server-side.

## Projects and developer workflow
- [ ] Create/list/edit/archive/restore projects — **Implemented; authenticated browser CRUD remains untested**; persisted through Drizzle/Neon and scoped by a server-validated workspace membership. Mutations require owner/admin/developer roles in both server actions and the UI.
- [ ] Project search and active/archived filters — **Implemented but untested**; client filtering over server-provided project records.
- [ ] GitHub repository metadata — **Native install flow implemented; blocked pending DevCommand-owned GitHub App credentials and a configured callback**; the app opens GitHub’s install chooser, binds one-time state to the signed-in DevCommand user, verifies the selected installation against that GitHub user, and uses short-lived server-side installation tokens. Only selected installation repositories are listed; no tokens are persisted. Repository linking, code contents, branches, commits, PRs, issues, releases, and Actions remain unavailable.
- [ ] Project detail, environments, tags, notes, linked services — **Partially implemented**; workspace-scoped project detail is available, while environments/tags/notes/linked services remain unavailable pending backend support.
- [ ] Global search/command palette — **Partially implemented**; section navigation only, not cross-project search.
- [ ] Tasks, activity timeline, documentation, cross-project analytics — **UI only**.

## Deployment, servers, networking, and data
- [ ] Openship connector and provider adapters — **Missing**.
- [ ] Deployment execution, state machine, history/logs/rollback/cancel — **Unavailable**; dashboard labels provider data unavailable and no execution provider is configured.
- [ ] Server registration/agent/metrics/PM2/Docker monitoring — **Unavailable**; no agent or worker is configured.
- [ ] Domains, DNS, SSL, expiry, reverse proxy — **UI only**.
- [ ] HTTP/TCP monitoring, real scheduled checks, history — **UI only**; no background monitoring job.
- [ ] Logs, incidents, notifications, status pages — **UI only**.
- [ ] Database registration/provisioning/backups/restore — **UI only**.
- [ ] API/AI providers, reported usage and cost tracking — **UI only**; no provider APIs or instrumentation.
- [ ] Budgets, infrastructure costs, subscription renewals — **UI only**.

## Production readiness
- [x] Strict type checking at production build — **Complete and verified**; removed `ignoreBuildErrors` and production build passed.
- [x] Project lint command — **Complete and verified**; installed/configured ESLint; lint passes with four non-blocking unused-variable warnings.
- [ ] Baseline HTTP security headers — **Implemented but untested** in `next.config.mjs`.
- [ ] Isolated deployment/monitoring workers and queues — **Missing**.
- [ ] Webhook signatures, rate limiting, SSRF controls, safe build isolation — **Missing**.
- [ ] Automated critical-flow tests and production deployment configuration — **Missing**.
- [ ] Openship API/source and licensing review — **Partially implemented**; deployment route surface has been identified from public references; deeper API/source/license verification remains.
