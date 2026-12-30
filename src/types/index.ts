export type UserRole = 'customer' | 'restaurant' | 'ops' | 'admin';

export interface OrderAuditEntry {
  status: OrderStatus;
  timestamp: string;
  actorId: string;
  actorName: string;
  remark?: string;
}

export type DeliveryType = 'COMPANY_DELIVERY' | 'BUS_DELIVERY';

/** Customer-facing transport services. Kept separate from the legacy delivery type
 * so existing orders and the restaurant/admin workflows remain compatible. */
export type BusServiceType = 'LOCAL' | 'COLLEGE' | 'RTC' | 'COMPANY';

export type OrderStatus = 'placed' | 'confirmed' | 'cooking' | 'out_for_delivery' | 'delivered' | 'cancelled';

export interface BusStop {
  id: string;
  routeId: string;
  stopOrder: number; // 1 is the first stop after boarding (Primary Handover Stop for Bus Delivery)
  name: string;
  landmark: string;
  isFirstStop: boolean;
  estimatedMinutesFromDeparture: number;
}

export interface BusRoute {
  id: string;
  companyId: string;
  serviceType?: BusServiceType;
  busNumber: string; // e.g. "Bus 01" or plate "CP-BUS-01"
  routeNumber: string;
  name: string;
  departurePoint: string;
  departureTime: string;
  assignedStaffIds: string[]; // Employee IDs assigned to this route
  stops: BusStop[]; // Configured with 5 stops
}

export interface Company {
  id: string;
  name: string;
  code: string;
  address: string;
  industry: string;
  lunchBreakStart: string; // e.g. "12:30 PM"
  lunchBreakEnd: string;   // e.g. "01:15 PM"
  shiftEndTime: string;     // e.g. "04:30 PM"
  busBayLocation: string;   // e.g. "Gate 4 Transport Bay"
  busCount: number;         // Total number of buses operating under this company
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'Lunch Meals' | 'Quick Snacks' | 'Beverages' | 'Combos';
  isVeg: boolean;
  available: boolean;
  image: string;
  prepTimeMinutes: number;
}

export interface Restaurant {
  id: string; // Admin-generated Unique ID (e.g. "REST-APEX-01")
  password: string; // Admin-generated password (e.g. "chef@apex88")
  name: string;
  tagline: string;
  cuisine: string;
  phone: string;
  rating: number;
  image: string;
  companyId: string;
  routeId: string;
  stopId: string; // specific stop along the route where this restaurant operates or hands over
  operatingHours: string;
  menu: MenuItem[];
  createdAt: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'ON_HOLD';
  email?: string;
  contactPerson?: string;
}

export interface UserProfile {
  uid: string;
  phone: string;
  role: UserRole;
  name: string;
  empId?: string;
  companyId?: string;
  restaurantId?: string;
  createdAt?: string;
}

export interface EmployeeCustomer {
  id: string; // Employee ID e.g. "EMP-4102"
  firebaseUid?: string; // Connected Firebase Auth UID
  name: string;
  phone: string;
  companyId: string;
  department: string;
  assignedRouteId?: string;
  preferredDeliveryType: DeliveryType;
  avatar?: string;
  email?: string;
  registeredDate?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  shiftTiming?: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg: boolean;
}

export interface Order {
  id: string;
  customerId: string;
  customerEmpId: string;
  customerName: string;
  customerPhone: string;
  companyId: string;
  companyName: string;
  companyAddress?: string;
  restaurantId: string;
  restaurantName: string;
  restaurantPhone?: string;
  restaurantTagline?: string;
  deliveryType: DeliveryType;
  /** Customer-facing transport category used by the redesigned panel. */
  serviceType?: BusServiceType;
  /** True for orders created by the browser-only investor demo. */
  isDemo?: boolean;
  // Specific to Bus Delivery:
  routeId?: string;
  busNumber?: string;
  routeNumber?: string;
  routeName?: string;
  departurePoint?: string;
  departureTime?: string;
  stopId?: string;
  stopOrder?: number;
  stopName?: string;
  stopLandmark?: string;
  estimatedMinutes?: number;
  // Specific to Company Delivery:
  lunchBreakTarget?: string;
  deliveryLocationNote: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  handoverCode: string; // e.g. "QB-84"
  createdAt: string;
  paymentMethod?: string;
  paymentStatus?: 'PAID' | 'VERIFIED' | 'PENDING';
  transactionId?: string;
  estimatedDeliveryTime?: string;
  statusTimestamps: {
    placed: string;
    confirmed?: string;
    cooking?: string;
    out_for_delivery?: string;
    delivered?: string;
  };
  auditTrail?: OrderAuditEntry[];
}
