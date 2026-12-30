import React, { useState } from 'react';
import { Save, Plus, Pencil, Trash2, Power } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import type { AdminCoupon, PlatformSettings } from '../adminTypes';
import { AdminButton, Badge, Card, Field, Modal, PageHeader, TableScroll, inputClass, statusTone, tableCellClass, tableHeaderClass } from '../ui';

export const SettingsPage: React.FC = () => {
  const { data, setData, notify, logActivity } = useAdminData();
  const [platform, setPlatform] = useState<PlatformSettings>(data.platformSettings);
  const [couponForm, setCouponForm] = useState<Omit<AdminCoupon, 'id' | 'used'> | null>(null);
  const [couponEditId, setCouponEditId] = useState<string | null>(null);

  const savePlatform = () => {
    setData((p) => ({ ...p, platformSettings: platform }));
    logActivity('Settings', `Updated platform settings for ${platform.platformName}`, 'Settings');
    notify('Platform settings saved');
  };

  const saveCoupon = () => {
    if (!couponForm?.code.trim()) { notify('Coupon code is required', 'error'); return; }
    const code = couponForm.code.trim().toUpperCase();
    if (couponEditId) {
      setData((p) => ({ ...p, coupons: p.coupons.map((c) => c.id === couponEditId ? { ...c, ...couponForm, code } : c) }));
      logActivity('Coupon', `Updated coupon ${code}`, 'Settings');
    } else {
      setData((p) => ({ ...p, coupons: [{ ...couponForm, code, id: `CPN-${Date.now()}`, used: 0 }, ...p.coupons] }));
      logActivity('Coupon', `Created coupon ${code}`, 'Settings');
    }
    notify(`Coupon ${code} saved`); setCouponForm(null);
  };

  const toggleCoupon = (c: AdminCoupon) => {
    const status = c.status === 'Active' ? 'Disabled' : 'Active';
    setData((p) => ({ ...p, coupons: p.coupons.map((x) => x.id === c.id ? { ...x, status } : x) }));
    logActivity('Coupon', `Set coupon ${c.code} to ${status}`, 'Settings');
    notify(`Coupon ${c.code} ${status.toLowerCase()}`);
  };

  const deleteCoupon = (c: AdminCoupon) => {
    setData((p) => ({ ...p, coupons: p.coupons.filter((x) => x.id !== c.id) }));
    logActivity('Coupon', `Deleted coupon ${c.code}`, 'Settings');
    notify(`Coupon ${c.code} deleted`);
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Platform identity, preferences and promotional coupons" />

      <Card title="Platform Settings" subtitle="Basic identity and support details for the demo" className="mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Field label="Platform Name"><input className={inputClass} value={platform.platformName} onChange={(e) => setPlatform({ ...platform, platformName: e.target.value })} /></Field>
          <Field label="Launch City"><input className={inputClass} value={platform.launchCity} onChange={(e) => setPlatform({ ...platform, launchCity: e.target.value })} /></Field>
          <Field label="Support Phone"><input className={inputClass} value={platform.supportPhone} onChange={(e) => setPlatform({ ...platform, supportPhone: e.target.value })} /></Field>
          <Field label="Support Email"><input className={inputClass} value={platform.supportEmail} onChange={(e) => setPlatform({ ...platform, supportEmail: e.target.value })} /></Field>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {([
            { key: 'autoApproveRestaurants' as const, label: 'Auto-approve new kitchens' },
            { key: 'showBusEta' as const, label: 'Show live bus ETA to customers' },
            { key: 'enableCoupons' as const, label: 'Enable promotional coupons' },
          ]).map((o) => (
            <label key={o.key} className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={platform[o.key]} onChange={(e) => setPlatform({ ...platform, [o.key]: e.target.checked })} className="w-4 h-4 accent-brand-500 rounded" />
              {o.label}
            </label>
          ))}
        </div>
        <div className="mt-4 flex justify-end"><AdminButton onClick={savePlatform}><Save className="w-3.5 h-3.5" /> Save Platform Settings</AdminButton></div>
      </Card>

      <Card title="Coupons" subtitle="Create, enable, disable or remove promotional offers" bodyClass="!p-0"
        actions={<AdminButton size="sm" onClick={() => { setCouponEditId(null); setCouponForm({ code: '', type: 'Percentage', value: 10, minOrder: 100, usageLimit: 200, status: 'Active', description: '' }); }}><Plus className="w-3.5 h-3.5" /> Create Coupon</AdminButton>}>
        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Code', 'Type', 'Value', 'Minimum Order', 'Usage', 'Status', 'Actions'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.coupons.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-mono font-bold text-slate-900`}>{c.code}<div className="text-[10px] font-sans font-normal text-slate-400">{c.description}</div></td>
                <td className={tableCellClass}>{c.type}</td>
                <td className={`${tableCellClass} font-bold text-brand-600`}>{c.type === 'Percentage' ? `${c.value}%` : `₹${c.value}`}</td>
                <td className={tableCellClass}>₹{c.minOrder}</td>
                <td className={tableCellClass}>{c.used} / {c.usageLimit}</td>
                <td className={tableCellClass}><Badge tone={statusTone(c.status)} dot>{c.status}</Badge></td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-1">
                    <button onClick={() => toggleCoupon(c)} className="p-1.5 rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-emerald-700" title="Enable / Disable"><Power className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { setCouponEditId(c.id); setCouponForm({ ...c }); }} className="p-1.5 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-700" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => deleteCoupon(c)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Card>

      <Modal open={!!couponForm} title={couponEditId ? 'Edit Coupon' : 'Create Coupon'} onClose={() => setCouponForm(null)}
        footer={<><AdminButton variant="outline" onClick={() => setCouponForm(null)}>Cancel</AdminButton><AdminButton onClick={saveCoupon}>Save Coupon</AdminButton></>}>
        {couponForm && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Coupon Code"><input className={inputClass} value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} placeholder="FIRSTBITE" /></Field>
          <Field label="Discount Type"><select className={inputClass} value={couponForm.type} onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value as AdminCoupon['type'] })}><option>Percentage</option><option>Flat</option></select></Field>
          <Field label={couponForm.type === 'Percentage' ? 'Discount Value (%)' : 'Discount Value (₹)'}><input type="number" className={inputClass} value={couponForm.value} onChange={(e) => setCouponForm({ ...couponForm, value: Number(e.target.value) })} /></Field>
          <Field label="Minimum Order (₹)"><input type="number" className={inputClass} value={couponForm.minOrder} onChange={(e) => setCouponForm({ ...couponForm, minOrder: Number(e.target.value) })} /></Field>
          <Field label="Usage Limit"><input type="number" className={inputClass} value={couponForm.usageLimit} onChange={(e) => setCouponForm({ ...couponForm, usageLimit: Number(e.target.value) })} /></Field>
          <Field label="Status"><select className={inputClass} value={couponForm.status} onChange={(e) => setCouponForm({ ...couponForm, status: e.target.value as AdminCoupon['status'] })}><option>Active</option><option>Disabled</option></select></Field>
          <div className="sm:col-span-2"><Field label="Description"><input className={inputClass} value={couponForm.description} onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })} /></Field></div>
        </div>}
      </Modal>
    </div>
  );
};
