import React, { useState } from 'react';
import { CheckCheck, Bell, Search, ArrowUpRight } from 'lucide-react';
import { useOpsData } from '../OpsDataContext';
import type { Priority } from '../opsTypes';
import { Badge, Button, Card, EmptyState, PageHeader, inputClass, priorityTone, selectClass } from '../ui';

export const NotificationsPage: React.FC<{ onNavigate: (page: string, focusId?: string) => void }> = ({ onNavigate }) => {
  const { data, category, markNotificationRead, markAllRead } = useOpsData();
  const [q, setQ] = useState('');
  const [priority, setPriority] = useState<'All' | Priority>('All');
  const [onlyUnread, setOnlyUnread] = useState(false);

  const list = data.notifications.filter((notification) => {
    const relatedOrder = notification.orderId ? data.orders.find((order) => order.id === notification.orderId) : null;
    const relatedJourney = notification.journeyId ? data.journeys.find((journey) => journey.id === notification.journeyId) : null;
    const matchesCategory = category === 'All' || relatedOrder?.busCategory === category || relatedJourney?.category === category;
    return matchesCategory &&
      (!q || `${notification.title} ${notification.message} ${notification.type}`.toLowerCase().includes(q.toLowerCase())) &&
      (priority === 'All' || notification.priority === priority) &&
      (!onlyUnread || !notification.read);
  });

  const openRelated = (notificationId: string, page: string, focusId: string) => {
    markNotificationRead(notificationId);
    onNavigate(page, focusId);
  };

  return (
    <div>
      <PageHeader title="Notifications & Operational Alerts" subtitle="Prioritised dispatch alerts generated from demo records and real actions in this console"
        actions={<Button variant="outline" onClick={markAllRead}><CheckCheck className="w-3.5 h-3.5" /> Mark All as Read</Button>} />

      <Card bodyClass="!p-0">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search alerts..." className={`${inputClass} pl-9`} /></div>
          <select aria-label="Notification priority" value={priority} onChange={(event) => setPriority(event.target.value as 'All' | Priority)} className={selectClass}>
            <option value="All">All Priorities</option><option>Critical</option><option>High</option><option>Normal</option>
          </select>
          <Button size="sm" variant={onlyUnread ? 'primary' : 'outline'} onClick={() => setOnlyUnread(!onlyUnread)}>Unread only ({data.notifications.filter((notification) => !notification.read).length})</Button>
        </div>

        {list.length === 0 ? <EmptyState title="No alerts match your filters" description="Try another priority, category, or clear the search." /> : (
          <div className="divide-y divide-slate-100">
            {list.map((notification) => (
              <div key={notification.id} className={`p-4 flex flex-wrap items-start justify-between gap-3 ${notification.read ? 'bg-white' : 'bg-brand-50/30'}`}>
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${notification.priority === 'Critical' ? 'bg-rose-100 text-rose-600' : notification.priority === 'High' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-ink-900">{notification.title}</span>
                      <Badge tone={priorityTone(notification.priority)}>{notification.priority}</Badge>
                      <Badge tone="navy">{notification.type}</Badge>
                      {!notification.read && <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{notification.message}</p>
                    <div className="text-[10px] text-slate-400 mt-1">{new Date(notification.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {notification.orderId && <Button size="sm" variant="outline" onClick={() => openRelated(notification.id, notification.type === 'Missed Delivery' ? 'missed' : 'deliveries', notification.orderId!)}><ArrowUpRight className="w-3 h-3" /> Related Order</Button>}
                  {notification.journeyId && <Button size="sm" variant="outline" onClick={() => openRelated(notification.id, 'arrivals', notification.journeyId!)}><ArrowUpRight className="w-3 h-3" /> Related Journey</Button>}
                  {!notification.read && <Button size="sm" onClick={() => markNotificationRead(notification.id)}>Mark as Read</Button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
