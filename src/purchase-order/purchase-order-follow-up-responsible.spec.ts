import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('Purchase Order follow-up responsible', () => {
  const read = (relativePath: string) =>
    readFileSync(resolve(relativePath), 'utf8');

  it('uses Angi Gonzales Cotrina in the PDF signature block', () => {
    const pdf = read('src/pdf/pdf.service.ts');

    expect(pdf).toMatch(
      /Seguimiento y Control[\s\S]*Angi Gonzales Cotrina/,
    );
    expect(pdf.match(/Angi Gonzales Cotrina/g)).toHaveLength(2);
    expect(pdf).not.toContain('Morayma Lloja Fernandez');
  });

  it('uses the new responsible as the persistence default', () => {
    const schema = read('prisma/schema.prisma');

    expect(schema).toMatch(
      /logisticsManager\s+String\?\s+@default\("Angi Gonzales Cotrina"\)/,
    );
  });

  it('migrates only rows that still contain the previous exact name', () => {
    const migration = read(
      'prisma/migrations/20261201143000_update_purchase_order_follow_up_responsible/migration.sql',
    );

    expect(migration).toContain("SET DEFAULT 'Angi Gonzales Cotrina'");
    expect(migration).toContain(
      "WHERE \"logisticsManager\" = 'Morayma Lloja Fernandez'",
    );
  });
});
