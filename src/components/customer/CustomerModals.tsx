import React, { useState } from 'react';
import {
  ArrowRight,
  Bus,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Receipt,
  Store,
  Utensils,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BUS_SERVICE_META, getOrderService, getServiceFee } from '../../data/services';
import type { BusRoute, BusServiceType, BusStop, Order } from '../../types';
import type { MenuItemWithRestaurant } from './customerTypes';
import {
  AddButton,
  Badge,
  CloseButton,
  DemoNotice,
  Modal,
  QuantityControl,
  ServiceBadge,
  StatusBadge,
  cx,
  money,
  statusLabel,
} from './customerUI';

export const ProductDetailsModal: React.FC<{
  item: MenuItemWithRestaurant;
  onClose: () => void;
  onAdd: (restaurantId: string, item: MenuItemWithRestaurant) => void;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
}> = ({ item, onClose, onAdd, onUpdateQuantity }) => {
  const { cart } = useApp();
  const inCart = cart.items.find((cartItem) => cartItem.menuItemId === item.id);
  const available = item.available !== false;

  return (
    <Modal onClose={onClose} label={`${item.name} details`} className="max-w-xl overflow-hidden">
      <div className="relative h-56 bg-stone-100 @sm:h-64">
        <img src={item.image} alt={item.name} referrerPolicy="no-referrer" className={cx('h-full w-full object-cover', !available && 'grayscale opacity-60')} />
        <div className="absolute right-4 top-4"><CloseButton onClick={onClose} label="Close item details" /></div>
        <div className="absolute bottom-4 left-4"><Badge tone={item.isVeg ? 'green' : 'red'}>{item.isVeg ? 'Vegetarian' : 'Non-vegetarian'}</Badge></div>
      </div>
      <div className="p-6">
        <div className="flex items-start justify-between gap-4"><div><Badge tone="orange">{item.category}</Badge><h2 className="mt-3 font-display text-2xl font-black tracking-tight text-stone-900">{item.name}</h2><p className="mt-1 flex items-center gap-1.5 text-sm text-stone-500"><Store className="h-4 w-4" /> {item.restaurantName}</p></div><strong className="shrink-0 text-2xl font-black text-stone-900">{money(item.price)}</strong></div>
        <p className="mt-4 rounded-2xl bg-stone-50 p-4 text-sm leading-relaxed text-stone-600">{item.description || 'Freshly prepared workplace kitchen special.'}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs"><div className="flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-stone-600"><Clock className="h-4 w-4 text-orange-500" /><span>Prep time <strong className="ml-1 text-stone-900">{item.prepTimeMinutes || 10} min</strong></span></div><div className="flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-stone-600"><Utensils className="h-4 w-4 text-orange-500" /><span>Kitchen <strong className="ml-1 truncate text-stone-900">{item.restaurantName}</strong></span></div></div>
        <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-5">
          <div><span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400">Item price</span><strong className="mt-1 block text-xl font-black text-stone-900">{money(item.price)}</strong></div>
          {available ? inCart ? <QuantityControl quantity={inCart.quantity} onChange={(delta) => onUpdateQuantity(item.id, delta)} /> : <AddButton label="Add to bag" onClick={() => onAdd(item.restaurantId, item)} /> : <button type="button" disabled className="rounded-xl bg-stone-200 px-5 py-3 text-sm font-bold text-stone-400">Currently sold out</button>}
        </div>
      </div>
    </Modal>
  );
};

const ORDER_STEPS = [
  { key: 'placed', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'cooking', label: 'Preparing' },
  { key: 'out_for_delivery', label: 'Handover' },
  { key: 'delivered', label: 'Delivered' },
] as const;

export const OrderDetailsModal: React.FC<{
  order: Order;
  onClose: () => void;
  onNotify: (message: string) => void;
}> = ({ order, onClose, onNotify }) => {
  const { routes } = useApp();
  const [copied, setCopied] = useState(false);
  const service = getOrderService(order, routes);
  const route = routes.find((item) => item.id === order.routeId);
  const currentStep = ORDER_STEPS.findIndex((step) => step.key === order.status);
  const isDemoCheckout = order.isDemo || order.paymentMethod?.toLowerCase().includes('demo');

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(order.handoverCode);
      setCopied(true);
      onNotify('Demo handover code copied.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard access is unavailable in this browser.');
    }
  };

  return (
    <Modal onClose={onClose} label={`Order ${order.id} details`} className="max-w-2xl">
      <div className="flex items-start justify-between gap-4 border-b border-stone-200 bg-stone-50/80 px-6 py-5"><div><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-black text-stone-500">{order.id}</span><StatusBadge status={order.status} /></div><h2 className="mt-2 text-xl font-extrabold tracking-tight text-stone-900">{order.restaurantName}</h2><p className="mt-1 flex items-center gap-1.5 text-xs text-stone-400"><Calendar className="h-3.5 w-3.5" /> {order.createdAt}</p></div><CloseButton onClick={onClose} /></div>
      <div className="space-y-5 p-6">
        <section className="rounded-2xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-extrabold text-stone-900">Order progress</h3><span className="text-xs font-bold text-orange-700">{statusLabel(order.status)}</span></div>
          {order.status === 'cancelled' ? <DemoNotice tone="orange">This demo order was cancelled. No further handover is scheduled.</DemoNotice> : <div className="mt-4 grid grid-cols-5 gap-2">{ORDER_STEPS.map((step, index) => <div key={step.key} className="text-center"><div className={cx('mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black', currentStep >= index ? order.status === 'delivered' ? 'bg-emerald-500 text-white' : 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-400')}>{currentStep > index ? <Check className="h-3.5 w-3.5" /> : index + 1}</div><span className={cx('mt-2 block text-[10px] font-bold leading-tight', currentStep >= index ? 'text-stone-800' : 'text-stone-400')}>{step.label}</span></div>)}</div>}
          {order.status === 'placed' && <p className="mt-4 rounded-xl bg-orange-50 p-3 text-xs leading-relaxed text-orange-800">This sample order is awaiting kitchen confirmation in the demo workflow. No external alert was sent.</p>}
        </section>

        <section className="rounded-2xl bg-[#173c38] p-5 text-white">
          <div className="flex flex-wrap items-center justify-between gap-3"><ServiceBadge service={service} subtle /><span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100/60">Demo handover code</span></div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4"><div><strong className="font-mono text-3xl font-black tracking-[0.12em] text-orange-300">{order.handoverCode}</strong><p className="mt-2 max-w-sm text-xs leading-relaxed text-emerald-50/60">Show this sample code to the demo handover staff. It is not a secure credential.</p></div><button type="button" onClick={copyCode} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'Copied' : 'Copy code'}</button></div>
        </section>

        <section className="grid gap-3 @sm:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 p-4"><div className="flex items-center gap-2 text-sm font-extrabold text-stone-900"><Bus className="h-4 w-4 text-orange-600" /> Transport details</div><div className="mt-3 space-y-2 text-xs text-stone-500"><div className="flex justify-between gap-3"><span>Service</span><strong className="text-right text-stone-800">{BUS_SERVICE_META[service].name}</strong></div>{route ? <><div className="flex justify-between gap-3"><span>Route</span><strong className="text-right text-stone-800">{route.busNumber} · {route.name}</strong></div><div className="flex justify-between gap-3"><span>Departure</span><strong className="text-right text-stone-800">{route.departureTime}</strong></div></> : <div className="flex justify-between gap-3"><span>Target</span><strong className="text-right text-stone-800">{order.lunchBreakTarget || 'Sample workplace delivery'}</strong></div>}<div className="flex justify-between gap-3"><span>Stop</span><strong className="text-right text-stone-800">{order.stopName || 'Workplace handover'}</strong></div></div></div>
          <div className="rounded-2xl border border-stone-200 p-4"><div className="flex items-center gap-2 text-sm font-extrabold text-stone-900"><MapPin className="h-4 w-4 text-orange-600" /> Handover note</div><p className="mt-3 text-xs leading-relaxed text-stone-500">{order.deliveryLocationNote || 'No special instructions provided.'}</p>{order.stopLandmark && <p className="mt-3 rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-stone-600"><strong className="text-stone-800">Landmark:</strong> {order.stopLandmark}</p>}{order.estimatedDeliveryTime && <p className="mt-3 flex items-center gap-2 text-xs text-stone-500"><Clock className="h-3.5 w-3.5" /> Sample ETA: {order.estimatedDeliveryTime}</p>}</div>
        </section>

        <section className="rounded-2xl border border-stone-200 p-4"><h3 className="text-sm font-extrabold text-stone-900">Items in this order</h3><div className="mt-3 space-y-2">{order.items.map((item) => <div key={item.menuItemId} className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2 text-stone-600"><span className={cx('h-2 w-2 rounded-full border', item.isVeg ? 'border-emerald-600 bg-emerald-600' : 'border-rose-600 bg-rose-600')} />{item.name} <span className="text-xs text-stone-400">× {item.quantity}</span></span><strong className="text-stone-900">{money(item.price * item.quantity)}</strong></div>)}</div></section>

        <section className="rounded-2xl bg-stone-50 p-4"><h3 className="text-sm font-extrabold text-stone-900">Demo bill summary</h3><div className="mt-3 space-y-2 text-sm"><div className="flex justify-between text-stone-500"><span>Items subtotal</span><span>{money(order.subtotal)}</span></div><div className="flex justify-between text-stone-500"><span>Service fee</span><span>{money(order.deliveryFee)}</span></div><div className="flex justify-between border-t border-stone-200 pt-3 text-base font-black text-stone-900"><span>Demo total</span><span>{money(order.totalAmount)}</span></div></div><div className="mt-4 rounded-xl border border-stone-200 bg-white p-3 text-xs"><div className="flex justify-between gap-3"><span className="text-stone-400">Checkout</span><strong className="text-right text-stone-700">{isDemoCheckout ? 'No charge · demo only' : 'Sample payment record'}</strong></div><div className="mt-2 flex justify-between gap-3"><span className="text-stone-400">Status</span><strong className="text-right text-stone-700">{isDemoCheckout ? 'Not collected' : order.paymentStatus || 'Sample'}</strong></div>{order.transactionId && <div className="mt-2 flex justify-between gap-3"><span className="text-stone-400">Sample reference</span><strong className="font-mono text-right text-stone-700">{order.transactionId}</strong></div>}</div></section>
        <DemoNotice><strong>Demo receipt:</strong> order details are stored locally for this investor demo. No real payment, SMS, GPS, or secure authentication is involved.</DemoNotice>
      </div>
      <div className="flex justify-end border-t border-stone-200 bg-stone-50 px-6 py-4"><button type="button" onClick={onClose} className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-bold text-white">Close details</button></div>
    </Modal>
  );
};

export const CompanySwitchModal: React.FC<{
  onClose: () => void;
  onSwitch: (companyId: string) => void;
}> = ({ onClose, onSwitch }) => {
  const { currentCustomer, companies, routes } = useApp();
  return (
    <Modal onClose={onClose} label="Switch demo company" className="max-w-xl">
      <div className="flex items-start justify-between gap-4 border-b border-stone-200 px-6 py-5"><div><h2 className="text-xl font-extrabold tracking-tight text-stone-900">Explore another workplace</h2><p className="mt-1 text-sm text-stone-500">Switch the demo company to see its kitchens, routes, and orders.</p></div><CloseButton onClick={onClose} /></div>
      <div className="p-6"><DemoNotice tone="orange">Switching companies clears the current bag and updates the locally stored customer profile. This is a demo role switch, not secure authentication.</DemoNotice><div className="mt-4 space-y-3">{companies.map((company) => { const current = company.id === currentCustomer?.companyId; const count = routes.filter((route) => route.companyId === company.id).length; return <button type="button" key={company.id} disabled={current} onClick={() => onSwitch(company.id)} className={cx('w-full rounded-2xl border p-4 text-left transition', current ? 'border-orange-300 bg-orange-50' : 'border-stone-200 bg-white hover:border-orange-300 hover:shadow-sm disabled:cursor-default')}><div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-stone-900">{company.name}</strong><Badge>{company.code}</Badge></div><p className="mt-1.5 text-xs text-stone-500">{company.address}</p><p className="mt-2 text-xs font-semibold text-orange-700">{count} sample routes · {company.busCount} buses</p></div>{current ? <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700"><CheckCircle2 className="h-4 w-4" /> Current</span> : <ArrowRight className="h-4 w-4 text-stone-400" />}</div></button>; })}</div></div>
    </Modal>
  );
};

export const CheckoutModal: React.FC<{
  service: BusServiceType;
  route?: BusRoute;
  stop?: BusStop;
  deliveryNote: string;
  processing: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ service, route, stop, deliveryNote, processing, onClose, onConfirm }) => {
  const { cart, restaurants } = useApp();
  const restaurant = restaurants.find((item) => item.id === cart.restaurantId);
  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const fee = getServiceFee(service);
  const total = subtotal + fee;
  return (
    <Modal onClose={onClose} label="Demo checkout" className="max-w-lg">
      <div className="flex items-start justify-between gap-4 border-b border-stone-200 px-6 py-5"><div><div className="flex items-center gap-2 text-orange-700"><Receipt className="h-5 w-5" /><span className="text-[11px] font-extrabold uppercase tracking-[0.14em]">Demo checkout</span></div><h2 className="mt-2 text-xl font-extrabold tracking-tight text-stone-900">Review your sample order</h2></div><CloseButton onClick={onClose} /></div>
      <div className="space-y-5 p-6">
        <DemoNotice tone="orange"><strong>No real payment is processed.</strong> Confirming creates a sample order in this browser. No UPI, card, SMS, OTP, or external kitchen notification is involved.</DemoNotice>
        <div className="rounded-2xl border border-stone-200 p-4"><div className="flex items-center justify-between gap-3"><div><span className="text-xs font-bold text-stone-400">Kitchen</span><h3 className="mt-1 text-sm font-extrabold text-stone-900">{restaurant?.name || 'Quick Bite partner'}</h3></div><ServiceBadge service={service} /></div><div className="mt-4 space-y-2 text-xs text-stone-500"><div className="flex justify-between gap-3"><span>Route</span><strong className="text-right text-stone-800">{route ? `${route.busNumber} · ${route.name}` : 'Not selected'}</strong></div><div className="flex justify-between gap-3"><span>Handover</span><strong className="text-right text-stone-800">{stop?.name || 'Not selected'}</strong></div>{deliveryNote && <div className="flex justify-between gap-3"><span>Note</span><strong className="text-right text-stone-800">{deliveryNote}</strong></div>}</div></div>
        <div className="space-y-2 text-sm">{cart.items.map((item) => <div key={item.menuItemId} className="flex justify-between gap-3 text-stone-600"><span>{item.quantity}× {item.name}</span><span>{money(item.price * item.quantity)}</span></div>)}<div className="flex justify-between border-t border-stone-100 pt-3 text-stone-500"><span>Subtotal</span><span>{money(subtotal)}</span></div><div className="flex justify-between text-stone-500"><span>{BUS_SERVICE_META[service].name} fee</span><span>{money(fee)}</span></div><div className="flex justify-between border-t border-stone-100 pt-3 text-lg font-black text-stone-900"><span>Demo total</span><span>{money(total)}</span></div></div>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-stone-200 bg-stone-50 px-6 py-4 @sm:flex-row @sm:justify-end"><button type="button" disabled={processing} onClick={onClose} className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-700">Back</button><button type="button" disabled={processing || !route || !stop} onClick={onConfirm} className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-extrabold text-stone-950 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400">{processing ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-stone-400 border-t-transparent" /> Creating demo order…</> : <>Place demo order <ArrowRight className="h-4 w-4" /></>}</button></div>
    </Modal>
  );
};

export const OrderSuccessModal: React.FC<{
  order: Order;
  onClose: () => void;
  onTrack: () => void;
}> = ({ order, onClose, onTrack }) => (
  <Modal onClose={onClose} label="Demo order placed" className="max-w-md">
    <div className="p-6 text-center @sm:p-8"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600"><CheckCircle2 className="h-8 w-8" /></div><span className="mt-5 inline-flex rounded-full bg-orange-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-orange-700">Demo order placed</span><h2 className="mt-3 font-display text-2xl font-black tracking-tight text-stone-900">Your sample order is in.</h2><p className="mt-2 text-sm leading-relaxed text-stone-500">{order.id} · {money(order.totalAmount)}<br />No payment was collected.</p><div className="mt-5 rounded-2xl bg-stone-50 p-4 text-left"><div className="flex items-center justify-between gap-3"><span className="text-xs font-bold text-stone-400">Demo handover code</span><strong className="font-mono text-lg font-black text-orange-700">{order.handoverCode}</strong></div><p className="mt-2 text-xs leading-relaxed text-stone-500">Track its sample progress from My Orders. This is not a live kitchen or transport update.</p></div><div className="mt-6 space-y-2"><button type="button" onClick={onTrack} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-stone-900 text-sm font-extrabold text-white">Track in My Orders <ArrowRight className="h-4 w-4 text-orange-300" /></button><button type="button" onClick={onClose} className="h-11 w-full rounded-xl border border-stone-200 bg-white text-sm font-bold text-stone-600">Keep browsing</button></div></div>
  </Modal>
);
