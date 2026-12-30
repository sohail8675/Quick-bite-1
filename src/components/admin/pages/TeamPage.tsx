import React, { useState } from 'react';
import { Plus, Eye, Pencil, Search } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import type { AdminAccount, AdminTeamMember, AccountStatus } from '../adminTypes';
import { AdminButton, Badge, Card, DetailRow, Field, Modal, PageHeader, TableScroll, inputClass, statusTone, tableCellClass, tableHeaderClass } from '../ui';
import { formatShortDate } from '../demoData';

export const TeamPage: React.FC = () => {
  const { data, setData, notify, logActivity } = useAdminData();
  const [q, setQ] = useState('');
  const [teamForm, setTeamForm] = useState<Omit<AdminTeamMember, 'id'> | null>(null);
  const [teamEditId, setTeamEditId] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState<Omit<AdminAccount, 'id' | 'createdAt'> | null>(null);
  const [adminEditId, setAdminEditId] = useState<string | null>(null);
  const [view, setView] = useState<{ title: string; rows: [string, React.ReactNode][] } | null>(null);

  const match = (s: string) => !q || s.toLowerCase().includes(q.toLowerCase());
  const team = data.team.filter((t) => match(`${t.name} ${t.id} ${t.city} ${t.area} ${t.role}`));
  const admins = data.admins.filter((a) => match(`${a.name} ${a.id} ${a.email} ${a.role}`));

  const newTeam = () => {
    setTeamEditId(null);
    setTeamForm({ name: '', role: 'Delivery Executive', city: 'Narasaraopet', area: '', routes: [], activeDeliveries: 0, status: 'Active', mobile: '', email: '', permissions: ['VIEW_ORDERS', 'ASSIGN_ORDERS', 'CONFIRM_DELIVERY', 'REPORT_MISSED'] });
  };
  const saveTeam = () => {
    if (!teamForm?.name.trim()) { notify('Name is required', 'error'); return; }
    if (teamEditId) {
      setData((prev) => ({ ...prev, team: prev.team.map((t) => t.id === teamEditId ? { ...t, ...teamForm } : t) }));
      logActivity('Team', `Updated field staff ${teamForm.name} (${teamEditId})`, 'QB Team');
    } else {
      const id = `QB-OPS-${String(data.team.length + 1).padStart(5, '0')}`;
      setData((prev) => ({ ...prev, team: [{ ...teamForm, id }, ...prev.team] }));
      logActivity('Team', `Created field staff ${teamForm.name} (${id})`, 'QB Team');
    }
    notify('QB team member saved'); setTeamForm(null);
  };

  const newAdmin = () => {
    setAdminEditId(null);
    setAdminForm({ name: '', role: 'Administrator', email: '', mobile: '', status: 'Active' });
  };
  const saveAdmin = () => {
    if (!adminForm?.name.trim() || !adminForm.email.trim()) { notify('Name and email are required', 'error'); return; }
    if (adminEditId) {
      setData((prev) => ({ ...prev, admins: prev.admins.map((a) => a.id === adminEditId ? { ...a, ...adminForm } : a) }));
      logActivity('Admin', `Updated admin account ${adminForm.name} (${adminEditId})`, 'QB Team');
    } else {
      const id = `QB-ADMIN-${String(data.admins.length + 1).padStart(4, '0')}`;
      setData((prev) => ({ ...prev, admins: [{ ...adminForm, id, createdAt: new Date().toISOString() }, ...prev.admins] }));
      logActivity('Admin', `Created admin account ${adminForm.name} (${id})`, 'QB Team');
    }
    notify('Admin account saved'); setAdminForm(null);
  };

  return (
    <div>
      <PageHeader title="QB Team & Admins" subtitle="Field operations staff and platform administrators"
        actions={<div className="relative w-64"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search team or admins..." className={`${inputClass} pl-9`} /><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /></div>} />

      <Card title="QB Operations Team" subtitle="Stop-wise fulfilment and delivery staff" bodyClass="!p-0" className="mb-5"
        actions={<AdminButton size="sm" onClick={newTeam}><Plus className="w-3.5 h-3.5" /> Add Member</AdminButton>}>
        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Employee', 'ID', 'Role', 'City / Area', 'Assigned Routes', 'Active Deliveries', 'Status', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {team.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50/70">
                <td className={tableCellClass}><div className="font-bold text-slate-900">{t.name}</div><div className="text-[10px] text-slate-400">{t.email}</div></td>
                <td className={`${tableCellClass} font-mono text-[11px]`}>{t.id}</td>
                <td className={tableCellClass}>{t.role}</td>
                <td className={tableCellClass}>{t.city} · {t.area}</td>
                <td className={`${tableCellClass} font-mono text-[10px]`}>{t.routes.length} routes</td>
                <td className={`${tableCellClass} font-bold`}>{t.activeDeliveries}</td>
                <td className={tableCellClass}><Badge tone={statusTone(t.status)} dot>{t.status}</Badge></td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setView({ title: t.name, rows: [['Employee ID', t.id], ['Role', t.role], ['City / Area', `${t.city} · ${t.area}`], ['Mobile', t.mobile], ['Email', t.email], ['Assigned Routes', t.routes.join(', ') || '—'], ['Active Deliveries', t.activeDeliveries], ['Permissions', t.permissions.join(', ')], ['Status', t.status]] })} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700" title="View Details"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setTeamEditId(t.id); setTeamForm({ ...t }); }} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Card>

      <Card title="Admin Accounts" subtitle="Platform administrators with full control" bodyClass="!p-0"
        actions={<AdminButton size="sm" onClick={newAdmin}><Plus className="w-3.5 h-3.5" /> Add Admin</AdminButton>}>
        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Admin', 'Admin ID', 'Role', 'Email', 'Mobile', 'Status', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {admins.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-bold text-slate-900`}>{a.name}</td>
                <td className={`${tableCellClass} font-mono text-[11px]`}>{a.id}</td>
                <td className={tableCellClass}><Badge tone={a.role === 'Super Admin' ? 'navy' : 'blue'}>{a.role}</Badge></td>
                <td className={tableCellClass}>{a.email}</td>
                <td className={tableCellClass}>{a.mobile}</td>
                <td className={tableCellClass}><Badge tone={statusTone(a.status)} dot>{a.status}</Badge></td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setView({ title: a.name, rows: [['Admin ID', a.id], ['Role', a.role], ['Email', a.email], ['Mobile', a.mobile], ['Status', a.status], ['Created', formatShortDate(a.createdAt)]] })} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700" title="View Details"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setAdminEditId(a.id); setAdminForm({ ...a }); }} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Card>

      <Modal open={!!teamForm} title={teamEditId ? 'Edit QB Team Member' : 'Add QB Team Member'} onClose={() => setTeamForm(null)}
        footer={<><AdminButton variant="outline" onClick={() => setTeamForm(null)}>Cancel</AdminButton><AdminButton onClick={saveTeam}>Save Member</AdminButton></>}>
        {teamForm && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Employee Name"><input className={inputClass} value={teamForm.name} onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })} /></Field>
          <Field label="Role"><select className={inputClass} value={teamForm.role} onChange={(e) => setTeamForm({ ...teamForm, role: e.target.value as AdminTeamMember['role'] })}>
            {(['City Coordinator', 'Stop Supervisor', 'Delivery Executive'] as const).map((v) => <option key={v}>{v}</option>)}
          </select></Field>
          <Field label="City"><input className={inputClass} value={teamForm.city} onChange={(e) => setTeamForm({ ...teamForm, city: e.target.value })} /></Field>
          <Field label="Area"><input className={inputClass} value={teamForm.area} onChange={(e) => setTeamForm({ ...teamForm, area: e.target.value })} /></Field>
          <Field label="Mobile"><input className={inputClass} value={teamForm.mobile} onChange={(e) => setTeamForm({ ...teamForm, mobile: e.target.value })} /></Field>
          <Field label="Email"><input className={inputClass} value={teamForm.email} onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })} /></Field>
          <Field label="Active Deliveries"><input type="number" className={inputClass} value={teamForm.activeDeliveries} onChange={(e) => setTeamForm({ ...teamForm, activeDeliveries: Number(e.target.value) })} /></Field>
          <Field label="Status"><select className={inputClass} value={teamForm.status} onChange={(e) => setTeamForm({ ...teamForm, status: e.target.value as AccountStatus })}>
            {(['Active', 'Inactive', 'Suspended'] as AccountStatus[]).map((s) => <option key={s}>{s}</option>)}
          </select></Field>
        </div>}
      </Modal>

      <Modal open={!!adminForm} title={adminEditId ? 'Edit Admin Account' : 'Add Admin Account'} onClose={() => setAdminForm(null)}
        footer={<><AdminButton variant="outline" onClick={() => setAdminForm(null)}>Cancel</AdminButton><AdminButton onClick={saveAdmin}>Save Admin</AdminButton></>}>
        {adminForm && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Admin Name"><input className={inputClass} value={adminForm.name} onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })} /></Field>
          <Field label="Role"><select className={inputClass} value={adminForm.role} onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value as AdminAccount['role'] })}>
            <option>Super Admin</option><option>Administrator</option>
          </select></Field>
          <Field label="Email"><input className={inputClass} value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} /></Field>
          <Field label="Mobile"><input className={inputClass} value={adminForm.mobile} onChange={(e) => setAdminForm({ ...adminForm, mobile: e.target.value })} /></Field>
          <Field label="Status"><select className={inputClass} value={adminForm.status} onChange={(e) => setAdminForm({ ...adminForm, status: e.target.value as AccountStatus })}>
            {(['Active', 'Inactive', 'Suspended'] as AccountStatus[]).map((s) => <option key={s}>{s}</option>)}
          </select></Field>
        </div>}
      </Modal>

      <Modal open={!!view} title={view?.title || 'Details'} onClose={() => setView(null)} footer={<AdminButton variant="outline" onClick={() => setView(null)}>Close</AdminButton>}>
        {view?.rows.map(([label, value]) => <DetailRow key={label} label={label} value={value} />)}
      </Modal>
    </div>
  );
};
