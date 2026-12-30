import React, { useMemo } from 'react';
import { Target, AlertTriangle, Clock, Bus } from 'lucide-react';
import { useAdminData } from '../AdminDataContext';
import { AreaChart, BarChart, Card, DonutChart, HorizontalBars, PageHeader, StatCard } from '../ui';
import { formatINR } from '../demoData';

export const AnalyticsPage: React.FC = () => {
  const { data, metrics } = useAdminData();

  const byBusType = useMemo(() => ['Local Bus', 'College Bus', 'RTC Bus', 'Company Bus'].map((type) => ({
    label: type.replace(' Bus', ''),
    value: data.orders.filter((o) => o.busType === type).length,
  })), [data.orders]);

  const topN = (getter: (o: typeof data.orders[number]) => string, n = 7) => {
    const m = new Map<string, number>();
    data.orders.forEach((o) => m.set(getter(o), (m.get(getter(o)) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, value]) => ({ label, value }));
  };

  const customerGrowth = useMemo(() => {
    const arr: { label: string; value: number }[] = [];
    let cumulative = 0;
    const sorted = [...data.customers].sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      cumulative += sorted.filter((c) => c.joinedAt.slice(0, 10) === key).length;
      arr.push({ label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), value: cumulative });
    }
    // Ensure monotonic baseline reflecting earlier registrations
    const base = data.customers.length - cumulative;
    return arr.map((p, i) => ({ ...p, value: base + p.value + i }));
  }, [data.customers]);

  const monthlyRevenue = useMemo(() => {
    const m = new Map<string, number>();
    data.orders.filter((o) => o.status === 'Delivered' || o.status === 'Out for Delivery').forEach((o) => {
      const key = new Date(o.date).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      m.set(key, (m.get(key) || 0) + o.amount + o.deliveryFee);
    });
    return [...m.entries()].slice(-8).map(([label, value]) => ({ label, value }));
  }, [data.orders]);

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Delivery performance, transit demand and revenue intelligence" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard label="Delivery Success Rate" value={`${metrics.deliverySuccessRate}%`} sub="Of all tracked orders" icon={Target} tone="green" />
        <StatCard label="Missed Delivery Rate" value={`${metrics.missedRate}%`} sub="Exception exits" icon={AlertTriangle} tone="rose" />
        <StatCard label="Avg. Preparation Time" value={`${metrics.avgPrepTime} min`} sub="Across partner kitchens" icon={Clock} tone="orange" />
        <StatCard label="Avg. Orders per Bus" value={metrics.avgOrdersPerBus} sub="30-day window" icon={Bus} tone="blue" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-4">
        <Card title="Customer Growth" subtitle="Cumulative registrations · last 14 days">
          <AreaChart data={customerGrowth} color="#0e2140" />
        </Card>
        <Card title="Monthly Revenue Trend" subtitle="Gross order value + delivery fees">
          <AreaChart data={monthlyRevenue} color="#f97316" formatValue={formatINR} />
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card title="Orders by Bus Type" subtitle="Four transit categories">
          <DonutChart data={byBusType} />
        </Card>
        <Card title="Orders by Route" subtitle="Top performing routes">
          <HorizontalBars data={topN((o) => o.routeName)} />
        </Card>
        <Card title="Orders by Stop" subtitle="Top handover points">
          <HorizontalBars data={topN((o) => o.stopName)} color="#0e2140" />
        </Card>
      </div>

      <Card title="Orders by Bus" subtitle="Top 10 buses by order volume">
        <BarChart data={topN((o) => `${o.busName} (${o.busId})`, 10)} height={210} />
      </Card>
    </div>
  );
};
