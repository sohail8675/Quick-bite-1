import React, { useState } from 'react';
import { FilePlus2, Printer, Download, Eye, CheckCircle2, PackageCheck, Unlock, Lock } from 'lucide-react';
import { useOpsData } from '../OpsDataContext';
import { exportCsv, formatINR } from '../demoData';
import type { OpsManifest } from '../opsTypes';
import { getManifestReadiness, isManifestEligible } from '../workflow';
import {
  Badge, Button, Card, DemoQr, DetailRow, EmptyState, Field, Modal, PageHeader,
  TableScroll, inputClass, orderTone, tdClass, thClass,
} from '../ui';

export const ManifestsPage: React.FC = () => {
  const { data, inCategory, generateManifest, setManifestOpen, verifyPackage, confirmManifestHandover, notify } = useOpsData();
  const journeys = inCategory(data.journeys);
  const manifests = data.manifests.filter((manifest) => journeys.some((journey) => journey.id === manifest.journeyId));
  const [genOpen, setGenOpen] = useState(false);
  const [journeyId, setJourneyId] = useState(journeys[0]?.id || '');
  const [stopId, setStopId] = useState(journeys[0]?.stops[0]?.id || '');
  const [viewingId, setViewingId] = useState<string | null>(null);

  const selectedJourney = journeys.find((journey) => journey.id === journeyId) || journeys[0];
  const activeManifest = data.manifests.find((manifest) => manifest.id === viewingId) || null;
  const manifestOrders = activeManifest ? data.orders.filter((order) => activeManifest.orderIds.includes(order.id)) : [];
  const readiness = activeManifest ? getManifestReadiness(activeManifest, manifestOrders) : null;
  const byRestaurant = manifestOrders.reduce<Record<string, typeof manifestOrders>>((accumulator, order) => {
    (accumulator[order.restaurantName] ||= []).push(order);
    return accumulator;
  }, {});

  const exportManifest = (manifest: OpsManifest) => {
    const orders = data.orders.filter((order) => manifest.orderIds.includes(order.id));
    exportCsv(`manifest-${manifest.id}`, ['Manifest ID', 'Order ID', 'Customer', 'Customer ID', 'Restaurant', 'Items', 'Amount', 'Payment', 'Delivery Stop', 'Handover Code', 'Verified'],
      orders.map((order) => [manifest.id, order.id, order.customerName, order.customerId, order.restaurantName, order.items.map((item) => `${item.qty}× ${item.name}`).join('; '), order.amount, `${order.paymentMethod} · ${order.paymentStatus}`, order.stopName, order.handoverCode, manifest.verifiedOrderIds.includes(order.id) ? 'Yes' : 'No']));
    notify(`Manifest ${manifest.id} exported as CSV`);
  };

  const openGenerator = () => {
    setJourneyId(journeys[0]?.id || '');
    setStopId(journeys[0]?.stops[0]?.id || '');
    setGenOpen(true);
  };
  const printManifest = () => {
    // Keep the printable modal mounted while the browser creates the print preview.
    setTimeout(() => window.print(), 60);
  };

  return (
    <div>
      <PageHeader title="Delivery Manifests" subtitle="Consolidated stop batches — one manifest per bus journey and delivery stop"
        actions={<Button onClick={openGenerator}><FilePlus2 className="w-3.5 h-3.5" /> Generate Manifest</Button>} />

      <Card title="Generated Manifests" subtitle={`${manifests.length} batches in current category`} bodyClass="!p-0">
        {manifests.length === 0 ? <EmptyState title="No manifests generated yet" description="Click Generate Manifest to consolidate ready orders for a bus journey and stop." /> : <>
          <div className="hidden md:block"><TableScroll>
            <thead className="bg-slate-50/80 border-b border-slate-100">
              <tr>{['Manifest ID', 'Bus / Route', 'Delivery Stop', 'ETA', 'Customers', 'Orders', 'Items', 'Value', 'Status', 'Actions'].map((heading, index) => <th key={index} className={thClass}>{heading}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {manifests.map((manifest) => {
                const orders = data.orders.filter((order) => manifest.orderIds.includes(order.id));
                return (
                  <tr key={manifest.id} className="hover:bg-slate-50/70">
                    <td className={`${tdClass} font-mono font-bold`}>{manifest.id}</td>
                    <td className={tdClass}><div className="font-semibold">{manifest.busName}</div><div className="text-[10px] text-slate-400 truncate max-w-[180px]">{manifest.routeName}</div></td>
                    <td className={tdClass}>{manifest.stopName}</td>
                    <td className={tdClass}>{manifest.eta}</td>
                    <td className={tdClass}>{new Set(orders.map((order) => order.customerId)).size}</td>
                    <td className={`${tdClass} font-bold`}>{orders.length}</td>
                    <td className={tdClass}>{orders.reduce((sum, order) => sum + order.items.reduce((count, item) => count + item.qty, 0), 0)}</td>
                    <td className={`${tdClass} font-bold`}>{formatINR(orders.reduce((sum, order) => sum + order.amount, 0))}</td>
                    <td className={tdClass}><Badge tone={manifest.handoverConfirmed ? 'green' : manifest.open ? 'blue' : 'amber'} dot>{manifest.handoverConfirmed ? 'Handover Confirmed' : manifest.open ? 'Batch Open' : 'Prepared'}</Badge></td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setViewingId(manifest.id)}><Eye className="w-3 h-3" /> View</Button>
                        <Button size="sm" variant="outline" onClick={() => { setViewingId(manifest.id); setTimeout(() => window.print(), 150); }}><Printer className="w-3 h-3" /> Print</Button>
                        <Button size="sm" variant="outline" onClick={() => exportManifest(manifest)}><Download className="w-3 h-3" /> CSV</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableScroll></div>
          <div className="md:hidden space-y-3 p-3">
            {manifests.map((manifest) => {
              const orders = data.orders.filter((order) => manifest.orderIds.includes(order.id));
              return <article key={manifest.id} className="rounded-xl border border-slate-200 p-3.5">
                <div className="flex items-start justify-between gap-2"><div><div className="font-mono text-[10px] font-bold">{manifest.id}</div><div className="text-sm font-bold text-ink-900 mt-1">{manifest.busName}</div></div><Badge tone={manifest.handoverConfirmed ? 'green' : manifest.open ? 'blue' : 'amber'} dot>{manifest.handoverConfirmed ? 'Confirmed' : manifest.open ? 'Open' : 'Prepared'}</Badge></div>
                <div className="text-[11px] text-slate-600 mt-2">{manifest.stopName} · ETA {manifest.eta}</div>
                <div className="grid grid-cols-3 gap-2 mt-3 text-[10px]"><div><span className="text-slate-400">Orders</span><div className="font-bold">{orders.length}</div></div><div><span className="text-slate-400">Customers</span><div className="font-bold">{new Set(orders.map((order) => order.customerId)).size}</div></div><div><span className="text-slate-400">Value</span><div className="font-bold">{formatINR(orders.reduce((sum, order) => sum + order.amount, 0))}</div></div></div>
                <div className="flex flex-wrap gap-1.5 mt-3"><Button size="sm" onClick={() => setViewingId(manifest.id)}><Eye className="w-3 h-3" /> View</Button><Button size="sm" variant="outline" onClick={() => { setViewingId(manifest.id); setTimeout(() => window.print(), 150); }}><Printer className="w-3 h-3" /> Print</Button><Button size="sm" variant="outline" onClick={() => exportManifest(manifest)}><Download className="w-3 h-3" /> CSV</Button></div>
              </article>;
            })}
          </div>
        </>}
      </Card>

      {/* Generate modal */}
      <Modal open={genOpen} title="Generate Stop Batch Manifest" subtitle="Consolidate ready orders travelling on the same bus journey and stop" onClose={() => setGenOpen(false)}
        footer={<><Button variant="outline" onClick={() => setGenOpen(false)}>Cancel</Button><Button onClick={() => {
          const manifest = generateManifest(journeyId, stopId);
          if (manifest) { setGenOpen(false); setViewingId(manifest.id); }
        }}>Generate Manifest</Button></>}>
        <div className="space-y-3">
          <Field label="Bus Journey"><select className={inputClass} value={journeyId} onChange={(event) => {
            setJourneyId(event.target.value);
            setStopId(journeys.find((journey) => journey.id === event.target.value)?.stops[0]?.id || '');
          }}>
            {journeys.map((journey) => <option key={journey.id} value={journey.id}>{journey.id} · {journey.busName} ({journey.category})</option>)}
          </select></Field>
          <Field label="Delivery Stop"><select className={inputClass} value={stopId} onChange={(event) => setStopId(event.target.value)}>
            {selectedJourney?.stops.map((stop) => <option key={stop.id} value={stop.id}>{stop.id} · {stop.name} · ETA {stop.eta}</option>)}
          </select></Field>
          <div className="p-3 rounded-xl bg-slate-50 text-[11px] text-slate-600">
            {(() => {
              const count = data.orders.filter((order) => order.journeyId === journeyId && order.stopId === stopId && isManifestEligible(order.status)).length;
              return <><strong>{count} eligible orders</strong> will be grouped into this manifest. Orders still in kitchen preparation stay in the normal workflow.</>;
            })()}
          </div>
        </div>
      </Modal>

      {/* View / print manifest */}
      <Modal open={!!activeManifest} title={`Manifest · ${activeManifest?.id}`} subtitle={activeManifest ? `${activeManifest.busName} · ${activeManifest.stopName} · ETA ${activeManifest.eta}` : ''} onClose={() => setViewingId(null)} wide printable
        footer={activeManifest && <>
          <Button variant="outline" onClick={printManifest}><Printer className="w-3.5 h-3.5" /> Print</Button>
          <Button variant="outline" onClick={() => exportManifest(activeManifest)}><Download className="w-3.5 h-3.5" /> Export CSV</Button>
          {!activeManifest.handoverConfirmed && <Button variant="dark" onClick={() => setManifestOpen(activeManifest.id, !activeManifest.open)}>{activeManifest.open ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}{activeManifest.open ? 'Close Stop Batch' : 'Open Stop Batch'}</Button>}
          {!activeManifest.handoverConfirmed && <Button disabled={!readiness?.canConfirm} onClick={() => confirmManifestHandover(activeManifest.id)}><CheckCircle2 className="w-3.5 h-3.5" /> Confirm Handover</Button>}
        </>}>
        {activeManifest && <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
            {[
              ['Manifest ID', activeManifest.id],
              ['Bus', activeManifest.busName],
              ['Stop', activeManifest.stopName],
              ['Expected Arrival', activeManifest.eta],
              ['Total Value', formatINR(manifestOrders.reduce((sum, order) => sum + order.amount, 0))],
            ].map(([label, value]) => <div key={label} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100"><div className="text-[9px] uppercase font-bold text-slate-400">{label}</div><div className="text-[11px] font-bold text-ink-900 mt-0.5 truncate">{value}</div></div>)}
          </div>

          {readiness && !activeManifest.handoverConfirmed && <div className={`rounded-xl border p-3 text-[11px] ${readiness.canConfirm ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
            <div className="font-bold">{readiness.verified}/{readiness.total} packages verified · {readiness.ready}/{readiness.total} ready at stop</div>
            {readiness.reasons.length > 0 && <div className="mt-1">{readiness.reasons.join(' ')}</div>}
            {readiness.canConfirm && <div className="mt-1">All packages are verified and ready. Confirm only after the customer handover.</div>}
          </div>}
          {activeManifest.handoverConfirmed && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] font-bold text-emerald-800">Batch handover confirmed. All included orders are marked DELIVERED.</div>}

          <div>
            <h4 className="font-display text-xs font-bold text-ink-900 mb-2">Restaurant-wise Preparation List</h4>
            <TableScroll>
              <thead className="bg-slate-50/80 border-b border-slate-100"><tr>{['Restaurant', 'Order Refs', 'Items & Quantities', 'Prep Status', 'Total'].map((heading, index) => <th key={index} className={thClass}>{heading}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(byRestaurant).map(([name, orders]) => {
                  const inTransit = orders.every((order) => ['BUS_APPROACHING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status));
                  return <tr key={name}>
                    <td className={`${tdClass} font-bold`}>{name}</td>
                    <td className={`${tdClass} font-mono text-[10px]`}>{orders.map((order) => order.id.slice(-4)).join(', ')}</td>
                    <td className={`${tdClass} whitespace-normal max-w-xs`}>{orders.flatMap((order) => order.items).map((item) => `${item.qty}× ${item.name}`).join(', ')}</td>
                    <td className={tdClass}><Badge tone={inTransit ? 'navy' : 'green'}>{inTransit ? 'In Transit' : 'Ready'}</Badge></td>
                    <td className={`${tdClass} font-bold`}>{formatINR(orders.reduce((sum, order) => sum + order.amount, 0))}</td>
                  </tr>;
                })}
              </tbody>
            </TableScroll>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold text-ink-900 mb-2">Customer-wise Packages <span className="text-[10px] font-normal text-slate-400">(QR codes are demo identifiers, not live verification)</span></h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {manifestOrders.map((order) => {
                const verified = order.status === 'DELIVERED' || activeManifest.verifiedOrderIds.includes(order.id);
                return (
                  <div key={order.id} className="p-3 rounded-xl border border-slate-200 flex items-start gap-3">
                    <DemoQr seed={order.id} size={52} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-slate-800">{order.id}</span>
                        <Badge tone={verified ? 'green' : orderTone(order.status)}>{verified ? 'Verified' : order.status.replace(/_/g, ' ')}</Badge>
                      </div>
                      <div className="text-xs font-bold text-ink-900 mt-0.5">{order.customerName} <span className="text-[10px] font-normal text-slate-400">({order.customerId})</span></div>
                      <div className="text-[10px] text-slate-500 truncate">{order.items.map((item) => `${item.qty}× ${item.name}`).join(', ')}</div>
                      <div className="text-[10px] text-slate-500 mt-1">{order.paymentMethod} · {order.paymentStatus} · {formatINR(order.amount)} · Staff: {order.assignedStaffId || 'Unassigned'}</div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <Button size="sm" variant={verified ? 'outline' : 'primary'} disabled={verified || !activeManifest.open || activeManifest.handoverConfirmed} onClick={() => verifyPackage(order.id)}><PackageCheck className="w-3 h-3" /> {verified ? 'Verified' : 'Verify Package'}</Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <DetailRow label="Handover Code Note" value={`${manifestOrders.length} demo handover codes included · No live QR verification backend`} />
        </div>}
      </Modal>
    </div>
  );
};
