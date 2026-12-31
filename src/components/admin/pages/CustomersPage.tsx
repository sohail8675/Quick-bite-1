import React, { useMemo, useState } from 'react';
import { Plus, Search, Download, Eye, Pencil, UserX, UserCheck, Ban } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import type { AdminCustomer, AccountStatus, CustomerType } from '../adminTypes';
import { AdminButton, Badge, Card, DetailRow, Field, Modal, PageHeader, TableScroll, inputClass, selectClass, statusTone, tableCellClass, tableHeaderClass } from '../ui';
import { exportCsv, formatINR, formatShortDate } from '../demoData';
import { CustomerManagement } from '../CustomerManagement';

const EMPTY: Omit<AdminCustomer, 'id' | 'totalOrders' | 'totalSpent' | 'joinedAt'> = {
  name: '', type: 'Company Employee', mobile: '', email: '', institution: '', status: 'Active', city: 'Narasaraopet',
};

export const CustomersPage: React.FC = () => {
  const { data, setData, notify, logActivity } = useAdminData();
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editing, setEditing] = useState<AdminCustomer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [viewing, setViewing] = useState<AdminCustomer | null>(null);
  const [sharedProfilesOpen, setSharedProfilesOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const filtered = useMemo(() => data.customers.filter((c) => {
    const s = q.toLowerCase();
    return (!s || [c.name, c.id, c.mobile, c.institution, c.email].some((v) => v.toLowerCase().includes(s)))
      && (typeFilter === 'All' || c.type === typeFilter)
      && (statusFilter === 'All' || c.status === statusFilter);
  }), [data.customers, q, typeFilter, statusFilter]);

  const openNew = () => { setEditing(null); setForm(EMPTY); setFormOpen(true); };
  const openEdit = (c: AdminCustomer) => { setEditing(c); setForm({ ...c }); setFormOpen(true); };

  const save = () => {
    if (!form.name.trim() || !form.mobile.trim()) { notify('Name and mobile are required', 'error'); return; }
    if (editing) {
      setData((prev) => ({ ...prev, customers: prev.customers.map((c) => c.id === editing.id ? { ...c, ...form } : c) }));
      logActivity('Customer', `Updated customer ${editing.name} (${editing.id})`, 'Customers');
      notify(`Customer ${editing.name} updated`);
    } else {
      const id = `QB-CUS-${String(data.customers.length + 1).padStart(5, '0')}`;
      const created: AdminCustomer = { ...form, id, totalOrders: 0, totalSpent: 0, joinedAt: new Date().toISOString() };
      setData((prev) => ({ ...prev, customers: [created, ...prev.customers] }));
      logActivity('Customer', `Created customer ${created.name} (${id})`, 'Customers');
      notify(`Customer ${created.name} created`);
    }
    setFormOpen(false);
  };

  const setStatus = (c: AdminCustomer, status: AccountStatus) => {
    setData((prev) => ({ ...prev, customers: prev.customers.map((x) => x.id === c.id ? { ...x, status } : x) }));
    logActivity('Customer', `Set ${c.name} (${c.id}) to ${status}`, 'Customers');
    notify(`${c.name} marked ${status.toLowerCase()}`);
  };

  const exportData = () => {
    exportCsv('quickbite-customers',
      ['Customer ID', 'Name', 'Type', 'Mobile', 'Email', 'College / Company', 'City', 'Total Orders', 'Total Spent', 'Status', 'Joined'],
      filtered.map((c) => [c.id, c.name, c.type, c.mobile, c.email, c.institution, c.city, c.totalOrders, c.totalSpent, c.status, formatShortDate(c.joinedAt)]));
    notify(`Exported ${filtered.length} customers to CSV`);
  };

  if (sharedProfilesOpen) {
    return (
      <div className="space-y-4">
        <AdminButton variant="outline" onClick={() => setSharedProfilesOpen(false)}>Back to customer table</AdminButton>
        <CustomerManagement />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Customers" subtitle="Manage commuters, customer types and account status"
        actions={<><AdminButton variant="outline" onClick={() => setSharedProfilesOpen(true)}>Shared profiles</AdminButton><AdminButton variant="outline" onClick={exportData}><Download className="w-3.5 h-3.5" /> Export CSV</AdminButton><AdminButton onClick={openNew}><Plus className="w-3.5 h-3.5" /> Create Customer</AdminButton></>} />

      <Card bodyClass="!p-0">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID, mobile, college or company..." className={`${inputClass} pl-9`} />
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={selectClass}>
            <option value="All">All Types</option>
            {(['College Student', 'Company Employee', 'RTC Passenger', 'Private Bus Passenger'] as CustomerType[]).map((t) => <option key={t}>{t}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="All">All Statuses</option>
            {(['Active', 'Inactive', 'Suspended'] as AccountStatus[]).map((s) => <option key={s}>{s}</option>)}
          </select>
          <span className="text-[11px] font-semibold text-slate-400 ml-auto">{filtered.length} records</span>
        </div>

        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>
              {['Customer', 'Customer ID', 'Type', 'Mobile', 'College / Company', 'Orders', 'Status', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.slice(0, 60).map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70 transition">
                <td className={tableCellClass}><div className="font-bold text-slate-900">{c.name}</div><div className="text-[10px] text-slate-400">{c.email}</div></td>
                <td className={`${tableCellClass} font-mono text-[11px] text-slate-500`}>{c.id}</td>
                <td className={tableCellClass}>{c.type}</td>
                <td className={tableCellClass}>{c.mobile}</td>
                <td className={`${tableCellClass} max-w-[180px] truncate`} title={c.institution}>{c.institution}</td>
                <td className={`${tableCellClass} font-bold`}>{c.totalOrders}</td>
                <td className={tableCellClass}><Badge tone={statusTone(c.status)} dot>{c.status}</Badge></td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setViewing(c)} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700" title="View Details"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                    {c.status === 'Active'
                      ? <button onClick={() => setStatus(c, 'Inactive')} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" title="Deactivate"><UserX className="w-3.5 h-3.5" /></button>
                      : <button onClick={() => setStatus(c, 'Active')} className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50" title="Activate"><UserCheck className="w-3.5 h-3.5" /></button>}
                    <button onClick={() => setStatus(c, 'Suspended')} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" title="Suspend"><Ban className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
        {filtered.length > 60 && <div className="px-4 py-2.5 text-[11px] text-slate-400 text-center">Showing first 60 of {filtered.length} · Use search or export for full data</div>}
      </Card>

      {/* Create / Edit */}
      <Modal open={formOpen} title={editing ? 'Edit Customer' : 'Create Customer'} subtitle="Demo account management (no password or authentication)"
        onClose={() => setFormOpen(false)}
        footer={<><AdminButton variant="outline" onClick={() => setFormOpen(false)}>Cancel</AdminButton><AdminButton onClick={save}>{editing ? 'Save Changes' : 'Create Customer'}</AdminButton></>}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Full Name"><input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Aarav Reddy" /></Field>
          <Field label="Customer Type"><select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CustomerType })}>
            {(['College Student', 'Company Employee', 'RTC Passenger', 'Private Bus Passenger'] as CustomerType[]).map((t) => <option key={t}>{t}</option>)}
          </select></Field>
          <Field label="Mobile Number"><input className={inputClass} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="+91 98400 00000" /></Field>
          <Field label="Email"><input className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" /></Field>
          <Field label="College / Company"><input className={inputClass} value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} /></Field>
          <Field label="City"><input className={inputClass} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <Field label="Account Status"><select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AccountStatus })}>
            {(['Active', 'Inactive', 'Suspended'] as AccountStatus[]).map((s) => <option key={s}>{s}</option>)}
          </select></Field>
        </div>
      </Modal>

      {/* View Details */}
      <Modal open={!!viewing} title={viewing?.name || 'Customer Details'} subtitle={viewing?.id} onClose={() => setViewing(null)}
        footer={<AdminButton variant="outline" onClick={() => setViewing(null)}>Close</AdminButton>}>
        {viewing && <div>
          <div className="flex items-center justify-between mb-2"><span className="text-xs text-slate-500">Account Status</span><Badge tone={statusTone(viewing.status)} dot>{viewing.status}</Badge></div>
          <DetailRow label="Customer ID" value={<span className="font-mono">{viewing.id}</span>} />
          <DetailRow label="Customer Type" value={viewing.type} />
          <DetailRow label="Mobile" value={viewing.mobile} />
          <DetailRow label="Email" value={viewing.email} />
          <DetailRow label="College / Company" value={viewing.institution} />
          <DetailRow label="City" value={viewing.city} />
          <DetailRow label="Total Orders" value={viewing.totalOrders} />
          <DetailRow label="Lifetime Spend" value={formatINR(viewing.totalSpent)} />
          <DetailRow label="Joined" value={formatShortDate(viewing.joinedAt)} />
        </div>}
      </Modal>
    </div>
  );
};
