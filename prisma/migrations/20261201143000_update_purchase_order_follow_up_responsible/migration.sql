ALTER TABLE "PurchaseOrder"
ALTER COLUMN "logisticsManager" SET DEFAULT 'Angi Gonzales Cotrina';

UPDATE "PurchaseOrder"
SET "logisticsManager" = 'Angi Gonzales Cotrina'
WHERE "logisticsManager" = 'Morayma Lloja Fernandez';
