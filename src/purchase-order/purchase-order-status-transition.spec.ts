import { BadRequestException } from '@nestjs/common';
import { PurchaseOrderStatus } from './enum';
import { assertPurchaseOrderStatusTransition } from './purchase-order-status-transition';

describe('assertPurchaseOrderStatusTransition', () => {
  it.each([
    [PurchaseOrderStatus.Pending, PurchaseOrderStatus.Authorized],
    [PurchaseOrderStatus.Pending, PurchaseOrderStatus.Cancelled],
    [PurchaseOrderStatus.Authorized, PurchaseOrderStatus.Delivered],
    [PurchaseOrderStatus.Authorized, PurchaseOrderStatus.Cancelled],
  ])('permite %s -> %s', (current, next) => {
    expect(() =>
      assertPurchaseOrderStatusTransition(current, next),
    ).not.toThrow();
  });

  it.each([
    [PurchaseOrderStatus.Authorized, PurchaseOrderStatus.Pending],
    [PurchaseOrderStatus.Delivered, PurchaseOrderStatus.Pending],
    [PurchaseOrderStatus.Delivered, PurchaseOrderStatus.Cancelled],
    [PurchaseOrderStatus.Cancelled, PurchaseOrderStatus.Pending],
  ])('rechaza %s -> %s', (current, next) => {
    expect(() => assertPurchaseOrderStatusTransition(current, next)).toThrow(
      BadRequestException,
    );
  });

  it('permite enviar el mismo estado sin efectos laterales', () => {
    expect(() =>
      assertPurchaseOrderStatusTransition(
        PurchaseOrderStatus.Pending,
        PurchaseOrderStatus.Pending,
      ),
    ).not.toThrow();
  });
});
