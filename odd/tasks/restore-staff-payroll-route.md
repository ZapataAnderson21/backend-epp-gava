# Restore STAFF Payroll Backend Route

## Objective

Restore the backend contract required by the existing monthly STAFF payroll frontend so `GET /staff-payroll/periods` is registered and functional again.

## Problem and why

- The frontend requests `/staff-payroll/periods?page=1&pageSize=10`, but the current backend checkout does not contain or register `StaffPayrollModule`.
- The complete STAFF implementation exists in the locally available `origin/main` history, while this checkout has diverged and is 36 commits behind that reference.
- Integrating the whole remote branch would mix unrelated work, so this repair ports only the STAFF module and its direct schema, permission, and application-registration dependencies.

## Constraints

- Work directly on the existing local `main`; do not create branches, worktrees, or clones.
- Do not fetch, pull, push, deploy, apply migrations, or modify production.
- Preserve all existing uncommitted generated Prisma changes and unrelated backend work.
- Keep weekly payroll behavior unchanged.

## Route

- Direct execution under the exact-model-unavailable path because the configured `odd-worker` model `gpt-6.1-luna` is unavailable.

## Tasks

- [x] **SPR-01 — Add a failing route contract**
  - Assert the controller, AppModule registration, permissions, and Prisma STAFF models required by the frontend route.
  - Check: observe RED before restoration.
  - Evidence: `npm run test:staff-payroll-route` failed because `src/staff-payroll/staff-payroll.controller.ts` does not exist in the current checkout.

- [x] **SPR-02 — Restore the bounded STAFF backend module**
  - Port the existing STAFF controller, service, DTOs, calculations, Excel export, focused tests, migrations, schema relations, module registration, and permission policy from the locally available integrated reference.
  - Preserve unrelated current-checkout code and generated Prisma edits.
  - Evidence: restored the existing integrated STAFF module, two versioned migrations, schema relations, AppModule registration, WorkerType alignment, and permission policy without merging unrelated branch history.
  - Commit: `b9579e6` (`fix(staff-payroll): restore backend route module`).

- [x] **SPR-03 — Verify and close**
  - Run the route contract, focused STAFF Jest suites, Prisma validation/generation, Nest build, focused lint, and diff/status audit.
  - Do not apply the migration to any database.
  - Checks: route contract 1/1 passed; six focused Jest suites passed with 55/55 tests; Prisma validation and generation passed; focused STAFF ESLint passed; Nest build passed; authored diff check passed excluding the pre-existing generated Prisma whitespace findings.
  - Generated files: left uncommitted because they were already modified before this repair; regeneration preserved those changes and added the current schema output.

## Acceptance criteria

- Nest registers `GET /staff-payroll/periods` through `StaffPayrollController`.
- The route remains protected by `staffPayroll.view` and `finance.view`.
- Prisma exposes the STAFF models required by the service.
- Focused tests and production build pass without overwriting unrelated work.

## Progress

- Current task: complete.
- Next step: restart the local backend process so Nest loads the restored module; apply migrations only through the authorized deployment process.
