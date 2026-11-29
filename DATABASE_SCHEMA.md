# Database Schema Notes

## Current application schema
The live `public` schema contains Better Auth `user`, `session`, `account`, `verification`, plus DevCommand `workspaces`, `workspace_members`, `workspace_invitations`, and `projects` tables. Projects are assigned to workspaces and every project action resolves workspace access from the authenticated session. Membership roles are `owner`, `admin`, `developer`, and `viewer`.

`workspace_invitations` stores `id`, `workspace_id`, `invited_email`, `invited_role`, `token_hash`, `invited_by`, `expires_at`, `accepted_at`, and `created_at`. Raw invite tokens are generated at 256 bits, returned once to the authorized inviter for copy-link sharing, and never stored in the database. Links expire after seven days and become single-use when accepted; invitation acceptance requires a signed-in account with the invited email.

The connected Neon environment also exposes a separate `neon_auth` schema with auth/organization tables. The app currently imports `public` schema mappings and uses its own public Better Auth tables; do not mix or assume those schemas are interchangeable.

## Target schema domains
Workspaces, memberships and invitations; projects, repositories and environments; integrations and encrypted credential references; deployments and state transitions; servers/agents/metrics; monitors/results; domains/certificates; incidents/events; provider usage/cost; notifications/tasks; immutable audit history.

## Migration rules
- Refresh live Neon schema before querying or altering existing tables.
- Apply additive migration with a backfill plan before changing application queries.
- Preserve every existing project and establish a valid owner/workspace before enforcing non-null workspace ownership.
- Use constraints/indexes and user/workspace scoping; never rely on the UI for tenant isolation.
- No destructive DDL, account deletion or production restore in development.
- Update Drizzle schema and this document after each applied migration; test rollback or forward-recovery strategy.
