import React, { useState } from 'react';
import { IndianRupee, Percent, Truck, Wallet, Save } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import { AdminButton, Badge, Card, HorizontalBars, PageHeader, StatCard, TableScroll, inputClass, statusTone, tableCellClass, tableHeaderClass } from '../ui';
import { formatDateTime, formatINR } from '../demoData';

export const FinancePage: React.FC = () => {
  const { data, metrics, setData, notify, logActivity } = useAdminData();
  const [settings, setSettings] = useState(data.financeSettings);

  const delivered = data.orders.filter((o) => o.status === 'Delivered' || o.status === 'Out for Delivery');
  const byRestaurant = [...data.restaurants]
    .map((r) => {
      const rsOrders = delivered.filter((o) => o.restaurantId === r.id);
      const revenue = rsOrders.reduce((s, o) => s + o.amount, 0);
      const commission = rsOrders.reduce((s, o) => s + o.commission, 0);
      return { id: r.id, name: r.name, orders: rsOrders.length, revenue, commission, payout: revenue - commission, pct: r.commissionPct };
    })
    .filter((x) => x.orders > 0)
    .sort((a, b) => b.revenue - a.revenue);

  const saveSettings = () => {
    setData((p) => ({ ...p, financeSettings: settings }));
    logActivity('Settings', `Updated revenue settings (commission ${settings.commissionPct}%, delivery ₹${settings.deliveryCharge})`, 'Finance');
    notify('Revenue model settings saved');
  };

  return (
    <div>
      <PageHeader title="Finance" subtitle="Platform revenue, commissions, delivery fees and restaurant payouts" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard label="Gross Order Value" value={formatINR(metrics.totalRevenue)} sub="Orders + delivery fees" icon={IndianRupee} tone="green" />
        <StatCard label="Platform Commission" value={formatINR(metrics.totalCommission)} sub={`${settings.commissionPct}% model rate`} icon={Percent} tone="orange" />
        <StatCard label="Delivery Fees Collected" value={formatINR(metrics.deliveryFees)} sub={`₹${settings.deliveryCharge} per order`} icon={Truck} tone="blue" />
        <StatCard label="Restaurant Payouts" value={formatINR(metrics.shopPayouts)} sub="Net payable to kitchens" icon={Wallet} tone="navy" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card title="Revenue Model Settings" subtitle="Configurable demo parameters">
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'commissionPct' as const, label: 'Restaurant Commission (%)', suffix: '%' },
              { key: 'deliveryCharge' as const, label: 'Delivery Charge (₹)', suffix: '₹' },
              { key: 'freeDeliveryAbove' as const, label: 'Free Delivery Above (₹)', suffix: '₹' },
              { key: 'gstPct' as const, label: 'GST (%)', suffix: '%' },
              { key: 'safetyBufferMin' as const, label: 'Safety Buffer (min)', suffix: 'min' },
              { key: 'deliverySpeedMPerMin' as const, label: 'Delivery Speed (m/min)', suffix: 'm/min' },
            ].map((f) => (
              <label key={f.key} className="block">
                <span className="block text-[11px] font-bold text-slate-700 mb-1">{f.label}</span>
                <input type="number" className={inputClass} value={settings[f.key]} onChange={(e) => setSettings({ ...settings, [f.key]: Number(e.target.value) })} />
              </label>
            ))}
          </div>
          <div className="mt-4 flex justify-end"><AdminButton onClick={saveSettings}><Save className="w-3.5 h-3.5" /> Save Settings</AdminButton></div>
        </Card>

        <Card title="Restaurant-wise Revenue" subtitle="Top 6 kitchens by gross revenue">
          <HorizontalBars data={byRestaurant.slice(0, 6).map((r) => ({ label: r.name, value: r.revenue, sub: `${r.orders} orders` }))} formatValue={formatINR} color="#0e2140" />
        </Card>

        <Card title="Restaurant Payout Summary" subtitle="Commission split across partner kitchens">
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-brand-50 border border-brand-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-brand-700">Total Payable to Kitchens</div>
              <div className="font-display text-xl font-black text-ink-900 mt-0.5">{formatINR(byRestaurant.reduce((s, r) => s + r.payout, 0))}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] text-slate-500">Avg. Commission / Kitchen</div><div className="text-sm font-bold text-ink-900">{formatINR(byRestaurant.length ? byRestaurant.reduce((s, r) => s + r.commission, 0) / byRestaurant.length : 0)}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] text-slate-500">Active Partner Kitchens</div><div className="text-sm font-bold text-ink-900">{byRestaurant.length}</div></div>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Commission by Restaurant" subtitle="Order volume, revenue, commission and net payout" bodyClass="!p-0" className="mb-4">
        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Restaurant', 'Rate', 'Orders', 'Revenue', 'Commission', 'Net Payout'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {byRestaurant.slice(0, 20).map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-bold text-slate-900`}>{r.name}<span className="ml-2 font-mono text-[10px] text-slate-400">{r.id}</span></td>
                <td className={tableCellClass}>{r.pct}%</td>
                <td className={tableCellClass}>{r.orders}</td>
                <td className={`${tableCellClass} font-bold`}>{formatINR(r.revenue)}</td>
                <td className={`${tableCellClass} text-brand-600 font-bold`}>{formatINR(r.commission)}</td>
                <td className={`${tableCellClass} font-bold text-emerald-700`}>{formatINR(r.payout)}</td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Card>

      <Card title="Recent Transactions" subtitle="Latest settled and pending platform transactions" bodyClass="!p-0">
        <TableScroll>
          <thead className="bg-slate-50/80 border-b border-slate-100">
            <tr>{['Order ID', 'Date', 'Customer', 'Restaurant', 'Method', 'Gross', 'Commission', 'Payment'].map((h) => <th key={h} className={tableHeaderClass}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {delivered.slice(0, 15).map((o) => (
              <tr key={o.id} className="hover:bg-slate-50/70">
                <td className={`${tableCellClass} font-mono text-[11px] font-bold`}>{o.id}</td>
                <td className={tableCellClass}>{formatDateTime(o.date)}</td>
                <td className={tableCellClass}>{o.customerName}</td>
                <td className={tableCellClass}>{o.restaurantName}</td>
                <td className={tableCellClass}>{o.paymentMethod}</td>
                <td className={`${tableCellClass} font-bold`}>{formatINR(o.amount + o.deliveryFee)}</td>
                <td className={`${tableCellClass} text-brand-600 font-bold`}>{formatINR(o.commission)}</td>
                <td className={tableCellClass}><Badge tone={statusTone(o.paymentStatus)}>{o.paymentStatus}</Badge></td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Card>
    </div>
  );
};
