import type { BusRoute, BusServiceType, Order } from '../types';

export const BUS_SERVICE_ORDER: BusServiceType[] = ['LOCAL', 'COLLEGE', 'RTC', 'COMPANY'];

export const BUS_SERVICE_META: Record<
  BusServiceType,
  { name: string; shortName: string; description: string; detail: string; fee: number }
> = {
  LOCAL: {
    name: 'Local Bus',
    shortName: 'Local',
    description: 'Neighbourhood stops and everyday handover points.',
    detail: 'Ideal for local commutes, market areas and nearby residential stops.',
    fee: 15,
  },
  COLLEGE: {
    name: 'College Bus',
    shortName: 'College',
    description: 'Campus and student-area routes for easy pickup.',
    detail: 'Designed for campus gates, hostels and student neighbourhoods.',
    fee: 10,
  },
  RTC: {
    name: 'RTC Bus',
    shortName: 'RTC',
    description: 'State transport stops along the intercity corridor.',
    detail: 'Explore RTC terminals, junction stops and longer-distance routes.',
    fee: 15,
  },
  COMPANY: {
    name: 'Company Bus',
    shortName: 'Company',
    description: 'Workplace shuttles with gate and campus handovers.',
    detail: 'Company shuttle bays, office gates and workplace transit stops.',
    fee: 10,
  },
};

export const getRouteService = (route?: BusRoute | null): BusServiceType =>
  route?.serviceType || 'LOCAL';

export const getOrderService = (order: Order, routes: BusRoute[]): BusServiceType => {
  if (order.serviceType) return order.serviceType;
  const route = routes.find((item) => item.id === order.routeId);
  if (route) return getRouteService(route);
  // Older saved orders predate the four-service model.
  return order.deliveryType === 'COMPANY_DELIVERY' ? 'COMPANY' : 'LOCAL';
};

export const getServiceFee = (service: BusServiceType): number =>
  BUS_SERVICE_META[service]?.fee ?? 15;

export const getServiceLabel = (service: BusServiceType): string =>
  BUS_SERVICE_META[service]?.name || 'Local Bus';
