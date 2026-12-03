# Global table and pagination standardization

## Objective

Standardize paginated collection contracts and migrate priority administrative endpoints to stable Prisma pagination, backend search/filter/sort, and validated limits.

## Scope and constraints

- Work directly on the existing `main` checkout; do not push or deploy.
- Preserve permissions, project/user scope, exports, calculations, and business rules.
- Do not change weekly payroll calculations or behavior.
- Reuse the existing `{ items, pagination }` contract because it already coordinates with current consumers; extend compatibility rather than introduce an incompatible envelope.
- Delivery strategy: `exception-ok` because the user explicitly requires direct work on `main` and forbids additional branches/worktrees.
- Forecast: more than 400 authored lines across coordinated frontend/backend work units.

## Tasks

- [x] **TBL-BE-01 — Shared pagination contract**
  - Centralize defaults and maximums; accept compatible `pageSize` and `limit` inputs.
  - Guarantee valid metadata for empty pages and stable ordering guidance.
  - Checks: DTO validation and pagination helper tests.
- [x] **TBL-BE-02 — Document expirations server pagination**
  - Replace in-memory filtering/slicing with Prisma `where`, `count`, `skip`, and `take`.
  - Preserve calculated expiry status semantics, archive filtering, permissions, and stable order.
  - Checks: combined search/filters, bounds, metadata, first/last/empty page.
- [x] **TBL-BE-03 — SSOMA talks and STAFF people verification**
  - Align defaults and aliases while preserving existing Prisma pagination and security filters.
  - Checks: combined filters, stable order, max page size.
- [x] **TBL-BE-04 — Collection endpoint audit**
  - Audit table/list/history endpoints for potentially unbounded queries or in-memory slicing.
  - Migrate only safe conventional lists in scope and document justified exceptions.
- [x] **TBL-BE-05 — Backend validation and closeout**
  - Run focused Jest suites, lint/build, record failures and final exceptions.

## Progress and evidence

- Route: direct root execution because session policy forbids spawning agents unless explicitly requested.
- Shared contract: Prisma `skip/take`, default page 1, default page size 10, maximum 100, compatible `pageSize`/`limit`, and existing `{ items, pagination }` metadata.
- Document expirations: search, archive, category, date, and calculated status filters execute before `count`/`findMany`; results use stable `expirationDate`, `title`, and id ordering. Legacy `total`, `limit`, and `offset` fields remain for compatibility.
- Existing SSOMA and STAFF endpoints already paginate in Prisma; SSOMA now inherits the shared defaults and maximum.
- Collection audit: remaining unpaginated service queries are configuration/detail/export or bounded analytical queries, not conventional page lists. Weekly payroll and document/export flows remain unchanged. The generic elements catalogue remains a future server-pagination candidate if its volume grows; changing its contract was intentionally excluded from this compatibility work unit.
- Verification: focused Jest suites passed 45/45; `npm run build` passed and regenerated the Prisma client without tracked changes; `git diff --check` passed.
- Work-unit commit: `feat(pagination): standardize collection paging contract`.
