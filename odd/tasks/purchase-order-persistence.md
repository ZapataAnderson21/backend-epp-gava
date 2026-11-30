# Purchase Order Persistence

## Objective

Keep purchase-order documents and authorization behavior consistent with the values stored for the order.

## Problem and why

- Re-downloaded purchase-order PDFs show the download date instead of the order registration date.
- The persisted `PurchaseOrder.createdAt` timestamp already represents registration and must be the PDF date source.

## Scope

- Backend purchase-order PDF generation and its focused regression test.
- No schema or migration changes.

## Constraints

- Preserve existing purchase-order data and PDF layout.
- Do not change frontend behavior in this repository.
- Work locally only; no push, PR, merge, deployment, or remote operations.

## Delivery

- Strategy: `ask-on-risk`.
- Forecast: fewer than 100 authored changed lines, generated files excluded.
- Route: direct inline because the configured `odd-worker` model `gpt-6.1-luna` is unavailable in this runtime; all normal scope and verification requirements remain active.

## Tasks

- [x] **PO-BE-1 — Render the persisted registration date in the OC PDF**
  - Acceptance: the PDF header date comes from `PurchaseOrder.createdAt`, not the download clock.
  - Checks: focused Jest regression test; backend build.
  - Evidence: observed RED for the missing formatter export; focused Jest GREEN with 8 passing tests; `npm run build` exited 0; CodeGraph readback confirms `generatePurchaseOrderPdf` formats `purchaseOrder.createdAt`.
  - RDD: disabled globally; delivery is unmanaged under ordinary repository policy.

## Progress

- Current task: complete.
- Running authored line count: approximately 80, including this tracker.
- Work-unit commit: `60c399f` (`fix(purchase-orders): preserve registration date in pdf`).
- Next step: none.
