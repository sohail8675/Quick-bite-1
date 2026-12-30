import React, { useEffect, useMemo, useState } from 'react';
import { Search, UserPlus, CheckCircle2, Bus, AlertTriangle, Eye, Users } from 'lucide-react';
import { useOpsData } from '../OpsDataContext';
import { MISSED_REASONS, formatINR } from '../demoData';
import type { OpsOrder } from '../opsTypes';
import {
  Badge, Button, Card, DetailRow, EmptyState, Field, Modal, MobileOrderCard, PageHeader,
  TableScroll, Tabs, inputClass, orderTone, tdClass, thClass,
} from '../ui';
import { canConfirmDelivery, canMarkMissed, isActiveOrder } from '../workflow';

export const DeliveriesPage: React.FC<{ focusOrderId?: string }> = ({ focusOrderId }) => {
  const { data, inCategory, assignStaff, transitionOrder, confirmDelivery, markMissed } = useOpsData();
  const orders = inCategory(data.orders);
  const [tab, setTab] = useState('pending');
  const [q, setQ] = useState('');
  const [assignOrder, setAssignOrder] = useState<OpsOrder | null>(null);
  const [selectedStaff, setSelectedStaff] = useState('QB-OPS-00001');
  const [confirmOrder, setConfirmOrder] = useState<OpsOrder | null>(null);
  const [typedId, setTypedId] = useState('');
  const [missedOrder, setMissedOrder] = useState<OpsOrder | null>(null);
  const [missedReason, setMissedReason] = useState(MISSED_REASONS[0]);
  const [missedResponsible, setMissedResponsible] = useState('QB-OPS-00001');
  const [missedNote, setMissedNote] = useState('');
  const [detailOrder, setDetailOrder] = useState<OpsOrder | null>(() => focusOrderId ? orders.find((order) => order.id === focusOrderId) || null : null);

  useEffect(() => {
    if (!focusOrderId) return;
    const order = data.orders.find((item) => item.id === focusOrderId);
    if (order) setDetailOrder(order);
  }, [focusOrderId]); // Open the related record when a notification navigates here.

  const pending = orders.filter((order) => isActiveOrder(order.status) && !order.assignedStaffId);
  const active = orders.filter((order) => isActiveOrder(order.status) && Boolean(order.assignedStaffId));
  const completed = orders.filter((order) => !isActiveOrder(order.status));
  const source = tab === 'pending' ? pending : tab === 'active' ? active : tab === 'completed' ? completed : orders;
  const list = source.filter((order) => !q || `${order.id} ${order.customerName} ${order.customerId} ${order.restaurantName} ${order.busName} ${order.busCategory} ${order.routeName} ${order.stopName}`.toLowerCase().includes(q.toLowerCase()));

  const staffLoad = useMemo(() => data.staff.map((member) => ({
    ...member,
    load: active.filter((order) => order.assignedStaffId === member.id).length,
  })).sort((a, b) => a.load - b.load), [data.staff, active]);
  const suggested = staffLoad.find((member) => member.availability !== 'Off Duty') || staffLoad[0];
  const selectedMember = staffLoad.find((member) => member.id === selectedStaff);

  const openAssignment = (order: OpsOrder) => {
    setAssignOrder(order);
    setSelectedStaff(order.assignedStaffId || suggested?.id || 'QB-OPS-00001');
  };
  const openMissed = (order: OpsOrder) => {
    setMissedOrder(order);
    setMissedReason(MISSED_REASONS[0]);
    setMissedResponsible(order.assignedStaffId || 'QB-OPS-00001');
    setMissedNote('');
  };
  const openConfirmation = (order: OpsOrder) => {
    setConfirmOrder(order);
    setTypedId('');
  };

  const orderActions = (order: OpsOrder) => (
    <div className="flex flex-wrap gap-1">
      <Button size="sm" variant="ghost" title="View complete order details" onClick={() => setDetailOrder(order)}><Eye className="w-3 h-3" /> Details</Button>
      {isActiveOrder(order.status) && !order.assignedStaffId && <Button size="sm" onClick={() => openAssignment(order)}><UserPlus className="w-3 h-3" /> Assign</Button>}
      {isActiveOrder(order.status) && order.assignedStaffId && <Button size="sm" variant="outline" onClick={() => openAssignment(order)}>Reassign</Button>}
      {order.status === 'PLACED' && <Button size="sm" variant="dark" onClick={() => transitionOrder(order.id, 'ACCEPTED')}>Accept</Button>}
      {order.status === 'ACCEPTED' && <Button size="sm" variant="dark" onClick={() => transitionOrder(order.id, 'PREPARING')}>Prepare</Button>}
      {order.status === 'PREPARING' && <Button size="sm" variant="dark" onClick={() => transitionOrder(order.id, 'READY')}>Ready</Button>}
      {order.status === 'READY' && order.assignedStaffId && <Button size="sm" variant="dark" onClick={() => transitionOrder(order.id, 'QB_ASSIGNED')}>Assign Stage</Button>}
      {order.status === 'QB_ASSIGNED' && <Button size="sm" variant="dark" onClick={() => transitionOrder(order.id, 'COLLECTED', 'Confirmed restaurant pickup')}><CheckCircle2 className="w-3 h-3" /> Pickup</Button>}
      {order.status === 'COLLECTED' && <Button size="sm" variant="dark" onClick={() => transitionOrder(order.id, 'BUS_APPROACHING')}><Bus className="w-3 h-3" /> Bus Approaching</Button>}
      {order.status === 'BUS_APPROACHING' && <Button size="sm" variant="outline" onClick={() => transitionOrder(order.id, 'OUT_FOR_DELIVERY', 'Stop arrival confirmed')}>Arrived / Out</Button>}
      {canConfirmDelivery(order) && <Button size="sm" onClick={() => openConfirmation(order)}><CheckCircle2 className="w-3 h-3" /> Confirm Delivery</Button>}
      {canMarkMissed(order) && <Button size="sm" variant="danger" onClick={() => openMissed(order)}><AlertTriangle className="w-3 h-3" /> Missed</Button>}
    </div>
  );

  return (
    <div>
      <PageHeader title="Delivery Assignments" subtitle="Coordinate restaurant pickup, bus handover and confirmed customer delivery" />

      <Card bodyClass="!p-0" className="mb-5">
        <div className="px-4 pt-2 flex flex-wrap items-center justify-between gap-2">
          <Tabs active={tab} onChange={setTab} tabs={[
            { id: 'pending', label: 'Awaiting Assignment', count: pending.length },
            { id: 'active', label: 'Active / Assigned', count: active.length },
            { id: 'completed', label: 'Completed / Exceptions', count: completed.length },
            { id: 'all', label: 'All', count: orders.length },
          ]} />
          <div className="relative w-full sm:w-64 py-2"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search orders, customers, buses..." className={`${inputClass} pl-9`} /></div>
        </div>

        {list.length === 0 ? <EmptyState title="No deliveries in this view" description="Try another tab, category, or clear the search." /> : <>
          <div className="hidden md:block"><TableScroll>
            <thead className="bg-slate-50/80 border-b border-slate-100">
              <tr>{['Order / Customer', 'Restaurant & Items', 'Bus & Route', 'Delivery Stop / ETA', 'Payment', 'Status', 'Staff', 'Actions'].map((heading, index) => <th key={index} className={thClass}>{heading}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.slice(0, 60).map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className={tdClass}><div className="font-mono font-bold text-slate-800">{order.id}</div><div className="text-[10px] text-slate-600">{order.customerName} ({order.customerId})</div></td>
                  <td className={`${tdClass} max-w-[180px]`}><div className="font-semibold">{order.restaurantName}</div><div className="text-[10px] text-slate-400 truncate">{order.items.map((item) => `${item.qty}× ${item.name}`).join(', ')}</div></td>
                  <td className={tdClass}><div>{order.busName}</div><div className="text-[10px] text-slate-400">{order.busCategory} · {order.boardingPoint}</div></td>
                  <td className={tdClass}><div>{order.stopName}</div><div className={`text-[10px] font-bold ${order.etaMinutes <= 6 && isActiveOrder(order.status) ? 'text-rose-600' : 'text-slate-400'}`}>ETA {order.eta} ({order.etaMinutes} min)</div></td>
                  <td className={tdClass}><div className="font-bold">{formatINR(order.amount)}</div><div className="text-[10px] text-slate-400">{order.paymentMethod} · {order.paymentStatus}</div></td>
                  <td className={tdClass}><Badge tone={orderTone(order.status)} dot>{order.status.replace(/_/g, ' ')}</Badge></td>
                  <td className={tdClass}>{order.assignedStaffId || <span className="text-rose-600 font-semibold">Unassigned</span>}</td>
                  <td className={tdClass}>{orderActions(order)}</td>
                </tr>
              ))}
            </tbody>
          </TableScroll></div>
          <div className="md:hidden space-y-3 p-3">
            {list.slice(0, 60).map((order) => <MobileOrderCard key={order.id} order={order} actions={orderActions(order)} />)}
          </div>
        </>}
        {list.length > 60 && <div className="px-4 py-2 text-[10px] text-slate-400 text-center">Showing first 60 of {list.length} · Use search or category filter</div>}
      </Card>

      <Card title="QB Operations Team" subtitle="Field staff availability and active delivery load" bodyClass="!p-0">
        <div className="hidden md:block"><TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Employee', 'ID', 'Role', 'Assigned Area', 'Assigned Routes', 'Active Deliveries', 'Availability'].map((heading, index) => <th key={index} className={thClass}>{heading}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.staff.map((member) => (
              <tr key={member.id} className="hover:bg-slate-50/70">
                <td className={`${tdClass} font-bold text-slate-900`}><Users className="w-3 h-3 inline text-brand-500 mr-1" />{member.name}</td>
                <td className={`${tdClass} font-mono text-[10px]`}>{member.id}</td>
                <td className={tdClass}>{member.role}</td>
                <td className={tdClass}>{member.area}</td>
                <td className={`${tdClass} font-mono text-[10px]`}>{member.routes.join(', ') || '—'}</td>
                <td className={`${tdClass} font-bold`}>{active.filter((order) => order.assignedStaffId === member.id).length}</td>
                <td className={tdClass}><Badge tone={member.availability === 'Available' ? 'green' : member.availability === 'On Duty' ? 'blue' : 'slate'} dot>{member.availability}</Badge></td>
              </tr>
            ))}
          </tbody>
        </TableScroll></div>
        <div className="md:hidden grid grid-cols-1 gap-3 p-3">
          {data.staff.map((member) => (
            <div key={member.id} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-ink-900">{member.name}</span><Badge tone={member.availability === 'Available' ? 'green' : member.availability === 'On Duty' ? 'blue' : 'slate'} dot>{member.availability}</Badge></div>
              <div className="text-[10px] text-slate-500 mt-1">{member.id} · {member.role} · {member.area}</div>
              <div className="text-[10px] text-slate-500 mt-1">Routes: {member.routes.join(', ') || '—'}</div>
              <div className="text-[11px] font-bold text-brand-600 mt-2">{active.filter((order) => order.assignedStaffId === member.id).length} active deliveries</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Assign / Reassign */}
      <Modal open={!!assignOrder} title={assignOrder?.assignedStaffId ? 'Reassign Delivery' : 'Assign Delivery Executive'} subtitle={assignOrder?.id} onClose={() => setAssignOrder(null)}
        footer={<><Button variant="outline" onClick={() => setAssignOrder(null)}>Cancel</Button><Button disabled={selectedMember?.availability === 'Off Duty'} onClick={() => { if (assignOrder) assignStaff(assignOrder.id, selectedStaff); setAssignOrder(null); }}>Confirm Assignment</Button></>}>
        {assignOrder && <div className="space-y-3">
          <div className="p-3 rounded-xl bg-brand-50 border border-brand-100 text-[11px]">
            <strong>Suggested partner:</strong> {suggested?.name} ({suggested?.id}) · {suggested?.load} active deliveries · {suggested?.area}
          </div>
          <Field label="Select Delivery Executive"><select className={inputClass} value={selectedStaff} onChange={(event) => setSelectedStaff(event.target.value)}>
            {staffLoad.map((member) => <option key={member.id} value={member.id} disabled={member.availability === 'Off Duty'}>{member.name} ({member.id}) · {member.role} · {member.load} active · {member.availability}</option>)}
          </select></Field>
          <div className="text-[11px] text-slate-500">{assignOrder.customerName} · {assignOrder.restaurantName} · {assignOrder.busName} → {assignOrder.stopName}</div>
          <p className="text-[10px] text-slate-400">Assigning an early order plans the delivery without skipping restaurant preparation.</p>
        </div>}
      </Modal>

      {/* Confirm delivery with Order ID verification */}
      <Modal open={!!confirmOrder} title="Confirm Customer Handover" subtitle={confirmOrder?.id} onClose={() => setConfirmOrder(null)}
        footer={<><Button variant="outline" onClick={() => setConfirmOrder(null)}>Cancel</Button><Button disabled={typedId.trim().toUpperCase() !== confirmOrder?.id.toUpperCase()} onClick={() => { if (confirmOrder) confirmDelivery(confirmOrder.id, 'Verified at bus stop handover'); setConfirmOrder(null); }}>Confirm Delivery</Button></>}>
        {confirmOrder && <div className="space-y-3">
          <p className="text-[11px] text-slate-600">Verify the passenger handover code <strong>{confirmOrder.handoverCode}</strong> (demo code) and type the exact Order ID below to confirm delivery.</p>
          <DetailRow label="Order ID" value={<span className="font-mono">{confirmOrder.id}</span>} />
          <DetailRow label="Customer" value={`${confirmOrder.customerName} (${confirmOrder.customerId})`} />
          <DetailRow label="Stop / Bus" value={`${confirmOrder.stopName} · ${confirmOrder.busName}`} />
          <Field label="Type Order ID to verify"><input className={inputClass} value={typedId} onChange={(event) => setTypedId(event.target.value)} placeholder={confirmOrder.id} /></Field>
          <p className="text-[10px] text-rose-600">Missed orders are never automatically marked delivered.</p>
        </div>}
      </Modal>

      {/* Missed delivery */}
      <Modal open={!!missedOrder} title="Mark Missed Delivery" subtitle={missedOrder?.id} onClose={() => setMissedOrder(null)}
        footer={<><Button variant="outline" onClick={() => setMissedOrder(null)}>Cancel</Button><Button variant="danger" onClick={() => { if (missedOrder) markMissed(missedOrder.id, missedReason, missedResponsible, missedNote); setMissedOrder(null); }}>Record Missed Delivery</Button></>}>
        <div className="space-y-3">
          <Field label="Reason for Failure"><select className={inputClass} value={missedReason} onChange={(event) => setMissedReason(event.target.value)}>{MISSED_REASONS.map((reason) => <option key={reason}>{reason}</option>)}</select></Field>
          <Field label="Responsible Employee"><select className={inputClass} value={missedResponsible} onChange={(event) => setMissedResponsible(event.target.value)}>{data.staff.map((member) => <option key={member.id} value={member.id}>{member.name} ({member.id})</option>)}</select></Field>
          <Field label="Operational note (optional)"><textarea className={`${inputClass} !h-20 py-2`} value={missedNote} onChange={(event) => setMissedNote(event.target.value)} placeholder="What happened at the stop?" /></Field>
        </div>
      </Modal>

      {/* Complete order details */}
      <Modal open={!!detailOrder} title={`Order Details · ${detailOrder?.id}`} subtitle={detailOrder?.status.replace(/_/g, ' ')} onClose={() => setDetailOrder(null)} wide
        footer={<Button variant="outline" onClick={() => setDetailOrder(null)}>Close</Button>}>
        {detailOrder && <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <DetailRow label="Customer" value={`${detailOrder.customerName} (${detailOrder.customerId})`} />
            <DetailRow label="Restaurant" value={detailOrder.restaurantName} />
            <DetailRow label="Boarding Point" value={detailOrder.boardingPoint} />
            <DetailRow label="Bus" value={`${detailOrder.busName} · ${detailOrder.busRegistration}`} />
            <DetailRow label="Bus Category" value={detailOrder.busCategory} />
            <DetailRow label="Route" value={detailOrder.routeName} />
            <DetailRow label="Delivery Stop" value={`${detailOrder.stopName} · ETA ${detailOrder.eta}`} />
            <DetailRow label="Assigned Staff" value={detailOrder.assignedStaffId || 'Unassigned'} />
            <DetailRow label="Payment" value={`${detailOrder.paymentMethod} · ${detailOrder.paymentStatus}`} />
            <DetailRow label="Demo Handover Code" value={detailOrder.handoverCode} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-ink-900 mb-1">Items</h4>
            {detailOrder.items.map((item, index) => <DetailRow key={index} label={`${item.qty} × ${item.name}`} value={formatINR(item.price * item.qty)} />)}
            <DetailRow label="Total" value={formatINR(detailOrder.amount)} />
            <h4 className="text-xs font-bold text-ink-900 mt-3 mb-1">Workflow Timeline</h4>
            <div className="space-y-1 max-h-44 overflow-y-auto">
              {detailOrder.statusHistory.map((entry, index) => <div key={index} className="text-[10px] bg-slate-50 rounded px-2 py-1"><strong>{entry.status.replace(/_/g, ' ')}</strong> · {entry.actor} · {new Date(entry.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}{entry.remark && <div className="text-slate-500">{entry.remark}</div>}</div>)}
            </div>
          </div>
        </div>}
      </Modal>
    </div>
  );
};
