import React, { useMemo } from 'react';
import {
  Users, Store, Bus, ShoppingBag, CheckCircle2, XCircle, AlertTriangle,
  IndianRupee, Percent, TrendingUp, Gift, ShieldCheck, Route, Clock,
} from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import { BarChart, Card, DonutChart, HorizontalBars, PageHeader, StatCard, AdminButton, Badge, statusTone } from '../ui';
import { formatDateTime, formatINR } from '../demoData';

export const DashboardPage: React.FC<{ onNavigate: (page: string) => void }> = ({ onNavigate }) => {
  const { data, metrics, setData, notify, logActivity } = useAdminData();

  const daily = useMemo(() => {
    const arr: { label: string; value: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      arr.push({ label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), value: data.orders.filter((o) => o.date.slice(0, 10) === key).length });
    }
    return arr;
  }, [data.orders]);

  const byBusType = useMemo(() => {
    return ['Local Bus', 'College Bus', 'RTC Bus', 'Company Bus'].map((type) => ({
      label: type,
      value: data.orders.filter((o) => o.busType === type).length,
    }));
  }, [data.orders]);

  const byStop = useMemo(() => {
    const counts = new Map<string, number>();
    data.orders.forEach((o) => counts.set(o.stopName, (counts.get(o.stopName) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
  }, [data.orders]);

  const restaurantPerf = useMemo(() => {
    return [...data.restaurants]
      .map((r) => ({ label: r.name, value: r.revenue, sub: `${r.totalOrders} orders` }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [data.restaurants]);

  const pending = data.restaurants.filter((r) => r.verification === 'Pending').slice(0, 5);

  const decide = (id: string, name: string, approve: boolean) => {
    setData((prev) => ({
      ...prev,
      restaurants: prev.restaurants.map((r) =>
        r.id === id ? { ...r, verification: approve ? 'Verified' : 'Rejected', status: approve ? 'Active' : 'Inactive' } : r
      ),
    }));
    logActivity('Approval', `${approve ? 'Approved' : 'Rejected'} kitchen onboarding for ${name}`, 'Restaurants');
    notify(`${name} ${approve ? 'approved' : 'rejected'}`);
  };

  const kpis = [
    { label: 'Total Customers', value: metrics.totalCustomers.toLocaleString('en-IN'), sub: `${metrics.activeCustomers} active`, icon: Users, tone: 'orange' as const },
    { label: 'Active Customers', value: metrics.activeCustomers.toLocaleString('en-IN'), sub: 'Commuting regularly', icon: CheckCircle2, tone: 'green' as const },
    { label: 'Total Restaurants', value: metrics.totalRestaurants, sub: 'Partner kitchens', icon: Store, tone: 'navy' as const },
    { label: 'Active Restaurants', value: metrics.activeRestaurants, sub: 'Accepting orders', icon: Store, tone: 'green' as const },
    { label: 'Total Buses', value: metrics.totalBuses, sub: '4 transit categories', icon: Bus, tone: 'blue' as const },
    { label: 'Active Routes', value: metrics.activeRoutes, sub: 'Mapped stop sequences', icon: Route, tone: 'navy' as const },
    { label: "Today's Orders", value: metrics.todayOrders, sub: 'Live platform volume', icon: ShoppingBag, tone: 'orange' as const },
    { label: 'Completed Orders', value: metrics.completedOrders.toLocaleString('en-IN'), sub: 'Successfully handed over', icon: CheckCircle2, tone: 'green' as const },
    { label: 'Cancelled Orders', value: metrics.cancelledOrders, sub: 'Refunds processed', icon: XCircle, tone: 'rose' as const },
    { label: 'Missed Deliveries', value: metrics.missedOrders, sub: 'Exception exits', icon: AlertTriangle, tone: 'rose' as const },
    { label: 'Total Revenue', value: formatINR(metrics.totalRevenue), sub: 'Gross order value + fees', icon: IndianRupee, tone: 'green' as const },
    { label: 'Platform Commission', value: formatINR(metrics.totalCommission), sub: 'Net platform earnings', icon: Percent, tone: 'orange' as const },
    { label: 'Average Order Value', value: formatINR(metrics.avgOrderValue), sub: 'Per completed order', icon: TrendingUp, tone: 'blue' as const },
    { label: 'Pending Approvals', value: metrics.pendingApprovals, sub: 'Kitchens awaiting review', icon: Clock, tone: 'rose' as const },
    { label: 'Active Coupons', value: metrics.activeCoupons, sub: 'Live promotions', icon: Gift, tone: 'orange' as const },
    { label: 'Operations Team', value: metrics.opsTeamSize, sub: 'Field staff active', icon: ShieldCheck, tone: 'navy' as const },
  ];

  return (
    <div>
      <PageHeader
        title="Platform Dashboard"
        subtitle="Real-time overview of Quick Bite's transit food delivery ecosystem"
        actions={<AdminButton variant="outline" onClick={() => onNavigate('reports')}>View Reports</AdminButton>}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 2xl:grid-cols-8 gap-3 mb-5">
        {kpis.map((k) => <StatCard key={k.label} {...k} />)}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card title="Daily Orders" subtitle="Last 14 days across all bus services" className="xl:col-span-2">
          <BarChart data={daily} />
        </Card>
        <Card title="Orders by Bus Type" subtitle="Local · College · RTC · Company">
          <DonutChart data={byBusType} />
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card title="Orders by Stop" subtitle="Top handover stops">
          <HorizontalBars data={byStop} />
        </Card>
        <Card title="Restaurant Performance" subtitle="Top kitchens by revenue" actions={<AdminButton variant="ghost" size="sm" onClick={() => onNavigate('restaurants')}>View all</AdminButton>}>
          <HorizontalBars data={restaurantPerf} formatValue={formatINR} color="#0e2140" />
        </Card>
        <Card title="Pending Restaurant Approvals" subtitle={`${metrics.pendingApprovals} awaiting verification`} actions={<AdminButton variant="ghost" size="sm" onClick={() => onNavigate('restaurants')}>Manage</AdminButton>}>
          {pending.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">All kitchens verified</div>
          ) : (
            <div className="space-y-2.5">
              {pending.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-100 bg-slate-50/60">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{r.name}</div>
                    <div className="text-[10px] text-slate-500 truncate">{r.owner} · {r.category}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <AdminButton size="sm" variant="primary" onClick={() => decide(r.id, r.name, true)}>Approve</AdminButton>
                    <AdminButton size="sm" variant="danger" onClick={() => decide(r.id, r.name, false)}>Reject</AdminButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card title="Recent Platform Activity" subtitle="Latest actions across the platform" actions={<AdminButton variant="ghost" size="sm" onClick={() => onNavigate('activity')}>Full audit log</AdminButton>}>
        <div className="divide-y divide-slate-100">
          {data.activity.slice(0, 6).map((a) => (
            <div key={a.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Badge tone={statusTone(a.type)}>{a.type}</Badge>
                <span className="text-xs text-slate-700 truncate">{a.description}</span>
              </div>
              <div className="text-[10px] text-slate-400 shrink-0">{a.module} · {formatDateTime(a.timestamp)}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
