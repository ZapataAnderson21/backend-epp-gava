import { BadRequestException } from '@nestjs/common';
import { PurchaseOrderStatus } from './enum';

type PurchaseOrderStatusValue = `${PurchaseOrderStatus}`;

const ALLOWED_TRANSITIONS: Record<
  PurchaseOrderStatusValue,
  readonly PurchaseOrderStatusValue[]
> = {
  [PurchaseOrderStatus.Pending]: [
    PurchaseOrderStatus.Authorized,
    PurchaseOrderStatus.Cancelled,
  ],
  [PurchaseOrderStatus.Authorized]: [
    PurchaseOrderStatus.Pending,
    PurchaseOrderStatus.Delivered,
    PurchaseOrderStatus.Cancelled,
  ],
  [PurchaseOrderStatus.Delivered]: [],
  [PurchaseOrderStatus.Cancelled]: [],
};

export function assertPurchaseOrderStatusTransition(
  current: PurchaseOrderStatusValue,
  next: PurchaseOrderStatusValue,
) {
  if (current === next) return;
  if (ALLOWED_TRANSITIONS[current]?.includes(next)) return;

  throw new BadRequestException(
    `No se puede cambiar una orden de compra de ${current} a ${next}.`,
  );
}
