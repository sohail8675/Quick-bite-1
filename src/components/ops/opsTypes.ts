export type OpsPage = 'dashboard' | 'stops' | 'arrivals' | 'deliveries' | 'manifests' | 'missed' | 'notifications';

export type BusCategory = 'Local Bus' | 'College Bus' | 'RTC Bus' | 'Company Bus';

export type OrderStatus =
  | 'PLACED'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY'
  | 'QB_ASSIGNED'
  | 'COLLECTED'
  | 'BUS_APPROACHING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'MISSED'
  | 'REJECTED'
  | 'CANCELLED';

export type JourneyStatus = 'Scheduled' | 'Started' | 'Delayed' | 'Approaching Stop' | 'Arrived' | 'Completed' | 'Cancelled';

export type Priority = 'Critical' | 'High' | 'Normal';

export interface OpsRestaurant {
  id: string;
  name: string;
  category: string;
  distanceMeters: number;
  radiusMeters: number;
  availability: 'Open' | 'Busy' | 'Closed' | 'Unavailable';
  mappedStopIds: string[];
  overrideStopIds: string[];
  prepTimeMinutes: number;
  contact: string;
}

export interface OpsStop {
  id: string;
  name: string;
  landmark: string;
  routeId: string;
  routeName: string;
  busId: string;
  busName: string;
  busCategory: BusCategory;
  journeyId: string;
  stopOrder: number;
  eta: string; // HH:MM
  etaMinutes: number;
  haltSeconds: number;
}

export interface OpsOrder {
  id: string;
  customerId: string;
  customerName: string;
  restaurantId: string;
  restaurantName: string;
  busId: string;
  busName: string;
  busRegistration: string;
  busCategory: BusCategory;
  routeId: string;
  routeName: string;
  journeyId: string;
  stopId: string;
  stopName: string;
  boardingPoint: string;
  eta: string;
  etaMinutes: number;
  haltSeconds: number;
  items: { name: string; qty: number; price: number }[];
  amount: number;
  paymentMethod: 'UPI' | 'Card' | 'Cash' | 'Wallet' | 'Demo';
  paymentStatus: 'Paid' | 'Pending';
  status: OrderStatus;
  handoverCode: string;
  assignedStaffId: string | null;
  manifestId: string | null;
  placedAt: string;
  updatedAt: string;
  statusHistory: { status: OrderStatus; at: string; actor: string; remark?: string }[];
  missedReason?: string;
  responsibleEmployeeId?: string;
  resolutionStatus?: 'Open' | 'Resolved' | 'Refunded' | 'Rescheduled';
  resolutionNote?: string;
}

export interface OpsJourney {
  id: string;
  busId: string;
  busName: string;
  registration: string;
  category: BusCategory;
  routeId: string;
  routeName: string;
  start: string;
  destination: string;
  departure: string;
  expectedArrival: string;
  stops: OpsStop[];
  delayMinutes: number;
  status: JourneyStatus;
  simulated: true;
  lastRefreshedAt?: string;
}

export interface OpsStaff {
  id: string;
  name: string;
  role: 'City Coordinator' | 'Stop Supervisor' | 'Delivery Executive';
  area: string;
  routes: string[];
  availability: 'Available' | 'On Duty' | 'Off Duty';
  phone: string;
}

export interface OpsManifest {
  id: string;
  journeyId: string;
  busId: string;
  busName: string;
  routeName: string;
  stopId: string;
  stopName: string;
  eta: string;
  orderIds: string[];
  createdAt: string;
  open: boolean;
  verifiedOrderIds: string[];
  handoverConfirmed: boolean;
}

export interface OpsNotification {
  id: string;
  type: 'New Order' | 'Restaurant Acceptance' | 'Preparation Delay' | 'Ready for Pickup' |
    'Bus Arrival' | 'Bus Delay' | 'Pending Assignment' | 'Order at Risk' | 'Missed Delivery' | 'Delivery Completed';
  priority: Priority;
  title: string;
  message: string;
  at: string;
  read: boolean;
  orderId?: string;
  journeyId?: string;
}

export interface OpsAuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface OpsDataset {
  orders: OpsOrder[];
  journeys: OpsJourney[];
  stops: OpsStop[];
  restaurants: OpsRestaurant[];
  staff: OpsStaff[];
  manifests: OpsManifest[];
  notifications: OpsNotification[];
  audit: OpsAuditEntry[];
}
