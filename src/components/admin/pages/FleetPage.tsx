import React, { useState } from 'react';
import { Plus, Eye, Pencil, Search } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import type { AdminBus, AdminRoute, AdminStop, BusServiceType } from '../adminTypes';
import { AdminButton, Badge, Card, DetailRow, Field, Modal, PageHeader, TableScroll, Tabs, inputClass, statusTone, tableCellClass, tableHeaderClass } from '../ui';

const BUS_TYPES: BusServiceType[] = ['Local Bus', 'College Bus', 'RTC Bus', 'Company Bus'];

export const FleetPage: React.FC = () => {
  const { data, setData, notify, logActivity } = useAdminData();
  const [tab, setTab] = useState('buses');
  const [q, setQ] = useState('');
  const [busForm, setBusForm] = useState<Omit<AdminBus, 'id' | 'routeName'> | null>(null);
  const [busEditId, setBusEditId] = useState<string | null>(null);
  const [routeForm, setRouteForm] = useState<Omit<AdminRoute, 'id' | 'busIds'> | null>(null);
  const [routeEditId, setRouteEditId] = useState<string | null>(null);
  const [stopForm, setStopForm] = useState<Omit<AdminStop, 'id' | 'connectedRestaurants' | 'dailyOrders'> | null>(null);
  const [stopEditId, setStopEditId] = useState<string | null>(null);
  const [view, setView] = useState<{ title: string; rows: [string, React.ReactNode][] } | null>(null);

  const match = (s: string) => !q || s.toLowerCase().includes(q.toLowerCase());
  const buses = data.buses.filter((b) => match(`${b.name} ${b.id} ${b.registration} ${b.type} ${b.routeName}`));
  const routes = data.routes.filter((r) => match(`${r.name} ${r.id} ${r.type} ${r.start} ${r.destination}`));
  const stops = data.stops.filter((s) => match(`${s.name} ${s.id} ${s.location}`));

  const saveBus = () => {
    if (!busForm?.name.trim()) { notify('Bus name is required', 'error'); return; }
    const route = data.routes.find((r) => r.id === busForm.routeId);
    if (busEditId) {
      setData((p) => ({ ...p, buses: p.buses.map((b) => b.id === busEditId ? { ...b, ...busForm, routeName: route?.name || b.routeName } : b) }));
      logActivity('Fleet', `Updated bus ${busForm.name} (${busEditId})`, 'Fleet');
    } else {
      const id = `QB-BUS-${1001 + data.buses.length}`;
      setData((p) => ({ ...p, buses: [{ ...busForm, id, routeName: route?.name || '' }, ...p.buses] }));
      logActivity('Fleet', `Added bus ${busForm.name} (${id})`, 'Fleet');
    }
    notify('Bus saved'); setBusForm(null);
  };

  const saveRoute = () => {
    if (!routeForm?.name.trim() || routeForm.stopCount < 2) { notify('Route name and at least 2 stops are required', 'error'); return; }
    if (routeEditId) {
      setData((p) => ({ ...p, routes: p.routes.map((r) => r.id === routeEditId ? { ...r, ...routeForm } : r) }));
      logActivity('Fleet', `Updated route ${routeForm.name} (${routeEditId})`, 'Fleet');
    } else {
      const id = `QB-ROUTE-${String(data.routes.length + 1).padStart(5, '0')}`;
      setData((p) => ({ ...p, routes: [{ ...routeForm, id, busIds: [] }, ...p.routes] }));
      logActivity('Fleet', `Added route ${routeForm.name} (${id})`, 'Fleet');
    }
    notify('Route saved'); setRouteForm(null);
  };

  const saveStop = () => {
    if (!stopForm?.name.trim()) { notify('Stop name is required', 'error'); return; }
    if (stopEditId) {
      setData((p) => ({ ...p, stops: p.stops.map((s) => s.id === stopEditId ? { ...s, ...stopForm } : s) }));
      logActivity('Fleet', `Updated stop ${stopForm.name} (${stopEditId})`, 'Fleet');
    } else {
      const id = `QB-STOP-${String(data.stops.length + 1).padStart(5, '0')}`;
      setData((p) => ({ ...p, stops: [{ ...stopForm, id, connectedRestaurants: [], dailyOrders: 0 }, ...p.stops] }));
      logActivity('Fleet', `Added stop ${stopForm.name} (${id})`, 'Fleet');
    }
    notify('Stop saved'); setStopForm(null);
  };

  const addAction = () => {
    if (tab === 'buses') { setBusEditId(null); setBusForm({ name: '', registration: '', type: 'Local Bus', operator: 'City Transit', routeId: data.routes[0]?.id || '', capacity: 34, status: 'Active' }); }
    else if (tab === 'routes') { setRouteEditId(null); setRouteForm({ name: '', type: 'Local Bus', start: '', destination: '', stopCount: 5, departureTime: '08:00', status: 'Active' }); }
    else { setStopEditId(null); setStopForm({ name: '', location: '', routeIds: [] }); }
  };

  return (
    <div>
      <PageHeader title="Fleet Management" subtitle="Buses, transit routes and handover stops across all four services"
        actions={<><div className="relative w-60"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fleet..." className={`${inputClass} pl-9`} /></div><AdminButton onClick={addAction}><Plus className="w-3.5 h-3.5" /> Add {tab === 'buses' ? 'Bus' : tab === 'routes' ? 'Route' : 'Stop'}</AdminButton></>} />

      <Card bodyClass="!p-0">
        <div className="px-4 pt-2">
          <Tabs tabs={[{ id: 'buses', label: 'Buses', count: data.buses.length }, { id: 'routes', label: 'Routes', count: data.routes.length }, { id: 'stops', label: 'Stops', count: data.stops.length }]} active={tab} onChange={setTab} />
        </div>

        {tab === 'buses' && <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Bus Name', 'Bus ID', 'Bus Type', 'Registration', 'Assigned Route', 'Capacity', 'Status', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {buses.slice(0, 60).map((b) => (
              <tr key={b.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-bold text-slate-900`}>{b.name}</td>
                <td className={`${tableCellClass} font-mono text-[11px]`}>{b.id}</td>
                <td className={tableCellClass}><Badge tone={b.type === 'College Bus' ? 'blue' : b.type === 'RTC Bus' ? 'navy' : b.type === 'Company Bus' ? 'orange' : 'green'}>{b.type}</Badge></td>
                <td className={`${tableCellClass} font-mono text-[11px]`}>{b.registration}</td>
                <td className={`${tableCellClass} max-w-[200px] truncate`}>{b.routeName}</td>
                <td className={tableCellClass}>{b.capacity}</td>
                <td className={tableCellClass}><Badge tone={statusTone(b.status)} dot>{b.status}</Badge></td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setView({ title: b.name, rows: [['Bus ID', b.id], ['Type', b.type], ['Registration', b.registration], ['Operator', b.operator], ['Assigned Route', b.routeName], ['Capacity', b.capacity], ['Status', b.status]] })} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setBusEditId(b.id); setBusForm({ name: b.name, registration: b.registration, type: b.type, operator: b.operator, routeId: b.routeId, capacity: b.capacity, status: b.status }); }} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700"><Pencil className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>}

        {tab === 'routes' && <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Route Name', 'Route ID', 'Type', 'Stops', 'Start', 'Destination', 'Departure', 'Status', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {routes.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-bold text-slate-900`}>{r.name}</td>
                <td className={`${tableCellClass} font-mono text-[11px]`}>{r.id}</td>
                <td className={tableCellClass}><Badge tone="blue">{r.type}</Badge></td>
                <td className={tableCellClass}>{r.stopCount}</td>
                <td className={`${tableCellClass} max-w-[160px] truncate`}>{r.start}</td>
                <td className={`${tableCellClass} max-w-[160px] truncate`}>{r.destination}</td>
                <td className={tableCellClass}>{r.departureTime}</td>
                <td className={tableCellClass}><Badge tone={statusTone(r.status)} dot>{r.status}</Badge></td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setView({ title: r.name, rows: [['Route ID', r.id], ['Type', r.type], ['Start', r.start], ['Destination', r.destination], ['Stops', r.stopCount], ['Departure', r.departureTime], ['Buses Assigned', r.busIds.length], ['Status', r.status]] })} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setRouteEditId(r.id); setRouteForm({ name: r.name, type: r.type, start: r.start, destination: r.destination, stopCount: r.stopCount, departureTime: r.departureTime, status: r.status }); }} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700"><Pencil className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>}

        {tab === 'stops' && <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Stop Name', 'Stop ID', 'Location', 'Connected Restaurants', 'Avg. Daily Orders', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {stops.slice(0, 60).map((s) => (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-bold text-slate-900`}>{s.name}</td>
                <td className={`${tableCellClass} font-mono text-[11px]`}>{s.id}</td>
                <td className={tableCellClass}>{s.location}</td>
                <td className={tableCellClass}>{s.connectedRestaurants.length}</td>
                <td className={`${tableCellClass} font-bold`}>{s.dailyOrders}</td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setView({ title: s.name, rows: [['Stop ID', s.id], ['Location', s.location], ['Routes', s.routeIds.join(', ')], ['Connected Restaurants', s.connectedRestaurants.join(', ') || '—'], ['Avg. Daily Orders', s.dailyOrders]] })} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setStopEditId(s.id); setStopForm({ name: s.name, location: s.location, routeIds: s.routeIds }); }} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700"><Pencil className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>}
      </Card>

      <Modal open={!!busForm} title={busEditId ? 'Edit Bus' : 'Add Bus'} onClose={() => setBusForm(null)}
        footer={<><AdminButton variant="outline" onClick={() => setBusForm(null)}>Cancel</AdminButton><AdminButton onClick={saveBus}>Save Bus</AdminButton></>}>
        {busForm && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Bus Name"><input className={inputClass} value={busForm.name} onChange={(e) => setBusForm({ ...busForm, name: e.target.value })} /></Field>
          <Field label="Bus Type"><select className={inputClass} value={busForm.type} onChange={(e) => setBusForm({ ...busForm, type: e.target.value as BusServiceType })}>{BUS_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Registration Number"><input className={inputClass} value={busForm.registration} onChange={(e) => setBusForm({ ...busForm, registration: e.target.value })} /></Field>
          <Field label="Operator"><input className={inputClass} value={busForm.operator} onChange={(e) => setBusForm({ ...busForm, operator: e.target.value })} /></Field>
          <Field label="Assigned Route"><select className={inputClass} value={busForm.routeId} onChange={(e) => setBusForm({ ...busForm, routeId: e.target.value })}>{data.routes.map((r) => <option key={r.id} value={r.id}>{r.id} · {r.name}</option>)}</select></Field>
          <Field label="Capacity"><input type="number" className={inputClass} value={busForm.capacity} onChange={(e) => setBusForm({ ...busForm, capacity: Number(e.target.value) })} /></Field>
          <Field label="Status"><select className={inputClass} value={busForm.status} onChange={(e) => setBusForm({ ...busForm, status: e.target.value as AdminBus['status'] })}><option>Active</option><option>Maintenance</option><option>Inactive</option></select></Field>
        </div>}
      </Modal>

      <Modal open={!!routeForm} title={routeEditId ? 'Edit Route' : 'Add Route'} onClose={() => setRouteForm(null)}
        footer={<><AdminButton variant="outline" onClick={() => setRouteForm(null)}>Cancel</AdminButton><AdminButton onClick={saveRoute}>Save Route</AdminButton></>}>
        {routeForm && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Route Name"><input className={inputClass} value={routeForm.name} onChange={(e) => setRouteForm({ ...routeForm, name: e.target.value })} /></Field>
          <Field label="Route Type"><select className={inputClass} value={routeForm.type} onChange={(e) => setRouteForm({ ...routeForm, type: e.target.value as BusServiceType })}>{BUS_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Start Point"><input className={inputClass} value={routeForm.start} onChange={(e) => setRouteForm({ ...routeForm, start: e.target.value })} /></Field>
          <Field label="Destination"><input className={inputClass} value={routeForm.destination} onChange={(e) => setRouteForm({ ...routeForm, destination: e.target.value })} /></Field>
          <Field label="Number of Stops"><input type="number" min={2} className={inputClass} value={routeForm.stopCount} onChange={(e) => setRouteForm({ ...routeForm, stopCount: Number(e.target.value) })} /></Field>
          <Field label="Departure Time"><input type="time" className={inputClass} value={routeForm.departureTime} onChange={(e) => setRouteForm({ ...routeForm, departureTime: e.target.value })} /></Field>
          <Field label="Status"><select className={inputClass} value={routeForm.status} onChange={(e) => setRouteForm({ ...routeForm, status: e.target.value as AdminRoute['status'] })}><option>Active</option><option>Inactive</option></select></Field>
        </div>}
      </Modal>

      <Modal open={!!stopForm} title={stopEditId ? 'Edit Stop' : 'Add Stop'} onClose={() => setStopForm(null)}
        footer={<><AdminButton variant="outline" onClick={() => setStopForm(null)}>Cancel</AdminButton><AdminButton onClick={saveStop}>Save Stop</AdminButton></>}>
        {stopForm && <div className="space-y-3">
          <Field label="Stop Name"><input className={inputClass} value={stopForm.name} onChange={(e) => setStopForm({ ...stopForm, name: e.target.value })} /></Field>
          <Field label="Location / Landmark"><input className={inputClass} value={stopForm.location} onChange={(e) => setStopForm({ ...stopForm, location: e.target.value })} /></Field>
          <Field label="Connected Routes" hint="Hold Ctrl/Cmd to select multiple">
            <select multiple className={`${inputClass} !h-24`} value={stopForm.routeIds} onChange={(e) => setStopForm({ ...stopForm, routeIds: Array.from(e.target.selectedOptions, (o) => o.value) })}>
              {data.routes.map((r) => <option key={r.id} value={r.id}>{r.id} · {r.name}</option>)}
            </select>
          </Field>
        </div>}
      </Modal>

      <Modal open={!!view} title={view?.title || 'Details'} onClose={() => setView(null)} footer={<AdminButton variant="outline" onClick={() => setView(null)}>Close</AdminButton>}>
        {view?.rows.map(([label, value]) => <DetailRow key={label} label={label} value={value} />)}
      </Modal>
    </div>
  );
};
