import React, { useMemo, useState } from 'react';
import { Plus, Search, Eye, Pencil, CheckCircle2, XCircle, Power, Ban } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import type { AdminRestaurant, AccountStatus } from '../adminTypes';
import { AdminButton, Badge, Card, DetailRow, Field, Modal, PageHeader, TableScroll, inputClass, selectClass, statusTone, tableCellClass, tableHeaderClass } from '../ui';
import { formatINR, formatShortDate } from '../demoData';
import { RestaurantManagement } from '../RestaurantManagement';

const EMPTY: Omit<AdminRestaurant, 'id' | 'totalOrders' | 'revenue' | 'joinedAt' | 'image' | 'rating'> = {
  name: '', owner: '', contact: '', email: '', category: 'South Indian', radiusMeters: 500,
  assignedStops: [], prepTimeMinutes: 15, availability: 'Open', verification: 'Pending', status: 'Active', commissionPct: 12, area: 'Main Road',
};

export const RestaurantsPage: React.FC = () => {
  const { data, setData, notify, logActivity } = useAdminData();
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [verifyFilter, setVerifyFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminRestaurant | null>(null);
  const [viewing, setViewing] = useState<AdminRestaurant | null>(null);
  const [sharedMenuOpen, setSharedMenuOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const filtered = useMemo(() => data.restaurants.filter((r) => {
    const s = q.toLowerCase();
    return (!s || [r.name, r.id, r.owner, r.contact, r.category, r.area].some((v) => v.toLowerCase().includes(s)))
      && (statusFilter === 'All' || r.status === statusFilter)
      && (verifyFilter === 'All' || r.verification === verifyFilter);
  }), [data.restaurants, q, statusFilter, verifyFilter]);

  const openNew = () => { setEditing(null); setForm({ ...EMPTY, assignedStops: [data.stops[0]?.id].filter(Boolean) }); setFormOpen(true); };
  const openEdit = (r: AdminRestaurant) => { setEditing(r); setForm({ ...r }); setFormOpen(true); };

  const save = () => {
    if (!form.name.trim() || !form.owner.trim()) { notify('Restaurant name and owner are required', 'error'); return; }
    if (editing) {
      setData((prev) => ({ ...prev, restaurants: prev.restaurants.map((r) => r.id === editing.id ? { ...r, ...form } : r) }));
      logActivity('Restaurant', `Updated kitchen ${editing.name} (${editing.id})`, 'Restaurants');
      notify(`Kitchen ${editing.name} updated`);
    } else {
      const id = `QB-RES-${String(data.restaurants.length + 1).padStart(5, '0')}`;
      const created: AdminRestaurant = { ...form, id, totalOrders: 0, revenue: 0, joinedAt: new Date().toISOString(), rating: 4.5, image: data.restaurants[0]?.image || '' };
      setData((prev) => ({ ...prev, restaurants: [created, ...prev.restaurants] }));
      logActivity('Restaurant', `Added kitchen ${created.name} (${id})`, 'Restaurants');
      notify(`Kitchen ${created.name} added`);
    }
    setFormOpen(false);
  };

  const patch = (r: AdminRestaurant, updates: Partial<AdminRestaurant>, msg: string) => {
    setData((prev) => ({ ...prev, restaurants: prev.restaurants.map((x) => x.id === r.id ? { ...x, ...updates } : x) }));
    logActivity('Restaurant', `${msg} — ${r.name} (${r.id})`, 'Restaurants');
    notify(`${r.name}: ${msg.toLowerCase()}`);
  };

  if (sharedMenuOpen) {
    return (
      <div className="space-y-4">
        <AdminButton variant="outline" onClick={() => setSharedMenuOpen(false)}>Back to restaurant table</AdminButton>
        <RestaurantManagement />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Restaurants" subtitle="Kitchen partners, verification, service radius and availability"
        actions={<><AdminButton variant="outline" onClick={() => setSharedMenuOpen(true)}>Shared kitchen menu</AdminButton><AdminButton onClick={openNew}><Plus className="w-3.5 h-3.5" /> Add Restaurant</AdminButton></>} />

      <Card bodyClass="!p-0">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search restaurant, owner, category, area..." className={`${inputClass} pl-9`} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="All">All Statuses</option>
            {(['Active', 'Inactive', 'Suspended', 'Pending'] as AccountStatus[]).map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={verifyFilter} onChange={(e) => setVerifyFilter(e.target.value)} className={selectClass}>
            <option value="All">All Verification</option>
            {(['Verified', 'Pending', 'Rejected'] as const).map((s) => <option key={s}>{s}</option>)}
          </select>
          <span className="text-[11px] font-semibold text-slate-400 ml-auto">{filtered.length} kitchens</span>
        </div>

        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>
              {['Restaurant', 'Owner / Contact', 'Category', 'Radius', 'Assigned Stops', 'Prep', 'Availability', 'Verification', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.slice(0, 60).map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70 transition">
                <td className={tableCellClass}><div className="flex items-center gap-2.5">
                  <img src={r.image} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
                  <div><div className="font-bold text-slate-900">{r.name}</div><div className="text-[10px] font-mono text-slate-400">{r.id}</div></div>
                </div></td>
                <td className={tableCellClass}><div>{r.owner}</div><div className="text-[10px] text-slate-400">{r.contact}</div></td>
                <td className={tableCellClass}>{r.category}</td>
                <td className={tableCellClass}>{r.radiusMeters} m</td>
                <td className={`${tableCellClass} font-mono text-[10px]`}>{r.assignedStops.length} stops</td>
                <td className={tableCellClass}>{r.prepTimeMinutes} min</td>
                <td className={tableCellClass}><Badge tone={statusTone(r.availability)} dot>{r.availability}</Badge></td>
                <td className={tableCellClass}><Badge tone={statusTone(r.verification)}>{r.verification}</Badge></td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setViewing(r)} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700" title="View Details"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                    {r.verification !== 'Verified' && <button onClick={() => patch(r, { verification: 'Verified', status: 'Active' }, 'Approved')} className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50" title="Approve"><CheckCircle2 className="w-3.5 h-3.5" /></button>}
                    {r.verification === 'Pending' && <button onClick={() => patch(r, { verification: 'Rejected', status: 'Inactive' }, 'Rejected')} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50" title="Reject"><XCircle className="w-3.5 h-3.5" /></button>}
                    <button onClick={() => patch(r, { status: r.status === 'Active' ? 'Inactive' : 'Active' }, r.status === 'Active' ? 'Deactivated' : 'Activated')} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" title="Activate / Deactivate"><Power className="w-3.5 h-3.5" /></button>
                    <button onClick={() => patch(r, { status: 'Suspended' }, 'Suspended')} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" title="Suspend"><Ban className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Card>

      <Modal open={formOpen} title={editing ? 'Edit Restaurant' : 'Add Restaurant'} subtitle="Kitchen partner & service configuration"
        onClose={() => setFormOpen(false)} wide
        footer={<><AdminButton variant="outline" onClick={() => setFormOpen(false)}>Cancel</AdminButton><AdminButton onClick={save}>{editing ? 'Save Changes' : 'Add Restaurant'}</AdminButton></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Restaurant Name"><input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Owner Name"><input className={inputClass} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></Field>
          <Field label="Contact Number"><input className={inputClass} value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Field>
          <Field label="Email"><input className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Food Category"><select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {['South Indian', 'North Indian', 'Biryanis', 'Snacks & Tea', 'Bakery & Fast Food', 'Healthy Bowls'].map((c) => <option key={c}>{c}</option>)}
          </select></Field>
          <Field label="Area"><input className={inputClass} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></Field>
          <Field label="Delivery Radius (metres)"><select className={inputClass} value={form.radiusMeters} onChange={(e) => setForm({ ...form, radiusMeters: Number(e.target.value) })}>
            {[50, 100, 200, 250, 300, 500, 1000].map((v) => <option key={v} value={v}>{v} m</option>)}
          </select></Field>
          <Field label="Preparation Time (min)"><input type="number" className={inputClass} value={form.prepTimeMinutes} onChange={(e) => setForm({ ...form, prepTimeMinutes: Number(e.target.value) })} /></Field>
          <Field label="Commission %"><input type="number" className={inputClass} value={form.commissionPct} onChange={(e) => setForm({ ...form, commissionPct: Number(e.target.value) })} /></Field>
          <Field label="Availability"><select className={inputClass} value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value as AdminRestaurant['availability'] })}>
            {(['Open', 'Busy', 'Closed'] as const).map((v) => <option key={v}>{v}</option>)}
          </select></Field>
          <Field label="Verification"><select className={inputClass} value={form.verification} onChange={(e) => setForm({ ...form, verification: e.target.value as AdminRestaurant['verification'] })}>
            {(['Verified', 'Pending', 'Rejected'] as const).map((v) => <option key={v}>{v}</option>)}
          </select></Field>
          <Field label="Status"><select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AccountStatus })}>
            {(['Active', 'Inactive', 'Suspended', 'Pending'] as AccountStatus[]).map((s) => <option key={s}>{s}</option>)}
          </select></Field>
          <div className="sm:col-span-2">
            <Field label="Assigned Bus Stops" hint="Hold Ctrl/Cmd to select multiple stops">
              <select multiple className={`${inputClass} !h-24`} value={form.assignedStops} onChange={(e) => setForm({ ...form, assignedStops: Array.from(e.target.selectedOptions, (o) => o.value) })}>
                {data.stops.map((s) => <option key={s.id} value={s.id}>{s.id} · {s.name}</option>)}
              </select>
            </Field>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewing} title={viewing?.name || 'Restaurant Details'} subtitle={viewing?.id} onClose={() => setViewing(null)}
        footer={<AdminButton variant="outline" onClick={() => setViewing(null)}>Close</AdminButton>}>
        {viewing && <div>
          <div className="flex items-center gap-3 mb-3">
            <img src={viewing.image} alt="" className="w-14 h-14 rounded-xl object-cover" />
            <div><div className="font-display font-bold text-ink-900">{viewing.category}</div><div className="text-xs text-slate-500">★ {viewing.rating} · {viewing.area}</div></div>
          </div>
          <DetailRow label="Owner" value={viewing.owner} />
          <DetailRow label="Contact" value={viewing.contact} />
          <DetailRow label="Email" value={viewing.email} />
          <DetailRow label="Delivery Radius" value={`${viewing.radiusMeters} m`} />
          <DetailRow label="Assigned Stops" value={<span className="font-mono text-[10px]">{viewing.assignedStops.join(', ') || '—'}</span>} />
          <DetailRow label="Preparation Time" value={`${viewing.prepTimeMinutes} min`} />
          <DetailRow label="Commission" value={`${viewing.commissionPct}%`} />
          <DetailRow label="Availability / Verification" value={`${viewing.availability} · ${viewing.verification}`} />
          <DetailRow label="Total Orders" value={viewing.totalOrders} />
          <DetailRow label="Revenue" value={formatINR(viewing.revenue)} />
          <DetailRow label="Onboarded" value={formatShortDate(viewing.joinedAt)} />
        </div>}
      </Modal>
    </div>
  );
};
