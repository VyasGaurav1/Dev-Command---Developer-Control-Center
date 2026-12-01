# Test Matrix

Status reflects checks actually run for the current checkpoint.

| Area | Expected verification | Status |
|---|---|---|
| Email sign-up/sign-in | Browser form, persisted session, reload, sign-out, protected URL redirect | Passed in local browser with a disposable account; invalid credentials return the expected generic error |
| Project CRUD | Authenticated create/list/edit/archive/restore; cross-workspace IDs rejected | Server role checks and UI role gating implemented; authenticated browser CRUD not run in this checkpoint |
| Workspace tenancy | Membership-validated context, role matrix, invitation lifecycle, cross-workspace denial | Role matrix tests passed (7); browser verified invitation creation, revocation, and wrong-email rejection; matched-email acceptance and cross-workspace denial still need browser coverage |
| GitHub | Native install chooser, one-time state tampering/replay, OAuth callback cancellation, user/installation isolation, selected-repository visibility, revoked installs, and token secrecy | Unit tests cover state format/hash and installation ID validation; callback and repo routes type-check. Live consent, selected repositories, cross-user isolation, revoked-install cleanup, and secret handling remain blocked until a DevCommand-owned GitHub App is configured |
| Openship | Auth/connectivity, capability discovery, import and provider-confirmed deployment state | Not implemented |
| Deployments | State machine and mocked adapter contract tests; live provider only when configured | Not implemented |
| Monitoring | Worker scheduling, SSRF/redirect/private-IP rejection, history and incident deduplication | Not implemented |
| Agent | Token scope, signature/replay checks, metric validation, safe upgrades | Not implemented |
| Security | Input bounds, authorization per mutation, secret redaction, headers and rate limits | Partial source audit only |
| Build/typecheck/lint | `pnpm run build`, `pnpm run lint`, TypeScript diagnostics | Production build and typecheck passed; lint has four pre-existing warnings |
| Frozen dependency install | `pnpm install --frozen-lockfile` | Passed |
| Patch hygiene | `git diff --check` | Passed |
| Project detail | Active-workspace record loads; wrong-workspace or unknown IDs return not found | Query is scoped to the validated active workspace; browser confirmed unauthenticated requests redirect to `/sign-in`; authenticated and cross-workspace cases not run |
| Browser UI | Sign-in, project list/detail interactions, responsive layout and navigation accessibility | Protected project detail redirects to `/sign-in`; no authenticated browser session was available to exercise project controls or capture the authenticated detail view |

No functionality is marked verified until the corresponding test is executed and passes.
