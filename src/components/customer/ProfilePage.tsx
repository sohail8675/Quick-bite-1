import React from 'react';
import {
  Building2,
  ChevronRight,
  Clock,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DemoNotice } from './customerUI';

interface ProfilePageProps {
  onSwitchCompany: () => void;
  onNavigateOrders: () => void;
  onNavigateTransport: () => void;
  onLogout: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  onSwitchCompany,
  onNavigateOrders,
  onNavigateTransport,
  onLogout,
}) => {
  const { currentCustomer, companies, orders, firebaseUid } = useApp();
  const company = companies.find((item) => item.id === currentCustomer?.companyId);
  const orderCount = orders.filter((order) => order.customerId === currentCustomer?.id || order.customerEmpId === currentCustomer?.id).length;
  const initials = currentCustomer?.name.split(' ').map((part) => part[0]).join('').slice(0, 2) || 'QB';

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[28px] bg-[#173c38] text-white shadow-[0_18px_50px_-24px_rgba(23,60,56,0.65)]">
        <div className="relative p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border-[28px] border-white/5" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-orange-400 font-display text-3xl font-black text-stone-950">{initials}</div>
            <div className="min-w-0"><span className="text-[11px] font-bold uppercase tracking-[0.14em] text-orange-200">Employee profile</span><h1 className="mt-2 font-display text-3xl font-black tracking-tight">{currentCustomer?.name || 'Quick Bite customer'}</h1><p className="mt-2 text-sm text-emerald-50/70">{currentCustomer?.department || 'Workplace team'}</p><div className="mt-3 inline-flex rounded-full bg-white/10 px-3 py-1.5 font-mono text-xs font-bold text-emerald-50">Employee ID: {currentCustomer?.id || 'DEMO-EMPLOYEE'}</div></div>
          </div>
        </div>
        <div className="grid gap-px border-t border-white/10 bg-white/10 sm:grid-cols-3">
          <div className="bg-[#173c38] p-5"><span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100/50">Orders</span><strong className="mt-2 block text-2xl font-black">{orderCount}</strong></div>
          <div className="bg-[#173c38] p-5"><span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100/50">Workplace</span><strong className="mt-2 block truncate text-sm">{company?.code || 'Demo'}</strong></div>
          <div className="bg-[#173c38] p-5"><span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100/50">Shift end</span><strong className="mt-2 block text-sm">{company?.shiftEndTime || 'Sample'}</strong></div>
        </div>
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2"><User className="h-5 w-5 text-orange-600" /><h2 className="text-lg font-extrabold tracking-tight text-stone-900">Your details</h2></div>
        <dl className="mt-5 divide-y divide-stone-100">
          <div className="flex items-start justify-between gap-4 py-3.5"><dt className="flex items-center gap-2 text-sm text-stone-500"><Building2 className="h-4 w-4" /> Company</dt><dd className="text-right text-sm font-bold text-stone-800">{company?.name || 'Not selected'}</dd></div>
          <div className="flex items-start justify-between gap-4 py-3.5"><dt className="flex items-center gap-2 text-sm text-stone-500"><MapPin className="h-4 w-4" /> Workplace address</dt><dd className="max-w-[60%] text-right text-sm font-medium leading-relaxed text-stone-700">{company?.address || 'Sample address'}</dd></div>
          <div className="flex items-start justify-between gap-4 py-3.5"><dt className="flex items-center gap-2 text-sm text-stone-500"><Phone className="h-4 w-4" /> Phone</dt><dd className="text-right text-sm font-medium text-stone-700">{currentCustomer?.phone || 'Not provided'}</dd></div>
          <div className="flex items-start justify-between gap-4 py-3.5"><dt className="flex items-center gap-2 text-sm text-stone-500"><ShieldCheck className="h-4 w-4" /> Firebase Auth UID</dt><dd className="max-w-[60%] break-all text-right font-mono text-xs font-bold text-stone-800">{currentCustomer?.firebaseUid || firebaseUid || 'Not connected · demo login'}</dd></div>
          <div className="flex items-start justify-between gap-4 py-3.5"><dt className="flex items-center gap-2 text-sm text-stone-500"><Clock className="h-4 w-4" /> Lunch window</dt><dd className="text-right text-sm font-medium text-stone-700">{company?.lunchBreakStart || 'Sample'} – {company?.lunchBreakEnd || 'Sample'}</dd></div>
        </dl>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={onSwitchCompany} className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-5 text-left transition hover:border-orange-300 hover:shadow-sm"><span className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Building2 className="h-5 w-5" /></span><span><strong className="block text-sm text-stone-900">Switch workplace</strong><span className="mt-1 block text-xs text-stone-400">Explore another demo company</span></span></span><ChevronRight className="h-4 w-4 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-orange-600" /></button>
        <button type="button" onClick={onNavigateOrders} className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-5 text-left transition hover:border-orange-300 hover:shadow-sm"><span className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><ShoppingBag className="h-5 w-5" /></span><span><strong className="block text-sm text-stone-900">My orders</strong><span className="mt-1 block text-xs text-stone-400">{orderCount} sample orders</span></span></span><ChevronRight className="h-4 w-4 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-orange-600" /></button>
      </section>
      <button type="button" onClick={onNavigateTransport} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-white/60 px-5 py-4 text-sm font-bold text-stone-600 transition hover:border-orange-300 hover:text-orange-700">Explore transport stops and handover points <ChevronRight className="h-4 w-4" /></button>

      <DemoNotice><strong>Browser demo profile:</strong> this screen uses locally stored sample data. It does not provide secure authentication, OTP verification, or password management.</DemoNotice>
      <button type="button" onClick={onLogout} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 text-sm font-bold text-rose-700 transition hover:bg-rose-100"><LogOut className="h-4 w-4" /> Sign out of demo account</button>
    </div>
  );
};
