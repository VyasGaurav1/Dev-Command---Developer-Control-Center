# Blockers

No external credential is needed for the current source audit. The following dependencies prevent claiming corresponding connected features complete:

- An attached GitHub App connector is configured, but end-user authorization and repository listing have not yet been exercised with a real GitHub account. The initial app permission is metadata read only; code/issue/PR/Actions permissions and webhook event handling remain separate follow-up work. A synthetic QA account was created and retained for browser verification; no GitHub account was authorized.
- No Openship instance endpoint/account is configured. Public route references are not proof of a compatible deployed API; connection/discovery needs an authorized instance and source/API verification.
- Vercel/Netlify/Railway/Render/cloud provider credentials are not configured; deployment actions must remain unavailable until provider-specific permission is granted.
- No always-on worker, isolated build executor, monitoring service, queue, or Linux agent deployment target is present in this Next.js app. Real recurring monitoring and builds need a separately deployed execution plane.
- SMTP/email delivery is not configured for recovery, email verification, or invitations. Workspace invitations currently create private copyable links; no email is sent. Do not claim delivery works until a provider is configured and tested.
- Matched-email invitation acceptance and role-change/removal behavior need additional authenticated browser coverage; unit tests cover the role matrix.
- Project create/edit/archive/restore, authenticated detail rendering, and cross-workspace project denial still need authenticated browser coverage. The current browser session uses a synthetic QA account; no representative end-user account was available.
- Browser tests used a disposable QA account on the connected Neon database; a representative end-user account was not available for matched-email invitation acceptance.
- Changes are being developed on the feature branch `v0/phase-2-project-details`; keep them off the default branch.

These blockers do not prevent local architecture and integration adapters/tests from being developed. The connected database received only the additive `workspace_invitations` table and its lookup index; no records were deleted and no provider/deployment resources were changed.
