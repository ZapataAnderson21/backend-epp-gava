const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");

test("monthly STAFF payroll route is registered with its direct dependencies", () => {
  const controller = read("src/staff-payroll/staff-payroll.controller.ts");
  const appModule = read("src/app.module.ts");
  const permissions = read("src/permissions/endpoint-policy.ts");
  const schema = read("prisma/schema.prisma");

  assert.match(controller, /@Controller\('staff-payroll'\)/);
  assert.match(controller, /@Get\('periods'\)/);
  assert.match(appModule, /StaffPayrollModule/);
  assert.match(permissions, /StaffPayrollController:\s*'staffPayroll'/);
  assert.match(permissions, /\['staffPayroll\.view'\]/);
  assert.match(permissions, /\['finance\.view'\]/);
  assert.match(schema, /model StaffPayroll\s*\{/);
  assert.match(schema, /model StaffPayrollEntry\s*\{/);
  assert.match(schema, /model StaffPayrollProfile\s*\{/);
});
