import React, { useEffect, useMemo, useState } from 'react';
import { Search, FilePlus2, Eye, CheckCircle2, AlertTriangle, Settings2 } from 'lucide-react';
import { useOpsData } from '../OpsDataContext';
import { MISSED_REASONS, formatINR } from '../demoData';
import type { OpsOrder } from '../opsTypes';
import { Badge, Button, Card, DetailRow, EmptyState, Field, Modal, MobileOrderCard, PageHeader, TableScroll, inputClass, orderTone, tdClass, thClass } from '../ui';
import { canConfirmDelivery, canMarkMissed, isActiveOrder } from '../workflow';

export const StopOrdersPage: React.FC<{ onNavigate: (p: string, focusId?: string) => void }> = ({ onNavigate }) => {
  const { data, inCategory, confirmDelivery, markMissed, generateManifest, overrideRestaurantStop } = useOpsData();
  const stops = inCategory(data.stops);
  const [q, setQ] = useState('');
  const [selectedStopId, setSelectedStopId] = useState<string>(stops[0]?.id || '');
  const [detailOrder, setDetailOrder] = useState<OpsOrder | null>(null);
  const [missedOrder, setMissedOrder] = useState<OpsOrder | null>(null);
  const [missedReason, setMissedReason] = useState(MISSED_REASONS[0]);
  const [missedResponsible, setMissedResponsible] = useState('QB-OPS-00001');
  const [overrideRest, setOverrideRest] = useState<string | null>(null);
  const [showStopDetails, setShowStopDetails] = useState(false);

  const selected = stops.find((s) => s.id === selectedStopId) || stops[0];
  useEffect(() => {
    if (stops.length > 0 && !stops.some((stop) => stop.id === selectedStopId)) {
      setSelectedStopId(stops[0].id);
    }
  }, [stops, selectedStopId]);
  const stopOrders = useMemo(() => data.orders.filter((o) => o.stopId === selected?.id), [data.orders, selected]);
  const visibleStops = stops.filter((s) => !q || `${s.name} ${s.id} ${s.busName} ${s.routeName}`.toLowerCase().includes(q.toLowerCase()));

  const coverage = useMemo(() => data.restaurants.map((rest) => {
    const stopId = selected?.id || '';
    const mapped = rest.mappedStopIds.includes(stopId);
    const overridden = (rest.overrideStopIds || []).includes(stopId);
    const withinRadius = rest.distanceMeters <= rest.radiusMeters;
    const available = rest.availability !== 'Closed';
    const eligible = available && ((mapped && withinRadius) || overridden);
    const reason = !available ? 'Kitchen is closed' : overridden ? 'Manual stop override applied' : !mapped ? 'Not mapped to this stop' : !withinRadius ? `Outside radius ${rest.distanceMeters}m > ${rest.radiusMeters}m` : 'Within service radius';
    return { rest, eligible, reason };
  }), [data.restaurants, selected]);

  const activeStopOrders = stopOrders.filter((o) => isActiveOrder(o.status));

  const buildManifest = () => {
    if (!selected) return;
    const manifest = generateManifest(selected.journeyId, selected.id);
    if (manifest) onNavigate('manifests');
  };

  const orderActions = (order: OpsOrder) => (
    <div className="flex flex-wrap gap-1">
      <Button size="sm" variant="ghost" onClick={() => setDetailOrder(order)}><Eye className="w-3 h-3" /> Details</Button>
      {canConfirmDelivery(order) && <Button size="sm" onClick={() => confirmDelivery(order.id, 'Confirmed at stop handover')}><CheckCircle2 className="w-3 h-3" /> Confirm Handover</Button>}
      {canMarkMissed(order) && <Button size="sm" variant="danger" onClick={() => {
        setMissedOrder(order);
        setMissedReason(MISSED_REASONS[0]);
        setMissedResponsible(order.assignedStaffId || 'QB-OPS-00001');
      }}><AlertTriangle className="w-3 h-3" /> Missed</Button>}
    </div>
  );

  return (
    <div>
      <PageHeader title="Stop-wise Orders" subtitle="Grouped fulfilment by delivery stop, bus journey and restaurant coverage" />

      <Card title="Select Delivery Stop" subtitle={`${visibleStops.length} stops across ${inCategory(data.journeys).length} simulated journeys`} bodyClass="!p-0" className="mb-4">
        <div className="p-3.5 border-b border-slate-100">
          <div className="relative max-w-sm"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stop, bus or route..." className={`${inputClass} pl-9`} /></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 p-3.5 max-h-[300px] overflow-y-auto">
          {visibleStops.map((s) => {
            const os = data.orders.filter((o) => o.stopId === s.id);
            const activeCount = os.filter((o) => isActiveOrder(o.status)).length;
            return (
              <button key={s.id} onClick={() => setSelectedStopId(s.id)} className={`text-left p-3 rounded-xl border transition ${selected?.id === s.id ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-200' : 'border-slate-200 hover:border-brand-300 bg-white'}`}>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-mono text-slate-400">{s.id}</span>
                  <Badge tone={s.etaMinutes <= 6 ? 'red' : 'blue'}>{s.etaMinutes} min · {s.eta}</Badge>
                </div>
                <div className="text-xs font-bold text-ink-900 mt-1 truncate">{s.name}</div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">{s.busName} · {s.busCategory}</div>
                <div className="mt-2 flex items-center justify-between text-[10px] font-semibold"><span className="text-slate-500">{os.length} orders · {activeCount} active</span><span className="text-brand-600">{formatINR(os.reduce((sum, o) => sum + o.amount, 0))}</span></div>
              </button>
            );
          })}
          {visibleStops.length === 0 && <div className="col-span-full"><EmptyState title="No stops match your search" /></div>}
        </div>
      </Card>

      {selected && (
        <>
          <Card title={`${selected.name} · ${selected.id}`} subtitle={`${selected.busName} · ${selected.routeName} · ETA ${selected.eta} · Halt ${selected.haltSeconds}s`}
            actions={<><Button size="sm" variant="outline" onClick={() => setShowStopDetails(true)}><Eye className="w-3.5 h-3.5" /> Stop Details</Button><Button size="sm" onClick={buildManifest}><FilePlus2 className="w-3.5 h-3.5" /> Build Manifest</Button></>}>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[
                ['Assigned Bus', `${selected.busName} (${selected.busId})`],
                ['Route', selected.routeName],
                ['Expected Arrival', `${selected.eta} (${selected.etaMinutes} min)`],
                ['Orders', String(stopOrders.length)],
                ['Total Order Value', formatINR(stopOrders.reduce((s, o) => s + o.amount, 0))],
              ].map(([label, value]) => (
                <div key={label} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] font-semibold text-slate-500">{label}</div>
                  <div className="text-xs font-bold text-ink-900 mt-0.5 truncate" title={value}>{value}</div>
                </div>
              ))}
            </div>
          </Card>

          <div className="mt-4 space-y-4">
            <Card title="Restaurant Coverage" subtitle="Eligibility based on distance, service radius and manual stop mapping" bodyClass="!p-0">
              <TableScroll>
                <thead className="bg-slate-50/80 border-b border-slate-100">
                  <tr>{['Restaurant', 'Distance', 'Radius', 'Availability', 'Eligibility', ''].map((h, i) => <th key={i} className={thClass}>{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {coverage.slice(0, 12).map(({ rest, eligible, reason }) => (
                    <tr key={rest.id} className="hover:bg-slate-50/70">
                      <td className={tdClass}><div className="font-bold text-slate-900">{rest.name}</div><div className="text-[10px] text-slate-400">{rest.category} · {rest.id}</div></td>
                      <td className={tdClass}>{rest.distanceMeters} m</td>
                      <td className={tdClass}>{rest.radiusMeters} m</td>
                      <td className={tdClass}><Badge tone={rest.availability === 'Open' ? 'green' : rest.availability === 'Busy' ? 'amber' : 'red'} dot>{rest.availability}</Badge></td>
                      <td className={tdClass}><Badge tone={eligible ? 'green' : 'red'}>{eligible ? 'Eligible' : 'Not eligible'}</Badge><div className="text-[10px] text-slate-400 mt-0.5">{reason}</div></td>
                      <td className={tdClass}>{!eligible && rest.availability !== 'Closed' && <Button size="sm" variant="outline" onClick={() => setOverrideRest(rest.id)}><Settings2 className="w-3 h-3" /> Override</Button>}</td>
                    </tr>
                  ))}
                </tbody>
              </TableScroll>
            </Card>

            <Card title="Orders at This Stop" subtitle={`${stopOrders.length} orders · ${activeStopOrders.length} active`} bodyClass="!p-0">
              {stopOrders.length === 0 ? <EmptyState title="No orders at this stop" description="Select another stop or category." /> : <>
                <div className="hidden md:block"><TableScroll>
                  <thead className="bg-slate-50/80 border-b border-slate-100">
                    <tr>{['Order ID', 'Customer', 'Restaurant', 'Items', 'Amount', 'Status', 'Staff', 'Actions'].map((h, i) => <th key={i} className={thClass}>{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stopOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className={`${tdClass} font-mono font-bold`}>{order.id}</td>
                        <td className={tdClass}><div className="font-semibold">{order.customerName}</div><div className="text-[10px] text-slate-400">{order.customerId}</div></td>
                        <td className={tdClass}>{order.restaurantName}</td>
                        <td className={`${tdClass} max-w-[160px] truncate`}>{order.items.map((item) => `${item.qty}× ${item.name}`).join(', ')}</td>
                        <td className={`${tdClass} font-bold`}>{formatINR(order.amount)}</td>
                        <td className={tdClass}><Badge tone={orderTone(order.status)} dot>{order.status.replace(/_/g, ' ')}</Badge></td>
                        <td className={tdClass}>{order.assignedStaffId || <span className="text-rose-600 font-semibold">Unassigned</span>}</td>
                        <td className={tdClass}>{orderActions(order)}</td>
                      </tr>
                    ))}
                  </tbody>
                </TableScroll></div>
                <div className="md:hidden space-y-3 p-3">
                  {stopOrders.map((order) => <MobileOrderCard key={order.id} order={order} actions={orderActions(order)} />)}
                </div>
              </>}
            </Card>
          </div>
        </>
      )}

      {/* Order details */}
      <Modal open={!!detailOrder} title={detailOrder?.id || 'Order Details'} subtitle={detailOrder?.status.replace(/_/g, ' ')} onClose={() => setDetailOrder(null)} wide
        footer={<Button variant="outline" onClick={() => setDetailOrder(null)}>Close</Button>}>
        {detailOrder && <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <DetailRow label="Customer" value={`${detailOrder.customerName} (${detailOrder.customerId})`} />
            <DetailRow label="Restaurant" value={detailOrder.restaurantName} />
            <DetailRow label="Bus" value={`${detailOrder.busName} · ${detailOrder.busRegistration}`} />
            <DetailRow label="Category" value={detailOrder.busCategory} />
            <DetailRow label="Route" value={detailOrder.routeName} />
            <DetailRow label="Boarding Point" value={detailOrder.boardingPoint} />
            <DetailRow label="Delivery Stop" value={`${detailOrder.stopName} (ETA ${detailOrder.eta})`} />
            <DetailRow label="Assigned Staff" value={detailOrder.assignedStaffId || 'Unassigned'} />
            <DetailRow label="Handover Code" value={`${detailOrder.handoverCode} (demo)`} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-ink-900 mb-1">Items &amp; Payment</h4>
            {detailOrder.items.map((it, i) => <DetailRow key={i} label={`${it.qty} × ${it.name}`} value={formatINR(it.price * it.qty)} />)}
            <DetailRow label="Order Amount" value={formatINR(detailOrder.amount)} />
            <DetailRow label="Payment" value={`${detailOrder.paymentMethod} · ${detailOrder.paymentStatus}`} />
            <h4 className="text-xs font-bold text-ink-900 mt-3 mb-1">Status Timeline</h4>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {detailOrder.statusHistory.map((h, i) => (
                <div key={i} className="text-[10px] bg-slate-50 rounded-lg px-2 py-1.5">
                  <strong>{h.status.replace(/_/g, ' ')}</strong> · {h.actor} · {new Date(h.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  {h.remark && <div className="text-slate-500">{h.remark}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>}
      </Modal>

      {/* Mark missed */}
      <Modal open={!!missedOrder} title="Record Missed Delivery" subtitle={missedOrder?.id} onClose={() => setMissedOrder(null)}
        footer={<><Button variant="outline" onClick={() => setMissedOrder(null)}>Cancel</Button><Button variant="danger" onClick={() => { if (missedOrder) markMissed(missedOrder.id, missedReason, missedResponsible); setMissedOrder(null); }}>Confirm Missed Delivery</Button></>}>
        <div className="space-y-3">
          <p className="text-[11px] text-slate-500">Missed orders are never automatically marked delivered. A resolution can be logged in the Missed Deliveries module.</p>
          <Field label="Reason for Failure"><select className={inputClass} value={missedReason} onChange={(e) => setMissedReason(e.target.value)}>{MISSED_REASONS.map((r) => <option key={r}>{r}</option>)}</select></Field>
          <Field label="Responsible Employee"><select className={inputClass} value={missedResponsible} onChange={(event) => setMissedResponsible(event.target.value)}>{data.staff.map((staff) => <option key={staff.id} value={staff.id}>{staff.name} ({staff.id})</option>)}</select></Field>
        </div>
      </Modal>

      {/* Override mapping */}
      <Modal open={!!overrideRest} title="Manual Restaurant-to-Stop Override" subtitle="Admin/Ops privilege — action will be logged" onClose={() => setOverrideRest(null)}
        footer={<><Button variant="outline" onClick={() => setOverrideRest(null)}>Cancel</Button><Button onClick={() => { if (overrideRest && selected) overrideRestaurantStop(overrideRest, selected.id); setOverrideRest(null); }}>Apply Override</Button></>}>
        <p className="text-xs text-slate-600">Map <strong>{data.restaurants.find((r) => r.id === overrideRest)?.name}</strong> to <strong>{selected?.name}</strong> despite the radius/mapping mismatch. The kitchen and operations audit log will record this override.</p>
      </Modal>

      {/* Stop details */}
      <Modal open={showStopDetails} title={`Stop Details · ${selected?.name}`} subtitle={selected?.id} onClose={() => setShowStopDetails(false)} footer={<Button variant="outline" onClick={() => setShowStopDetails(false)}>Close</Button>}>
        {selected && <>
          <DetailRow label="Assigned Bus" value={`${selected.busName} (${selected.busId})`} />
          <DetailRow label="Bus Category" value={selected.busCategory} />
          <DetailRow label="Route" value={selected.routeName} />
          <DetailRow label="Journey ID" value={selected.journeyId} />
          <DetailRow label="Stop Order" value={`#${selected.stopOrder} · ${selected.landmark}`} />
          <DetailRow label="Expected Arrival" value={`${selected.eta} (${selected.etaMinutes} min)`} />
          <DetailRow label="Halt Duration" value={`${selected.haltSeconds} seconds`} />
          <DetailRow label="Active Orders" value={activeStopOrders.length} />
          <DetailRow label="Total Order Value" value={formatINR(stopOrders.reduce((s, o) => s + o.amount, 0))} />
        </>}
      </Modal>
    </div>
  );
};
