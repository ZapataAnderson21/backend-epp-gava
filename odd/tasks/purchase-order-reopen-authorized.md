# Reopen authorized purchase orders

## Objective

Permit the backend transition from authorized to pending while retaining delivered and cancelled as final states.

## Scope and constraints

- Work directly on the existing `main` checkout; do not push or deploy.
- Preserve the current transition validator and transactional update path.
- Do not relax delivered or cancelled terminal-state rules.
- Delivery strategy: `exception-ok` because the user requires direct work on `main`.

## Tasks

- [x] **PO-REOPEN-BE-01 — Permit Authorized → Pending**
  - Update the transition matrix and its focused tests.
  - Checks: focused Jest suite and backend build.

- [x] **PO-REOPEN-BE-02 — Validate and close**
  - Confirm a clean backend working tree after the scoped commit.
  - Record the work-unit commit.

## Progress and evidence

- Route: direct root execution because session policy forbids spawning agents unless explicitly requested.
- Current branch: `main`.
- RED observed: the focused transition test failed with `BadRequestException` for Authorized → Pending.
- GREEN observed: transition and purchase-order service suites passed 13/13.
- Build: `npm run build` passed.
- Reopening an order now triggers the existing pending-authorization notification flow.
- Delivered and cancelled remain terminal.
- Work-unit commit: `feat(purchases): allow authorized orders to return pending`.
