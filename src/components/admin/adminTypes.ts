export type AdminPage =
  | 'dashboard'
  | 'analytics'
  | 'customers'
  | 'restaurants'
  | 'team'
  | 'fleet'
  | 'institutions'
  | 'orders'
  | 'finance'
  | 'reports'
  | 'settings'
  | 'activity';

export type BusServiceType = 'Local Bus' | 'College Bus' | 'RTC Bus' | 'Company Bus';

export type AccountStatus = 'Active' | 'Inactive' | 'Suspended' | 'Pending';

export type CustomerType =
  | 'College Student'
  | 'Company Employee'
  | 'RTC Passenger'
  | 'Private Bus Passenger';

export interface AdminCustomer {
  id: string;
  name: string;
  type: CustomerType;
  mobile: string;
  email: string;
  institution: string;
  totalOrders: number;
  totalSpent: number;
  status: AccountStatus;
  joinedAt: string;
  city: string;
}

export interface AdminRestaurant {
  id: string;
  name: string;
  owner: string;
  contact: string;
  email: string;
  category: string;
  radiusMeters: number;
  assignedStops: string[];
  prepTimeMinutes: number;
  availability: 'Open' | 'Busy' | 'Closed';
  verification: 'Verified' | 'Pending' | 'Rejected';
  status: AccountStatus;
  commissionPct: number;
  rating: number;
  totalOrders: number;
  revenue: number;
  area: string;
  image: string;
  joinedAt: string;
}

export interface AdminBus {
  id: string;
  name: string;
  registration: string;
  type: BusServiceType;
  operator: string;
  routeId: string;
  routeName: string;
  capacity: number;
  status: 'Active' | 'Maintenance' | 'Inactive';
}

export interface AdminRoute {
  id: string;
  name: string;
  type: BusServiceType;
  start: string;
  destination: string;
  stopCount: number;
  departureTime: string;
  busIds: string[];
  status: 'Active' | 'Inactive';
}

export interface AdminStop {
  id: string;
  name: string;
  location: string;
  routeIds: string[];
  connectedRestaurants: string[];
  dailyOrders: number;
}

export interface AdminOrder {
  id: string;
  date: string; // ISO date
  customerId: string;
  customerName: string;
  restaurantId: string;
  restaurantName: string;
  busId: string;
  busName: string;
  busType: BusServiceType;
  routeId: string;
  routeName: string;
  stopId: string;
  stopName: string;
  amount: number;
  deliveryFee: number;
  commission: number;
  paymentMethod: 'UPI' | 'Card' | 'Cash' | 'Wallet' | 'Demo';
  paymentStatus: 'Paid' | 'Pending' | 'Refunded';
  status: 'Delivered' | 'Placed' | 'Confirmed' | 'Preparing' | 'Out for Delivery' | 'Cancelled' | 'Missed';
  items: { name: string; qty: number; price: number }[];
  remarks?: string;
}

export interface AdminTeamMember {
  id: string;
  name: string;
  role: 'City Coordinator' | 'Stop Supervisor' | 'Delivery Executive';
  city: string;
  area: string;
  routes: string[];
  activeDeliveries: number;
  status: AccountStatus;
  mobile: string;
  email: string;
  permissions: string[];
}

export interface AdminAccount {
  id: string;
  name: string;
  role: 'Super Admin' | 'Administrator';
  email: string;
  mobile: string;
  status: AccountStatus;
  createdAt: string;
}

export interface AdminCollege {
  id: string;
  name: string;
  location: string;
  linkedBuses: string[];
  studentCapacity: number;
  contact: string;
}

export interface AdminCompany {
  id: string;
  name: string;
  location: string;
  employeeCount: number;
  linkedBuses: string[];
  shiftTimings: string[];
  contact: string;
  industry: string;
}

export interface AdminCoupon {
  id: string;
  code: string;
  type: 'Percentage' | 'Flat';
  value: number;
  minOrder: number;
  usageLimit: number;
  used: number;
  status: 'Active' | 'Disabled';
  description: string;
}

export interface AdminActivity {
  id: string;
  timestamp: string;
  adminName: string;
  adminId: string;
  type: string;
  description: string;
  module: string;
}

export interface FinanceSettings {
  commissionPct: number;
  deliveryCharge: number;
  freeDeliveryAbove: number;
  gstPct: number;
  safetyBufferMin: number;
  deliverySpeedMPerMin: number;
}

export interface PlatformSettings {
  platformName: string;
  launchCity: string;
  supportPhone: string;
  supportEmail: string;
  autoApproveRestaurants: boolean;
  showBusEta: boolean;
  enableCoupons: boolean;
}

export interface AdminDataset {
  customers: AdminCustomer[];
  restaurants: AdminRestaurant[];
  buses: AdminBus[];
  routes: AdminRoute[];
  stops: AdminStop[];
  orders: AdminOrder[];
  team: AdminTeamMember[];
  admins: AdminAccount[];
  colleges: AdminCollege[];
  companies: AdminCompany[];
  coupons: AdminCoupon[];
  activity: AdminActivity[];
  financeSettings: FinanceSettings;
  platformSettings: PlatformSettings;
}
