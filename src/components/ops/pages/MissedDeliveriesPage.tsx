import React, { useEffect, useState } from 'react';
import { AlertTriangle, Eye, Download, ClipboardList } from 'lucide-react';
import { useOpsData } from '../OpsDataContext';
import { MISSED_REASONS, exportCsv, formatINR } from '../demoData';
import type { OpsOrder } from '../opsTypes';
import { isActiveOrder } from '../workflow';
import { Badge, Button, Card, DetailRow, EmptyState, Field, Modal, PageHeader, TableScroll, inputClass, tdClass, thClass } from '../ui';

export const MissedDeliveriesPage: React.FC<{ focusOrderId?: string }> = ({ focusOrderId }) => {
  const { data, inCategory, markMissed, logResolution, notify } = useOpsData();
  const orders = inCategory(data.orders);
  const exceptions = orders.filter((order) => order.status === 'MISSED');
  const liveOrders = orders.filter((order) => isActiveOrder(order.status));
  const [viewing, setViewing] = useState<OpsOrder | null>(() => focusOrderId ? orders.find((order) => order.id === focusOrderId) || null : null);
  const [recordOrder, setRecordOrder] = useState<OpsOrder | null>(null);
  const [reason, setReason] = useState(MISSED_REASONS[0]);
  const [responsible, setResponsible] = useState('QB-OPS-00001');
  const [recordNote, setRecordNote] = useState('');
  const [resolveOrder, setResolveOrder] = useState<OpsOrder | null>(null);
  const [resolution, setResolution] = useState<NonNullable<OpsOrder['resolutionStatus']>>('Resolved');
  const [resolutionNote, setResolutionNote] = useState('');

  useEffect(() => {
    if (!focusOrderId) return;
    const order = data.orders.find((item) => item.id === focusOrderId);
    if (order) setViewing(order);
  }, [focusOrderId]);

  const openRecorder = () => {
    if (liveOrders.length === 0) { notify('No active orders are available to mark missed in this category.', 'info'); return; }
    setRecordOrder(liveOrders[0]);
    setReason(MISSED_REASONS[0]);
    setResponsible(liveOrders[0].assignedStaffId || 'QB-OPS-00001');
    setRecordNote('');
  };
  const openResolver = (order: OpsOrder) => {
    setResolveOrder(order);
    setResolution(order.resolutionStatus || 'Resolved');
    setResolutionNote(order.resolutionNote || '');
  };
  const exportExceptions = () => {
    exportCsv('quickbite-missed-deliveries',
      ['Order ID', 'Customer', 'Customer ID', 'Restaurant', 'Bus', 'Route', 'Stop', 'Scheduled Arrival', 'Missed At', 'Responsible', 'Reason', 'Resolution Status', 'Resolution Note'],
      exceptions.map((order) => [order.id, order.customerName, order.customerId, order.restaurantName, order.busName, order.routeName, order.stopName, order.eta, order.updatedAt, order.responsibleEmployeeId || '', order.missedReason || '', order.resolutionStatus || 'Open', order.resolutionNote || '']));
    notify(`Exported ${exceptions.length} exception records`);
  };

  return (
    <div>
      <PageHeader title="Missed Deliveries & Exceptions" subtitle="Exception management centre — missed orders are never auto-marked delivered"
        actions={<><Button variant="outline" onClick={exportExceptions}><Download className="w-3.5 h-3.5" /> Export CSV</Button><Button variant="danger" onClick={openRecorder}><AlertTriangle className="w-3.5 h-3.5" /> Record Missed Delivery</Button></>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          ['Total Exceptions', exceptions.length, 'red'],
          ['Open Resolution', exceptions.filter((order) => order.resolutionStatus === 'Open').length, 'orange'],
          ['Resolved', exceptions.filter((order) => order.resolutionStatus === 'Resolved').length, 'green'],
          ['Refunded / Rescheduled', exceptions.filter((order) => order.resolutionStatus === 'Refunded' || order.resolutionStatus === 'Rescheduled').length, 'blue'],
        ].map(([label, value, tone]) => (
          <div key={String(label)} className="admin-card p-3.5">
            <div className="text-[10px] font-semibold text-slate-500">{label}</div>
            <div className={`font-display text-xl font-black mt-1 ${tone === 'red' ? 'text-rose-600' : tone === 'orange' ? 'text-brand-600' : tone === 'green' ? 'text-emerald-600' : 'text-sky-600'}`}>{value}</div>
          </div>
        ))}
      </div>

      <Card title="Exception History" subtitle={`${exceptions.length} missed deliveries`} bodyClass="!p-0" className="mb-5">
        {exceptions.length === 0 ? <EmptyState title="No missed deliveries in this category" /> : <>
          <div className="hidden md:block"><TableScroll>
            <thead className="bg-slate-50/80 border-b border-slate-100">
              <tr>{['Order ID', 'Customer', 'Restaurant', 'Bus / Route', 'Stop / ETA', 'Missed At', 'Responsible', 'Reason', 'Resolution', 'Actions'].map((heading, index) => <th key={index} className={thClass}>{heading}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exceptions.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className={`${tdClass} font-mono font-bold`}>{order.id}</td>
                  <td className={tdClass}>{order.customerName}</td>
                  <td className={tdClass}>{order.restaurantName}</td>
                  <td className={tdClass}><div>{order.busName}</div><div className="text-[10px] text-slate-400 truncate max-w-[160px]">{order.routeName}</div></td>
                  <td className={tdClass}><div>{order.stopName}</div><div className="text-[10px] text-slate-400">Scheduled {order.eta}</div></td>
                  <td className={tdClass}>{new Date(order.updatedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td className={tdClass}>{order.responsibleEmployeeId || '—'}</td>
                  <td className={tdClass}><Badge tone="red">{order.missedReason || 'Operational issue'}</Badge></td>
                  <td className={tdClass}><Badge tone={order.resolutionStatus === 'Open' ? 'amber' : 'green'} dot>{order.resolutionStatus || 'Open'}</Badge></td>
                  <td className={tdClass}><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => setViewing(order)}><Eye className="w-3 h-3" /> Details</Button><Button size="sm" variant="outline" onClick={() => openResolver(order)}><ClipboardList className="w-3 h-3" /> Resolve</Button></div></td>
                </tr>
              ))}
            </tbody>
          </TableScroll></div>
          <div className="md:hidden space-y-3 p-3">
            {exceptions.map((order) => <article key={order.id} className="rounded-xl border border-rose-100 bg-rose-50/30 p-3.5">
              <div className="flex items-start justify-between gap-2"><div><div className="font-mono text-[10px] font-bold">{order.id}</div><div className="text-sm font-bold text-ink-900 mt-1">{order.customerName}</div></div><Badge tone="red" dot>Missed</Badge></div>
              <div className="text-[11px] text-slate-600 mt-2">{order.restaurantName} · {order.busName} · {order.stopName}</div>
              <div className="text-[11px] text-rose-700 mt-2 font-semibold">{order.missedReason || 'Operational issue'}</div>
              <div className="text-[10px] text-slate-500 mt-1">Responsible: {order.responsibleEmployeeId || '—'} · Resolution: {order.resolutionStatus || 'Open'}</div>
              <div className="flex flex-wrap gap-1.5 mt-3"><Button size="sm" variant="outline" onClick={() => setViewing(order)}><Eye className="w-3 h-3" /> Details</Button><Button size="sm" onClick={() => openResolver(order)}><ClipboardList className="w-3 h-3" /> Resolve</Button></div>
            </article>)}
          </div>
        </>}
      </Card>

      <Card title="Audit Trail" subtitle="Operations exception and workflow actions" bodyClass="!p-0">
        <div className="p-4 divide-y divide-slate-100">
          {data.audit.filter((entry) => /Missed|Resolution|Status Update|Handover|Batch/.test(entry.action)).slice(0, 12).map((entry) => (
            <div key={entry.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span><Badge tone="navy">{entry.action}</Badge> <span className="text-slate-700 ml-2">{entry.detail}</span></span>
              <span className="text-slate-400">{entry.actor} · {new Date(entry.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          ))}
          {data.audit.length === 0 && <div className="text-xs text-slate-400 text-center py-6">Actions you take in this console will appear here.</div>}
        </div>
      </Card>

      {/* Record missed delivery */}
      <Modal open={!!recordOrder} title="Record Missed Delivery" subtitle="Select an active order and log the failure reason" onClose={() => setRecordOrder(null)}
        footer={<><Button variant="outline" onClick={() => setRecordOrder(null)}>Cancel</Button><Button variant="danger" onClick={() => { if (recordOrder) markMissed(recordOrder.id, reason, responsible, recordNote); setRecordOrder(null); }}>Confirm Missed Delivery</Button></>}>
        <div className="space-y-3">
          <Field label="Active Order"><select className={inputClass} value={recordOrder?.id || ''} onChange={(event) => {
            const order = liveOrders.find((item) => item.id === event.target.value) || null;
            setRecordOrder(order);
            setResponsible(order?.assignedStaffId || 'QB-OPS-00001');
          }}>
            {liveOrders.map((order) => <option key={order.id} value={order.id}>{order.id} · {order.customerName} · {order.busName}</option>)}
          </select></Field>
          <Field label="Reason for Failure"><select className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)}>{MISSED_REASONS.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Assign Responsibility"><select className={inputClass} value={responsible} onChange={(event) => setResponsible(event.target.value)}>{data.staff.map((member) => <option key={member.id} value={member.id}>{member.name} ({member.id})</option>)}</select></Field>
          <Field label="Operational note (optional)"><textarea className={`${inputClass} !h-20 py-2`} value={recordNote} onChange={(event) => setRecordNote(event.target.value)} placeholder="Record what happened at the stop" /></Field>
        </div>
      </Modal>

      {/* Resolve exception */}
      <Modal open={!!resolveOrder} title="Log Exception Resolution" subtitle={resolveOrder?.id} onClose={() => setResolveOrder(null)}
        footer={<><Button variant="outline" onClick={() => setResolveOrder(null)}>Cancel</Button><Button disabled={resolution !== 'Open' && !resolutionNote.trim()} onClick={() => { if (resolveOrder) logResolution(resolveOrder.id, resolution, resolutionNote); setResolveOrder(null); }}>Save Resolution</Button></>}>
        <div className="space-y-3">
          <Field label="Resolution Status"><select className={inputClass} value={resolution} onChange={(event) => setResolution(event.target.value as NonNullable<OpsOrder['resolutionStatus']>)}>
            {(['Open', 'Resolved', 'Refunded', 'Rescheduled'] as const).map((status) => <option key={status}>{status}</option>)}
          </select></Field>
          <Field label="Resolution Note"><textarea className={`${inputClass} !h-20 py-2`} value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} placeholder="e.g. Delivered at next eligible stop / Refund initiated / Rescheduled for next journey" /></Field>
          <p className="text-[10px] text-slate-400">A resolution does not change a missed order to delivered automatically.</p>
        </div>
      </Modal>

      {/* Exception details */}
      <Modal open={!!viewing} title={`Exception Details · ${viewing?.id}`} subtitle={viewing?.status.replace(/_/g, ' ')} onClose={() => setViewing(null)}
        footer={<Button variant="outline" onClick={() => setViewing(null)}>Close</Button>}>
        {viewing && <>
          <DetailRow label="Customer" value={`${viewing.customerName} (${viewing.customerId})`} />
          <DetailRow label="Restaurant" value={viewing.restaurantName} />
          <DetailRow label="Bus / Category" value={`${viewing.busName} · ${viewing.busCategory}`} />
          <DetailRow label="Route" value={viewing.routeName} />
          <DetailRow label="Delivery Stop" value={viewing.stopName} />
          <DetailRow label="Scheduled Arrival" value={viewing.eta} />
          <DetailRow label="Missed At" value={new Date(viewing.updatedAt).toLocaleString('en-IN')} />
          <DetailRow label="Responsible Employee" value={viewing.responsibleEmployeeId || '—'} />
          <DetailRow label="Failure Reason" value={<Badge tone="red">{viewing.missedReason || '—'}</Badge>} />
          <DetailRow label="Resolution Status" value={<Badge tone={viewing.resolutionStatus === 'Open' ? 'amber' : 'green'}>{viewing.resolutionStatus || 'Open'}</Badge>} />
          <DetailRow label="Resolution Note" value={viewing.resolutionNote || '—'} />
          <DetailRow label="Order Amount" value={formatINR(viewing.amount)} />
        </>}
      </Modal>
    </div>
  );
};
