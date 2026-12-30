import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AdminDataProvider, useAdminData } from './AdminDataContext';
import type { AdminPage } from './adminTypes';
import {
  LayoutDashboard, BarChart3, Users, Store, ShieldCheck, Bus, Building2,
  ShoppingBag, Wallet, FileText, Settings, ScrollText, Bell, Menu, X,
  LogOut, ChevronDown,
} from 'lucide-react';
import { DashboardPage } from './pages/DashboardPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CustomersPage } from './pages/CustomersPage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { TeamPage } from './pages/TeamPage';
import { FleetPage } from './pages/FleetPage';
import { InstitutionsPage } from './pages/InstitutionsPage';
import { OrdersPage } from './pages/OrdersPage';
import { FinancePage } from './pages/FinancePage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ActivityLogsPage } from './pages/ActivityLogsPage';

const NAV_GROUPS: { group: string; items: { id: AdminPage; label: string; icon: React.ComponentType<{ className?: string }> }[] }[] = [
  { group: 'OVERVIEW', items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { id: 'analytics', label: 'Analytics', icon: BarChart3 }] },
  { group: 'ACCOUNTS', items: [{ id: 'customers', label: 'Customers', icon: Users }, { id: 'restaurants', label: 'Restaurants', icon: Store }, { id: 'team', label: 'QB Team & Admins', icon: ShieldCheck }] },
  { group: 'OPERATIONS', items: [{ id: 'fleet', label: 'Fleet', icon: Bus }, { id: 'institutions', label: 'Colleges & Companies', icon: Building2 }, { id: 'orders', label: 'Orders', icon: ShoppingBag }] },
  { group: 'BUSINESS', items: [{ id: 'finance', label: 'Finance', icon: Wallet }, { id: 'reports', label: 'Reports', icon: FileText }, { id: 'settings', label: 'Settings', icon: Settings }, { id: 'activity', label: 'Activity Logs', icon: ScrollText }] },
];

const PAGE_TITLES: Record<AdminPage, string> = {
  dashboard: 'Dashboard',
  analytics: 'Analytics',
  customers: 'Customers',
  restaurants: 'Restaurants',
  team: 'QB Team & Admins',
  fleet: 'Fleet',
  institutions: 'Colleges & Companies',
  orders: 'Orders',
  finance: 'Finance',
  reports: 'Reports',
  settings: 'Settings',
  activity: 'Activity Logs',
};

const AdminShell: React.FC = () => {
  const { logout } = useApp();
  const { metrics } = useAdminData();
  const [page, setPage] = useState<AdminPage>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navigate = (target: string) => {
    setPage(target as AdminPage);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <DashboardPage onNavigate={navigate} />;
      case 'analytics': return <AnalyticsPage />;
      case 'customers': return <CustomersPage />;
      case 'restaurants': return <RestaurantsPage />;
      case 'team': return <TeamPage />;
      case 'fleet': return <FleetPage />;
      case 'institutions': return <InstitutionsPage />;
      case 'orders': return <OrdersPage />;
      case 'finance': return <FinancePage />;
      case 'reports': return <ReportsPage />;
      case 'settings': return <SettingsPage />;
      case 'activity': return <ActivityLogsPage />;
    }
  };

  const Sidebar = (
    <div className="flex flex-col h-full bg-navy-900 text-slate-300">
      {/* Brand */}
      <div className="px-5 py-5 flex items-center gap-3 border-b border-white/10">
        <div className="w-10 h-10 rounded-xl bg-brand-500 text-navy-950 flex items-center justify-center font-display font-black text-sm shadow-lg shadow-brand-500/30">
          QB
        </div>
        <div>
          <div className="font-display font-black text-white text-base leading-none tracking-tight">Quick Bite</div>
          <div className="text-[10px] text-brand-400 font-semibold mt-1 tracking-wide">SUPER ADMIN PANEL</div>
        </div>
        <button onClick={() => setDrawerOpen(false)} className="ml-auto lg:hidden p-1 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((g) => (
          <div key={g.group}>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{g.group}</div>
            <div className="space-y-0.5">
              {g.items.map(({ id, label, icon: Icon }) => {
                const active = page === id;
                return (
                  <button
                    key={id}
                    onClick={() => navigate(id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition text-left relative ${
                      active ? 'bg-brand-500/15 text-brand-400' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-brand-500 rounded-r" />}
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                    {id === 'restaurants' && metrics.pendingApprovals > 0 && (
                      <span className="ml-auto px-1.5 py-0.5 rounded-full bg-brand-500 text-navy-950 text-[9px] font-black">{metrics.pendingApprovals}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="text-[10px] text-slate-400 leading-relaxed">Your Bus. Your Stop. Your Bite.</div>
        <div className="text-[9px] text-slate-500 mt-1">Demo version · Sample platform data</div>
      </div>
    </div>
  );

  return (
    <div className="admin-shell min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">{Sidebar}</aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-[270px] max-w-[85vw] h-full shadow-2xl z-10">{Sidebar}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/80 px-4 md:px-7 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setDrawerOpen(true)} className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"><Menu className="w-5 h-5" /></button>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Quick Bite Control Center</div>
              <div className="font-display text-sm font-bold text-ink-900 truncate">{PAGE_TITLES[page]}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500" /> Demo
            </span>
            <button onClick={() => navigate('restaurants')} className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100" title="Pending approvals">
              <Bell className="w-4 h-4" />
              {metrics.pendingApprovals > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-500" />}
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center text-[11px] font-bold">SK</div>
              <div className="leading-tight">
                <div className="text-xs font-bold text-ink-900">Sohail Khan</div>
                <div className="text-[10px] text-slate-400">Super Admin · QB-ADMIN-0001</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <button onClick={logout} className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition" title="Switch demo role">
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Switch Role</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-7 max-w-[1600px] w-full mx-auto">{renderPage()}</main>
      </div>
    </div>
  );
};

export const AdminView: React.FC = () => (
  <AdminDataProvider>
    <AdminShell />
  </AdminDataProvider>
);
