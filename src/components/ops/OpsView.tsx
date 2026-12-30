import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { OpsDataProvider, useOpsData } from './OpsDataContext';
import { BUS_CATEGORIES } from './demoData';
import type { BusCategory, OpsPage } from './opsTypes';
import {
  LayoutDashboard, MapPin, Bus, Truck, ClipboardList, AlertTriangle,
  Bell, Menu, X, LogOut, Radio,
} from 'lucide-react';
import { LiveDashboardPage } from './pages/LiveDashboardPage';
import { StopOrdersPage } from './pages/StopOrdersPage';
import { BusArrivalsPage } from './pages/BusArrivalsPage';
import { DeliveriesPage } from './pages/DeliveriesPage';
import { ManifestsPage } from './pages/ManifestsPage';
import { MissedDeliveriesPage } from './pages/MissedDeliveriesPage';
import { NotificationsPage } from './pages/NotificationsPage';

const NAV: { id: OpsPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Live Dashboard', icon: LayoutDashboard },
  { id: 'stops', label: 'Stop-wise Orders', icon: MapPin },
  { id: 'arrivals', label: 'Bus Arrival Monitoring', icon: Bus },
  { id: 'deliveries', label: 'Delivery Assignments', icon: Truck },
  { id: 'manifests', label: 'Delivery Manifests', icon: ClipboardList },
  { id: 'missed', label: 'Missed Deliveries', icon: AlertTriangle },
  { id: 'notifications', label: 'Notifications & Alerts', icon: Bell },
];

const TITLES: Record<OpsPage, string> = {
  dashboard: 'Live Dashboard', stops: 'Stop-wise Orders', arrivals: 'Bus Arrival Monitoring',
  deliveries: 'Delivery Assignments', manifests: 'Delivery Manifests', missed: 'Missed Deliveries',
  notifications: 'Notifications & Alerts',
};

const OpsShell: React.FC = () => {
  const { logout, currentStaff } = useApp();
  const { data, category, setCategory } = useOpsData();
  const operatorName = currentStaff?.name || 'Operations Head';
  const operatorId = currentStaff?.id || 'QB-OPS-00001';
  const operatorInitials = operatorName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const [page, setPage] = useState<OpsPage>('dashboard');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const unread = data.notifications.filter((n) => !n.read).length;

  const navigate = (nextPage: string, nextFocusId?: string) => {
    setPage(nextPage as OpsPage);
    setFocusId(nextFocusId || null);
    setDrawer(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const render = () => {
    switch (page) {
      case 'dashboard': return <LiveDashboardPage onNavigate={navigate} />;
      case 'stops': return <StopOrdersPage onNavigate={navigate} />;
      case 'arrivals': return <BusArrivalsPage focusJourneyId={focusId || undefined} />;
      case 'deliveries': return <DeliveriesPage focusOrderId={focusId || undefined} />;
      case 'manifests': return <ManifestsPage />;
      case 'missed': return <MissedDeliveriesPage focusOrderId={focusId || undefined} />;
      case 'notifications': return <NotificationsPage onNavigate={navigate} />;
    }
  };

  const Sidebar = (
    <div className="flex flex-col h-full bg-navy-900 text-slate-300">
      <div className="px-5 py-5 flex items-center gap-3 border-b border-white/10">
        <div className="w-10 h-10 rounded-xl bg-brand-500 text-navy-950 flex items-center justify-center font-display font-black text-sm shadow-lg shadow-brand-500/30">QB</div>
        <div>
          <div className="font-display font-black text-white text-base leading-none tracking-tight">Quick Bite</div>
          <div className="text-[10px] text-brand-400 font-semibold mt-1 tracking-wide">OPERATIONS CONSOLE</div>
        </div>
        <button onClick={() => setDrawer(false)} className="ml-auto lg:hidden p-1 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">DISPATCH &amp; FULFILMENT</div>
        <div className="space-y-0.5">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = page === id;
            return (
              <button key={id} onClick={() => navigate(id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition text-left relative ${active ? 'bg-brand-500/15 text-brand-400' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
                {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-brand-500 rounded-r" />}
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
                {id === 'notifications' && unread > 0 && <span className="ml-auto px-1.5 py-0.5 rounded-full bg-brand-500 text-navy-950 text-[9px] font-black">{unread}</span>}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-2 text-[10px] text-slate-400"><Radio className="w-3.5 h-3.5 text-brand-500" /> Simulated demo data · No live GPS</div>
        <div className="text-[9px] text-slate-500 mt-1">Your Bus. Your Stop. Your Bite.</div>
      </div>
    </div>
  );

  return (
    <div className="admin-shell min-h-screen flex">
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">{Sidebar}</aside>
      {drawer && <div className="fixed inset-0 z-50 lg:hidden flex">
        <div className="absolute inset-0 bg-slate-950/60" onClick={() => setDrawer(false)} />
        <aside className="relative w-[270px] max-w-[85vw] h-full shadow-2xl z-10">{Sidebar}</aside>
      </div>}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80 px-4 md:px-7 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setDrawer(true)} className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"><Menu className="w-5 h-5" /></button>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">QB Operations · Field Control</div>
              <div className="font-display text-sm font-bold text-ink-900 truncate">{TITLES[page]}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto">
              {(['All', ...BUS_CATEGORIES] as ('All' | BusCategory)[]).map((c) => (
                <button key={c} onClick={() => setCategory(c)} className={`px-2.5 py-1 rounded-md text-[10px] font-bold whitespace-nowrap transition ${category === c ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                  {c === 'All' ? 'All Services' : c.replace(' Bus', '')}
                </button>
              ))}
            </div>
            <button onClick={() => navigate('notifications')} className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100" title="Notifications">
              <Bell className="w-4 h-4" />
              {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-500" />}
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center text-[11px] font-bold">{operatorInitials}</div>
              <div className="leading-tight">
                <div className="text-xs font-bold text-ink-900">{operatorName}</div>
                <div className="text-[10px] text-slate-400">{currentStaff?.title || 'Operations Head'} · {operatorId}</div>
              </div>
            </div>
            <button onClick={logout} className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition" title="Switch demo role">
              <LogOut className="w-3.5 h-3.5" /><span className="hidden sm:inline">Switch Role</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-7 max-w-[1600px] w-full mx-auto">{render()}</main>
      </div>
    </div>
  );
};

export const OpsView: React.FC = () => {
  const { currentStaff } = useApp();
  return (
    <OpsDataProvider actor={{ id: currentStaff?.id || 'QB-OPS-00001', name: currentStaff?.name || 'Operations Head' }}>
      <OpsShell />
    </OpsDataProvider>
  );
};
