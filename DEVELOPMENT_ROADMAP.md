# Development Roadmap

Roadmap is sequenced by dependency; each milestone updates the status/checklist/test docs and records external blockers. No phase is considered done based on UI alone.

1. **Phase 0 — Audit and foundation (complete):** audited existing routes/data/security, captured actual statuses, ensured build checks cannot be suppressed, and documented source/license review and resumable state.
2. **Phase 1 — Authentication and security (in progress):** retain Better Auth; workspace ownership, personal/team switching, role checks, project isolation, and migration-safe user-data ownership are implemented. Secure copy-link invitations, single-use hashed tokens, expiry, acceptance, revocation, and member administration are implemented. Next add verified-email/account recovery when delivery is configured, then audit/rate-limit sensitive auth operations.
3. **Phase 2 — Existing functionality (in progress):** retain workspace-scoped project CRUD, add project detail reads, and clearly mark unsupported provider-backed data/actions unavailable. Complete authenticated CRUD/detail and cross-workspace browser checks before moving on.
4. **Phase 3 — GitHub/project management (in progress):** native DevCommand-owned GitHub App installation with per-user state, verified installation ownership, and metadata-only repository listing is implemented. Configure app credentials/callback and verify with an authorized account; then add workspace-scoped project/repository linking, issues/PRs/Actions/releases, webhook verification and event audit.
5. **Phase 4 — Infrastructure:** provider-neutral server registration, scoped Linux agent, Docker/PM2 telemetry, infrastructure adapters and isolated always-on components.
6. **Phase 5 — Openship/deployments:** inspect upstream source/API/license; isolate Openship adapter; implement authenticated connection/discovery, then state-machine-driven deploy workflows only against configured providers.
7. **Phase 6 — Networking/data:** domains, DNS/SSL read checks, authorized DB connections and backup workflows; guard all destructive actions.
8. **Phase 7 — Observability:** isolated SSRF-safe background monitors, genuine metrics/logs, incident lifecycle, notification rules, cooldowns, and status pages.
9. **Phase 8 — Developer intelligence:** API provider inventory, actual/provider-reported usage vs explicit estimates, budgets, activity, tasks, global search, analytics.
10. **Phase 9 — Production readiness:** integration/e2e/accessibility/security testing, worker/container deployment definitions, retention/backups, dependency and licensing notices, operations documentation.

At each step: inspect callers and schemas, make a small safe implementation, verify authorization and behavior, then update the exact next task in `IMPLEMENTATION_STATUS.md`. External credentials and always-on execution requirements are blockers to real connected operation, not justification for fake data.
