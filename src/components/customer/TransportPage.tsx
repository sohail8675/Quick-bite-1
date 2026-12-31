import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Utensils,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BUS_SERVICE_META, BUS_SERVICE_ORDER, getRouteService } from '../../data/services';
import type { BusServiceType } from '../../types';
import {
  Badge,
  DemoNotice,
  EmptyState,
  ServiceBadge,
  ServiceIcon,
  cx,
} from './customerUI';

interface TransportPageProps {
  selectedService: BusServiceType;
  onSelectService: (service: BusServiceType) => void;
  onUseRoute: (routeId: string, stopId?: string) => void;
}

export const TransportPage: React.FC<TransportPageProps> = ({
  selectedService,
  onSelectService,
  onUseRoute,
}) => {
  const { currentCustomer, companies, routes, restaurants } = useApp();
  const [query, setQuery] = useState('');
  const [inspectedRouteId, setInspectedRouteId] = useState<string | null>(null);

  const company = companies.find((item) => item.id === currentCustomer?.companyId);
  const companyRoutes = routes.filter((route) => route.companyId === currentCustomer?.companyId);
  const serviceRoutes = companyRoutes.filter((route) => getRouteService(route) === selectedService);
  const inspectedRoute = routes.find((route) => route.id === inspectedRouteId);

  const filteredRoutes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return serviceRoutes;
    return serviceRoutes.filter((route) =>
      `${route.name} ${route.busNumber} ${route.routeNumber} ${route.departurePoint} ${route.stops.map((stop) => `${stop.name} ${stop.landmark}`).join(' ')}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [query, serviceRoutes]);

  const chooseService = (service: BusServiceType) => {
    setInspectedRouteId(null);
    setQuery('');
    onSelectService(service);
  };

  if (inspectedRoute && inspectedRoute.companyId === currentCustomer?.companyId) {
    const routeService = getRouteService(inspectedRoute);
    return (
      <div className="space-y-6">
        <button type="button" onClick={() => setInspectedRouteId(null)} className="inline-flex items-center gap-2 text-sm font-bold text-stone-500 transition hover:text-orange-700">
          <ArrowLeft className="h-4 w-4" /> Back to transport services
        </button>
        <section className="overflow-hidden rounded-[28px] bg-[#173c38] text-white shadow-[0_18px_50px_-24px_rgba(23,60,56,0.65)]">
          <div className="p-6 @sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ServiceBadge service={routeService} subtle />
              <Badge tone="neutral" className="bg-white/10 text-emerald-50 ring-white/15">{inspectedRoute.busNumber} · {inspectedRoute.routeNumber}</Badge>
            </div>
            <h1 className="mt-5 max-w-2xl font-display text-3xl font-black tracking-tight @sm:text-4xl">{inspectedRoute.name}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-50/70">{BUS_SERVICE_META[routeService].detail}</p>
            <div className="mt-6 grid gap-3 @sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-100/60"><MapPin className="h-4 w-4" /> Boarding point</span>
                <p className="mt-2 text-sm font-semibold text-white">{inspectedRoute.departurePoint}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-100/60"><Clock className="h-4 w-4" /> Sample departure</span>
                <p className="mt-2 text-sm font-semibold text-white">{inspectedRoute.departureTime}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/10 px-6 py-4 @sm:px-8">
            <span className="text-xs text-emerald-50/60">{inspectedRoute.stops.length} sample stops · first stop is the default handover</span>
            <button type="button" onClick={() => onUseRoute(inspectedRoute.id, inspectedRoute.stops[0]?.id)} className="inline-flex items-center gap-2 rounded-xl bg-orange-400 px-4 py-2.5 text-sm font-extrabold text-stone-950 transition hover:bg-orange-300">
              Order for this route <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div><h2 className="text-xl font-extrabold tracking-tight text-stone-900">Stop-by-stop handover</h2><p className="mt-1 text-sm text-stone-500">Choose the stop you want to use for a demo order.</p></div>
            <span className="hidden text-xs font-semibold text-stone-400 @sm:block">{company?.name}</span>
          </div>
          <div className="relative space-y-3 before:absolute before:bottom-6 before:left-[22px] before:top-6 before:w-px before:bg-stone-300">
            {inspectedRoute.stops.map((stop) => {
              const stopRestaurants = restaurants.filter((restaurant) => restaurant.stopId === stop.id);
              return (
                <article key={stop.id} className="relative ml-0 rounded-2xl border border-stone-200 bg-white p-4 pl-14 shadow-sm @sm:p-5 @sm:pl-16">
                  <div className={cx('absolute left-3 top-5 flex h-5 w-5 items-center justify-center rounded-full border-4 border-white text-[10px] font-black @sm:left-4', stop.stopOrder === 1 ? 'bg-orange-500 text-white' : 'bg-stone-300 text-stone-600')}>
                    {stop.stopOrder}
                  </div>
                  <div className="flex flex-col gap-3 @sm:flex-row @sm:items-start @sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-extrabold text-stone-900">{stop.name}</h3>
                        {stop.stopOrder === 1 && <Badge tone="orange"><CheckCircle2 className="h-3 w-3" /> Default handover</Badge>}
                      </div>
                      <p className="mt-1.5 text-sm text-stone-500">{stop.landmark || 'Designated drop location'}</p>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-stone-400">
                        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> +{stop.estimatedMinutesFromDeparture} min from departure</span>
                        {stopRestaurants.length > 0 && <span className="inline-flex items-center gap-1"><Utensils className="h-3.5 w-3.5" /> {stopRestaurants.map((restaurant) => restaurant.name).join(', ')}</span>}
                      </div>
                    </div>
                    <button type="button" onClick={() => onUseRoute(inspectedRoute.id, stop.id)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-extrabold text-orange-800 transition hover:bg-orange-100">
                      Use this stop <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        <DemoNotice><strong>Sample schedule:</strong> stop times and landmarks are illustrative. This panel does not provide live GPS tracking or send transport alerts.</DemoNotice>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-5 rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm @sm:flex-row @sm:items-end @sm:justify-between @sm:p-8">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-orange-700"><Bus className="h-3.5 w-3.5" /> Transport explorer</div>
          <h1 className="font-display text-3xl font-black tracking-tight text-stone-900 @sm:text-4xl">Find your way to the next bite.</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-500">Compare service types, inspect every stop, and choose a handover point for your next demo order.</p>
        </div>
        <div className="rounded-2xl bg-stone-50 px-4 py-3 text-xs text-stone-500"><strong className="block text-sm text-stone-900">{company?.name || 'Workplace'}</strong><span className="mt-1 block">{companyRoutes.length} routes in this company</span></div>
      </section>

      <section>
        <div className="grid grid-cols-2 gap-3 @lg:grid-cols-4">
          {BUS_SERVICE_ORDER.map((service) => {
            const active = selectedService === service;
            const count = companyRoutes.filter((route) => getRouteService(route) === service).length;
            return (
              <button type="button" key={service} aria-pressed={active} onClick={() => chooseService(service)} className={cx('rounded-2xl border p-4 text-left transition', active ? 'border-orange-400 bg-orange-50' : 'border-stone-200 bg-white hover:border-orange-200')}>
                <div className="flex items-center justify-between"><div className={cx('flex h-10 w-10 items-center justify-center rounded-xl', active ? 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-500')}><ServiceIcon service={service} /></div><span className="text-xs font-bold text-stone-400">{count} {count === 1 ? 'route' : 'routes'}</span></div>
                <h2 className="mt-3 text-sm font-extrabold text-stone-900">{BUS_SERVICE_META[service].name}</h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500">{BUS_SERVICE_META[service].description}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 @sm:flex-row @sm:items-center @sm:justify-between">
          <div><h2 className="text-xl font-extrabold tracking-tight text-stone-900">{BUS_SERVICE_META[selectedService].name} routes</h2><p className="mt-1 text-sm text-stone-500">{BUS_SERVICE_META[selectedService].detail}</p></div>
          <div className="relative w-full @sm:max-w-xs"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a stop or route" className="h-11 w-full rounded-xl border border-stone-200 bg-white pl-10 pr-3 text-sm focus:border-orange-400 focus:outline-none" /></div>
        </div>
        {filteredRoutes.length === 0 ? (
          <EmptyState icon={<Search className="h-7 w-7" />} title="No matching routes" description="Try another stop name, or choose a different transport service." action={<button type="button" onClick={() => setQuery('')} className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-700">Clear search</button>} />
        ) : (
          <div className="grid gap-4 @lg:grid-cols-2">
            {filteredRoutes.map((route) => {
              const firstStop = route.stops.find((stop) => stop.stopOrder === 1) || route.stops[0];
              return (
                <article key={route.id} className="flex flex-col rounded-3xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-orange-200 hover:shadow-md @sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div><div className="flex flex-wrap items-center gap-2"><ServiceBadge service={selectedService} /><span className="text-xs font-bold text-stone-400">{route.busNumber}</span></div><h3 className="mt-3 text-lg font-extrabold tracking-tight text-stone-900">{route.name}</h3><p className="mt-1 text-xs font-semibold text-stone-400">{route.routeNumber}</p></div>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-stone-100 text-stone-500"><Bus className="h-5 w-5" /></div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-stone-50 p-3 text-xs">
                    <div><span className="flex items-center gap-1 text-stone-400"><Clock className="h-3.5 w-3.5" /> Departure</span><strong className="mt-1.5 block text-stone-800">{route.departureTime}</strong></div>
                    <div><span className="flex items-center gap-1 text-stone-400"><MapPin className="h-3.5 w-3.5" /> Stops</span><strong className="mt-1.5 block text-stone-800">{route.stops.length} sample stops</strong></div>
                  </div>
                  <div className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-stone-500"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" /><span><strong className="text-stone-700">First handover:</strong> {firstStop?.name || 'To be configured'}</span></div>
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
                    <button type="button" onClick={() => setInspectedRouteId(route.id)} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-xs font-extrabold text-stone-700 transition hover:border-orange-300 hover:text-orange-700">View stops <ArrowRight className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => onUseRoute(route.id, firstStop?.id)} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 text-xs font-extrabold text-white transition hover:bg-stone-800">Use route <ArrowRight className="h-3.5 w-3.5" /></button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <DemoNotice><strong>Demo transport catalogue:</strong> routes and stop details are sample data. Use a route to carry its service, stop, and handover details into checkout.</DemoNotice>
    </div>
  );
};
