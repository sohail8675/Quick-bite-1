import type {
  BusRoute,
  BusServiceType,
  Order,
  OrderStatus as CoreOrderStatus,
} from '../types';
import { getOrderService } from '../data/services';
import type {
  BusCategory,
  OpsJourney,
  OpsOrder,
  OpsStop,
  OrderStatus as OpsOrderStatus,
} from '../components/ops/opsTypes';
import type {
  AdminOrder,
  BusServiceType as AdminBusServiceType,
} from '../components/admin/adminTypes';

const SERVICE_TO_BUS_CATEGORY: Record<BusServiceType, BusCategory> = {
  LOCAL: 'Local Bus',
  COLLEGE: 'College Bus',
  RTC: 'RTC Bus',
  COMPANY: 'Company Bus',
};

const SERVICE_TO_ADMIN_BUS_TYPE: Record<BusServiceType, AdminBusServiceType> = {
  LOCAL: 'Local Bus',
  COLLEGE: 'College Bus',
  RTC: 'RTC Bus',
  COMPANY: 'Company Bus',
};

/** The customer/kitchen workflow is the canonical, coarse status model. */
export const coreStatusToOpsStatus = (status: CoreOrderStatus): OpsOrderStatus => {
  switch (status) {
    case 'placed': return 'PLACED';
    case 'confirmed': return 'ACCEPTED';
    case 'cooking': return 'PREPARING';
    case 'out_for_delivery': return 'OUT_FOR_DELIVERY';
    case 'delivered': return 'DELIVERED';
    case 'cancelled': return 'CANCELLED';
  }
};

/**
 * Operations has extra pickup/assignment stages. They remain detailed locally,
 * while the customer and kitchen share the corresponding coarse status.
 */
export const opsStatusToCoreStatus = (status: OpsOrderStatus): CoreOrderStatus => {
  switch (status) {
    case 'PLACED': return 'placed';
    case 'ACCEPTED': return 'confirmed';
    case 'PREPARING':
    case 'READY':
    case 'QB_ASSIGNED':
    case 'COLLECTED':
    case 'BUS_APPROACHING': return 'cooking';
    case 'OUT_FOR_DELIVERY': return 'out_for_delivery';
    case 'DELIVERED': return 'delivered';
    case 'MISSED':
    case 'REJECTED':
    case 'CANCELLED': return 'cancelled';
  }
};

export const coreStatusToAdminStatus = (status: CoreOrderStatus): AdminOrder['status'] => {
  switch (status) {
    case 'placed': return 'Placed';
    case 'confirmed': return 'Confirmed';
    case 'cooking': return 'Preparing';
    case 'out_for_delivery': return 'Out for Delivery';
    case 'delivered': return 'Delivered';
    case 'cancelled': return 'Cancelled';
  }
};

export const adminStatusToCoreStatus = (status: AdminOrder['status']): CoreOrderStatus => {
  switch (status) {
    case 'Placed': return 'placed';
    case 'Confirmed': return 'confirmed';
    case 'Preparing': return 'cooking';
    case 'Out for Delivery': return 'out_for_delivery';
    case 'Delivered': return 'delivered';
    case 'Cancelled':
    case 'Missed': return 'cancelled';
  }
};

const toIsoDate = (value: string): string => {
  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};

const isDemoPayment = (order: Order): boolean =>
  Boolean(order.isDemo) || Boolean(order.paymentMethod?.toLowerCase().includes('demo')) || Boolean(order.paymentMethod?.toLowerCase().includes('no charge'));

const paymentMethod = (order: Order): OpsOrder['paymentMethod'] | AdminOrder['paymentMethod'] => {
  if (isDemoPayment(order)) return 'Demo';
  const method = order.paymentMethod?.toLowerCase() || '';
  if (method.includes('card')) return 'Card';
  if (method.includes('wallet')) return 'Wallet' as AdminOrder['paymentMethod'];
  if (method.includes('cash')) return 'Cash';
  return 'UPI';
};

const paymentStatus = (order: Order): 'Paid' | 'Pending' => {
  if (order.status === 'cancelled') return 'Pending';
  return order.paymentStatus === 'PAID' || order.paymentStatus === 'VERIFIED' ? 'Paid' : 'Pending';
};

const latestAuditTime = (order: Order): string => {
  const latest = order.auditTrail?.[order.auditTrail.length - 1];
  return latest?.timestamp || toIsoDate(order.createdAt);
};

/** Convert a canonical order into the Operations console's richer order shape. */
export const orderToOpsOrder = (
  order: Order,
  routes: BusRoute[],
  journeys: OpsJourney[] = [],
  stops: OpsStop[] = [],
): OpsOrder => {
  const route = routes.find((item) => item.id === order.routeId);
  const service = getOrderService(order, routes);
  const category = SERVICE_TO_BUS_CATEGORY[service];
  const journey = journeys.find((item) => item.routeId === order.routeId && item.category === category)
    || journeys.find((item) => item.routeId === order.routeId)
    || journeys[0];
  const stop = stops.find((item) => item.id === order.stopId)
    || stops.find((item) => item.routeId === order.routeId && item.stopOrder === order.stopOrder)
    || journey?.stops.find((item) => item.stopOrder === order.stopOrder)
    || journey?.stops[0]
    || stops[0];
  const placedAt = toIsoDate(order.createdAt);
  const updatedAt = latestAuditTime(order);
  const status = coreStatusToOpsStatus(order.status);
  const method = paymentMethod(order);

  return {
    id: order.id,
    customerId: order.customerEmpId || order.customerId,
    customerName: order.customerName,
    restaurantId: order.restaurantId,
    restaurantName: order.restaurantName,
    busId: route?.id || journey?.busId || 'QB-BUS-LOCAL',
    busName: order.busNumber || route?.busNumber || journey?.busName || 'Local Bus',
    busRegistration: order.busNumber || route?.busNumber || journey?.registration || order.busNumber || 'QB-LOCAL',
    busCategory: category,
    routeId: order.routeId || route?.id || journey?.routeId || '',
    routeName: order.routeName || route?.name || journey?.routeName || 'Workplace route',
    journeyId: journey?.id || route?.id || 'QB-JOURNEY-LOCAL',
    stopId: order.stopId || stop?.id || 'QB-STOP-LOCAL',
    stopName: order.stopName || stop?.name || 'Workplace handover',
    boardingPoint: order.departurePoint || journey?.start || 'Workplace transport bay',
    eta: order.estimatedDeliveryTime || stop?.eta || '12:00',
    etaMinutes: order.estimatedMinutes || stop?.etaMinutes || 15,
    haltSeconds: stop?.haltSeconds || 60,
    items: order.items.map((item) => ({ name: item.name, qty: item.quantity, price: item.price })),
    amount: order.subtotal,
    paymentMethod: method as OpsOrder['paymentMethod'],
    paymentStatus: paymentStatus(order),
    status,
    handoverCode: order.handoverCode,
    assignedStaffId: null,
    manifestId: null,
    placedAt,
    updatedAt,
    statusHistory: [{
      status,
      at: updatedAt,
      actor: order.auditTrail?.[order.auditTrail.length - 1]?.actorName || 'Quick Bite demo',
      remark: order.deliveryLocationNote,
    }],
  };
};

/** Convert a canonical order into the Admin console's order shape. */
export const orderToAdminOrder = (order: Order, routes: BusRoute[]): AdminOrder => {
  const route = routes.find((item) => item.id === order.routeId);
  const service = getOrderService(order, routes);
  const status = coreStatusToAdminStatus(order.status);
  const method = paymentMethod(order);

  return {
    id: order.id,
    date: toIsoDate(order.createdAt),
    customerId: order.customerEmpId || order.customerId,
    customerName: order.customerName,
    restaurantId: order.restaurantId,
    restaurantName: order.restaurantName,
    busId: route?.id || order.routeId || 'QB-BUS-LOCAL',
    busName: order.busNumber || route?.busNumber || 'Local Bus',
    busType: SERVICE_TO_ADMIN_BUS_TYPE[service],
    routeId: order.routeId || route?.id || '',
    routeName: order.routeName || route?.name || 'Workplace route',
    stopId: order.stopId || 'QB-STOP-LOCAL',
    stopName: order.stopName || 'Workplace handover',
    amount: order.subtotal,
    deliveryFee: order.deliveryFee,
    commission: Math.round(order.subtotal * 0.12),
    paymentMethod: method as AdminOrder['paymentMethod'],
    paymentStatus: status === 'Cancelled' ? 'Refunded' : paymentStatus(order),
    status,
    items: order.items.map((item) => ({ name: item.name, qty: item.quantity, price: item.price })),
    remarks: order.deliveryLocationNote,
  };
};

/**
 * Keep an Operations stage when it maps to the same canonical status. This
 * prevents a customer/kitchen refresh from collapsing READY, assignment, or
 * pickup stages into a single generic status.
 */
export const mergeOpsOrderWithSharedOrder = (
  order: Order,
  previous: OpsOrder | undefined,
  routes: BusRoute[],
  journeys: OpsJourney[],
  stops: OpsStop[],
): OpsOrder => {
  const converted = orderToOpsOrder(order, routes, journeys, stops);
  if (!previous || opsStatusToCoreStatus(previous.status) !== order.status) return converted;
  return {
    ...converted,
    status: previous.status,
    statusHistory: previous.statusHistory,
    assignedStaffId: previous.assignedStaffId,
    manifestId: previous.manifestId,
    missedReason: previous.missedReason,
    responsibleEmployeeId: previous.responsibleEmployeeId,
    resolutionStatus: previous.resolutionStatus,
    resolutionNote: previous.resolutionNote,
    updatedAt: previous.updatedAt,
  };
};

export const mergeAdminOrderWithSharedOrder = (
  order: Order,
  previous: AdminOrder | undefined,
  routes: BusRoute[],
): AdminOrder => {
  const converted = orderToAdminOrder(order, routes);
  if (!previous || adminStatusToCoreStatus(previous.status) !== order.status) return converted;
  return { ...converted, status: previous.status, remarks: previous.remarks || converted.remarks };
};
