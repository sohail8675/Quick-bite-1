import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Receipt,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getOrderService } from '../../data/services';
import type { Order, OrderStatus } from '../../types';
import {
  Badge,
  DemoNotice,
  EmptyState,
  ServiceBadge,
  StatusBadge,
  cx,
  money,
  statusLabel,
} from './customerUI';

interface OrdersPageProps {
  onOpenOrder: (orderId: string) => void;
  onOrderFood: () => void;
  onNavigateTransport: () => void;
}

const STEPS: OrderStatus[] = ['placed', 'confirmed', 'cooking', 'out_for_delivery', 'delivered'];

export const OrdersPage: React.FC<OrdersPageProps> = ({ onOpenOrder, onOrderFood, onNavigateTransport }) => {
  const { currentCustomer, orders, routes } = useApp();
  const [tab, setTab] = useState<'ongoing' | 'completed'>('ongoing');

  const customerOrders = orders.filter(
    (order) => order.customerId === currentCustomer?.id || order.customerEmpId === currentCustomer?.id,
  );
  const ongoing = customerOrders.filter((order) => order.status !== 'delivered' && order.status !== 'cancelled');
  const completed = customerOrders.filter((order) => order.status === 'delivered' || order.status === 'cancelled');
  const visibleOrders = tab === 'ongoing' ? ongoing : completed;
  const totalSpent = completed.filter((order) => order.status === 'delivered').reduce((sum, order) => sum + order.totalAmount, 0);

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-5 rounded-[28px] bg-[#173c38] p-6 text-white shadow-[0_18px_50px_-24px_rgba(23,60,56,0.65)] @sm:flex-row @sm:items-end @sm:justify-between @sm:p-8">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-orange-200"><Receipt className="h-3.5 w-3.5" /> Your order book</div>
          <h1 className="font-display text-3xl font-black tracking-tight @sm:text-4xl">Every bite, accounted for.</h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-emerald-50/70">Follow ongoing orders and keep completed demo receipts close at hand.</p>
        </div>
        <button type="button" onClick={onOrderFood} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-400 px-5 text-sm font-extrabold text-stone-950 transition hover:bg-orange-300"><Utensils className="h-4 w-4" /> Order something fresh</button>
      </section>

      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-4"><span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Ongoing</span><strong className="mt-2 block text-2xl font-black text-stone-900">{ongoing.length}</strong><span className="mt-1 block text-xs text-stone-400">in progress</span></div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4"><span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Completed</span><strong className="mt-2 block text-2xl font-black text-stone-900">{completed.length}</strong><span className="mt-1 block text-xs text-stone-400">in your history</span></div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4"><span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Demo total</span><strong className="mt-2 block text-2xl font-black text-stone-900">{money(totalSpent)}</strong><span className="mt-1 block text-xs text-stone-400">sample value</span></div>
      </section>

      <div className="inline-flex rounded-2xl bg-stone-200/60 p-1">
        <button type="button" onClick={() => setTab('ongoing')} className={cx('inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition', tab === 'ongoing' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800')}><Clock className="h-4 w-4" /> Ongoing <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] text-orange-700">{ongoing.length}</span></button>
        <button type="button" onClick={() => setTab('completed')} className={cx('inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition', tab === 'completed' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800')}><CheckCircle2 className="h-4 w-4" /> Completed <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">{completed.length}</span></button>
      </div>

      {visibleOrders.length === 0 ? (
        <EmptyState
          icon={tab === 'ongoing' ? <Clock className="h-7 w-7" /> : <Receipt className="h-7 w-7" />}
          title={tab === 'ongoing' ? 'No orders in progress' : 'No completed orders yet'}
          description={tab === 'ongoing' ? 'Your next demo order will appear here with its handover details and progress.' : 'Delivered and cancelled sample orders will be kept here for reference.'}
          action={tab === 'ongoing' ? <div className="flex flex-wrap justify-center gap-2"><button type="button" onClick={onOrderFood} className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white">Browse the menu</button><button type="button" onClick={onNavigateTransport} className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-700">Explore routes</button></div> : undefined}
        />
      ) : (
        <div className="grid gap-4 @xl:grid-cols-2">
          {visibleOrders.map((order) => {
            const service = getOrderService(order, routes);
            const currentStep = STEPS.indexOf(order.status);
            const isComplete = order.status === 'delivered';
            return (
              <article key={order.id} className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:border-orange-200 hover:shadow-md">
                <div className={cx('h-1.5', isComplete ? 'bg-emerald-500' : order.status === 'cancelled' ? 'bg-rose-400' : 'bg-orange-400')} />
                <div className="p-5 @sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-black text-stone-500">{order.id}</span><StatusBadge status={order.status} /></div><h2 className="mt-3 text-lg font-extrabold tracking-tight text-stone-900">{order.restaurantName}</h2><p className="mt-1 flex items-center gap-1.5 text-xs text-stone-400"><Calendar className="h-3.5 w-3.5" /> {order.createdAt}</p></div>
                    <div className="text-right"><strong className="block text-xl font-black text-stone-900">{money(order.totalAmount)}</strong><span className="mt-1 block text-[11px] font-semibold text-stone-400">Demo total</span></div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2"><ServiceBadge service={service} /><Badge>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</Badge></div>

                  <div className="mt-5 rounded-2xl bg-stone-50 p-4">
                    <div className="flex items-center justify-between gap-3 text-xs"><span className="font-bold text-stone-600">{statusLabel(order.status)}</span><span className="font-mono font-bold text-orange-700">{order.handoverCode}</span></div>
                    {order.status !== 'cancelled' && <div className="mt-3 flex gap-1">{STEPS.map((step, index) => <span key={step} className={cx('h-1.5 flex-1 rounded-full', currentStep >= index ? isComplete ? 'bg-emerald-500' : 'bg-orange-400' : 'bg-stone-200')} />)}</div>}
                    <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-stone-500">{order.stopName ? <><span className="font-bold text-stone-700">Handover:</span><span>{order.stopName}</span></> : <><span className="font-bold text-stone-700">Delivery note:</span><span>{order.deliveryLocationNote}</span></>}</div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-stone-500">{order.items.slice(0, 2).map((item) => <div key={item.menuItemId} className="flex justify-between gap-3"><span className="truncate">{item.quantity}× {item.name}</span><span className="shrink-0 font-semibold text-stone-700">{money(item.price * item.quantity)}</span></div>)}{order.items.length > 2 && <span className="block text-stone-400">+ {order.items.length - 2} more items</span>}</div>
                  <button type="button" onClick={() => onOpenOrder(order.id)} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-stone-900 text-sm font-extrabold text-white transition hover:bg-stone-800">{isComplete ? <Receipt className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}{isComplete ? 'View demo receipt' : 'Track this order'}<ArrowRight className="h-4 w-4 text-orange-300" /></button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <DemoNotice><strong>Order statuses are demo data.</strong> New orders stay in this browser and do not represent a real kitchen confirmation, SMS, GPS update, or payment.</DemoNotice>
    </div>
  );
};
