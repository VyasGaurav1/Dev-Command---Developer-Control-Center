# Test Matrix

Status reflects checks actually run for the current checkpoint.

| Area | Expected verification | Status |
|---|---|---|
| Email sign-up/sign-in | Browser form, persisted session, reload, sign-out, protected URL redirect | Passed in local browser with a disposable account; invalid credentials return the expected generic error |
| Project CRUD | Authenticated create/list/edit/archive/restore; cross-user IDs rejected | Not run in this checkpoint |
| Workspace tenancy | Membership-validated context, role matrix, invitation lifecycle, cross-workspace denial | Role matrix tests passed (7); browser verified invitation creation, revocation, and wrong-email rejection; matched-email acceptance and cross-workspace denial still need browser coverage |
| GitHub | OAuth/App callback, scoped API reads, webhook signatures/replay rejection | Not implemented |
| Openship | Auth/connectivity, capability discovery, import and provider-confirmed deployment state | Not implemented |
| Deployments | State machine and mocked adapter contract tests; live provider only when configured | Not implemented |
| Monitoring | Worker scheduling, SSRF/redirect/private-IP rejection, history and incident deduplication | Not implemented |
| Agent | Token scope, signature/replay checks, metric validation, safe upgrades | Not implemented |
| Security | Input bounds, authorization per mutation, secret redaction, headers and rate limits | Partial source audit only |
| Build/typecheck/lint | `pnpm run build`, `pnpm run lint`, TypeScript diagnostics | Production build and typecheck passed; lint has four pre-existing warnings |
| Frozen dependency install | `pnpm install --frozen-lockfile` | Passed |
| Patch hygiene | `git diff --check` | Passed |
| Browser UI | Sign-in + projects responsive interactions and navigation accessibility | `/dashboard` correctly redirects to `/sign-in`; no authenticated browser session was available to exercise the workspace selector |

No functionality is marked verified until the corresponding test is executed and passes.
