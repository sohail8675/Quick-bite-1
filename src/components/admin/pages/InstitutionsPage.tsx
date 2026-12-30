import React, { useState } from 'react';
import { Plus, Eye, Pencil, Search } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import type { AdminCollege, AdminCompany } from '../adminTypes';
import { AdminButton, Badge, Card, DetailRow, Field, Modal, PageHeader, TableScroll, Tabs, inputClass, tableCellClass, tableHeaderClass } from '../ui';

export const InstitutionsPage: React.FC = () => {
  const { data, setData, notify, logActivity } = useAdminData();
  const [tab, setTab] = useState('colleges');
  const [q, setQ] = useState('');
  const [collegeForm, setCollegeForm] = useState<Omit<AdminCollege, 'id'> | null>(null);
  const [collegeEditId, setCollegeEditId] = useState<string | null>(null);
  const [companyForm, setCompanyForm] = useState<Omit<AdminCompany, 'id'> | null>(null);
  const [companyEditId, setCompanyEditId] = useState<string | null>(null);
  const [view, setView] = useState<{ title: string; rows: [string, React.ReactNode][] } | null>(null);

  const match = (s: string) => !q || s.toLowerCase().includes(q.toLowerCase());
  const colleges = data.colleges.filter((c) => match(`${c.name} ${c.id} ${c.location}`));
  const companies = data.companies.filter((c) => match(`${c.name} ${c.id} ${c.location} ${c.industry}`));

  const saveCollege = () => {
    if (!collegeForm?.name.trim()) { notify('College name is required', 'error'); return; }
    if (collegeEditId) {
      setData((p) => ({ ...p, colleges: p.colleges.map((c) => c.id === collegeEditId ? { ...c, ...collegeForm } : c) }));
      logActivity('Institution', `Updated college ${collegeForm.name}`, 'Colleges & Companies');
    } else {
      const id = `QB-COL-${String(data.colleges.length + 1).padStart(5, '0')}`;
      setData((p) => ({ ...p, colleges: [{ ...collegeForm, id }, ...p.colleges] }));
      logActivity('Institution', `Added college ${collegeForm.name} (${id})`, 'Colleges & Companies');
    }
    notify('College saved'); setCollegeForm(null);
  };

  const saveCompany = () => {
    if (!companyForm?.name.trim()) { notify('Company name is required', 'error'); return; }
    if (companyEditId) {
      setData((p) => ({ ...p, companies: p.companies.map((c) => c.id === companyEditId ? { ...c, ...companyForm } : c) }));
      logActivity('Institution', `Updated company ${companyForm.name}`, 'Colleges & Companies');
    } else {
      const id = `QB-COMP-${String(data.companies.length + 1).padStart(5, '0')}`;
      setData((p) => ({ ...p, companies: [{ ...companyForm, id }, ...p.companies] }));
      logActivity('Institution', `Added company ${companyForm.name} (${id})`, 'Colleges & Companies');
    }
    notify('Company saved'); setCompanyForm(null);
  };

  return (
    <div>
      <PageHeader title="Colleges & Companies" subtitle="Partner institutions, linked buses and shift timings"
        actions={<>
          <div className="relative w-60"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search institutions..." className={`${inputClass} pl-9`} /></div>
          <AdminButton onClick={() => tab === 'colleges'
            ? (setCollegeEditId(null), setCollegeForm({ name: '', location: '', linkedBuses: [], studentCapacity: 2000, contact: '' }))
            : (setCompanyEditId(null), setCompanyForm({ name: '', location: '', employeeCount: 1000, linkedBuses: [], shiftTimings: ['General Shift · 09:00'], contact: '', industry: 'Manufacturing' }))}>
            <Plus className="w-3.5 h-3.5" /> Add {tab === 'colleges' ? 'College' : 'Company'}
          </AdminButton>
        </>} />

      <Card bodyClass="!p-0">
        <div className="px-4 pt-2">
          <Tabs tabs={[{ id: 'colleges', label: 'Colleges', count: data.colleges.length }, { id: 'companies', label: 'Companies', count: data.companies.length }]} active={tab} onChange={setTab} />
        </div>

        {tab === 'colleges' && <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['College Name', 'College ID', 'Location', 'Linked Buses', 'Student Capacity', 'Contact', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {colleges.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-bold text-slate-900`}>{c.name}</td>
                <td className={`${tableCellClass} font-mono text-[11px]`}>{c.id}</td>
                <td className={tableCellClass}>{c.location}</td>
                <td className={tableCellClass}><Badge tone="blue">{c.linkedBuses.length} buses</Badge></td>
                <td className={`${tableCellClass} font-bold`}>{c.studentCapacity.toLocaleString('en-IN')}</td>
                <td className={tableCellClass}>{c.contact}</td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setView({ title: c.name, rows: [['College ID', c.id], ['Location', c.location], ['Student Capacity', c.studentCapacity.toLocaleString('en-IN')], ['Contact', c.contact], ['Linked Buses', c.linkedBuses.join(', ') || '—']] })} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setCollegeEditId(c.id); setCollegeForm({ ...c }); }} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700"><Pencil className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>}

        {tab === 'companies' && <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Company Name', 'Company ID', 'Location', 'Employee Count', 'Linked Buses', 'Shift Timings', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {companies.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-bold text-slate-900`}>{c.name}</td>
                <td className={`${tableCellClass} font-mono text-[11px]`}>{c.id}</td>
                <td className={`${tableCellClass} max-w-[180px] truncate`} title={c.location}>{c.location}</td>
                <td className={`${tableCellClass} font-bold`}>{c.employeeCount.toLocaleString('en-IN')}</td>
                <td className={tableCellClass}><Badge tone="orange">{c.linkedBuses.length} buses</Badge></td>
                <td className={`${tableCellClass} max-w-[180px] truncate`}>{c.shiftTimings.join(' · ')}</td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setView({ title: c.name, rows: [['Company ID', c.id], ['Location', c.location], ['Industry', c.industry], ['Employee Count', c.employeeCount.toLocaleString('en-IN')], ['Contact', c.contact], ['Linked Buses', c.linkedBuses.join(', ') || '—'], ['Shift Timings', c.shiftTimings.join(', ')] ] })} className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setCompanyEditId(c.id); setCompanyForm({ ...c }); }} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700"><Pencil className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>}
      </Card>

      <Modal open={!!collegeForm} title={collegeEditId ? 'Edit College' : 'Add College'} onClose={() => setCollegeForm(null)}
        footer={<><AdminButton variant="outline" onClick={() => setCollegeForm(null)}>Cancel</AdminButton><AdminButton onClick={saveCollege}>Save College</AdminButton></>}>
        {collegeForm && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="College Name"><input className={inputClass} value={collegeForm.name} onChange={(e) => setCollegeForm({ ...collegeForm, name: e.target.value })} /></Field>
          <Field label="Location"><input className={inputClass} value={collegeForm.location} onChange={(e) => setCollegeForm({ ...collegeForm, location: e.target.value })} /></Field>
          <Field label="Student Capacity"><input type="number" className={inputClass} value={collegeForm.studentCapacity} onChange={(e) => setCollegeForm({ ...collegeForm, studentCapacity: Number(e.target.value) })} /></Field>
          <Field label="Contact"><input className={inputClass} value={collegeForm.contact} onChange={(e) => setCollegeForm({ ...collegeForm, contact: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Linked Buses" hint="Hold Ctrl/Cmd to select multiple">
            <select multiple className={`${inputClass} !h-24`} value={collegeForm.linkedBuses} onChange={(e) => setCollegeForm({ ...collegeForm, linkedBuses: Array.from(e.target.selectedOptions, (o) => o.value) })}>
              {data.buses.map((b) => <option key={b.id} value={b.id}>{b.id} · {b.name}</option>)}
            </select>
          </Field></div>
        </div>}
      </Modal>

      <Modal open={!!companyForm} title={companyEditId ? 'Edit Company' : 'Add Company'} onClose={() => setCompanyForm(null)}
        footer={<><AdminButton variant="outline" onClick={() => setCompanyForm(null)}>Cancel</AdminButton><AdminButton onClick={saveCompany}>Save Company</AdminButton></>}>
        {companyForm && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Company Name"><input className={inputClass} value={companyForm.name} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} /></Field>
          <Field label="Plant / Office Location"><input className={inputClass} value={companyForm.location} onChange={(e) => setCompanyForm({ ...companyForm, location: e.target.value })} /></Field>
          <Field label="Employee Count"><input type="number" className={inputClass} value={companyForm.employeeCount} onChange={(e) => setCompanyForm({ ...companyForm, employeeCount: Number(e.target.value) })} /></Field>
          <Field label="Industry"><input className={inputClass} value={companyForm.industry} onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })} /></Field>
          <Field label="Contact"><input className={inputClass} value={companyForm.contact} onChange={(e) => setCompanyForm({ ...companyForm, contact: e.target.value })} /></Field>
          <Field label="Shift Timings (comma separated)"><input className={inputClass} value={companyForm.shiftTimings.join(', ')} onChange={(e) => setCompanyForm({ ...companyForm, shiftTimings: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></Field>
          <div className="sm:col-span-2"><Field label="Linked Buses" hint="Hold Ctrl/Cmd to select multiple">
            <select multiple className={`${inputClass} !h-24`} value={companyForm.linkedBuses} onChange={(e) => setCompanyForm({ ...companyForm, linkedBuses: Array.from(e.target.selectedOptions, (o) => o.value) })}>
              {data.buses.map((b) => <option key={b.id} value={b.id}>{b.id} · {b.name}</option>)}
            </select>
          </Field></div>
        </div>}
      </Modal>

      <Modal open={!!view} title={view?.title || 'Details'} onClose={() => setView(null)} footer={<AdminButton variant="outline" onClick={() => setView(null)}>Close</AdminButton>}>
        {view?.rows.map(([label, value]) => <DetailRow key={label} label={label} value={value} />)}
      </Modal>
    </div>
  );
};
