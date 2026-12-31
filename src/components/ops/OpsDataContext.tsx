import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { mergeOpsOrderWithSharedOrder, opsStatusToCoreStatus } from '../../utils/orderSync';
import { restaurantToOpsRestaurant, syncOpsTransport } from '../../utils/directorySync';
import { buildOpsDataset, formatTime, minutesFromTime } from './demoData';
import type {
  BusCategory, JourneyStatus, OpsDataset, OpsJourney, OpsManifest, OpsNotification, OpsOrder, OrderStatus, Priority,
} from './opsTypes';
import { ToastStack, type ToastItem } from './ui';
import {
  canConfirmDelivery, canMarkMissed, canTransitionOrder, getManifestReadiness,
  isActiveOrder, isManifestEligible,
} from './workflow';

const STORAGE_KEY = 'qb_ops_demo_dataset_v3';
const DEFAULT_ACTOR = { id: 'QB-OPS-00001', name: 'Operations Head' };

export interface OpsContextValue {
  data: OpsDataset;
  category: 'All' | BusCategory;
  setCategory: (c: 'All' | BusCategory) => void;
  notify: (message: string, type?: ToastItem['type']) => void;
  inCategory: <T,>(items: T[]) => T[];
  transitionOrder: (orderId: string, status: OrderStatus, remark?: string) => void;
  assignStaff: (orderId: string, staffId: string) => void;
  confirmDelivery: (orderId: string, note?: string) => void;
  markMissed: (orderId: string, reason: string, responsibleId: string, note?: string) => void;
  logResolution: (orderId: string, resolution: NonNullable<OpsOrder['resolutionStatus']>, note: string) => void;
  overrideRestaurantStop: (restaurantId: string, stopId: string) => void;
  updateJourneyStatus: (journeyId: string, status: JourneyStatus) => void;
  setJourneyDelay: (journeyId: string, minutes: number) => void;
  refreshJourneys: () => void;
  generateManifest: (journeyId: string, stopId: string) => OpsManifest | null;
  setManifestOpen: (manifestId: string, open: boolean) => void;
  verifyPackage: (orderId: string) => void;
  confirmManifestHandover: (manifestId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
}

const Ctx = createContext<OpsContextValue | null>(null);

function isDataset(value: unknown): value is OpsDataset {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<OpsDataset>;
  return ['orders', 'journeys', 'stops', 'restaurants', 'staff', 'manifests', 'notifications', 'audit']
    .every((key) => Array.isArray(candidate[key as keyof OpsDataset]));
}

function pushNotif(
  list: OpsNotification[], type: OpsNotification['type'], priority: Priority, title: string, message: string,
  orderId?: string, journeyId?: string,
): OpsNotification[] {
  // Do not create duplicate unread alerts for the same related record and type.
  if (list.some((n) => n.type === type && n.orderId === orderId && n.journeyId === journeyId && !n.read)) return list;
  return [{
    id: `N-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    type, priority, title, message, at: new Date().toISOString(), read: false, orderId, journeyId,
  }, ...list].slice(0, 40);
}

function createAuditEntry(list: OpsDataset['audit'], action: string, detail: string, actor: string) {
  return [{ id: `A-${Date.now()}-${Math.floor(Math.random() * 999)}`, at: new Date().toISOString(), actor, action, detail }, ...list].slice(0, 100);
}

/** Shift a simulated journey and every dependent ETA by the same number of minutes. */
function shiftJourneyDataset(prev: OpsDataset, journeyId: string, delta: number, delayMinutes: number, status?: JourneyStatus): OpsDataset {
  const journey = prev.journeys.find((j) => j.id === journeyId);
  if (!journey || delta === 0 && delayMinutes === journey.delayMinutes && !status) return prev;
  const refreshedAt = new Date().toISOString();
  const shiftedJourney: OpsJourney = {
    ...journey,
    delayMinutes,
    ...(status ? { status } : {}),
    expectedArrival: formatTime(minutesFromTime(journey.expectedArrival) + delta),
    stops: journey.stops.map((stop) => ({
      ...stop,
      eta: formatTime(minutesFromTime(stop.eta) + delta),
      etaMinutes: Math.max(0, stop.etaMinutes + delta),
    })),
    lastRefreshedAt: refreshedAt,
  };
  const shiftedStops = new Map(shiftedJourney.stops.map((stop) => [stop.id, stop]));
  return {
    ...prev,
    journeys: prev.journeys.map((j) => j.id === journeyId ? shiftedJourney : j),
    stops: prev.stops.map((stop) => stop.journeyId === journeyId ? shiftedStops.get(stop.id) || stop : stop),
    orders: prev.orders.map((order) => order.journeyId === journeyId && isActiveOrder(order.status) ? {
      ...order,
      eta: formatTime(minutesFromTime(order.eta) + delta),
      etaMinutes: Math.max(0, order.etaMinutes + delta),
    } : order),
    manifests: prev.manifests.map((manifest) => manifest.journeyId === journeyId && !manifest.handoverConfirmed ? {
      ...manifest,
      eta: formatTime(minutesFromTime(manifest.eta) + delta),
    } : manifest),
  };
}

export const OpsDataProvider: React.FC<{ children: React.ReactNode; actor?: { id: string; name: string } }> = ({ children, actor = DEFAULT_ACTOR }) => {
  const { orders: sharedOrders, restaurants: coreRestaurants, routes, updateOrderStatus: updateSharedOrderStatus } = useApp();
  const syncedOrderIds = useRef<Set<string>>(new Set());
  const actorLabel = `${actor.name} (${actor.id})`;
  const pushAudit = (list: OpsDataset['audit'], action: string, detail: string) => createAuditEntry(list, action, detail, actorLabel);
  const [data, setData] = useState<OpsDataset>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isDataset(parsed)) return parsed;
      }
    } catch { /* Use a fresh demo dataset if storage is unavailable or invalid. */ }
    return buildOpsDataset();
  });
  const [category, setCategory] = useState<'All' | BusCategory>('All');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* Demo remains usable without persistence. */ }
  }, [data]);

  // AppContext supplies the shared orders, kitchen directory and route stops.
  // Historical Operations orders/journeys and portal-specific handover stages remain intact.
  useEffect(() => {
    const nextSyncedIds = new Set(sharedOrders.map((order) => order.id));
    const previousSyncedIds = syncedOrderIds.current;
    syncedOrderIds.current = nextSyncedIds;
    setData((previous) => {
      const transport = syncOpsTransport(previous, routes);
      const shared = sharedOrders.map((order) => mergeOpsOrderWithSharedOrder(
        order,
        previous.orders.find((item) => item.id === order.id),
        routes,
        transport.journeys,
        transport.stops,
      ));
      const existing = previous.orders.filter((order) =>
        !nextSyncedIds.has(order.id) && !previousSyncedIds.has(order.id)
      );
      const restaurants = coreRestaurants.map((restaurant) => restaurantToOpsRestaurant(
        restaurant,
        previous.restaurants.find((item) => item.id === restaurant.id),
        routes,
      ));
      return { ...previous, ...transport, orders: [...shared, ...existing], restaurants };
    });
  }, [sharedOrders, coreRestaurants, routes]);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((previous) => [...previous, { id, message, type }]);
    setTimeout(() => setToasts((previous) => previous.filter((toast) => toast.id !== id)), 3600);
  }, []);

  const inCategory = useCallback(<T,>(items: T[]) => {
    if (category === 'All') return items;
    return items.filter((item) => {
      const candidate = item as { busCategory?: BusCategory; category?: BusCategory };
      return candidate.busCategory === category || candidate.category === category;
    });
  }, [category]);

  const updateOrder = (
    orderId: string,
    updater: (order: OpsOrder) => OpsOrder,
    extra?: (previous: OpsDataset) => OpsDataset,
  ) => {
    setData((previous) => {
      let found = false;
      const orders = previous.orders.map((order) => {
        if (order.id !== orderId) return order;
        found = true;
        return updater(order);
      });
      if (!found) return previous;
      const next = { ...previous, orders };
      return extra ? extra(next) : next;
    });
  };

  const syncSharedStatus = (orderId: string, status: OrderStatus, remark?: string) => {
    const sharedOrder = sharedOrders.find((item) => item.id === orderId);
    const nextStatus = opsStatusToCoreStatus(status);
    if (sharedOrder && sharedOrder.status !== nextStatus) {
      updateSharedOrderStatus(orderId, nextStatus, { id: actor.id, name: actor.name }, remark);
    }
  };

  const transitionOrder = (orderId: string, status: OrderStatus, remark?: string) => {
    const order = data.orders.find((item) => item.id === orderId);
    if (!order) { notify('Order not found.', 'error'); return; }
    if (order.status === status) return;
    if (status === 'DELIVERED') { notify('Use Confirm Delivery so the customer handover is explicit.', 'error'); return; }
    if (status === 'MISSED') { notify('Use Mark Missed Delivery to record a reason and responsible employee.', 'error'); return; }
    if (!canTransitionOrder(order.status, status, order.assignedStaffId)) {
      notify(`${order.id} cannot move from ${order.status.replace(/_/g, ' ')} to ${status.replace(/_/g, ' ')}.`, 'error');
      return;
    }
    const now = new Date().toISOString();
    updateOrder(
      orderId,
      (current) => ({
        ...current,
        status,
        updatedAt: now,
        statusHistory: [...current.statusHistory, { status, at: now, actor: actorLabel, ...(remark ? { remark } : {}) }],
      }),
      (previous) => ({
        ...previous,
        audit: pushAudit(previous.audit, 'Status Update', `${orderId} → ${status}${remark ? ` (${remark})` : ''}`),
        notifications: status === 'READY'
          ? pushNotif(previous.notifications, 'Ready for Pickup', 'High', 'Order ready for pickup', `${order.restaurantName} marked ${orderId} READY.`, orderId, order.journeyId)
          : status === 'ACCEPTED'
            ? pushNotif(previous.notifications, 'Restaurant Acceptance', 'Normal', 'Restaurant accepted order', `${order.restaurantName} accepted ${orderId}.`, orderId, order.journeyId)
            : previous.notifications,
      }),
    );
    syncSharedStatus(orderId, status, remark);
    notify(`${orderId} updated to ${status.replace(/_/g, ' ')}`);
  };

  const assignStaff = (orderId: string, staffId: string) => {
    const order = data.orders.find((item) => item.id === orderId);
    const staff = data.staff.find((item) => item.id === staffId);
    if (!order || !staff) { notify('Order or employee not found.', 'error'); return; }
    if (!isActiveOrder(order.status)) { notify('Completed or missed orders cannot be reassigned.', 'error'); return; }
    if (staff.availability === 'Off Duty') { notify(`${staff.name} is off duty. Select an available employee.`, 'error'); return; }
    const now = new Date().toISOString();
    // Assigning an early order plans the delivery but does not skip kitchen steps.
    const nextStatus: OrderStatus = order.status === 'READY' ? 'QB_ASSIGNED' : order.status;
    updateOrder(
      orderId,
      (current) => ({
        ...current,
        assignedStaffId: staffId,
        status: nextStatus,
        updatedAt: now,
        statusHistory: [...current.statusHistory, { status: nextStatus, at: now, actor: actorLabel, remark: `Assigned to ${staff.name} (${staffId})` }],
      }),
      (previous) => ({
        ...previous,
        audit: pushAudit(previous.audit, 'Assignment', `${orderId} assigned to ${staff.name} (${staffId})`),
        notifications: pushNotif(previous.notifications, 'Pending Assignment', 'Normal', 'Delivery assigned', `${staff.name} assigned to ${orderId} on ${order.busName}.`, orderId, order.journeyId),
      }),
    );
    syncSharedStatus(orderId, nextStatus, `Assigned to ${staff.name} (${staffId})`);
    notify(`${orderId} assigned to ${staff.name}${nextStatus !== order.status ? ` · ${nextStatus.replace(/_/g, ' ')}` : ''}`);
  };

  const confirmDelivery = (orderId: string, note?: string) => {
    const order = data.orders.find((item) => item.id === orderId);
    if (!order) { notify('Order not found.', 'error'); return; }
    if (!canConfirmDelivery(order)) {
      notify(order.status === 'MISSED'
        ? 'Missed orders cannot be marked delivered; log a resolution instead.'
        : 'Confirm pickup and bus arrival first, then confirm the customer handover.', 'error');
      return;
    }
    const now = new Date().toISOString();
    updateOrder(
      orderId,
      (current) => ({
        ...current,
        status: 'DELIVERED',
        updatedAt: now,
        statusHistory: [...current.statusHistory, { status: 'DELIVERED', at: now, actor: actorLabel, ...(note ? { remark: note } : {}) }],
      }),
      (previous) => {
        const manifests = previous.manifests.map((manifest) => {
          if (!manifest.orderIds.includes(orderId) || manifest.handoverConfirmed) return manifest;
          const verifiedOrderIds = manifest.verifiedOrderIds.includes(orderId)
            ? manifest.verifiedOrderIds
            : [...manifest.verifiedOrderIds, orderId];
          const batchOrders = previous.orders.filter((item) => manifest.orderIds.includes(item.id));
          const allDelivered = batchOrders.length > 0 && batchOrders.every((item) => item.status === 'DELIVERED');
          return { ...manifest, verifiedOrderIds, open: allDelivered ? false : manifest.open, handoverConfirmed: allDelivered ? true : manifest.handoverConfirmed };
        });
        return {
          ...previous,
          manifests,
          audit: pushAudit(previous.audit, 'Handover Confirmed', `${orderId} confirmed delivered to ${order.customerName}`),
          notifications: pushNotif(previous.notifications, 'Delivery Completed', 'Normal', 'Handover confirmed', `${orderId} marked DELIVERED.`, orderId, order.journeyId),
        };
      },
    );
    syncSharedStatus(orderId, 'DELIVERED', note);
    notify(`Delivery confirmed for ${orderId}`);
  };

  const markMissed = (orderId: string, reason: string, responsibleId: string, note?: string) => {
    const order = data.orders.find((item) => item.id === orderId);
    if (!order) { notify('Order not found.', 'error'); return; }
    if (!canMarkMissed(order)) { notify('This order is already in a terminal state.', 'error'); return; }
    const staff = data.staff.find((item) => item.id === responsibleId);
    if (!staff) { notify('Select a valid responsible employee.', 'error'); return; }
    const now = new Date().toISOString();
    updateOrder(
      orderId,
      (current) => ({
        ...current,
        status: 'MISSED',
        manifestId: null,
        updatedAt: now,
        missedReason: reason,
        responsibleEmployeeId: responsibleId,
        resolutionStatus: 'Open',
        resolutionNote: note,
        statusHistory: [...current.statusHistory, { status: 'MISSED', at: now, actor: actorLabel, remark: `${reason}${note ? ` · ${note}` : ''}` }],
      }),
      (previous) => ({
        ...previous,
        manifests: previous.manifests.map((manifest) => manifest.orderIds.includes(orderId) && !manifest.handoverConfirmed ? {
          ...manifest,
          orderIds: manifest.orderIds.filter((id) => id !== orderId),
          verifiedOrderIds: manifest.verifiedOrderIds.filter((id) => id !== orderId),
        } : manifest),
        audit: pushAudit(previous.audit, 'Missed Delivery', `${orderId} · ${reason}`),
        notifications: pushNotif(previous.notifications, 'Missed Delivery', 'Critical', 'Missed delivery logged', `${orderId}: ${reason}`, orderId, order.journeyId),
      }),
    );
    syncSharedStatus(orderId, 'MISSED', `${reason}${note ? ` · ${note}` : ''}`);
    notify(`${orderId} logged as missed — resolution required`, 'info');
  };

  const logResolution = (orderId: string, resolution: NonNullable<OpsOrder['resolutionStatus']>, note: string) => {
    const order = data.orders.find((item) => item.id === orderId);
    if (!order || order.status !== 'MISSED') { notify('Only missed orders can have an exception resolution.', 'error'); return; }
    if (resolution !== 'Open' && !note.trim()) { notify('Add a resolution note before saving.', 'error'); return; }
    const now = new Date().toISOString();
    updateOrder(
      orderId,
      (current) => ({ ...current, resolutionStatus: resolution, resolutionNote: note, updatedAt: now }),
      (previous) => ({ ...previous, audit: pushAudit(previous.audit, 'Resolution Logged', `${orderId} → ${resolution}${note ? ` (${note})` : ''}`) }),
    );
    notify(`Resolution recorded for ${orderId}`);
  };

  const overrideRestaurantStop = (restaurantId: string, stopId: string) => {
    const restaurant = data.restaurants.find((item) => item.id === restaurantId);
    const stop = data.stops.find((item) => item.id === stopId);
    if (!restaurant || !stop) { notify('Restaurant or stop not found.', 'error'); return; }
    if (restaurant.availability === 'Closed') { notify('This kitchen is closed; an override cannot make it available.', 'error'); return; }
    const alreadyCovered = restaurant.mappedStopIds.includes(stopId) && restaurant.distanceMeters <= restaurant.radiusMeters;
    if (alreadyCovered) { notify('Restaurant already eligible for this stop', 'info'); return; }
    const overrideStopIds = restaurant.overrideStopIds || [];
    setData((previous) => ({
      ...previous,
      restaurants: previous.restaurants.map((item) => item.id === restaurantId ? {
        ...item,
        mappedStopIds: item.mappedStopIds.includes(stopId) ? item.mappedStopIds : [...item.mappedStopIds, stopId],
        overrideStopIds: overrideStopIds.includes(stopId) ? overrideStopIds : [...overrideStopIds, stopId],
      } : item),
      audit: pushAudit(previous.audit, 'Radius Override', `${restaurant.name} manually mapped to ${stop.name} (${stopId})`),
      notifications: pushNotif(previous.notifications, 'Preparation Delay', 'Normal', 'Restaurant mapping overridden', `${restaurant.name} mapped to ${stop.name} by ${actorLabel}.`, undefined, stop.journeyId),
    }));
    notify(`${restaurant.name} mapped to ${stop.name}`);
  };

  const updateJourneyStatus = (journeyId: string, status: JourneyStatus) => {
    const journey = data.journeys.find((item) => item.id === journeyId);
    if (!journey) { notify('Journey not found.', 'error'); return; }
    if (journey.status === status) return;
    if (journey.status === 'Completed' || journey.status === 'Cancelled') {
      notify('Completed or cancelled journeys cannot be reopened in this demo.', 'error');
      return;
    }
    const activeOrders = data.orders.filter((order) => order.journeyId === journeyId && isActiveOrder(order.status));
    if ((status === 'Completed' || status === 'Cancelled') && activeOrders.length > 0) {
      notify(`Resolve ${activeOrders.length} active order(s) on ${journeyId} before marking the journey ${status.toLowerCase()}.`, 'error');
      return;
    }
    if (status === 'Delayed' && journey.delayMinutes === 0) {
      setData((previous) => {
        const next = shiftJourneyDataset(previous, journeyId, 5, 5, status);
        return {
          ...next,
          audit: pushAudit(next.audit, 'Journey Status', `${journeyId} → ${status} · simulated 5 min delay`),
          notifications: pushNotif(next.notifications, 'Bus Delay', 'High', `${journey.busName} delayed by 5 min`, 'Simulated delay applied to stop ETAs and active orders.', undefined, journeyId),
        };
      });
    } else {
      setData((previous) => ({
        ...previous,
        journeys: previous.journeys.map((item) => item.id === journeyId ? { ...item, status, lastRefreshedAt: new Date().toISOString() } : item),
        audit: pushAudit(previous.audit, 'Journey Status', `${journeyId} → ${status}`),
      }));
    }
    notify(`${journeyId} set to ${status}`);
  };

  const setJourneyDelay = (journeyId: string, minutes: number) => {
    const journey = data.journeys.find((item) => item.id === journeyId);
    if (!journey) { notify('Journey not found.', 'error'); return; }
    if (journey.status === 'Completed' || journey.status === 'Cancelled') { notify('Completed or cancelled journeys cannot be delayed.', 'error'); return; }
    const safeMinutes = Math.max(0, Math.min(90, Math.round(minutes)));
    const delta = safeMinutes - journey.delayMinutes;
    setData((previous) => {
      const next = shiftJourneyDataset(previous, journeyId, delta, safeMinutes, safeMinutes > 0 ? 'Delayed' : journey.status === 'Delayed' ? 'Started' : journey.status);
      return {
        ...next,
        audit: pushAudit(next.audit, 'Journey Delay', `${journeyId} delay set to ${safeMinutes} min (simulated)`),
        notifications: pushNotif(next.notifications, 'Bus Delay', 'High', `${journey.busName} delayed ${safeMinutes} min`, 'Simulated delay applied — stop ETAs and order countdowns updated.', undefined, journeyId),
      };
    });
    notify(`Simulated delay of ${safeMinutes} min applied to ${journey.busName}`);
  };

  const refreshJourneys = () => {
    const refreshedAt = new Date().toISOString();
    setData((previous) => ({
      ...previous,
      journeys: previous.journeys.map((journey) => ({ ...journey, lastRefreshedAt: refreshedAt })),
      audit: pushAudit(previous.audit, 'Refresh', 'Simulated journey board refreshed (no live GPS)'),
    }));
    notify('Simulated journey information refreshed', 'info');
  };

  const generateManifest = (journeyId: string, stopId: string): OpsManifest | null => {
    const journey = data.journeys.find((item) => item.id === journeyId);
    const stop = data.stops.find((item) => item.id === stopId);
    if (!journey || !stop || stop.journeyId !== journeyId) { notify('Select a valid journey and stop.', 'error'); return null; }
    const existing = data.manifests.find((item) => item.journeyId === journeyId && item.stopId === stopId);
    if (existing) {
      if (existing.handoverConfirmed) { notify('This manifest is already completed.', 'info'); return existing; }
      const newOrders = data.orders.filter((order) => order.journeyId === journeyId && order.stopId === stopId && isManifestEligible(order.status) && !existing.orderIds.includes(order.id));
      if (newOrders.length > 0) {
        const updated = { ...existing, orderIds: [...existing.orderIds, ...newOrders.map((order) => order.id)] };
        setData((previous) => ({
          ...previous,
          manifests: previous.manifests.map((manifest) => manifest.id === existing.id ? updated : manifest),
          orders: previous.orders.map((order) => newOrders.some((item) => item.id === order.id) ? { ...order, manifestId: existing.id } : order),
          audit: pushAudit(previous.audit, 'Manifest Updated', `${existing.id} · added ${newOrders.length} order(s)`),
        }));
        notify(`Manifest ${existing.id} updated with ${newOrders.length} new order(s)`);
        return updated;
      }
      notify('Manifest already exists for this stop batch', 'info');
      return existing;
    }
    const eligible = data.orders.filter((order) => order.journeyId === journeyId && order.stopId === stopId && isManifestEligible(order.status));
    if (eligible.length === 0) { notify('No ready or assigned orders for this journey and stop.', 'error'); return null; }
    const manifest: OpsManifest = {
      id: `QB-BAT-${journeyId.replace('QB-JRN-', '')}-${stop.stopOrder}`,
      journeyId,
      busId: journey.busId,
      busName: journey.busName,
      routeName: journey.routeName,
      stopId,
      stopName: stop.name,
      eta: stop.eta,
      orderIds: eligible.map((order) => order.id),
      createdAt: new Date().toISOString(),
      open: true,
      verifiedOrderIds: [],
      handoverConfirmed: false,
    };
    setData((previous) => ({
      ...previous,
      manifests: [manifest, ...previous.manifests],
      orders: previous.orders.map((order) => manifest.orderIds.includes(order.id) ? { ...order, manifestId: manifest.id } : order),
      audit: pushAudit(previous.audit, 'Manifest Created', `${manifest.id} · ${eligible.length} orders for ${stop.name}`),
    }));
    notify(`Manifest ${manifest.id} generated with ${eligible.length} orders`);
    return manifest;
  };

  const setManifestOpen = (manifestId: string, open: boolean) => {
    const manifest = data.manifests.find((item) => item.id === manifestId);
    if (!manifest) { notify('Manifest not found.', 'error'); return; }
    if (manifest.handoverConfirmed && open) { notify('A completed handover cannot be reopened.', 'error'); return; }
    setData((previous) => ({
      ...previous,
      manifests: previous.manifests.map((item) => item.id === manifestId ? { ...item, open } : item),
      audit: pushAudit(previous.audit, open ? 'Stop Batch Opened' : 'Stop Batch Closed', manifestId),
    }));
    notify(`Manifest ${manifestId} ${open ? 'opened' : 'closed'}`);
  };

  const verifyPackage = (orderId: string) => {
    const order = data.orders.find((item) => item.id === orderId);
    const manifest = data.manifests.find((item) => item.orderIds.includes(orderId) && !item.handoverConfirmed);
    if (!order || !manifest) { notify('This package is not in an open manifest.', 'error'); return; }
    if (order.status === 'MISSED') { notify('A missed package cannot be verified for handover.', 'error'); return; }
    if (manifest.verifiedOrderIds.includes(orderId)) { notify('Package already verified', 'info'); return; }
    setData((previous) => ({
      ...previous,
      manifests: previous.manifests.map((item) => item.id === manifest.id ? { ...item, verifiedOrderIds: [...item.verifiedOrderIds, orderId] } : item),
      audit: pushAudit(previous.audit, 'Package Verified', `${orderId} · demo handover code ${order.handoverCode}`),
    }));
    notify(`Package ${order.handoverCode} verified (demo code)`);
  };

  const confirmManifestHandover = (manifestId: string) => {
    const manifest = data.manifests.find((item) => item.id === manifestId);
    if (!manifest) { notify('Manifest not found.', 'error'); return; }
    if (manifest.handoverConfirmed) { notify('This batch handover is already confirmed.', 'info'); return; }
    const batchOrders = data.orders.filter((order) => manifest.orderIds.includes(order.id));
    const readiness = getManifestReadiness(manifest, batchOrders);
    if (!readiness.canConfirm) {
      notify(readiness.reasons.join(' ') || 'This batch is not ready for handover.', 'error');
      return;
    }
    const now = new Date().toISOString();
    setData((previous) => ({
      ...previous,
      manifests: previous.manifests.map((item) => item.id === manifestId ? {
        ...item,
        open: false,
        handoverConfirmed: true,
        verifiedOrderIds: item.orderIds,
      } : item),
      orders: previous.orders.map((order) => manifest.orderIds.includes(order.id) && order.status !== 'DELIVERED' ? {
        ...order,
        status: 'DELIVERED',
        updatedAt: now,
        statusHistory: [...order.statusHistory, { status: 'DELIVERED', at: now, actor: actorLabel, remark: `Batch handover via ${manifestId}` }],
      } : order),
      audit: pushAudit(previous.audit, 'Batch Handover', `${manifestId} · ${manifest.orderIds.length} packages confirmed`),
      notifications: pushNotif(previous.notifications, 'Delivery Completed', 'Normal', 'Batch handover completed', `${manifestId} — ${manifest.orderIds.length} orders delivered at ${manifest.stopName}.`, undefined, manifest.journeyId),
    }));
    batchOrders.forEach((order) => syncSharedStatus(order.id, 'DELIVERED', `Batch handover via ${manifestId}`));
    notify(`Batch ${manifestId} confirmed — orders updated to DELIVERED`);
  };

  const markNotificationRead = (id: string) => setData((previous) => ({
    ...previous,
    notifications: previous.notifications.map((notification) => notification.id === id ? { ...notification, read: true } : notification),
  }));
  const markAllRead = () => {
    setData((previous) => ({ ...previous, notifications: previous.notifications.map((notification) => ({ ...notification, read: true })) }));
    notify('All alerts marked as read', 'info');
  };

  const value: OpsContextValue = {
    data, category, setCategory, notify, inCategory, transitionOrder, assignStaff, confirmDelivery,
    markMissed, logResolution, overrideRestaurantStop, updateJourneyStatus, setJourneyDelay,
    refreshJourneys, generateManifest, setManifestOpen, verifyPackage, confirmManifestHandover,
    markNotificationRead, markAllRead,
  };

  return <Ctx.Provider value={value}>{children}<ToastStack items={toasts} /></Ctx.Provider>;
};

export function useOpsData(): OpsContextValue {
  const context = useContext(Ctx);
  if (!context) throw new Error('useOpsData must be used inside OpsDataProvider');
  return context;
}
