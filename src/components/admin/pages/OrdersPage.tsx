import React, { useMemo, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import type { AdminOrder } from '../adminTypes';
import { AdminButton, Badge, Card, DetailRow, Field, Modal, PageHeader, TableScroll, inputClass, selectClass, statusTone, tableCellClass, tableHeaderClass } from '../ui';
import { exportCsv, formatDateTime, formatINR } from '../demoData';

export const OrdersPage: React.FC = () => {
  const { data, notify } = useAdminData();
  const [q, setQ] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('All');
  const [bus, setBus] = useState('All');
  const [restaurant, setRestaurant] = useState('All');
  const [stop, setStop] = useState('All');
  const [viewing, setViewing] = useState<AdminOrder | null>(null);

  const filtered = useMemo(() => data.orders.filter((o) => {
    const s = q.toLowerCase();
    return (!s || [o.id, o.customerName, o.customerId, o.busName, o.restaurantName, o.stopName].some((v) => v.toLowerCase().includes(s)))
      && (!date || o.date.slice(0, 10) === date)
      && (status === 'All' || o.status === status)
      && (bus === 'All' || o.busId === bus)
      && (restaurant === 'All' || o.restaurantId === restaurant)
      && (stop === 'All' || o.stopId === stop);
  }), [data.orders, q, date, status, bus, restaurant, stop]);

  const clear = () => { setQ(''); setDate(''); setStatus('All'); setBus('All'); setRestaurant('All'); setStop('All'); };

  const exportData = () => {
    exportCsv('quickbite-orders',
      ['Order ID', 'Date', 'Customer', 'Restaurant', 'Bus', 'Route', 'Stop', 'Amount', 'Delivery Fee', 'Payment Method', 'Payment Status', 'Order Status'],
      filtered.map((o) => [o.id, formatDateTime(o.date), o.customerName, o.restaurantName, o.busName, o.routeName, o.stopName, o.amount, o.deliveryFee, o.paymentMethod, o.paymentStatus, o.status]));
    notify(`Exported ${filtered.length} orders to CSV`);
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle="Live and historical order monitoring across all transit services"
        actions={<><AdminButton variant="outline" onClick={clear}>Clear Filters</AdminButton><AdminButton variant="outline" onClick={exportData}><Download className="w-3.5 h-3.5" /> Export CSV</AdminButton></>} />

      <Card bodyClass="!p-0">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order ID, customer, bus, restaurant..." className={`${inputClass} pl-9`} />
          </div>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={selectClass} title="Filter by date" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
            <option value="All">All Statuses</option>
            {['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled', 'Missed'].map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={bus} onChange={(e) => setBus(e.target.value)} className={selectClass}>
            <option value="All">All Buses</option>
            {data.buses.slice(0, 30).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={restaurant} onChange={(e) => setRestaurant(e.target.value)} className={selectClass}>
            <option value="All">All Restaurants</option>
            {data.restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <select value={stop} onChange={(e) => setStop(e.target.value)} className={selectClass}>
            <option value="All">All Stops</option>
            {data.stops.slice(0, 40).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <span className="text-[11px] font-semibold text-slate-400 ml-auto">{filtered.length} orders</span>
        </div>

        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Order ID', 'Date', 'Customer', 'Restaurant', 'Bus', 'Delivery Stop', 'Amount', 'Payment', 'Status', ''].map((h, i) => <th key={i} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.slice(0, 80).map((o) => (
              <tr key={o.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-mono text-[11px] font-bold text-slate-800`}>{o.id}</td>
                <td className={tableCellClass}>{formatDateTime(o.date)}</td>
                <td className={tableCellClass}><div className="font-semibold text-slate-900">{o.customerName}</div><div className="text-[10px] font-mono text-slate-400">{o.customerId}</div></td>
                <td className={`${tableCellClass} max-w-[150px] truncate`}>{o.restaurantName}</td>
                <td className={tableCellClass}><div>{o.busName}</div><div className="text-[10px] text-slate-400">{o.busType}</div></td>
                <td className={tableCellClass}>{o.stopName}</td>
                <td className={`${tableCellClass} font-bold`}>{formatINR(o.amount)}</td>
                <td className={tableCellClass}><div>{o.paymentMethod}</div><Badge tone={statusTone(o.paymentStatus)}>{o.paymentStatus}</Badge></td>
                <td className={tableCellClass}><Badge tone={statusTone(o.status)} dot>{o.status}</Badge></td>
                <td className={tableCellClass}><button onClick={() => setViewing(o)} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700" title="View Order Details"><Eye className="w-3.5 h-3.5" /></button></td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
        {filtered.length > 80 && <div className="px-4 py-2.5 text-[11px] text-slate-400 text-center">Showing first 80 of {filtered.length} · Narrow filters or export CSV for full data</div>}
      </Card>

      <Modal open={!!viewing} title={viewing?.id || 'Order Details'} subtitle={viewing ? formatDateTime(viewing.date) : ''} onClose={() => setViewing(null)} wide
        footer={<AdminButton variant="outline" onClick={() => setViewing(null)}>Close</AdminButton>}>
        {viewing && <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <h4 className="text-xs font-bold text-slate-900 mb-1">Order &amp; Delivery</h4>
            <DetailRow label="Status" value={<Badge tone={statusTone(viewing.status)} dot>{viewing.status}</Badge>} />
            <DetailRow label="Customer" value={`${viewing.customerName} (${viewing.customerId})`} />
            <DetailRow label="Restaurant" value={viewing.restaurantName} />
            <DetailRow label="Bus" value={`${viewing.busName} (${viewing.busId})`} />
            <DetailRow label="Service Type" value={viewing.busType} />
            <DetailRow label="Route" value={viewing.routeName} />
            <DetailRow label="Delivery Stop" value={viewing.stopName} />
            <DetailRow label="Payment" value={`${viewing.paymentMethod} · ${viewing.paymentStatus}`} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 mb-1">Items &amp; Bill</h4>
            <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 mb-3">
              {viewing.items.map((it, i) => (
                <div key={i} className="flex justify-between px-3 py-2 text-xs">
                  <span className="text-slate-700">{it.qty} × {it.name}</span>
                  <span className="font-semibold">{formatINR(it.price * it.qty)}</span>
                </div>
              ))}
              <div className="flex justify-between px-3 py-2 text-xs bg-slate-50"><span className="text-slate-600">Delivery Fee</span><span className="font-semibold">{formatINR(viewing.deliveryFee)}</span></div>
              <div className="flex justify-between px-3 py-2 text-xs font-bold text-ink-900"><span>Total</span><span>{formatINR(viewing.amount + viewing.deliveryFee)}</span></div>
              <div className="flex justify-between px-3 py-2 text-[11px] text-slate-500"><span>Platform Commission</span><span>{formatINR(viewing.commission)}</span></div>
            </div>
            {viewing.remarks && <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-100 rounded-lg p-2">Remark: {viewing.remarks}</p>}
          </div>
        </div>}
      </Modal>
    </div>
  );
};
