import type {
  BusCategory, JourneyStatus, OpsDataset, OpsJourney, OpsManifest, OpsNotification, OpsOrder,
  OpsRestaurant, OpsStaff, OpsStop, OrderStatus,
} from './opsTypes';
import { MANIFEST_ELIGIBLE_STATUSES, ORDER_FLOW } from './workflow';

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(arr: readonly T[], r: () => number): T => arr[Math.floor(r() * arr.length)];
const pad = (n: number, len = 2) => String(n).padStart(len, '0');

export const BUS_CATEGORIES: BusCategory[] = ['Local Bus', 'College Bus', 'RTC Bus', 'Company Bus'];

export const MISSED_REASONS = [
  'Bus Already Departed',
  'Customer Not Available',
  'Package Not Handed Over',
  'Restaurant Preparation Delay',
  'Bus Delay',
  'Incorrect Stop Assignment',
  'Other Operational Issues',
];

export function formatINR(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}
export function formatTime(minutesFromMidnight: number): string {
  const m = ((Math.round(minutesFromMidnight) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
export function minutesFromTime(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((row) => row.map(esc).join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Keep the object URL alive until the browser has started the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const FIRST = ['Aarav', 'Diya', 'Rohan', 'Meera', 'Karthik', 'Ananya', 'Sai', 'Priya', 'Vikram', 'Nikhil', 'Sneha', 'Rahul', 'Lakshmi', 'Aditya', 'Pooja', 'Suresh'];
const LAST = ['Reddy', 'Sharma', 'Varma', 'Naidu', 'Kumar', 'Rao', 'Gupta', 'Singh', 'Patel', 'Murthy'];
const KITCHENS = [
  ['Spice Route Kitchen', 'South Indian'], ['Tiffin Box Co.', 'North Indian'], ['Green Bowl Express', 'Healthy Bowls'],
  ['Chai & Bites', 'Snacks & Tea'], ['Nalla Thali', 'North Indian'], ['Curry Leaf Hub', 'South Indian'],
  ['Biryani Blues', 'Biryanis'], ['Urban Samosa', 'Snacks & Tea'], ['Saffron Spoon', 'Biryanis'],
  ['Fresh Frittata', 'Bakery & Fast Food'], ['South Byte', 'South Indian'], ['Quick Roots', 'Healthy Bowls'],
];
const ITEMS: Record<string, { name: string; price: number }[]> = {
  'South Indian': [{ name: 'Masala Dosa', price: 95 }, { name: 'Idli Vada Combo', price: 65 }, { name: 'Pongal', price: 78 }],
  'North Indian': [{ name: 'Veg Thali', price: 140 }, { name: 'Paneer Butter Masala', price: 165 }, { name: 'Butter Naan', price: 45 }],
  'Biryanis': [{ name: 'Veg Dum Biryani', price: 150 }, { name: 'Chicken Biryani', price: 195 }, { name: 'Raita', price: 30 }],
  'Snacks & Tea': [{ name: 'Samosa Chaat', price: 55 }, { name: 'Masala Chai', price: 25 }, { name: 'Veg Pakora', price: 48 }],
  'Bakery & Fast Food': [{ name: 'Veg Burger', price: 85 }, { name: 'Grilled Sandwich', price: 95 }, { name: 'Cold Coffee', price: 65 }],
  'Healthy Bowls': [{ name: 'Quinoa Veg Bowl', price: 175 }, { name: 'Grilled Paneer Wrap', price: 130 }, { name: 'Fruit Yogurt', price: 90 }],
};
const STOP_NAMES = ['Stop 1 · Campus Gate', 'Stop 1 · Industrial Gate', 'Stop 1 · Bus Stand', 'Stop 1 · Tech Park', 'Station Road', 'Main Road Cross', 'Market Junction', 'Hospital Road', 'Colony Gate', 'Phase 2 Gate', 'Bridge View', 'Railway Overbridge'];
const STAFF_NAMES = ['Operations Head', 'Kiran Babu', 'Suresh Reddy', 'Lakshmi Devi', 'Manoj Rao', 'Naveen Kumar', 'Priya Sri', 'Venu Gopal', 'Harshitha Nair', 'Aditya Rao'];

function historyForOrder(status: OrderStatus, placedAtMs: number, nowMs: number, restaurantName: string, staffName: string) {
  const isMissed = status === 'MISSED';
  const flowIndex = isMissed ? ORDER_FLOW.length - 2 : ORDER_FLOW.indexOf(status);
  const statuses = isMissed
    ? [...ORDER_FLOW.slice(0, flowIndex + 1), 'MISSED' as OrderStatus]
    : ORDER_FLOW.slice(0, Math.max(0, flowIndex) + 1);
  const endMs = isMissed ? nowMs - 5 * 60000 : nowMs;
  return statuses.map((entry, index) => {
    const at = statuses.length === 1
      ? new Date(placedAtMs).toISOString()
      : new Date(placedAtMs + ((endMs - placedAtMs) * index) / (statuses.length - 1)).toISOString();
    const actor = entry === 'PLACED'
      ? 'Customer App'
      : ['ACCEPTED', 'PREPARING', 'READY'].includes(entry)
        ? restaurantName
        : entry === 'DELIVERED' || entry === 'MISSED'
          ? staffName
          : 'QB Operations';
    return { status: entry, at, actor };
  });
}

export function buildOpsDataset(): OpsDataset {
  const r = rng(8734921);
  const now = new Date();
  const nowMs = now.getTime();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const restaurants: OpsRestaurant[] = KITCHENS.map(([name, category], i) => ({
    id: `QB-RES-${pad(i + 1, 5)}`,
    name,
    category,
    distanceMeters: 80 + (i % 6) * 95,
    radiusMeters: pick([250, 300, 500, 1000], r),
    availability: i % 7 === 0 ? 'Busy' : i % 9 === 0 ? 'Closed' : 'Open',
    mappedStopIds: [],
    overrideStopIds: [],
    prepTimeMinutes: 10 + (i % 4) * 4,
    contact: `+91 98${pad(100 + i * 43, 6)}`,
  }));

  const staff: OpsStaff[] = STAFF_NAMES.map((name, i) => ({
    id: i === 0 ? 'QB-OPS-00001' : `QB-OPS-${pad(i + 1, 5)}`,
    name,
    role: i === 0 ? 'City Coordinator' : i < 4 ? 'Stop Supervisor' : 'Delivery Executive',
    area: pick(['Central', 'Station Area', 'Industrial Zone', 'Campus Road', 'North Sector'], r),
    routes: [],
    availability: i === 8 ? 'Off Duty' : i % 3 === 0 ? 'Available' : 'On Duty',
    phone: `+91 98${pad(400 + i * 37, 6)}`,
  }));

  // Three simulated journeys for each transportation category.
  const routeDefs: { category: BusCategory; start: string; destination: string; busPrefix: string; regPrefix: string }[] = [
    { category: 'Local Bus', start: 'Narasaraopet Bus Stand', destination: 'Guntur Main Road', busPrefix: 'Local Express', regPrefix: 'AP-16' },
    { category: 'Local Bus', start: 'Station Road', destination: 'Chilakaluripet', busPrefix: 'City Rider', regPrefix: 'AP-16' },
    { category: 'Local Bus', start: 'Main Bazaar', destination: 'Ponnur Junction', busPrefix: 'Town Connect', regPrefix: 'AP-16' },
    { category: 'College Bus', start: 'Narasaraopet Engineering College', destination: 'College Campus Gate', busPrefix: 'Campus Shuttle', regPrefix: 'CL-01' },
    { category: 'College Bus', start: 'Sri Venkateswara Degree College', destination: 'University Road', busPrefix: 'Scholar Line', regPrefix: 'CL-02' },
    { category: 'College Bus', start: 'Guntur IT College', destination: 'Knowledge Park', busPrefix: 'Campus Express', regPrefix: 'CL-03' },
    { category: 'RTC Bus', start: 'Narasaraopet RTC Complex', destination: 'Vijayawada Pandit Nehru', busPrefix: 'RTC Super Luxury', regPrefix: 'AP-39' },
    { category: 'RTC Bus', start: 'Guntur RTC Stand', destination: 'Hyderabad MGBS', busPrefix: 'RTC Garuda', regPrefix: 'AP-39' },
    { category: 'RTC Bus', start: 'Tirupati RTC Stand', destination: 'Renigunta Transit', busPrefix: 'RTC Express', regPrefix: 'AP-03' },
    { category: 'Company Bus', start: 'Channel Play Tech Campus', destination: 'Industrial Plant Gate', busPrefix: 'Corp Fleet', regPrefix: 'CP-01' },
    { category: 'Company Bus', start: 'Apex Motors Plant', destination: 'Phase 2 Worker Colony', busPrefix: 'Apex Shuttle', regPrefix: 'CP-02' },
    { category: 'Company Bus', start: 'Zenith Logistics Park', destination: 'Staff Quarters', busPrefix: 'Zenith Transit', regPrefix: 'CP-03' },
  ];

  const journeys: OpsJourney[] = [];
  const allStops: OpsStop[] = [];

  routeDefs.forEach((def, i) => {
    const journeyId = `QB-JRN-${pad(i + 1, 4)}`;
    const routeId = `QB-ROUTE-${pad(i + 1, 5)}`;
    const busId = `QB-BUS-${pad(1001 + i, 5)}`;
    const busName = `${def.busPrefix} ${pad(i + 1, 2)}`;
    const registration = `${def.regPrefix}-${pad(10 + i * 3, 2)}-${['AB', 'CD', 'EF'][i % 3]}-${pad(1000 + i * 137, 4)}`;
    const departMin = nowMinutes - 25 + (i % 6) * 11;
    const stopCount = 4;
    const delayMinutes = i === 2 || i === 7 ? 12 : 0;
    const stops: OpsStop[] = [];
    for (let s = 0; s < stopCount; s++) {
      const etaMin = departMin + (s + 1) * 9 + delayMinutes;
      const stop: OpsStop = {
        id: `QB-STOP-${pad(allStops.length + 1, 5)}`,
        name: s === 0 ? `${def.destination} · Stop 1` : STOP_NAMES[(allStops.length + s) % STOP_NAMES.length],
        landmark: `${def.destination}, ${pick(['Gate 1', 'Main Road', 'Bus Bay', 'Junction'], r)}`,
        routeId,
        routeName: `${def.start} → ${def.destination}`,
        busId,
        busName,
        busCategory: def.category,
        journeyId,
        stopOrder: s + 1,
        eta: formatTime(etaMin),
        etaMinutes: Math.max(0, Math.round(etaMin - nowMinutes)),
        haltSeconds: 45,
      };
      stops.push(stop);
      allStops.push(stop);
    }
    const status: JourneyStatus = i === 0 || i === 4 ? 'Approaching Stop' : i === 2 || i === 7 ? 'Delayed' : i >= 10 ? 'Scheduled' : 'Started';
    journeys.push({
      id: journeyId,
      busId,
      busName,
      registration,
      category: def.category,
      routeId,
      routeName: `${def.start} → ${def.destination}`,
      start: def.start,
      destination: def.destination,
      departure: formatTime(departMin),
      expectedArrival: formatTime(departMin + stopCount * 9 + delayMinutes),
      stops,
      delayMinutes,
      status,
      simulated: true,
      lastRefreshedAt: now.toISOString(),
    });
  });

  // Each stop has several kitchen partners; coverage also checks distance and availability.
  allStops.forEach((s, i) => {
    restaurants[i % restaurants.length].mappedStopIds.push(s.id);
    restaurants[(i + 3) % restaurants.length].mappedStopIds.push(s.id);
    restaurants[(i + 7) % restaurants.length].mappedStopIds.push(s.id);
  });
  staff.forEach((member, i) => {
    member.routes = journeys.filter((_, journeyIndex) => journeyIndex % staff.length === i).map((j) => j.routeId);
  });

  const statuses: OrderStatus[] = [
    'PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'READY', 'QB_ASSIGNED', 'COLLECTED',
    'BUS_APPROACHING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERED', 'DELIVERED', 'DELIVERED', 'MISSED', 'MISSED',
  ];
  const orders: OpsOrder[] = [];
  const today = now.toISOString().slice(0, 10).replace(/-/g, '');

  for (let i = 0; i < 132; i++) {
    const journey = journeys[i % journeys.length];
    const stop = journey.stops[i < 70 ? 0 : i % journey.stops.length];
    const eligibleRestaurants = restaurants.filter((rest) => {
      const manuallyMapped = (rest.overrideStopIds || []).includes(stop.id);
      return (rest.mappedStopIds.includes(stop.id) || manuallyMapped) &&
        (rest.distanceMeters <= rest.radiusMeters || manuallyMapped) && rest.availability !== 'Closed';
    });
    const rest = eligibleRestaurants.length ? pick(eligibleRestaurants, r) : pick(restaurants, r);
    const itemsPool = ITEMS[rest.category];
    const count = 1 + Math.floor(r() * 3);
    const items = Array.from({ length: count }, () => {
      const it = pick(itemsPool, r);
      return { name: it.name, qty: 1 + Math.floor(r() * 2), price: it.price };
    });
    const amount = items.reduce((sum, it) => sum + it.qty * it.price, 0);
    const status: OrderStatus = i < 40 ? statuses[i % statuses.length]
      : pick(['DELIVERED', 'DELIVERED', 'DELIVERED', 'MISSED', 'OUT_FOR_DELIVERY', 'READY'] as OrderStatus[], r);
    const customerName = `${pick(FIRST, r)} ${pick(LAST, r)}`;
    const needsAssignment = ['PLACED', 'ACCEPTED', 'PREPARING'].includes(status) || (status === 'READY' && i % 3 === 0);
    const assignedStaff = needsAssignment ? null : pick(staff, r);
    const placedAtMs = nowMs - (30 + Math.floor(r() * 120)) * 60000;
    const id = `QB-ORD-${today}-${pad(i + 1, 4)}`;
    const isMissed = status === 'MISSED';
    const paymentMethod = pick(['UPI', 'UPI', 'Card', 'Cash'] as const, r);
    const history = historyForOrder(status, placedAtMs, nowMs, rest.name, assignedStaff?.name || staff[0].name);
    orders.push({
      id,
      customerId: `QB-CUS-${pad(1 + (i % 64), 5)}`,
      customerName,
      restaurantId: rest.id,
      restaurantName: rest.name,
      busId: journey.busId,
      busName: journey.busName,
      busRegistration: journey.registration,
      busCategory: journey.category,
      routeId: journey.routeId,
      routeName: journey.routeName,
      journeyId: journey.id,
      stopId: stop.id,
      stopName: stop.name,
      boardingPoint: journey.start,
      eta: stop.eta,
      etaMinutes: stop.etaMinutes,
      haltSeconds: stop.haltSeconds,
      items,
      amount,
      paymentMethod,
      paymentStatus: paymentMethod === 'Cash' && status === 'DELIVERED' && i % 7 === 0 ? 'Pending' : 'Paid',
      status,
      handoverCode: `QB-${pad(1001 + i, 4)}`,
      assignedStaffId: assignedStaff?.id || null,
      manifestId: null,
      placedAt: history[0]?.at || new Date(placedAtMs).toISOString(),
      updatedAt: history[history.length - 1]?.at || new Date(nowMs).toISOString(),
      statusHistory: history,
      missedReason: isMissed ? pick(MISSED_REASONS, r) : undefined,
      responsibleEmployeeId: isMissed ? assignedStaff?.id || staff[0].id : undefined,
      resolutionStatus: isMissed ? pick(['Open', 'Open', 'Resolved', 'Refunded'] as const, r) : undefined,
    });
  }

  // Seed a small, useful manifest history as well as allowing new batches to be generated.
  const manifests: OpsManifest[] = [];
  const attachManifest = (
    journeyId: string,
    stopId: string,
    statusesForBatch: OrderStatus[],
    verifiedCount: number,
    completed = false,
  ) => {
    const journey = journeys.find((j) => j.id === journeyId);
    const stop = allStops.find((s) => s.id === stopId);
    if (!journey || !stop) return;
    const batchOrders = orders.filter((o) => o.journeyId === journeyId && o.stopId === stopId && statusesForBatch.includes(o.status));
    if (batchOrders.length === 0) return;
    const id = `QB-BAT-${journeyId.replace('QB-JRN-', '')}-${stop.stopOrder}`;
    const manifest: OpsManifest = {
      id,
      journeyId,
      busId: journey.busId,
      busName: journey.busName,
      routeName: journey.routeName,
      stopId,
      stopName: stop.name,
      eta: stop.eta,
      orderIds: batchOrders.map((o) => o.id),
      createdAt: new Date(nowMs - 12 * 60000).toISOString(),
      open: !completed,
      verifiedOrderIds: batchOrders.slice(0, completed ? batchOrders.length : verifiedCount).map((o) => o.id),
      handoverConfirmed: completed,
    };
    batchOrders.forEach((o) => { o.manifestId = id; });
    manifests.push(manifest);
  };
  attachManifest('QB-JRN-0009', journeys[8].stops[0].id, MANIFEST_ELIGIBLE_STATUSES, 2);
  attachManifest('QB-JRN-0008', journeys[7].stops[0].id, MANIFEST_ELIGIBLE_STATUSES, 1);
  attachManifest('QB-JRN-0002', journeys[1].stops[0].id, ['DELIVERED'], 0, true);

  const activeOrders = orders.filter((o) => !['DELIVERED', 'MISSED', 'CANCELLED', 'REJECTED'].includes(o.status));
  const atRisk = activeOrders.filter((o) => o.etaMinutes <= 6);
  const ready = orders.filter((o) => o.status === 'READY');
  const unassignedReady = ready.filter((o) => !o.assignedStaffId);
  const delayedJourneys = journeys.filter((j) => j.delayMinutes > 0);
  const missedOrder = orders.find((o) => o.status === 'MISSED');
  const acceptedOrder = orders.find((o) => o.status === 'ACCEPTED');
  const deliveredOrder = orders.find((o) => o.status === 'DELIVERED');
  const placedOrder = orders.find((o) => o.status === 'PLACED');
  const approachingJourney = journeys.find((j) => j.status === 'Approaching Stop');
  const notifications: OpsNotification[] = [
    ...(atRisk.length ? [{ id: 'N-1', type: 'Order at Risk' as const, priority: 'Critical' as const, title: `${atRisk.length} orders at risk before bus arrival`, message: `${atRisk.length} active orders are within 6 minutes of their simulated stop arrival.`, at: new Date(nowMs - 2 * 60000).toISOString(), read: false, journeyId: atRisk[0].journeyId }] : []),
    ...(unassignedReady.length ? [{ id: 'N-2', type: 'Pending Assignment' as const, priority: 'High' as const, title: `${unassignedReady.length} ready orders need an executive`, message: `${ready.length} orders are ready for pickup; ${unassignedReady.length} still need an assignment.`, at: new Date(nowMs - 6 * 60000).toISOString(), read: false, orderId: unassignedReady[0].id }] : []),
    ...(delayedJourneys.length ? [{ id: 'N-3', type: 'Bus Delay' as const, priority: 'High' as const, title: `${delayedJourneys[0].busName} delayed by ${delayedJourneys[0].delayMinutes} min`, message: 'Simulated delay applied consistently to stop ETAs and affected orders.', at: new Date(nowMs - 14 * 60000).toISOString(), read: false, journeyId: delayedJourneys[0].id }] : []),
    ...(missedOrder ? [{ id: 'N-4', type: 'Missed Delivery' as const, priority: 'Critical' as const, title: 'Exception requires resolution', message: `${missedOrder.id}: ${missedOrder.missedReason || 'Operational issue'}.`, at: new Date(nowMs - 22 * 60000).toISOString(), read: false, orderId: missedOrder.id, journeyId: missedOrder.journeyId }] : []),
    ...(placedOrder ? [{ id: 'N-7', type: 'New Order' as const, priority: 'Normal' as const, title: 'New customer order received', message: `${placedOrder.id} from ${placedOrder.restaurantName} is awaiting kitchen acceptance.`, at: new Date(nowMs - 4 * 60000).toISOString(), read: false, orderId: placedOrder.id, journeyId: placedOrder.journeyId }] : []),
    ...(approachingJourney ? [{ id: 'N-8', type: 'Bus Arrival' as const, priority: 'High' as const, title: `${approachingJourney.busName} approaching Stop 1`, message: `Simulated ETA ${approachingJourney.stops[0].eta}; review pending handovers.`, at: new Date(nowMs - 8 * 60000).toISOString(), read: false, journeyId: approachingJourney.id }] : []),
    ...(acceptedOrder ? [{ id: 'N-5', type: 'Restaurant Acceptance' as const, priority: 'Normal' as const, title: `${acceptedOrder.restaurantName} accepted an order`, message: `${acceptedOrder.id} has moved into preparation.`, at: new Date(nowMs - 31 * 60000).toISOString(), read: true, orderId: acceptedOrder.id, journeyId: acceptedOrder.journeyId }] : []),
    ...(deliveredOrder ? [{ id: 'N-6', type: 'Delivery Completed' as const, priority: 'Normal' as const, title: 'Customer handover confirmed', message: `${deliveredOrder.id} was confirmed delivered at ${deliveredOrder.stopName}.`, at: new Date(nowMs - 48 * 60000).toISOString(), read: true, orderId: deliveredOrder.id, journeyId: deliveredOrder.journeyId }] : []),
  ];

  return { orders, journeys, stops: allStops, restaurants, staff, manifests, notifications, audit: [] };
}
