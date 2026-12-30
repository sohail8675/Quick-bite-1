import type { OpsManifest, OpsOrder, OrderStatus } from './opsTypes';

/** The single order workflow used by every Operations module. */
export const ORDER_FLOW: OrderStatus[] = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'QB_ASSIGNED',
  'COLLECTED',
  'BUS_APPROACHING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export const TERMINAL_STATUSES: OrderStatus[] = ['DELIVERED', 'MISSED', 'REJECTED', 'CANCELLED'];
export const HAND_OVER_STATUSES: OrderStatus[] = ['BUS_APPROACHING', 'OUT_FOR_DELIVERY'];
export const MANIFEST_ELIGIBLE_STATUSES: OrderStatus[] = [
  'READY',
  'QB_ASSIGNED',
  'COLLECTED',
  'BUS_APPROACHING',
  'OUT_FOR_DELIVERY',
];

export const isTerminalOrder = (status: OrderStatus): boolean => TERMINAL_STATUSES.includes(status);
export const isActiveOrder = (status: OrderStatus): boolean => !isTerminalOrder(status);
export const isManifestEligible = (status: OrderStatus): boolean => MANIFEST_ELIGIBLE_STATUSES.includes(status);
export const isHandoverReady = (status: OrderStatus): boolean => HAND_OVER_STATUSES.includes(status);

/**
 * Ordinary status changes advance one workflow step. Delivery is deliberately
 * handled by confirmDelivery so it always represents a confirmed handover.
 */
export function canTransitionOrder(from: OrderStatus, to: OrderStatus, assignedStaffId?: string | null): boolean {
  if (from === to || isTerminalOrder(from)) return false;
  if (to === 'DELIVERED' || to === 'MISSED' || to === 'REJECTED' || to === 'CANCELLED') return false;
  if (to === 'QB_ASSIGNED' && !assignedStaffId) return false;
  const fromIndex = ORDER_FLOW.indexOf(from);
  const toIndex = ORDER_FLOW.indexOf(to);
  return fromIndex >= 0 && toIndex === fromIndex + 1;
}

export function canConfirmDelivery(order: OpsOrder): boolean {
  return Boolean(order.assignedStaffId) && isHandoverReady(order.status);
}

export function canMarkMissed(order: OpsOrder): boolean {
  return order.status !== 'DELIVERED' && order.status !== 'MISSED' && order.status !== 'REJECTED' && order.status !== 'CANCELLED';
}

export interface ManifestReadiness {
  total: number;
  verified: number;
  ready: number;
  blocked: number;
  canConfirm: boolean;
  reasons: string[];
}

/** A batch can only be completed after every package is verified and ready at the stop. */
export function getManifestReadiness(manifest: OpsManifest, orders: OpsOrder[]): ManifestReadiness {
  const batchOrders = orders.filter((o) => manifest.orderIds.includes(o.id));
  const missing = manifest.orderIds.length - batchOrders.length;
  const verified = batchOrders.filter((o) => o.status === 'DELIVERED' || manifest.verifiedOrderIds.includes(o.id)).length;
  // Individually delivered packages are already complete and must not block the rest of the batch.
  const ready = batchOrders.filter((o) => o.status === 'DELIVERED' || (isHandoverReady(o.status) && Boolean(o.assignedStaffId))).length;
  const blocked = missing + batchOrders.filter((o) => o.status === 'MISSED' || (o.status !== 'DELIVERED' && (!manifest.verifiedOrderIds.includes(o.id) || !isHandoverReady(o.status) || !o.assignedStaffId))).length;
  const reasons: string[] = [];
  if (missing > 0) reasons.push(`${missing} manifest order reference(s) could not be found.`);
  if (batchOrders.some((o) => o.status === 'MISSED')) reasons.push('Remove or resolve missed orders before completing this batch.');
  if (verified < batchOrders.length) reasons.push(`Verify ${batchOrders.length - verified} remaining package(s).`);
  if (ready < batchOrders.length) reasons.push(`${batchOrders.length - ready} order(s) still need assignment and stop handover steps.`);
  return {
    total: batchOrders.length,
    verified,
    ready,
    blocked,
    canConfirm: batchOrders.length > 0 && blocked === 0 && !manifest.handoverConfirmed,
    reasons,
  };
}
