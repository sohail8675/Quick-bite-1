import React, { useEffect, useState } from 'react';
import { RefreshCw, Clock, MapPin, Eye, Route, AlertTriangle } from 'lucide-react';
import { useOpsData } from '../OpsDataContext';
import type { JourneyStatus, OpsJourney } from '../opsTypes';
import { formatINR } from '../demoData';
import { isActiveOrder } from '../workflow';
import {
  Badge, Button, Card, DetailRow, EmptyState, Field, Modal, PageHeader, TableScroll,
  inputClass, journeyTone, orderTone, selectClass, tdClass, thClass,
} from '../ui';

const STATUS_OPTIONS: JourneyStatus[] = ['Scheduled', 'Started', 'Delayed', 'Approaching Stop', 'Arrived', 'Completed', 'Cancelled'];

export const BusArrivalsPage: React.FC<{ focusJourneyId?: string }> = ({ focusJourneyId }) => {
  const { data, inCategory, updateJourneyStatus, setJourneyDelay, refreshJourneys } = useOpsData();
  const journeys = inCategory(data.journeys);
  const [delayJourney, setDelayJourney] = useState<OpsJourney | null>(null);
  const [delayValue, setDelayValue] = useState(0);
  const [stopsJourney, setStopsJourney] = useState<OpsJourney | null>(null);
  const [ordersJourney, setOrdersJourney] = useState<OpsJourney | null>(null);
  const [detailJourney, setDetailJourney] = useState<OpsJourney | null>(() => focusJourneyId ? journeys.find((journey) => journey.id === focusJourneyId) || null : null);

  useEffect(() => {
    if (!focusJourneyId) return;
    const journey = data.journeys.find((item) => item.id === focusJourneyId);
    if (journey) setDetailJourney(journey);
  }, [focusJourneyId]);

  const openDelay = (journey: OpsJourney) => {
    setDelayJourney(journey);
    setDelayValue(journey.delayMinutes);
  };
  const activeOrdersFor = (journeyId: string) => data.orders.filter((order) => order.journeyId === journeyId && isActiveOrder(order.status));

  return (
    <div>
      <PageHeader title="Bus Arrival Monitoring" subtitle="Simulated journey schedules and stop timelines — no real-time GPS tracking"
        actions={<Button variant="outline" onClick={refreshJourneys}><RefreshCw className="w-3.5 h-3.5" /> Refresh Journeys</Button>} />

      <div className="mb-4 p-3 rounded-xl border border-amber-200 bg-amber-50 flex items-start gap-2 text-[11px] text-amber-900">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
        <span><strong>Simulated journey data:</strong> Arrival times, statuses and delays are manually controlled demo values. Actual GPS-based journey tracking is planned for the production release.</span>
      </div>

      {journeys.length === 0 ? <Card><EmptyState title="No journeys in this transportation category" /></Card> : <>
        <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-3 mb-5">
          {journeys.map((journey) => {
            const activeOrders = activeOrdersFor(journey.id);
            return (
              <Card key={journey.id} className="hover:shadow-md transition">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink-900 truncate">{journey.busName}</div>
                    <div className="text-[10px] text-slate-500">{journey.category} · {journey.registration} · {journey.id}</div>
                  </div>
                  <Badge tone={journeyTone(journey.status)} dot>{journey.status}</Badge>
                </div>
                <div className="mt-2.5 text-[11px] text-slate-700 truncate flex items-center gap-1"><Route className="w-3 h-3 text-brand-500 shrink-0" /> {journey.routeName}</div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
                  <div className="p-2 rounded-lg bg-slate-50"><div className="text-slate-400">Departure</div><div className="font-bold text-slate-900">{journey.departure}</div></div>
                  <div className="p-2 rounded-lg bg-slate-50"><div className="text-slate-400">Expected Arrival</div><div className="font-bold text-slate-900">{journey.expectedArrival}</div></div>
                  <div className="p-2 rounded-lg bg-slate-50"><div className="text-slate-400">Delay</div><div className={`font-bold ${journey.delayMinutes ? 'text-rose-600' : 'text-emerald-600'}`}>{journey.delayMinutes ? `+${journey.delayMinutes} min` : 'On time'}</div></div>
                </div>
                <div className="mt-3 flex items-center gap-1" aria-label="Journey stop timeline">
                  {journey.stops.map((stop, index) => (
                    <React.Fragment key={stop.id}>
                      <div className="flex-1 text-center">
                        <div className={`h-2 rounded-full ${index === 0 ? 'bg-brand-500' : 'bg-navy-900/20'}`} />
                        <div className="text-[9px] text-slate-500 mt-1">S{stop.stopOrder} · {stop.eta}</div>
                      </div>
                      {index < journey.stops.length - 1 && <div className="w-2 h-px bg-slate-300 shrink-0 -mt-3" />}
                    </React.Fragment>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500">
                  <span>{journey.stops.length} stops · {activeOrders.length} active orders · {formatINR(activeOrders.reduce((sum, order) => sum + order.amount, 0))}</span>
                </div>
                <div className="mt-1 text-[9px] text-slate-400">Simulated · Refreshed {journey.lastRefreshedAt ? new Date(journey.lastRefreshedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'demo'}</div>
                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                  <select aria-label={`Journey status for ${journey.id}`} className={`${selectClass} !h-7 flex-1 text-[10px]`} value={journey.status} onChange={(event) => updateJourneyStatus(journey.id, event.target.value as JourneyStatus)}>
                    {STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}
                  </select>
                  <Button size="sm" variant="outline" onClick={() => openDelay(journey)}><Clock className="w-3 h-3" /> Delay</Button>
                  <Button size="sm" variant="ghost" onClick={() => setStopsJourney(journey)}><MapPin className="w-3 h-3" /> Stops</Button>
                  <Button size="sm" variant="ghost" onClick={() => setOrdersJourney(journey)}><Eye className="w-3 h-3" /> Orders</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDetailJourney(journey)}>Details</Button>
                </div>
              </Card>
            );
          })}
        </div>

        <Card title="Journey Register" subtitle="All simulated journeys in the selected category" bodyClass="!p-0" className="hidden md:block">
          <TableScroll>
            <thead className="bg-slate-50/80 border-b border-slate-100">
              <tr>{['Journey ID', 'Bus', 'Category', 'Registration', 'Start → Destination', 'Departure', 'ETA', 'Stops', 'Orders', 'Delay', 'Status'].map((heading, index) => <th key={index} className={thClass}>{heading}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {journeys.map((journey) => (
                <tr key={journey.id} className="hover:bg-slate-50/70">
                  <td className={`${tdClass} font-mono font-bold`}>{journey.id}</td>
                  <td className={`${tdClass} font-semibold`}>{journey.busName}</td>
                  <td className={tdClass}>{journey.category}</td>
                  <td className={`${tdClass} font-mono text-[10px]`}>{journey.registration}</td>
                  <td className={`${tdClass} max-w-[220px] truncate`}>{journey.start} → {journey.destination}</td>
                  <td className={tdClass}>{journey.departure}</td>
                  <td className={tdClass}>{journey.expectedArrival}</td>
                  <td className={tdClass}>{journey.stops.length}</td>
                  <td className={`${tdClass} font-bold`}>{activeOrdersFor(journey.id).length}</td>
                  <td className={tdClass}>{journey.delayMinutes ? <Badge tone="red">+{journey.delayMinutes} min</Badge> : <span className="text-emerald-600 font-semibold">On time</span>}</td>
                  <td className={tdClass}><Badge tone={journeyTone(journey.status)} dot>{journey.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </TableScroll>
        </Card>
      </>}

      {/* Delay control */}
      <Modal open={!!delayJourney} title="Set Simulated Journey Delay" subtitle={delayJourney ? `${delayJourney.busName} · ${delayJourney.id}` : ''} onClose={() => setDelayJourney(null)}
        footer={<><Button variant="outline" onClick={() => setDelayJourney(null)}>Cancel</Button><Button onClick={() => { if (delayJourney) setJourneyDelay(delayJourney.id, delayValue); setDelayJourney(null); }}>Apply Delay</Button></>}>
        <div className="space-y-3">
          <p className="text-[11px] text-slate-500">Setting a delay shifts every stop arrival time and updates affected order countdowns and manifests across all modules. This is a simulated demo control, not live GPS.</p>
          <Field label="Delay (minutes)"><input type="number" min={0} max={90} className={inputClass} value={delayValue} onChange={(event) => setDelayValue(Math.max(0, Number(event.target.value)))} /></Field>
        </div>
      </Modal>

      {/* Full journey details, also used by Related Journey alerts */}
      <Modal open={!!detailJourney} title={`Journey Details · ${detailJourney?.busName}`} subtitle={detailJourney?.id} onClose={() => setDetailJourney(null)} wide
        footer={<><Button variant="outline" onClick={() => setDetailJourney(null)}>Close</Button><Button onClick={() => { if (detailJourney) { setOrdersJourney(detailJourney); setDetailJourney(null); } }}>View Assigned Orders</Button></>}>
        {detailJourney && <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5">
            <DetailRow label="Bus Registration" value={detailJourney.registration} />
            <DetailRow label="Bus Category" value={detailJourney.category} />
            <DetailRow label="Route" value={detailJourney.routeName} />
            <DetailRow label="Starting Point" value={detailJourney.start} />
            <DetailRow label="Destination" value={detailJourney.destination} />
            <DetailRow label="Scheduled Departure" value={detailJourney.departure} />
            <DetailRow label="Expected Arrival" value={detailJourney.expectedArrival} />
            <DetailRow label="Journey Status" value={<Badge tone={journeyTone(detailJourney.status)}>{detailJourney.status}</Badge>} />
            <DetailRow label="Number of Stops" value={detailJourney.stops.length} />
            <DetailRow label="Active Orders" value={activeOrdersFor(detailJourney.id).length} />
            <DetailRow label="Simulated Delay" value={detailJourney.delayMinutes ? `${detailJourney.delayMinutes} minutes` : 'None'} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-ink-900 mb-2">Stop Timeline</h4>
            <div className="space-y-2">
              {detailJourney.stops.map((stop) => <div key={stop.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px]"><span><strong>S{stop.stopOrder} · {stop.name}</strong><span className="text-slate-400"> · {stop.id}</span></span><span className="font-bold text-brand-600">{stop.eta} · {stop.etaMinutes} min</span></div>)}
            </div>
          </div>
        </div>}
      </Modal>

      {/* Stop timeline */}
      <Modal open={!!stopsJourney} title={`Stop Timeline · ${stopsJourney?.busName}`} subtitle={stopsJourney?.routeName} onClose={() => setStopsJourney(null)} wide
        footer={<Button variant="outline" onClick={() => setStopsJourney(null)}>Close</Button>}>
        {stopsJourney && <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100"><tr>{['#', 'Stop', 'ETA', 'Halt', 'Active Orders', 'Value'].map((heading, index) => <th key={index} className={thClass}>{heading}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {stopsJourney.stops.map((stop) => {
              const orders = data.orders.filter((order) => order.stopId === stop.id && isActiveOrder(order.status));
              return <tr key={stop.id}>
                <td className={tdClass}>{stop.stopOrder}</td>
                <td className={tdClass}><div className="font-bold">{stop.name}</div><div className="text-[10px] text-slate-400 font-mono">{stop.id}</div></td>
                <td className={tdClass}>{stop.eta} ({stop.etaMinutes} min)</td>
                <td className={tdClass}>{stop.haltSeconds}s</td>
                <td className={`${tdClass} font-bold`}>{orders.length}</td>
                <td className={`${tdClass} font-bold`}>{formatINR(orders.reduce((sum, order) => sum + order.amount, 0))}</td>
              </tr>;
            })}
          </tbody>
        </TableScroll>}
      </Modal>

      {/* Assigned orders */}
      <Modal open={!!ordersJourney} title={`Assigned Orders · ${ordersJourney?.busName}`} subtitle={ordersJourney?.id} onClose={() => setOrdersJourney(null)} wide
        footer={<Button variant="outline" onClick={() => setOrdersJourney(null)}>Close</Button>}>
        {ordersJourney && <>
          <div className="mb-3 grid grid-cols-2 gap-2 text-[10px]">
            <div className="p-2 rounded-lg bg-slate-50"><span className="text-slate-400">Route</span><div className="font-bold text-slate-800">{ordersJourney.routeName}</div></div>
            <div className="p-2 rounded-lg bg-slate-50"><span className="text-slate-400">Expected arrival</span><div className="font-bold text-slate-800">{ordersJourney.expectedArrival}</div></div>
          </div>
          {data.orders.filter((order) => order.journeyId === ordersJourney.id).length === 0 ? <EmptyState title="No orders assigned to this journey" /> : <TableScroll>
            <thead className="bg-slate-50/80 border-b border-slate-100"><tr>{['Order ID', 'Customer', 'Stop', 'Amount', 'Status'].map((heading, index) => <th key={index} className={thClass}>{heading}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.orders.filter((order) => order.journeyId === ordersJourney.id).map((order) => (
                <tr key={order.id}>
                  <td className={`${tdClass} font-mono font-bold`}>{order.id}</td>
                  <td className={tdClass}>{order.customerName}</td>
                  <td className={tdClass}>{order.stopName}</td>
                  <td className={`${tdClass} font-bold`}>{formatINR(order.amount)}</td>
                  <td className={tdClass}><Badge tone={orderTone(order.status)}>{order.status.replace(/_/g, ' ')}</Badge></td>
                </tr>
              ))}
            </tbody>
          </TableScroll>}
        </>}
      </Modal>
    </div>
  );
};
