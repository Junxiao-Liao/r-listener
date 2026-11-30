# Coding Rules

- Elegant FP style.
    - Type system, domained types.
    - HOFs.
    - Make modules self-contained and orthogonal. Split into small pieces with one responsibility.
- Verify behavior through complete end-to-end tests. End-to-end specs use `.e2e.ts`. Do not write unit tests; CI enforces their absence.
- Zero comments in code. Names, types, tests, and module boundaries carry the meaning.

# General

- Git: always commit with details, never with agent attributions.
- Plans are temporary working artifacts. Keep them in `tmp/`, treat them as single-use, and never promote them into documentation.
- Do not maintain a `docs/` tree or parallel API/schema manuals. The typed backend contract, schema migrations, tests, and self-explanatory code are the canonical references.


# Verification

- Backend: `cd backend && npm run typecheck && npm run build`
- React web: `cd web && npm run typecheck && npm run lint && npm run build && npm run i18n:check`
- Complete e2e: `cd e2e && npm run typecheck && npm run e2e`
- Repository policy gates: `node scripts/check-no-comments.mjs && node scripts/check-no-unit-tests.mjs`

# Migration State

The repository is migrating from the legacy SvelteKit frontend in `frontend/` to a React + MUI + Zustand frontend in `web/`, while the Hono backend contract is redesigned as typed RPC. Keep legacy `frontend/` working until cutover, but do not expand it. Update this file at cutover to describe only the final stack.
