import React from 'react';
import {
  Inbox, CheckCircle2, ChefHat, PackageCheck, Truck, AlertTriangle, XCircle,
  ShieldCheck, Bus, Clock, ArrowRight, BellRing,
} from 'lucide-react';
import { useOpsData } from '../OpsDataContext';
import { Badge, Button, Card, MiniBars, PageHeader, StatCard, StatusDonut, journeyTone, orderTone } from '../ui';
import { formatINR } from '../demoData';
import { canConfirmDelivery, isActiveOrder } from '../workflow';

export const LiveDashboardPage: React.FC<{ onNavigate: (p: string, focusId?: string) => void }> = ({ onNavigate }) => {
  const { data, inCategory, assignStaff, transitionOrder, confirmDelivery } = useOpsData();
  const orders = inCategory(data.orders);
  const journeys = inCategory(data.journeys);
  const active = orders.filter((o) => isActiveOrder(o.status));
  const atRisk = active.filter((o) => o.etaMinutes <= 6 && ['READY', 'QB_ASSIGNED', 'COLLECTED', 'BUS_APPROACHING', 'OUT_FOR_DELIVERY'].includes(o.status)).sort((a, b) => a.etaMinutes - b.etaMinutes);
  const myAssignments = orders.filter((o) => o.assignedStaffId === 'QB-OPS-00001' && isActiveOrder(o.status));
  const kitchenQueue = orders.filter((o) => ['PLACED', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)).slice(0, 8);
  const delayed = journeys.filter((j) => j.delayMinutes > 0 || j.status === 'Delayed');
  const pendingHandover = orders.filter((o) => ['READY', 'COLLECTED', 'BUS_APPROACHING'].includes(o.status));
  const upcoming = [...journeys].filter((j) => j.status !== 'Completed' && j.status !== 'Cancelled').sort((a, b) => a.stops[0].etaMinutes - b.stops[0].etaMinutes).slice(0, 6);

  const statusGroups = [
    { label: 'Placed', list: orders.filter((o) => o.status === 'PLACED') },
    { label: 'Preparing', list: orders.filter((o) => ['ACCEPTED', 'PREPARING'].includes(o.status)) },
    { label: 'Ready', list: orders.filter((o) => o.status === 'READY') },
    { label: 'In Delivery', list: orders.filter((o) => ['QB_ASSIGNED', 'COLLECTED', 'BUS_APPROACHING', 'OUT_FOR_DELIVERY'].includes(o.status)) },
    { label: 'Completed', list: orders.filter((o) => o.status === 'DELIVERED') },
  ];

  const kpis = [
    { label: 'Incoming Orders', value: orders.filter((o) => o.status === 'PLACED').length, sub: 'Awaiting kitchen', icon: Inbox, tone: 'blue' as const },
    { label: 'Restaurant Accepted', value: orders.filter((o) => o.status === 'ACCEPTED').length, sub: 'Confirmed by kitchen', icon: CheckCircle2, tone: 'green' as const },
    { label: 'Being Prepared', value: orders.filter((o) => o.status === 'PREPARING').length, sub: 'In kitchen', icon: ChefHat, tone: 'orange' as const },
    { label: 'Ready for Pickup', value: orders.filter((o) => o.status === 'READY').length, sub: 'Awaiting dispatch', icon: PackageCheck, tone: 'violet' as const },
    { label: 'Assigned Deliveries', value: orders.filter((o) => ['QB_ASSIGNED', 'COLLECTED', 'BUS_APPROACHING', 'OUT_FOR_DELIVERY'].includes(o.status)).length, sub: 'Active handover pipeline', icon: Truck, tone: 'navy' as const },
    { label: 'Orders at Risk', value: atRisk.length, sub: '≤ 6 min to bus arrival', icon: AlertTriangle, tone: 'rose' as const, urgent: atRisk.length > 0 },
    { label: 'Missed Deliveries', value: orders.filter((o) => o.status === 'MISSED').length, sub: 'Exception centre', icon: XCircle, tone: 'rose' as const },
    { label: 'Completed Deliveries', value: orders.filter((o) => o.status === 'DELIVERED').length, sub: 'Handover confirmed', icon: ShieldCheck, tone: 'green' as const },
  ];

  return (
    <div>
      <PageHeader title="Live Operations Dashboard" subtitle="Daily dispatch overview across Local, College, RTC and Company bus networks"
        actions={<Button variant="outline" onClick={() => onNavigate('notifications')}><BellRing className="w-3.5 h-3.5" /> Alerts ({data.notifications.filter((n) => !n.read).length})</Button>} />

      <div className="grid grid-cols-2 md:grid-cols-4 2xl:grid-cols-8 gap-3 mb-5">
        {kpis.map((k) => <StatCard key={k.label} {...k} />)}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card title="Orders Requiring Immediate Attention" subtitle="Sorted by minutes to bus arrival" className="xl:col-span-2"
          actions={<Button size="sm" variant="ghost" onClick={() => onNavigate('deliveries')}>Open Deliveries <ArrowRight className="w-3 h-3" /></Button>}>
          {atRisk.length === 0 ? <div className="text-xs text-slate-400 py-8 text-center">No orders currently at risk</div> : (
            <div className="space-y-2">
              {atRisk.slice(0, 6).map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-rose-200 bg-rose-50/40">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-slate-800">{o.id}</span>
                      <Badge tone="red" dot>{o.etaMinutes} min to bus</Badge>
                      <Badge tone={orderTone(o.status)}>{o.status.replace(/_/g, ' ')}</Badge>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1 truncate">{o.customerName} · {o.restaurantName} · {o.busName} · {o.stopName} · {formatINR(o.amount)}</div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {!o.assignedStaffId && <Button size="sm" onClick={() => assignStaff(o.id, 'QB-OPS-00001')}>Assign Me</Button>}
                    {o.status === 'READY' && o.assignedStaffId && <Button size="sm" variant="dark" onClick={() => transitionOrder(o.id, 'QB_ASSIGNED')}>Mark Assigned</Button>}
                    {o.status === 'QB_ASSIGNED' && <Button size="sm" variant="dark" onClick={() => transitionOrder(o.id, 'COLLECTED', 'Picked up from kitchen')}>Confirm Pickup</Button>}
                    {o.status === 'COLLECTED' && <Button size="sm" variant="dark" onClick={() => transitionOrder(o.id, 'BUS_APPROACHING')}>Bus Approaching</Button>}
                    {o.status === 'BUS_APPROACHING' && <Button size="sm" variant="outline" onClick={() => transitionOrder(o.id, 'OUT_FOR_DELIVERY', 'Stop arrival confirmed')}>Arrived / Out</Button>}
                    {canConfirmDelivery(o) && <Button size="sm" onClick={() => confirmDelivery(o.id, 'Confirmed at customer handover')}>Confirm Handover</Button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Active Orders by Status" subtitle="Current fulfilment distribution">
          <StatusDonut data={statusGroups.filter((g) => g.list.length > 0).map((g) => ({ label: g.label, value: g.list.length }))} />
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card title="Upcoming Bus Arrivals" subtitle="Simulated journey schedules (no live GPS)" className="xl:col-span-2"
          actions={<Button size="sm" variant="ghost" onClick={() => onNavigate('arrivals')}>Monitor Journeys <ArrowRight className="w-3 h-3" /></Button>}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {upcoming.map((j) => {
              const orderCount = orders.filter((o) => o.journeyId === j.id && !['DELIVERED', 'MISSED'].includes(o.status)).length;
              return (
                <div key={j.id} className="p-3 rounded-xl border border-slate-200 hover:border-brand-300 transition">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-ink-900 truncate">{j.busName}</div>
                    <Badge tone={journeyTone(j.status)} dot>{j.status}</Badge>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 truncate">{j.category} · {j.registration} · {j.id}</div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 truncate max-w-[180px]">{j.routeName}</span>
                    <span className="font-bold text-ink-900 flex items-center gap-1"><Clock className="w-3 h-3 text-brand-500" /> Stop 1 · {j.stops[0].eta}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400"><span>{j.stops.length} stops · {j.stops[0].etaMinutes} min</span><span className="font-bold text-brand-600">{orderCount} active orders</span></div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Delayed Journeys" subtitle="Simulated delays affecting ETAs">
          {delayed.length === 0 ? <div className="text-xs text-slate-400 py-8 text-center">All journeys on schedule</div> : (
            <div className="space-y-2.5">
              {delayed.map((j) => (
                <div key={j.id} className="p-3 rounded-xl border border-amber-200 bg-amber-50/50">
                  <div className="flex items-center justify-between"><span className="text-xs font-bold text-ink-900">{j.busName}</span><Badge tone="red">+{j.delayMinutes} min</Badge></div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{j.category} · {j.routeName}</div>
                  <div className="text-[10px] text-amber-800 mt-1">Stop 1 ETA shifted to {j.stops[0].eta} (simulated)</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card title="My Delivery Assignments" subtitle="Orders assigned to QB-OPS-00001" className="xl:col-span-2"
          actions={<Button size="sm" variant="ghost" onClick={() => onNavigate('deliveries')}>All Assignments <ArrowRight className="w-3 h-3" /></Button>}>
          {myAssignments.length === 0 ? <div className="text-xs text-slate-400 py-8 text-center">No pending assignments</div> : (
            <div className="space-y-2">
              {myAssignments.slice(0, 6).map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200">
                  <div>
                    <div className="flex items-center gap-2"><span className="font-mono text-[10px] font-bold">{o.id}</span><Badge tone={orderTone(o.status)}>{o.status.replace(/_/g, ' ')}</Badge></div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{o.customerName} · {o.stopName} · {o.busName} · ETA {o.eta}</div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {o.status === 'READY' && <Button size="sm" variant="dark" onClick={() => transitionOrder(o.id, 'QB_ASSIGNED')}>Mark Assigned</Button>}
                    {o.status === 'QB_ASSIGNED' && <Button size="sm" variant="dark" onClick={() => transitionOrder(o.id, 'COLLECTED')}>Confirm Pickup</Button>}
                    {o.status === 'COLLECTED' && <Button size="sm" variant="dark" onClick={() => transitionOrder(o.id, 'BUS_APPROACHING')}>Bus Approaching</Button>}
                    {o.status === 'BUS_APPROACHING' && <Button size="sm" variant="outline" onClick={() => transitionOrder(o.id, 'OUT_FOR_DELIVERY')}>Arrived / Out</Button>}
                    {canConfirmDelivery(o) && <Button size="sm" onClick={() => confirmDelivery(o.id, 'Confirmed at customer handover')}>Confirm Handover</Button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Pending Handover Activities" subtitle="Ready / collected / approaching" actions={<Button size="sm" variant="ghost" onClick={() => onNavigate('manifests')}>Manifests</Button>}>
          <MiniBars data={[
            { label: 'Ready', value: orders.filter((o) => o.status === 'READY').length },
            { label: 'Assigned', value: orders.filter((o) => o.status === 'QB_ASSIGNED').length },
            { label: 'Collected', value: orders.filter((o) => o.status === 'COLLECTED').length },
            { label: 'Approaching', value: orders.filter((o) => o.status === 'BUS_APPROACHING').length },
            { label: 'Out', value: orders.filter((o) => o.status === 'OUT_FOR_DELIVERY').length },
          ]} color="#0e2140" />
          <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-600 flex justify-between">
            <span><Bus className="w-3.5 h-3.5 inline text-brand-500" /> {pendingHandover.length} pending handovers</span>
            <span className="font-bold text-ink-900">{formatINR(pendingHandover.reduce((s, o) => s + o.amount, 0))}</span>
          </div>
        </Card>
      </div>

      <Card title="Kitchen & Pickup Queue" subtitle="The same workflow used by Stop-wise Orders and Delivery Assignments" className="mt-4" bodyClass="!p-0">
        {kitchenQueue.length === 0 ? <div className="p-6 text-center text-xs text-slate-400">No kitchen orders in this category</div> : (
          <div className="divide-y divide-slate-100">
            {kitchenQueue.map((order) => (
              <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-slate-800">{order.id}</span>
                    <Badge tone={orderTone(order.status)}>{order.status.replace(/_/g, ' ')}</Badge>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 truncate">{order.restaurantName} · {order.customerName} · {order.busName} · {order.stopName}</div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {order.status === 'PLACED' && <Button size="sm" onClick={() => transitionOrder(order.id, 'ACCEPTED')}>Accept Order</Button>}
                  {order.status === 'ACCEPTED' && <Button size="sm" onClick={() => transitionOrder(order.id, 'PREPARING')}>Start Preparing</Button>}
                  {order.status === 'PREPARING' && <Button size="sm" onClick={() => transitionOrder(order.id, 'READY')}>Mark Ready</Button>}
                  {order.status === 'READY' && !order.assignedStaffId && <Button size="sm" variant="dark" onClick={() => assignStaff(order.id, 'QB-OPS-00001')}>Assign Executive</Button>}
                  {order.status === 'READY' && order.assignedStaffId && <Button size="sm" variant="dark" onClick={() => transitionOrder(order.id, 'QB_ASSIGNED')}>Mark Assigned</Button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
