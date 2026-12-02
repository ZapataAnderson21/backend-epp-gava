# Project detail loading states — backend support

## Objective

Extend the existing project-scoped purchase-order pagination contract with the supplier and type filters required by the project detail interface.

## Constraints

- Work directly on local \`main\`.
- Do not push or deploy.
- Preserve existing endpoints and validation behavior.
- Keep every query constrained by the route \`projectId\`.

## Tasks

- [x] **PDL-B01 — Extend project purchase-order filters**
  - Add optional validated supplier and purchase-order-type query fields.
  - Apply both fields to the existing project-scoped paginated query.
  - Evidence: `ListPurchaseOrdersQueryDto` validates optional supplier, type, and currency fields; `findPaginatedByProject` combines them with search/status while retaining the route `projectId`.

- [x] **PDL-B02 — Validate backend support**
  - Add focused service coverage and run affected checks.
  - Evidence: focused Jest suite 4/4, targeted ESLint clean, Nest/Prisma production build successful, and `git diff --check` clean.

## Progress

- The endpoint \`GET /purchase-order/project/:projectId/paginated\` already supports pagination, search, and status.
- The focused service contract was observed failing before implementation and now verifies the combined project, supplier, type, currency, and status predicate.
- RDD: disabled/unmanaged for this work.
- Work-unit commit: `ad0a972` (`feat(purchases): extend project order filters`).
- Next step: no backend work remains; no push or deployment was performed.
