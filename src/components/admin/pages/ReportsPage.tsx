import React from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import { Card, PageHeader, AdminButton } from '../ui';
import { exportCsv, formatDateTime, formatINR } from '../demoData';

export const ReportsPage: React.FC = () => {
  const { data, notify } = useAdminData();
  const delivered = data.orders.filter((o) => o.status === 'Delivered' || o.status === 'Out for Delivery');

  const runExport = (name: string, filename: string, headers: string[], rows: (string | number)[][]) => {
    exportCsv(filename, headers, rows);
    notify(`${name} exported as CSV`);
  };

  const reports = [
    {
      title: 'Daily Order Report', desc: 'Order volume and value grouped by date', icon: '📅',
      action: () => {
        const m = new Map<string, { orders: number; value: number }>();
        data.orders.forEach((o) => {
          const k = o.date.slice(0, 10);
          const cur = m.get(k) || { orders: 0, value: 0 };
          cur.orders++; cur.value += o.amount + o.deliveryFee;
          m.set(k, cur);
        });
        runExport('Daily Order Report', 'quickbite-daily-orders', ['Date', 'Orders', 'Order Value'],
          [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([d, v]) => [d, v.orders, v.value]));
      },
    },
    {
      title: 'Restaurant Performance Report', desc: 'Orders, revenue and commission per kitchen', icon: '🍽️',
      action: () => runExport('Restaurant Performance', 'quickbite-restaurant-performance',
        ['Restaurant ID', 'Restaurant', 'Owner', 'Category', 'Orders', 'Revenue', 'Commission', 'Avg Prep (min)'],
        data.restaurants.map((r) => [r.id, r.name, r.owner, r.category, r.totalOrders, r.revenue, Math.round(r.revenue * r.commissionPct / 100), r.prepTimeMinutes])),
    },
    {
      title: 'Bus-wise Order Report', desc: 'Order distribution across the four bus services', icon: '🚌',
      action: () => {
        const m = new Map<string, { name: string; type: string; orders: number; value: number }>();
        data.orders.forEach((o) => {
          const cur = m.get(o.busId) || { name: o.busName, type: o.busType, orders: 0, value: 0 };
          cur.orders++; cur.value += o.amount;
          m.set(o.busId, cur);
        });
        runExport('Bus-wise Order Report', 'quickbite-bus-orders', ['Bus ID', 'Bus', 'Service Type', 'Orders', 'Value'],
          [...m.entries()].map(([id, v]) => [id, v.name, v.type, v.orders, v.value]));
      },
    },
    {
      title: 'Stop-wise Delivery Report', desc: 'Handover volume at each mapped bus stop', icon: '📍',
      action: () => {
        const m = new Map<string, number>();
        data.orders.forEach((o) => m.set(o.stopName, (m.get(o.stopName) || 0) + 1));
        runExport('Stop-wise Delivery', 'quickbite-stop-delivery', ['Stop', 'Orders'],
          [...m.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) => [s, n]));
      },
    },
    {
      title: 'Customer Order History', desc: 'Per-customer spend and ordering behaviour', icon: '👥',
      action: () => runExport('Customer Order History', 'quickbite-customer-history',
        ['Customer ID', 'Name', 'Type', 'Institution', 'Total Orders', 'Total Spent'],
        data.customers.map((c) => [c.id, c.name, c.type, c.institution, c.totalOrders, c.totalSpent])),
    },
    {
      title: 'Missed Delivery Report', desc: 'Exception exits with reason and bus details', icon: '⚠️',
      action: () => runExport('Missed Delivery Report', 'quickbite-missed-deliveries',
        ['Order ID', 'Date', 'Customer', 'Bus', 'Stop', 'Reason'],
        data.orders.filter((o) => o.status === 'Missed' || o.status === 'Cancelled')
          .map((o) => [o.id, formatDateTime(o.date), o.customerName, o.busName, o.stopName, o.remarks || o.status])),
    },
    {
      title: 'Revenue Report', desc: 'Gross order value, fees and payouts by day', icon: '💰',
      action: () => {
        const m = new Map<string, { gross: number; fees: number; commission: number }>();
        delivered.forEach((o) => {
          const k = o.date.slice(0, 10);
          const cur = m.get(k) || { gross: 0, fees: 0, commission: 0 };
          cur.gross += o.amount; cur.fees += o.deliveryFee; cur.commission += o.commission;
          m.set(k, cur);
        });
        runExport('Revenue Report', 'quickbite-revenue', ['Date', 'Gross Orders', 'Delivery Fees', 'Commission', 'Net'],
          [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([d, v]) => [d, v.gross, v.fees, v.commission, v.gross + v.fees - v.commission]));
      },
    },
    {
      title: 'Commission Report', desc: 'Commission breakdown by restaurant partner', icon: '📊',
      action: () => runExport('Commission Report', 'quickbite-commission', ['Restaurant ID', 'Restaurant', 'Rate %', 'Orders', 'Revenue', 'Commission', 'Payout'],
        data.restaurants.map((r) => [r.id, r.name, r.commissionPct, r.totalOrders, r.revenue, Math.round(r.revenue * r.commissionPct / 100), r.revenue - Math.round(r.revenue * r.commissionPct / 100)])),
    },
  ];

  return (
    <div>
      <PageHeader title="Reports" subtitle="Download consistent, real CSV reports generated from live demo data" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {reports.map((r) => (
          <Card key={r.title} className="flex flex-col justify-between">
            <div>
              <div className="text-2xl mb-2">{r.icon}</div>
              <h3 className="font-display text-sm font-bold text-ink-900">{r.title}</h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{r.desc}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1"><FileSpreadsheet className="w-3.5 h-3.5" /> CSV</span>
              <AdminButton size="sm" variant="outline" onClick={r.action}><Download className="w-3.5 h-3.5" /> Export</AdminButton>
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-4 p-3 rounded-xl bg-navy-900/5 border border-navy-900/10 text-[11px] text-slate-600">
        <strong className="text-ink-900">Data consistency:</strong> All reports are calculated from the same {data.orders.length} demo orders, {data.restaurants.length} kitchens and {data.customers.length} customers shown across the dashboard — current platform revenue is {formatINR(delivered.reduce((s, o) => s + o.amount + o.deliveryFee, 0))}.
      </div>
    </div>
  );
};
