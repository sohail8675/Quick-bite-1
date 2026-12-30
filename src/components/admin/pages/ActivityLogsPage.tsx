import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import { AdminButton, Badge, Card, PageHeader, TableScroll, inputClass, selectClass, statusTone, tableCellClass, tableHeaderClass } from '../ui';
import { exportCsv, formatDateTime } from '../demoData';

export const ActivityLogsPage: React.FC = () => {
  const { data, notify } = useAdminData();
  const [q, setQ] = useState('');
  const [module, setModule] = useState('All');
  const modules = [...new Set(data.activity.map((a) => a.module))];

  const filtered = useMemo(() => data.activity.filter((a) => {
    const s = q.toLowerCase();
    return (!s || [a.adminName, a.adminId, a.type, a.description, a.module].some((v) => v.toLowerCase().includes(s)))
      && (module === 'All' || a.module === module);
  }), [data.activity, q, module]);

  const exportData = () => {
    exportCsv('quickbite-activity-logs', ['Timestamp', 'Admin Name', 'Admin ID', 'Activity Type', 'Description', 'Module'],
      filtered.map((a) => [formatDateTime(a.timestamp), a.adminName, a.adminId, a.type, a.description, a.module]));
    notify(`Exported ${filtered.length} activity records`);
  };

  return (
    <div>
      <PageHeader title="Activity Logs" subtitle="Newest-first audit trail of platform management actions"
        actions={<AdminButton variant="outline" onClick={exportData}><Download className="w-3.5 h-3.5" /> Export CSV</AdminButton>} />

      <Card bodyClass="!p-0">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search admin, activity type or description..." className={`${inputClass} pl-9`} />
          </div>
          <select value={module} onChange={(e) => setModule(e.target.value)} className={selectClass}>
            <option value="All">All Modules</option>
            {modules.map((m) => <option key={m}>{m}</option>)}
          </select>
          <span className="text-[11px] font-semibold text-slate-400 ml-auto">{filtered.length} events</span>
        </div>

        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Date & Time', 'Admin', 'Activity Type', 'Description', 'Module'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} text-slate-500`}>{formatDateTime(a.timestamp)}</td>
                <td className={tableCellClass}><div className="font-bold text-slate-900">{a.adminName}</div><div className="text-[10px] font-mono text-slate-400">{a.adminId}</div></td>
                <td className={tableCellClass}><Badge tone={statusTone(a.type)}>{a.type}</Badge></td>
                <td className={`${tableCellClass} whitespace-normal max-w-md`}>{a.description}</td>
                <td className={tableCellClass}>{a.module}</td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Card>
    </div>
  );
};
