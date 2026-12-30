import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { OrderStatus } from '../../types';
import {
  ClipboardList,
  LogOut,
  ShieldAlert,
  Truck,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Search,
  Bus,
  MapPin,
  Clock,
  Store,
  Receipt,
} from 'lucide-react';

const STATUS_LABELS: Record<OrderStatus, string> = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  cooking: 'Preparing',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const STATUS_STYLES: Record<OrderStatus, string> = {
  placed: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-sky-100 text-sky-800',
  cooking: 'bg-orange-100 text-orange-800',
  out_for_delivery: 'bg-violet-100 text-violet-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

const NEXT_ACTION: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  placed: { status: 'confirmed', label: 'Confirm Order' },
  confirmed: { status: 'cooking', label: 'Start Preparing' },
  cooking: { status: 'out_for_delivery', label: 'Dispatch for Delivery' },
  out_for_delivery: { status: 'delivered', label: 'Confirm Delivery' },
};

export const OpsView: React.FC = () => {
  const { orders, routes, restaurants, customers, currentStaff, logout, updateOrderStatus } = useApp();
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [search, setSearch] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [remark, setRemark] = useState('');
  const [actionError, setActionError] = useState('');

  const actor = currentStaff
    ? { id: currentStaff.id, name: currentStaff.name }
    : { id: 'QB-OPS-00001', name: 'Operations Head' };

  const counts = useMemo(() => {
    return orders.reduce(
      (acc, o) => {
        acc.total++;
        acc[o.status] = (acc[o.status] || 0) + 1;
        return acc;
      },
      { total: 0 } as Record<'total' | OrderStatus, number>
    );
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => statusFilter === 'ALL' || o.status === statusFilter)
      .filter(
        (o) =>
          !q ||
          o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerEmpId.toLowerCase().includes(q) ||
          (o.busNumber || '').toLowerCase().includes(q) ||
          o.restaurantName.toLowerCase().includes(q)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, statusFilter, search]);

  const handleStatus = (orderId: string, next: OrderStatus) => {
    setActionError('');
    updateOrderStatus(orderId, next, actor, remark);
    setRemark('');
  };

  return (
    <div className="flex-1 flex flex-col bg-stone-50 min-h-full">
      {/* Header */}
      <header className="bg-stone-900 text-white px-4 pt-4 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-400">
              <ClipboardList className="w-3.5 h-3.5" />
              Quick Bite · Field Operations
            </div>
            <h1 className="font-display text-xl font-black mt-0.5">Operations Head</h1>
            <p className="text-[11px] text-stone-400 mt-0.5">
              {actor.id} · {actor.name}
            </p>
          </div>
          <button
            onClick={logout}
            className="h-8 px-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1.5 text-xs font-semibold transition-colors"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Honest security notice */}
      <div className="px-4 pt-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[10px] text-amber-900 leading-relaxed">
            <strong>Demo mode:</strong> staff sign-in is ID-only and data is stored locally in this
            browser. Anyone with the link can open this panel — not secure for real data.
          </p>
        </div>
      </div>

      {/* KPI tiles */}
      <div className="px-4 pt-3 grid grid-cols-4 gap-2">
        {[
          { label: 'Total', value: counts.total, tone: 'text-stone-900' },
          { label: 'Placed', value: counts.placed || 0, tone: 'text-amber-700' },
          { label: 'Preparing', value: counts.cooking || 0, tone: 'text-orange-700' },
          { label: 'In Transit', value: counts.out_for_delivery || 0, tone: 'text-violet-700' },
          { label: 'Confirmed', value: counts.confirmed || 0, tone: 'text-sky-700' },
          { label: 'Delivered', value: counts.delivered || 0, tone: 'text-emerald-700' },
          { label: 'Cancelled', value: counts.cancelled || 0, tone: 'text-rose-700' },
          {
            label: 'Live Queue',
            value:
              (counts.placed || 0) +
              (counts.confirmed || 0) +
              (counts.cooking || 0) +
              (counts.out_for_delivery || 0),
            tone: 'text-stone-900',
          },
        ].map((tile) => (
          <div key={tile.label} className="bg-white rounded-xl border border-stone-200 p-2.5">
            <div className={`font-display text-lg font-black leading-none ${tile.tone}`}>{tile.value}</div>
            <div className="text-[9px] text-stone-500 font-semibold mt-1">{tile.label}</div>
          </div>
        ))}
      </div>

      {/* Optional operational remark applied to the next status change */}
      <div className="px-4 pt-3">
        <input
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          placeholder="Optional remark for next status change (logged with your ID)"
          className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-stone-400"
        />
        {actionError && <p className="text-[10px] text-rose-600 mt-1">{actionError}</p>}
      </div>

      {/* Filters */}
      <div className="px-4 pt-3 flex gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, customer, bus..."
            className="w-full h-9 pl-8 pr-3 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-stone-400"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | OrderStatus)}
          className="h-9 px-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:outline-none"
        >
          <option value="ALL">All</option>
          {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {/* Order queue */}
      <section className="px-4 pt-4 pb-6 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-stone-800 uppercase tracking-wide">Stop-wise Order Queue</h2>
          <span className="text-[10px] text-stone-500">{filteredOrders.length} orders</span>
        </div>

        {filteredOrders.length === 0 && (
          <div className="bg-white border border-stone-200 rounded-xl p-6 text-center">
            <Truck className="w-7 h-7 text-stone-300 mx-auto mb-2" />
            <p className="text-xs text-stone-500">No orders match the current filter.</p>
          </div>
        )}

        {filteredOrders.map((order) => {
          const next = NEXT_ACTION[order.status];
          const expanded = expandedOrderId === order.id;
          return (
            <div key={order.id} className="bg-white border border-stone-200 rounded-xl p-3 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono font-bold text-stone-500">{order.id}</div>
                  <div className="text-xs font-bold text-stone-900 truncate">
                    {order.customerName} <span className="text-stone-400 font-normal">({order.customerEmpId})</span>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${STATUS_STYLES[order.status]}`}>
                  {STATUS_LABELS[order.status]}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-stone-600">
                <div className="flex items-center gap-1 truncate">
                  <Store className="w-3 h-3 text-stone-400 shrink-0" />
                  <span className="truncate">{order.restaurantName}</span>
                </div>
                <div className="flex items-center gap-1 justify-end font-bold text-stone-900">
                  <Receipt className="w-3 h-3 text-stone-400" />₹{order.totalAmount}
                </div>
                {order.deliveryType === 'BUS_DELIVERY' ? (
                  <>
                    <div className="flex items-center gap-1 truncate">
                      <Bus className="w-3 h-3 text-stone-400 shrink-0" />
                      <span className="truncate">{order.busNumber || 'Bus'} · {order.stopName || 'Stop'}</span>
                    </div>
                    <div className="flex items-center gap-1 justify-end truncate">
                      <Clock className="w-3 h-3 text-stone-400 shrink-0" />
                      <span className="truncate">{order.estimatedMinutes ? `~${order.estimatedMinutes} min` : 'Bus route'}</span>
                    </div>
                  </>
                ) : (
                  <div className="col-span-2 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                    <span className="truncate">Company Delivery · {order.deliveryLocationNote}</span>
                  </div>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {next && (
                  <button
                    onClick={() => handleStatus(order.id, next.status)}
                    className="h-8 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {next.label}
                  </button>
                )}
                {order.status !== 'delivered' && order.status !== 'cancelled' && (
                  <button
                    onClick={() => handleStatus(order.id, 'cancelled')}
                    className="h-8 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[10px] font-bold flex items-center gap-1 transition-colors"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
                <button
                  onClick={() => setExpandedOrderId(expanded ? null : order.id)}
                  className="h-8 px-2.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold flex items-center gap-1 ml-auto transition-colors"
                >
                  Details
                  {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {expanded && (
                <div className="mt-3 pt-3 border-t border-stone-100 space-y-2 text-[10px] text-stone-600">
                  <div className="grid grid-cols-2 gap-1">
                    <span>Payment: <strong className="text-stone-800">{order.paymentMethod || 'N/A'}</strong></span>
                    <span>Status: <strong className="text-stone-800">{order.paymentStatus || '—'}</strong></span>
                    <span>Handover code: <strong className="text-stone-800">{order.handoverCode}</strong></span>
                    <span>Items: <strong className="text-stone-800">{order.items.reduce((n, i) => n + i.quantity, 0)}</strong></span>
                  </div>
                  <div>
                    <div className="font-bold text-stone-800 mb-1">Items</div>
                    {order.items.map((i) => (
                      <div key={i.menuItemId} className="flex justify-between">
                        <span>{i.quantity} × {i.name}</span>
                        <span>₹{i.price * i.quantity}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="font-bold text-stone-800 mb-1">Status audit trail</div>
                    {(order.auditTrail || []).length === 0 ? (
                      <p className="text-stone-400">No logged status changes yet.</p>
                    ) : (
                      <div className="space-y-1">
                        {order.auditTrail!.map((entry, idx) => (
                          <div key={idx} className="bg-stone-50 rounded-lg px-2 py-1">
                            <strong className="text-stone-800">{STATUS_LABELS[entry.status]}</strong> ·{' '}
                            {entry.actorName} ({entry.actorId}) ·{' '}
                            {new Date(entry.timestamp).toLocaleString()}
                            {entry.remark && <div className="text-stone-500">Remark: {entry.remark}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Read-only fleet overview */}
      <section className="px-4 pb-8">
        <h2 className="text-xs font-bold text-stone-800 uppercase tracking-wide mb-2">
          Routes &amp; Stop Coverage <span className="font-normal normal-case text-stone-400">(read-only)</span>
        </h2>
        <div className="space-y-2">
          {routes.map((route) => (
            <div key={route.id} className="bg-white border border-stone-200 rounded-xl p-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-stone-900">{route.name}</div>
                <span className="text-[10px] font-mono text-stone-400">{route.id}</span>
              </div>
              <div className="text-[10px] text-stone-500 mt-0.5">
                {route.busNumber} · Departs {route.departureTime} · {route.stops.length} stops
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {route.stops.map((stop) => {
                  const shopCount = restaurants.filter((r) => r.stopId === stop.id).length;
                  return (
                    <span
                      key={stop.id}
                      className="px-2 py-0.5 rounded-lg bg-stone-100 text-stone-700 text-[9px] font-semibold"
                    >
                      {stop.stopOrder}. {stop.name} · {shopCount} shop{shopCount === 1 ? '' : 's'}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="text-[10px] text-stone-400 text-center pt-1">
            {customers.length} registered customers · {restaurants.length} kitchens · Read-only fleet view
          </p>
        </div>
      </section>
    </div>
  );
};
