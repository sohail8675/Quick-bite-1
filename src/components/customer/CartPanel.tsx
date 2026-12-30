import React, { useId } from 'react';
import {
  ArrowRight,
  Clock,
  MapPin,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BUS_SERVICE_META, BUS_SERVICE_ORDER, getRouteService, getServiceFee } from '../../data/services';
import type { BusServiceType } from '../../types';
import {
  CloseButton,
  DemoNotice,
  QuantityControl,
  ServiceIcon,
  cx,
  money,
} from './customerUI';

interface CartPanelProps {
  selectedService: BusServiceType;
  selectedRouteId: string;
  selectedStopId: string;
  deliveryNote: string;
  onServiceChange: (service: BusServiceType) => void;
  onRouteChange: (routeId: string) => void;
  onStopChange: (stopId: string) => void;
  onNoteChange: (note: string) => void;
  onCheckout: () => void;
  onBrowse: () => void;
  onBrowseTransport: () => void;
  onClose?: () => void;
}

export const CartPanel: React.FC<CartPanelProps> = ({
  selectedService,
  selectedRouteId,
  selectedStopId,
  deliveryNote,
  onServiceChange,
  onRouteChange,
  onStopChange,
  onNoteChange,
  onCheckout,
  onBrowse,
  onBrowseTransport,
  onClose,
}) => {
  const { currentCustomer, routes, restaurants, cart, updateCartQuantity, clearCart } = useApp();
  // The desktop sidebar and mobile drawer can be mounted together.
  const deliveryNoteId = useId();
  const companyRoutes = routes.filter((route) => route.companyId === currentCustomer?.companyId);
  const serviceRoutes = companyRoutes.filter((route) => getRouteService(route) === selectedService);
  const activeRoute = serviceRoutes.find((route) => route.id === selectedRouteId) || serviceRoutes[0];
  const activeStop = activeRoute?.stops.find((stop) => stop.id === selectedStopId) || activeRoute?.stops.find((stop) => stop.stopOrder === 1) || activeRoute?.stops[0];
  const restaurant = restaurants.find((item) => item.id === cart.restaurantId);
  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const fee = getServiceFee(selectedService);
  const total = subtotal + (cart.items.length > 0 ? fee : 0);
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-stone-200/80 px-5 py-5">
        <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700"><ShoppingBag className="h-5 w-5" /></span><div><h2 className="text-lg font-extrabold tracking-tight text-stone-900">Your bag</h2><p className="mt-0.5 text-xs text-stone-400">{itemCount} {itemCount === 1 ? 'item' : 'items'} · {restaurant?.name || 'No kitchen selected'}</p></div></div>
        {onClose && <CloseButton onClick={onClose} />}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {cart.items.length === 0 ? (
          <div className="flex h-full min-h-64 flex-col items-center justify-center text-center"><span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-stone-100 text-stone-400"><ShoppingBag className="h-7 w-7" /></span><h3 className="mt-4 text-base font-extrabold text-stone-800">Your bag is waiting</h3><p className="mt-2 max-w-xs text-sm leading-relaxed text-stone-500">Add a dish from a workplace kitchen to start a demo order.</p><button type="button" onClick={onBrowse} className="mt-5 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white">Browse the menu</button></div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-3">
              {cart.items.map((item) => (
                <div key={item.menuItemId} className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3">
                  <div className="min-w-0 flex-1"><div className="flex items-center gap-1.5"><span className={cx('h-2 w-2 rounded-full border', item.isVeg ? 'border-emerald-600 bg-emerald-600' : 'border-rose-600 bg-rose-600')} /><span className="truncate text-sm font-bold text-stone-800">{item.name}</span></div><span className="mt-1 block text-xs text-stone-400">{money(item.price)} each</span></div>
                  <QuantityControl compact quantity={item.quantity} onChange={(delta) => updateCartQuantity(item.menuItemId, delta)} />
                  <strong className="w-14 text-right text-sm font-black text-stone-900">{money(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>
            <button type="button" onClick={clearCart} className="text-xs font-bold text-stone-400 transition hover:text-rose-600">Clear bag</button>

            <section className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4">
              <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><ServiceIcon service={selectedService} className="h-4 w-4 text-orange-700" /><h3 className="text-sm font-extrabold text-orange-950">Handover details</h3></div><span className="text-xs font-bold text-orange-700">{money(fee)} fee</span></div>
              <label className="mt-4 block text-[11px] font-bold uppercase tracking-wider text-orange-800/70">Service</label>
              <select value={selectedService} onChange={(event) => onServiceChange(event.target.value as BusServiceType)} className="mt-1.5 h-10 w-full rounded-xl border border-orange-200 bg-white px-3 text-sm font-semibold text-stone-800 focus:border-orange-500 focus:outline-none">{BUS_SERVICE_ORDER.map((service) => <option key={service} value={service}>{BUS_SERVICE_META[service].name}</option>)}</select>
              <label className="mt-3 block text-[11px] font-bold uppercase tracking-wider text-orange-800/70">Route</label>
              {serviceRoutes.length > 0 ? <select value={activeRoute?.id || ''} onChange={(event) => onRouteChange(event.target.value)} className="mt-1.5 h-10 w-full rounded-xl border border-orange-200 bg-white px-3 text-sm font-semibold text-stone-800 focus:border-orange-500 focus:outline-none">{serviceRoutes.map((route) => <option key={route.id} value={route.id}>{route.busNumber} · {route.name}</option>)}</select> : <button type="button" onClick={onBrowseTransport} className="mt-1.5 flex w-full items-center justify-between rounded-xl border border-orange-200 bg-white px-3 py-2.5 text-left text-sm font-bold text-orange-800">Choose a route <ArrowRight className="h-4 w-4" /></button>}
              {activeRoute && <><label className="mt-3 block text-[11px] font-bold uppercase tracking-wider text-orange-800/70">Handover stop</label><select value={activeStop?.id || ''} onChange={(event) => onStopChange(event.target.value)} className="mt-1.5 h-10 w-full rounded-xl border border-orange-200 bg-white px-3 text-sm font-semibold text-stone-800 focus:border-orange-500 focus:outline-none">{activeRoute.stops.map((stop) => <option key={stop.id} value={stop.id}>Stop {stop.stopOrder}: {stop.name.replace(/^Stop \d+: /, '')}</option>)}</select><div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-orange-900/70"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{activeStop?.landmark || 'Designated handover point'} · sample departure {activeRoute.departureTime}</span></div></>}
            </section>

            <div><label htmlFor={deliveryNoteId} className="text-xs font-bold text-stone-600">Handover note <span className="font-normal text-stone-400">(optional)</span></label><input id={deliveryNoteId} value={deliveryNote} onChange={(event) => onNoteChange(event.target.value)} placeholder="e.g. Window seat 12B" className="mt-2 h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-orange-400 focus:outline-none" /></div>
          </div>
        )}
      </div>

      {cart.items.length > 0 && <div className="border-t border-stone-200 bg-white px-5 py-5"><div className="space-y-2 text-sm"><div className="flex justify-between text-stone-500"><span>Items subtotal</span><span>{money(subtotal)}</span></div><div className="flex justify-between text-stone-500"><span>{BUS_SERVICE_META[selectedService].name} fee</span><span>{money(fee)}</span></div><div className="flex justify-between border-t border-stone-100 pt-3 text-base font-black text-stone-900"><span>Demo total</span><span>{money(total)}</span></div></div><button type="button" disabled={!activeRoute || !activeStop} onClick={onCheckout} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 text-sm font-extrabold text-stone-950 shadow-sm transition hover:bg-orange-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400">Review demo checkout <ArrowRight className="h-4 w-4" /></button><p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-stone-400"><Clock className="h-3 w-3" /> No real payment will be collected</p></div>}
      {cart.items.length === 0 && <div className="border-t border-stone-200 p-5"><DemoNotice>Your bag is stored only in this browser demo.</DemoNotice></div>}
    </div>
  );
};
