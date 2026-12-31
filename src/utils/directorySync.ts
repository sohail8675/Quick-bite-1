import type { BusRoute, Company, EmployeeCustomer, Restaurant } from '../types';
import { getRouteService } from '../data/services';
import type {
  AdminCustomer,
  AdminOrder,
  AdminRestaurant,
} from '../components/admin/adminTypes';
import type {
  BusCategory,
  OpsJourney,
  OpsRestaurant,
  OpsStop,
} from '../components/ops/opsTypes';

const SERVICE_TO_BUS_CATEGORY: Record<ReturnType<typeof getRouteService>, BusCategory> = {
  LOCAL: 'Local Bus',
  COLLEGE: 'College Bus',
  RTC: 'RTC Bus',
  COMPANY: 'Company Bus',
};

const CORE_JOURNEY_PREFIX = 'QB-JRN-CORE-';

const customerAccountStatus = (customer: EmployeeCustomer, previous?: AdminCustomer): AdminCustomer['status'] => {
  if (customer.status === 'ACTIVE') return 'Active';
  if (customer.status === 'INACTIVE') return 'Inactive';
  if (customer.status === 'SUSPENDED') return 'Suspended';
  return previous?.status || 'Active';
};

const restaurantAccountStatus = (restaurant: Restaurant, previous?: AdminRestaurant): AdminRestaurant['status'] => {
  if (restaurant.status === 'ACTIVE') return 'Active';
  if (restaurant.status === 'INACTIVE') return 'Inactive';
  if (restaurant.status === 'ON_HOLD') return 'Suspended';
  return previous?.status || 'Active';
};

type RestaurantAvailability = 'Open' | 'Busy' | 'Closed' | 'Unavailable';

const restaurantAvailability = (
  restaurant: Restaurant,
  previous?: { availability: RestaurantAvailability },
): 'Open' | 'Busy' | 'Closed' => {
  if (restaurant.status === 'INACTIVE' || restaurant.status === 'ON_HOLD') return 'Closed';
  if (restaurant.status) return 'Open';
  if (previous?.availability === 'Closed' || previous?.availability === 'Unavailable') return 'Closed';
  if (previous?.availability === 'Busy') return 'Busy';
  return 'Open';
};

const menuPrepTime = (restaurant: Restaurant, fallback: number): number => {
  if (!restaurant.menu.length) return fallback;
  return Math.round(restaurant.menu.reduce((sum, item) => sum + item.prepTimeMinutes, 0) / restaurant.menu.length);
};

/** Convert the canonical employee record without discarding Admin-only report fields. */
export const customerToAdminCustomer = (
  customer: EmployeeCustomer,
  previous: AdminCustomer | undefined,
  companies: Company[],
): AdminCustomer => {
  const company = companies.find((item) => item.id === customer.companyId);
  return {
    id: customer.id,
    name: customer.name,
    type: previous?.type || (customer.preferredDeliveryType === 'COMPANY_DELIVERY' ? 'Company Employee' : 'Private Bus Passenger'),
    mobile: customer.phone,
    email: customer.email || previous?.email || '',
    institution: company?.name || customer.department || previous?.institution || 'Workplace demo',
    totalOrders: previous?.totalOrders || 0,
    totalSpent: previous?.totalSpent || 0,
    status: customerAccountStatus(customer, previous),
    joinedAt: customer.registeredDate || previous?.joinedAt || new Date().toISOString(),
    city: company?.address || previous?.city || 'Demo city',
  };
};

/** Convert the canonical kitchen record, including its current menu preparation time. */
export const restaurantToAdminRestaurant = (
  restaurant: Restaurant,
  previous: AdminRestaurant | undefined,
  routes: BusRoute[],
  companies: Company[],
): AdminRestaurant => {
  const route = routes.find((item) => item.id === restaurant.routeId);
  const company = companies.find((item) => item.id === restaurant.companyId);
  return {
    id: restaurant.id,
    name: restaurant.name,
    owner: restaurant.contactPerson || previous?.owner || 'Kitchen Partner',
    contact: restaurant.phone,
    email: restaurant.email || previous?.email || '',
    category: restaurant.cuisine,
    radiusMeters: previous?.radiusMeters || 500,
    assignedStops: restaurant.stopId ? [restaurant.stopId] : route?.stops.map((stop) => stop.id) || previous?.assignedStops || [],
    prepTimeMinutes: menuPrepTime(restaurant, previous?.prepTimeMinutes || 15),
    availability: restaurantAvailability(restaurant, previous),
    verification: previous?.verification || 'Verified',
    status: restaurantAccountStatus(restaurant, previous),
    commissionPct: previous?.commissionPct || 12,
    rating: restaurant.rating,
    totalOrders: previous?.totalOrders || 0,
    revenue: previous?.revenue || 0,
    area: company?.address || previous?.area || 'Workplace demo',
    image: restaurant.image,
    joinedAt: restaurant.createdAt || previous?.joinedAt || new Date().toISOString(),
  };
};

/** Operations uses the same kitchen identity and stop mapping for coverage checks. */
export const restaurantToOpsRestaurant = (
  restaurant: Restaurant,
  previous: OpsRestaurant | undefined,
  routes: BusRoute[],
): OpsRestaurant => {
  const route = routes.find((item) => item.id === restaurant.routeId);
  const stopId = restaurant.stopId || route?.stops[0]?.id;
  const availability = restaurantAvailability(restaurant, previous);
  return {
    id: restaurant.id,
    name: restaurant.name,
    category: restaurant.cuisine,
    distanceMeters: previous?.distanceMeters ?? 250,
    radiusMeters: previous?.radiusMeters ?? 500,
    availability,
    mappedStopIds: stopId ? [stopId] : previous?.mappedStopIds || [],
    overrideStopIds: previous?.overrideStopIds || [],
    prepTimeMinutes: menuPrepTime(restaurant, previous?.prepTimeMinutes || 15),
    contact: restaurant.phone,
  };
};

const departureMinutes = (value: string): number => {
  const match = value.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return 12 * 60;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]?.toUpperCase();
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

const formatMinutes = (value: number): string => {
  const normalized = ((Math.round(value) % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, '0')}:${String(normalized % 60).padStart(2, '0')}`;
};

/**
 * Add canonical routes as Operations journeys while retaining the simulated
 * historical journeys. Existing delays, statuses and ETAs are preserved.
 */
export const syncOpsTransport = (
  previous: { journeys: OpsJourney[]; stops: OpsStop[] },
  routes: BusRoute[],
): { journeys: OpsJourney[]; stops: OpsStop[] } => {
  const canonicalRoutes = routes.filter((route) => route.stops.length > 0);
  const canonicalRouteIds = new Set(canonicalRoutes.map((route) => route.id));
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const canonicalJourneys = canonicalRoutes.map((route): OpsJourney => {
    const previousJourney = previous.journeys.find((journey) => journey.routeId === route.id);
    const journeyId = `${CORE_JOURNEY_PREFIX}${route.id}`;
    const category = SERVICE_TO_BUS_CATEGORY[getRouteService(route)];
    const busId = route.busNumber || route.id;
    const busName = route.busNumber || route.routeNumber || route.name;
    const departure = departureMinutes(route.departureTime);
    const delayMinutes = previousJourney?.delayMinutes || 0;
    const stops = route.stops.map((stop, index): OpsStop => {
      const previousStop = previousJourney?.stops.find((item) => item.id === stop.id)
        || previousJourney?.stops.find((item) => item.stopOrder === stop.stopOrder);
      const eta = previousStop?.eta || formatMinutes(departure + (index + 1) * 9 + delayMinutes);
      return {
        id: stop.id,
        name: stop.name,
        landmark: stop.landmark,
        routeId: route.id,
        routeName: route.name,
        busId,
        busName,
        busCategory: category,
        journeyId,
        stopOrder: stop.stopOrder,
        eta,
        etaMinutes: previousStop?.etaMinutes ?? Math.max(0, Math.round(departure + (index + 1) * 9 + delayMinutes - nowMinutes)),
        haltSeconds: previousStop?.haltSeconds || 60,
      };
    });
    return {
      id: journeyId,
      busId,
      busName,
      registration: route.busNumber || route.id,
      category,
      routeId: route.id,
      routeName: route.name,
      start: route.departurePoint,
      destination: stops[stops.length - 1]?.name || route.name,
      departure: formatMinutes(departure),
      expectedArrival: stops[stops.length - 1]?.eta || formatMinutes(departure),
      stops,
      delayMinutes,
      status: previousJourney?.status || 'Scheduled',
      simulated: true,
      lastRefreshedAt: previousJourney?.lastRefreshedAt,
    };
  });
  const canonicalStops = canonicalJourneys.flatMap((journey) => journey.stops);
  const historicalJourneys = previous.journeys.filter((journey) =>
    !journey.id.startsWith(CORE_JOURNEY_PREFIX) && !canonicalRouteIds.has(journey.routeId));
  const historicalStops = previous.stops.filter((stop) =>
    !stop.journeyId.startsWith(CORE_JOURNEY_PREFIX) && !canonicalRouteIds.has(stop.routeId));
  return {
    journeys: [...canonicalJourneys, ...historicalJourneys],
    stops: [...canonicalStops, ...historicalStops],
  };
};

/** Recalculate Admin rollups from the same order collection shown in its monitor. */
export const rollupAdminDirectory = (
  customers: AdminCustomer[],
  restaurants: AdminRestaurant[],
  orders: AdminOrder[],
): { customers: AdminCustomer[]; restaurants: AdminRestaurant[] } => {
  const customerTotals = new Map<string, { count: number; spent: number }>();
  const restaurantTotals = new Map<string, { count: number; revenue: number }>();
  orders.forEach((order) => {
    if (order.status === 'Delivered' || order.status === 'Out for Delivery') {
      const current = customerTotals.get(order.customerId) || { count: 0, spent: 0 };
      customerTotals.set(order.customerId, { count: current.count + 1, spent: current.spent + order.amount });
    }
    const current = restaurantTotals.get(order.restaurantId) || { count: 0, revenue: 0 };
    restaurantTotals.set(order.restaurantId, { count: current.count + 1, revenue: current.revenue + order.amount });
  });
  return {
    customers: customers.map((customer) => {
      const total = customerTotals.get(customer.id);
      return { ...customer, totalOrders: total?.count || 0, totalSpent: total?.spent || 0 };
    }),
    restaurants: restaurants.map((restaurant) => {
      const total = restaurantTotals.get(restaurant.id);
      return { ...restaurant, totalOrders: total?.count || 0, revenue: total?.revenue || 0 };
    }),
  };
};
