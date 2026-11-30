# Administrative List Toolbars — Backend Support

## Objective

Provide only the missing server-side search or filter support required by the frontend administrative-list standardization, without breaking current endpoints or changing business rules.

## Scope

- Audit paginated endpoints consumed by the selected frontend lists.
- Add backward-compatible query parameters only where an affected server-paginated list lacks global search/filter coverage.
- Preserve permissions, response contracts, existing filters, and historical data.

## Constraints

- No automatic deployment or push to `main`.
- No schema migration unless a separately identified requirement makes one unavoidable; none is currently expected.
- Do not modify endpoints whose current query contract already satisfies the frontend need.

## Delivery

- Strategy: direct local `main`, explicitly selected by the user; no branching or chained-delivery proposals.
- Forecast: 0–500 authored changed lines depending on endpoint gaps found during the frontend audit.
- Route: direct inline because the configured `odd-worker` model `gpt-6.1-luna` is unavailable in this runtime.

## Tasks

- [x] **ALT-BE-01 — Verify paginated query coverage**
  - Map each affected frontend list to its backend query DTO and service filter.
  - Record endpoints that already support case-insensitive global search and combinable filters.
  - Existing coverage: clients, suppliers, users, workers, resources, quotations, requirements, purchase orders, petty cash, service sales, and expiring documents already apply their relevant searches and filters at the server query boundary.
  - Confirmed gap: the local project endpoint supports status/search/pagination but lacks the existing project-type schema/DTO/filter support already present on `origin/main`.
  - Evidence: CodeGraph mapping plus targeted source readback of each paginated service.

- [x] **ALT-BE-02 — Fill confirmed query gaps only**
  - Add focused DTO/service/controller support and tests for confirmed gaps.
  - Keep existing callers and response envelopes compatible.
  - Implemented the existing `ProjectType` contract (`works`, `services`, `consulting`) in the local schema, create DTO, paginated query DTO, and project service.
  - The paginated endpoint now combines `type`, `status`, case-insensitive `search`, ordering, and pagination without changing its response envelope.
  - Added the focused historical-data-safe migration and the upstream project-type contract suite.
  - Evidence: observed RED with the migration absent; GREEN with 13/13 focused tests passing.
  - Commit: `5f04df2` (`feat(projects): support project type filtering`).

- [x] **ALT-BE-03 — Verify backend support**
  - Run focused tests and build for only the endpoint areas changed.
  - Record unchanged endpoints and limitations.
  - Checks: `npm run prisma:validate` passed; `npm test -- --runInBand src/project/project-type.spec.ts` passed (13/13); `npm run build` passed; focused ESLint passed.
  - Unchanged endpoints: all other audited administrative list endpoints already satisfied their frontend search/filter requirements.
  - Limitation: the migration classifies pre-existing projects as `works` because no prior type data exists; no migration or production data was executed in this session.

## Progress

- Current task: backend support complete.
- Running authored line count: 253 lines after ALT-BE-02 (generated Prisma output excluded).
- Next step: integration remains a user-owned push/deployment decision.
