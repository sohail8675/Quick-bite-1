import type { BusRoute, Company, EmployeeCustomer, Restaurant } from '../../types';
import { ASSETS } from '../../utils/assets';
import type {
  AdminAccount,
  AdminActivity,
  AdminBus,
  AdminCollege,
  AdminCompany,
  AdminCustomer,
  AdminDataset,
  AdminOrder,
  AdminRestaurant,
  AdminRoute,
  AdminStop,
  AdminTeamMember,
  BusServiceType,
  CustomerType,
  FinanceSettings,
  PlatformSettings,
} from './adminTypes';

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

const CITIES = ['Narasaraopet', 'Guntur', 'Vijayawada', 'Hyderabad', 'Tirupati'];
const AREAS = ['Main Road', 'Industrial Estate', 'Station Area', 'College Junction', 'Bus Stand Road', 'Phase 2 Colony'];
const FIRST = ['Aarav', 'Diya', 'Rohan', 'Meera', 'Karthik', 'Ananya', 'Sai', 'Priya', 'Vikram', 'Nikhil', 'Sneha', 'Rahul', 'Lakshmi', 'Aditya', 'Pooja', 'Suresh', 'Keerthi', 'Venu', 'Naveen', 'Harshitha'];
const LAST = ['Reddy', 'Sharma', 'Varma', 'Naidu', 'Kumar', 'Rao', 'Gupta', 'Singh', 'Patel', 'Murthy'];
const OWNERS = ['Ravi Kumar', 'Suresh Reddy', 'Fatima Khan', 'Anil Prasad', 'Deepa Nair', 'Manoj Rao', 'Kiran Babu', 'Latha Sri', 'Imran Sheikh', 'Padma Devi', 'Vijay Teja', 'Sunita Rani'];
const MENU_ITEMS: Record<string, { name: string; price: number }[]> = {
  'South Indian': [{ name: 'Idli Vada Combo', price: 65 }, { name: 'Masala Dosa', price: 95 }, { name: 'Pongal & Chutney', price: 78 }, { name: 'Filter Coffee', price: 35 }],
  'North Indian': [{ name: 'Veg Thali', price: 140 }, { name: 'Paneer Butter Masala', price: 165 }, { name: 'Butter Naan', price: 45 }, { name: 'Dal Makhani', price: 120 }],
  'Biryanis': [{ name: 'Veg Dum Biryani', price: 150 }, { name: 'Chicken Biryani', price: 195 }, { name: 'Raita', price: 30 }, { name: 'Salan', price: 20 }],
  'Snacks & Tea': [{ name: 'Samosa Chaat', price: 55 }, { name: 'Veg Pakora', price: 48 }, { name: 'Masala Chai', price: 25 }, { name: 'Bhel Puri', price: 60 }],
  'Bakery & Fast Food': [{ name: 'Veg Burger', price: 85 }, { name: 'Grilled Sandwich', price: 95 }, { name: 'French Fries', price: 70 }, { name: 'Cold Coffee', price: 65 }],
  'Healthy Bowls': [{ name: 'Quinoa Veg Bowl', price: 175 }, { name: 'Fruit Yogurt Cup', price: 90 }, { name: 'Grilled Paneer Wrap', price: 130 }, { name: 'Green Smoothie', price: 110 }],
};
const REST_IMAGES = [ASSETS.heroSnack, ASSETS.snacksTea, ASSETS.thaliMeal, ASSETS.busDelivery];
const BUS_TYPES: BusServiceType[] = ['Local Bus', 'College Bus', 'RTC Bus', 'Company Bus'];
const CUSTOMER_TYPES: CustomerType[] = ['College Student', 'Company Employee', 'RTC Passenger', 'Private Bus Passenger'];

const BASE_FINANCE: FinanceSettings = {
  commissionPct: 12,
  deliveryCharge: 15,
  freeDeliveryAbove: 250,
  gstPct: 5,
  safetyBufferMin: 4,
  deliverySpeedMPerMin: 220,
};

const BASE_PLATFORM: PlatformSettings = {
  platformName: 'Quick Bite',
  launchCity: 'Narasaraopet',
  supportPhone: '+91 1800 267 8420',
  supportEmail: 'support@quickbite.app',
  autoApproveRestaurants: false,
  showBusEta: true,
  enableCoupons: true,
};

function isoDaysAgo(days: number, hour = 12, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function dateKey(iso: string): string {
  return iso.slice(0, 10);
}

export function buildDemoDataset(seedData: {
  customers: EmployeeCustomer[];
  restaurants: Restaurant[];
  routes: BusRoute[];
  companies: Company[];
}): AdminDataset {
  const r = rng(20261230);
  const today = new Date();

  // ---------- ROUTES & STOPS ----------
  const routeCities = ['Narasaraopet', 'Guntur', 'Vijayawada', 'Hyderabad', 'Tirupati'];
  const routeOrigins = ['Bus Stand', 'Railway Station', 'Industrial Gate', 'University Gate', 'City Center', 'Transport Nagar'];
  const routeDests = ['Tech Park', 'College Campus', 'Industrial Area', 'Enkeypadur', 'Station Road', 'Medical College'];
  const stops: AdminStop[] = [];
  const routes: AdminRoute[] = [];

  for (let i = 0; i < 16; i++) {
    const type = BUS_TYPES[i % 4];
    const start = `${routeOrigins[i % routeOrigins.length]}, ${routeCities[i % routeCities.length]}`;
    const destination = `${routeDests[(i * 3) % routeDests.length]}, ${routeCities[(i + 1) % routeCities.length]}`;
    const stopCount = 5 + (i % 3);
    const id = `QB-ROUTE-${pad(i + 1, 5)}`;
    const stopIds: string[] = [];
    for (let s = 0; s < stopCount; s++) {
      const stopId = `QB-STOP-${pad(stops.length + 1, 5)}`;
      stopIds.push(stopId);
      stops.push({
        id: stopId,
        name: s === 0 ? `${destination.split(',')[0]} Stop 1` : `${pick(AREAS, r)} Stop ${s + 1}`,
        location: `${destination.split(',')[1]?.trim() || routeCities[i % routeCities.length]} · ${pick(AREAS, r)}`,
        routeIds: [id],
        connectedRestaurants: [],
        dailyOrders: 0,
      });
    }
    routes.push({
      id,
      name: `${start.split(',')[0]} → ${destination.split(',')[0]}`,
      type,
      start,
      destination,
      stopCount,
      departureTime: `${pad(6 + (i % 12))}:${pick(['00', '15', '30', '45'], r)}`,
      busIds: [],
      status: i === 15 ? 'Inactive' : 'Active',
    });
  }

  // ---------- BUSES ----------
  const buses: AdminBus[] = [];
  for (let i = 0; i < 28; i++) {
    const route = routes[i % routes.length];
    const type = route.type;
    const id = `QB-BUS-${pad(1001 + i, 5)}`;
    const name = `${type.split(' ')[0]} Express ${pad(i + 1, 2)}`;
    const regPrefix = type === 'RTC Bus' ? 'AP' : type === 'College Bus' ? 'CL' : type === 'Company Bus' ? 'CP' : 'LB';
    buses.push({
      id,
      name,
      registration: `${regPrefix}-${pad(10 + (i % 80), 2)}-${pick(['AB', 'CD', 'EF', 'GH'], r)}-${pad(1000 + i * 37, 4)}`,
      type,
      operator: type === 'RTC Bus' ? 'APSRTC' : type === 'College Bus' ? 'Campus Transport' : type === 'Company Bus' ? 'Corporate Fleet' : 'City Transit',
      routeId: route.id,
      routeName: route.name,
      capacity: type === 'RTC Bus' ? 48 : type === 'College Bus' ? 42 : 34,
      status: i === 22 ? 'Maintenance' : i === 26 ? 'Inactive' : 'Active',
    });
    route.busIds.push(id);
  }

  // ---------- CUSTOMERS ----------
  const institutions = [
    ...seedData.companies.map((c) => c.name),
    'Narasaraopet Engineering College',
    'Sri Venkateswara Degree College',
    'Guntur Institute of Technology',
    'Vijayawada Polytechnic',
  ];
  const customers: AdminCustomer[] = seedData.customers.slice(0, 4).map((c, i) => ({
    id: `QB-CUS-${pad(i + 1, 5)}`,
    name: c.name,
    type: 'Company Employee',
    mobile: c.phone || `+91 98${pad(100 + i * 23, 6)}`,
    email: c.email || `${c.name.toLowerCase().replace(/\s+/g, '.')}@quickbite.demo`,
    institution: seedData.companies.find((co) => co.id === c.companyId)?.name || institutions[0],
    totalOrders: 0,
    totalSpent: 0,
    status: 'Active',
    joinedAt: isoDaysAgo(60 + i * 12),
    city: CITIES[i % CITIES.length],
  }));

  while (customers.length < 64) {
    const idx = customers.length;
    const name = `${pick(FIRST, r)} ${pick(LAST, r)}`;
    const type = pick(CUSTOMER_TYPES, r);
    const inst =
      type === 'College Student'
        ? institutions.slice(seedData.companies.length)[idx % (institutions.length - seedData.companies.length)]
        : institutions[idx % seedData.companies.length];
    customers.push({
      id: `QB-CUS-${pad(idx + 1, 5)}`,
      name,
      type,
      mobile: `+91 9${pad(100000000 + Math.floor(r() * 899999999), 9)}`,
      email: `${name.toLowerCase().replace(/\s+/g, '.')}.${idx}@example.com`,
      institution: inst,
      totalOrders: 0,
      totalSpent: 0,
      status: idx % 17 === 0 ? 'Inactive' : idx % 29 === 0 ? 'Suspended' : 'Active',
      joinedAt: isoDaysAgo(Math.floor(r() * 180) + 5),
      city: CITIES[idx % CITIES.length],
    });
  }

  // ---------- RESTAURANTS ----------
  const categories = Object.keys(MENU_ITEMS);
  const restaurants: AdminRestaurant[] = seedData.restaurants.slice(0, 4).map((rest, i) => ({
    id: `QB-RES-${pad(i + 1, 5)}`,
    name: rest.name,
    owner: OWNERS[i],
    contact: rest.phone || `+91 98${pad(200 + i * 31, 6)}`,
    email: `kitchen.${i + 1}@quickbite.demo`,
    category: categories[i % categories.length],
    radiusMeters: [300, 500, 250, 500][i],
    assignedStops: [stops[i * 2].id, stops[i * 2 + 1].id],
    prepTimeMinutes: [14, 18, 12, 16][i],
    availability: i === 3 ? 'Busy' : 'Open',
    verification: 'Verified',
    status: 'Active',
    commissionPct: [10, 12, 15, 12][i],
    rating: rest.rating || 4.6,
    totalOrders: 0,
    revenue: 0,
    area: AREAS[i % AREAS.length],
    image: REST_IMAGES[i % REST_IMAGES.length],
    joinedAt: isoDaysAgo(120 + i * 15),
  }));

  const kitchenNames = ['Spice Route Kitchen', 'Tiffin Box Co.', 'Green Bowl Express', 'Chai & Bites', 'Nalla Thali', 'Curry Leaf Hub', 'Urban Samosa', 'Biryani Blues', 'Fresh Frittata', 'Saffron Spoon', 'South Byte', 'Quick Roots', 'The lunch Bar', 'Masala Junction', 'Crumb & Coffee', 'Nest Kitchen'];
  while (restaurants.length < 20) {
    const idx = restaurants.length;
    const stop = stops[idx % stops.length];
    const cat = categories[idx % categories.length];
    restaurants.push({
      id: `QB-RES-${pad(idx + 1, 5)}`,
      name: kitchenNames[(idx - 4) % kitchenNames.length],
      owner: OWNERS[idx % OWNERS.length],
      contact: `+91 9${pad(100000000 + Math.floor(r() * 899999999), 9)}`,
      email: `partner.${idx + 1}@quickbite.demo`,
      category: cat,
      radiusMeters: pick([100, 200, 250, 300, 500], r),
      assignedStops: [stop.id, stops[(idx + 3) % stops.length].id],
      prepTimeMinutes: pick([10, 12, 15, 18, 22], r),
      availability: idx % 9 === 0 ? 'Closed' : idx % 5 === 0 ? 'Busy' : 'Open',
      verification: idx >= 17 ? 'Pending' : idx === 16 ? 'Rejected' : 'Verified',
      status: idx >= 17 ? 'Pending' : idx % 11 === 0 ? 'Inactive' : 'Active',
      commissionPct: pick([10, 12, 14, 15], r),
      rating: Number((4.1 + r() * 0.8).toFixed(1)),
      totalOrders: 0,
      revenue: 0,
      area: AREAS[idx % AREAS.length],
      image: REST_IMAGES[idx % REST_IMAGES.length],
      joinedAt: isoDaysAgo(Math.floor(r() * 150) + 10),
    });
  }

  // Link restaurants to stops
  restaurants.forEach((rest) => {
    rest.assignedStops.forEach((stopId) => {
      const stop = stops.find((s) => s.id === stopId);
      if (stop && !stop.connectedRestaurants.includes(rest.id)) stop.connectedRestaurants.push(rest.id);
    });
  });

  // ---------- ORDERS (30 days, consistent with entities) ----------
  const orders: AdminOrder[] = [];
  const statuses: AdminOrder['status'][] = ['Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Cancelled', 'Missed', 'Out for Delivery', 'Preparing', 'Placed'];
  const payments: AdminOrder['paymentMethod'][] = ['UPI', 'UPI', 'UPI', 'Card', 'Cash', 'Wallet'];
  const dayKey = dateKey(today.toISOString());
  let seqByDay: Record<string, number> = {};

  for (let i = 0; i < 420; i++) {
    // Bias toward recent days so daily chart has realistic growth
    const dayOffset = i < 18 ? 0 : Math.floor(Math.pow(r(), 1.6) * 29);
    const date = isoDaysAgo(dayOffset, 7 + Math.floor(r() * 14), Math.floor(r() * 60));
    const key = dateKey(date);
    seqByDay[key] = (seqByDay[key] || 0) + 1;
    const customer = pick(customers, r);
    const restaurant = pick(restaurants.filter((x) => x.verification === 'Verified'), r);
    const bus = pick(buses.filter((b) => b.status === 'Active'), r);
    const route = routes.find((rt) => rt.id === bus.routeId) || routes[0];
    const stopId = pick(restaurant.assignedStops, r);
    const stop = stops.find((s) => s.id === stopId) || stops[0];
    const itemsPool = MENU_ITEMS[restaurant.category] || MENU_ITEMS['South Indian'];
    const itemCount = 1 + Math.floor(r() * 3);
    const items: AdminOrder['items'] = [];
    for (let k = 0; k < itemCount; k++) {
      const item = pick(itemsPool, r);
      items.push({ name: item.name, qty: 1 + Math.floor(r() * 2), price: item.price });
    }
    const amount = items.reduce((sum, it) => sum + it.price * it.qty, 0);
    const deliveryFee = amount >= BASE_FINANCE.freeDeliveryAbove ? 0 : BASE_FINANCE.deliveryCharge;
    const commission = Math.round(amount * restaurant.commissionPct / 100);
    const status: AdminOrder['status'] = dayOffset === 0 && i < 6
      ? pick(['Delivered', 'Out for Delivery', 'Preparing', 'Placed'] as AdminOrder['status'][], r)
      : pick(statuses, r);
    const paymentMethod = pick(payments, r);
    orders.push({
      id: `QB-ORD-${key.replace(/-/g, '')}-${pad(seqByDay[key], 4)}`,
      date,
      customerId: customer.id,
      customerName: customer.name,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      busId: bus.id,
      busName: bus.name,
      busType: bus.type,
      routeId: route.id,
      routeName: route.name,
      stopId: stop.id,
      stopName: stop.name,
      amount,
      deliveryFee,
      commission,
      paymentMethod,
      paymentStatus: status === 'Cancelled' ? 'Refunded' : paymentMethod === 'Cash' ? 'Pending' : 'Paid',
      status,
      items,
      remarks: status === 'Missed' ? 'Customer boarded a different bus' : undefined,
    });
  }
  orders.sort((a, b) => b.date.localeCompare(a.date));

  // Roll up consistent aggregates
  orders.forEach((o) => {
    const c = customers.find((x) => x.id === o.customerId);
    if (c && (o.status === 'Delivered' || o.status === 'Out for Delivery')) {
      c.totalOrders += 1;
      c.totalSpent += o.amount;
    }
    const rest = restaurants.find((x) => x.id === o.restaurantId);
    if (rest) {
      rest.totalOrders += 1;
      rest.revenue += o.amount;
    }
  });
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  stops.forEach((s) => {
    s.dailyOrders = Math.round(orders.filter((o) => o.stopId === s.id && new Date(o.date) >= weekAgo).length / 7);
  });

  // ---------- TEAM & ADMINS ----------
  const teamRoles: AdminTeamMember['role'][] = ['City Coordinator', 'Stop Supervisor', 'Delivery Executive'];
  const team: AdminTeamMember[] = [
    {
      id: 'QB-OPS-00001',
      name: 'Rajesh Varma',
      role: 'City Coordinator',
      city: 'Narasaraopet',
      area: 'Central & Station',
      routes: routes.slice(0, 4).map((x) => x.id),
      activeDeliveries: 6,
      status: 'Active',
      mobile: '+91 98400 11223',
      email: 'rajesh@quickbite.app',
      permissions: ['VIEW_ORDERS', 'ASSIGN_ORDERS', 'CONFIRM_DELIVERY', 'REPORT_MISSED', 'OVERRIDE_RADIUS'],
    },
  ];
  for (let i = 1; i < 14; i++) {
    const city = CITIES[i % CITIES.length];
    team.push({
      id: `QB-OPS-${pad(i + 1, 5)}`,
      name: `${pick(FIRST, r)} ${pick(LAST, r)}`,
      role: teamRoles[i % 3],
      city,
      area: pick(AREAS, r),
      routes: routes.slice(i % 8, (i % 8) + 2).map((x) => x.id),
      activeDeliveries: Math.floor(r() * 7),
      status: i === 12 ? 'Inactive' : 'Active',
      mobile: `+91 9${pad(100000000 + Math.floor(r() * 899999999), 9)}`,
      email: `ops.${i + 1}@quickbite.app`,
      permissions: ['VIEW_ORDERS', 'ASSIGN_ORDERS', 'CONFIRM_DELIVERY', 'REPORT_MISSED'],
    });
  }

  const admins: AdminAccount[] = [
    { id: 'QB-ADMIN-0001', name: 'Sohail Khan', role: 'Super Admin', email: 'sohail@quickbite.app', mobile: '+91 98400 50001', status: 'Active', createdAt: isoDaysAgo(210) },
    { id: 'QB-ADMIN-0002', name: 'Priya Nair', role: 'Administrator', email: 'priya@quickbite.app', mobile: '+91 98400 50002', status: 'Active', createdAt: isoDaysAgo(140) },
    { id: 'QB-ADMIN-0003', name: 'Vikram Rao', role: 'Administrator', email: 'vikram@quickbite.app', mobile: '+91 98400 50003', status: 'Active', createdAt: isoDaysAgo(95) },
    { id: 'QB-ADMIN-0004', name: 'Anitha Devi', role: 'Administrator', email: 'anitha@quickbite.app', mobile: '+91 98400 50004', status: 'Inactive', createdAt: isoDaysAgo(60) },
  ];

  // ---------- COLLEGES & COMPANIES ----------
  const colleges: AdminCollege[] = [
    { id: 'QB-COL-00001', name: 'Narasaraopet Engineering College', location: 'Narasaraopet', linkedBuses: buses.slice(1, 5).map((b) => b.id), studentCapacity: 4200, contact: '+91 08647 224100' },
    { id: 'QB-COL-00002', name: 'Sri Venkateswara Degree College', location: 'Narasaraopet', linkedBuses: buses.slice(5, 8).map((b) => b.id), studentCapacity: 3100, contact: '+91 08647 225210' },
    { id: 'QB-COL-00003', name: 'Guntur Institute of Technology', location: 'Guntur', linkedBuses: buses.slice(9, 12).map((b) => b.id), studentCapacity: 5200, contact: '+91 0863 2294100' },
    { id: 'QB-COL-00004', name: 'Vijayawada Polytechnic', location: 'Vijayawada', linkedBuses: buses.slice(13, 16).map((b) => b.id), studentCapacity: 2800, contact: '+91 0866 2481200' },
    { id: 'QB-COL-00005', name: 'St. Ann’s Degree College', location: 'Guntur', linkedBuses: buses.slice(17, 20).map((b) => b.id), studentCapacity: 2400, contact: '+91 0863 2245600' },
    { id: 'QB-COL-00006', name: 'Tirupati Institute of Management', location: 'Tirupati', linkedBuses: buses.slice(21, 24).map((b) => b.id), studentCapacity: 1900, contact: '+91 0877 2283100' },
  ];

  const companies: AdminCompany[] = seedData.companies.slice(0, 4).map((c, i) => ({
    id: `QB-COMP-${pad(i + 1, 5)}`,
    name: c.name,
    location: c.address,
    employeeCount: [1850, 3200, 1400, 2600][i],
    linkedBuses: buses.filter((b) => b.type === 'Company Bus').slice(i * 2, i * 2 + 2).map((b) => b.id),
    shiftTimings: [`Morning Shift · ${c.lunchBreakStart}`],
    contact: `+91 08647 22${pad(1000 + i * 111, 4)}`,
    industry: c.industry,
  }));
  while (companies.length < 8) {
    const idx = companies.length;
    companies.push({
      id: `QB-COMP-${pad(idx + 1, 5)}`,
      name: ['Apex Auto Components', 'Zenith Logistics Park', 'Titan Electronics Unit', 'Nova Agro Processing'][idx - 4],
      location: `Industrial Estate, ${CITIES[idx % CITIES.length]}`,
      employeeCount: 900 + idx * 420,
      linkedBuses: buses.filter((b) => b.type === 'Company Bus').slice(idx, idx + 1).map((b) => b.id),
      shiftTimings: ['General Shift · 09:00', 'Evening Shift · 15:00'],
      contact: `+91 08647 22${pad(4000 + idx * 111, 4)}`,
      industry: 'Manufacturing',
    });
  }

  // ---------- COUPONS & ACTIVITY ----------
  const coupons = [
    { id: 'CPN-1', code: 'FIRSTBITE', type: 'Percentage' as const, value: 20, minOrder: 120, usageLimit: 500, used: 312, status: 'Active' as const, description: 'Welcome offer for new commuters' },
    { id: 'CPN-2', code: 'BUSRIDE50', type: 'Flat' as const, value: 50, minOrder: 200, usageLimit: 300, used: 184, status: 'Active' as const, description: 'Flat off on bus handover orders' },
    { id: 'CPN-3', code: 'LUNCH15', type: 'Percentage' as const, value: 15, minOrder: 150, usageLimit: 1000, used: 607, status: 'Active' as const, description: 'Weekday lunch special' },
    { id: 'CPN-4', code: 'COLLEGE10', type: 'Percentage' as const, value: 10, minOrder: 80, usageLimit: 800, used: 422, status: 'Active' as const, description: 'Student commuter discount' },
    { id: 'CPN-5', code: 'WEEKEND25', type: 'Flat' as const, value: 25, minOrder: 100, usageLimit: 200, used: 200, status: 'Disabled' as const, description: 'Weekend campaign (ended)' },
  ];

  const activity: AdminActivity[] = [
    { id: 'ACT-1', timestamp: isoDaysAgo(0, 11, 42), adminName: 'Sohail Khan', adminId: 'QB-ADMIN-0001', type: 'Approval', description: 'Approved kitchen onboarding for Chai & Bites', module: 'Restaurants' },
    { id: 'ACT-2', timestamp: isoDaysAgo(0, 10, 18), adminName: 'Priya Nair', adminId: 'QB-ADMIN-0002', type: 'Fleet', description: 'Assigned Local Express 07 to Route QB-ROUTE-00007', module: 'Fleet' },
    { id: 'ACT-3', timestamp: isoDaysAgo(0, 9, 5), adminName: 'Sohail Khan', adminId: 'QB-ADMIN-0001', type: 'Settings', description: 'Updated delivery charge to ₹15 and free delivery above ₹250', module: 'Finance' },
    { id: 'ACT-4', timestamp: isoDaysAgo(1, 17, 30), adminName: 'Vikram Rao', adminId: 'QB-ADMIN-0003', type: 'Team', description: 'Activated Delivery Executive QB-OPS-00012', module: 'QB Team' },
    { id: 'ACT-5', timestamp: isoDaysAgo(1, 14, 12), adminName: 'Priya Nair', adminId: 'QB-ADMIN-0002', type: 'Customer', description: 'Suspended commuter account QB-CUS-00029', module: 'Customers' },
    { id: 'ACT-6', timestamp: isoDaysAgo(2, 16, 45), adminName: 'Sohail Khan', adminId: 'QB-ADMIN-0001', type: 'Coupon', description: 'Created coupon LUNCH15 (15% off, min ₹150)', module: 'Settings' },
    { id: 'ACT-7', timestamp: isoDaysAgo(2, 12, 10), adminName: 'Vikram Rao', adminId: 'QB-ADMIN-0003', type: 'Approval', description: 'Rejected verification for Kitchen #17 — incomplete FSSAI', module: 'Restaurants' },
    { id: 'ACT-8', timestamp: isoDaysAgo(3, 11, 22), adminName: 'Priya Nair', adminId: 'QB-ADMIN-0002', type: 'Institution', description: 'Linked 4 college buses to Narasaraopet Engineering College', module: 'Colleges & Companies' },
    { id: 'ACT-9', timestamp: isoDaysAgo(4, 15, 8), adminName: 'Sohail Khan', adminId: 'QB-ADMIN-0001', type: 'Fleet', description: 'Added stop Station Road Stop 4 to QB-ROUTE-00003', module: 'Fleet' },
    { id: 'ACT-10', timestamp: isoDaysAgo(5, 10, 50), adminName: 'Vikram Rao', adminId: 'QB-ADMIN-0003', type: 'Report', description: 'Exported daily order report for the last 7 days', module: 'Reports' },
  ];

  return {
    customers,
    restaurants,
    buses,
    routes,
    stops,
    orders,
    team,
    admins,
    colleges,
    companies,
    coupons,
    activity,
    financeSettings: BASE_FINANCE,
    platformSettings: BASE_PLATFORM,
  };
}

export function formatINR(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} · ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
