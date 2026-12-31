import React from 'react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../utils/assets';
import {
  ArrowRight,
  Bus,
  ClipboardList,
  MapPin,
  ShieldCheck,
  Store,
  Utensils,
} from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { restaurants, loginCustomer, loginRestaurant, loginStaff } = useApp();

  const kitchen = restaurants[0];
  const enterKitchen = () => {
    if (kitchen) loginRestaurant(kitchen.id, kitchen.password);
  };

  const roles = [
    {
      key: 'employee',
      title: 'Employee',
      subtitle: 'Order meals on your commute',
      demoId: 'EMP-4102',
      icon: Utensils,
      accent: 'bg-amber-100 text-amber-700',
      onClick: () => loginCustomer('EMP-4102'),
    },
    {
      key: 'kitchen',
      title: 'Kitchen Partner',
      subtitle: 'Prepare & hand over orders',
      demoId: kitchen?.id || 'REST-CHPLAY-01',
      icon: Store,
      accent: 'bg-orange-100 text-orange-700',
      onClick: enterKitchen,
    },
    {
      key: 'ops',
      title: 'Operations Head',
      subtitle: 'Stop-wise fulfilment & dispatch',
      demoId: 'QB-OPS-00001',
      icon: ClipboardList,
      accent: 'bg-stone-800 text-amber-300',
      onClick: () => loginStaff('QB-OPS-00001'),
    },
    {
      key: 'admin',
      title: 'Super Admin',
      subtitle: 'Platform, fleet & business control',
      demoId: 'QB-ADMIN-0001',
      icon: ShieldCheck,
      accent: 'bg-emerald-100 text-emerald-700',
      onClick: () => loginStaff('QB-ADMIN-0001'),
    },
  ];

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col bg-stone-50">
      {/* Brand Hero */}
      <div className="relative h-60 shrink-0 overflow-hidden bg-stone-900">
        <img
          src={ASSETS.busDelivery}
          alt="Quick Bite bus delivery"
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900 via-stone-900/45 to-stone-900/20" />

        <div className="absolute inset-x-0 bottom-0 px-5 pb-6">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-900 flex items-center justify-center font-display font-black text-sm shadow-lg">
              QB
            </div>
            <div>
              <div className="font-display font-black text-white text-base leading-none tracking-tight">
                Quick Bite
              </div>
              <div className="text-[10px] text-amber-300 font-bold uppercase tracking-[0.16em] mt-1">
                Concept Demo
              </div>
            </div>
          </div>

          <h1 className="font-display font-black text-white text-[26px] leading-[1.08] tracking-tight">
            Your Bus.
            <br />
            Your Stop.
            <span className="text-amber-400"> Your Bite.</span>
          </h1>
          <p className="text-[11px] text-stone-300 mt-2 leading-relaxed max-w-[300px]">
            Fresh meals ordered on your commute, handed over at Stop 1 as your bus pulls up.
          </p>
        </div>
      </div>

      {/* Value Proposition */}
      <div className="px-4 -mt-4 relative z-10">
        <div className="qb-card grid grid-cols-3 divide-x divide-stone-200 py-3">
          {[
            { icon: Bus, title: 'Bus Delivery', desc: 'On your route' },
            { icon: MapPin, title: 'Stop 1', desc: 'Instant handover' },
            { icon: Utensils, title: 'Local Kitchens', desc: 'Fresh & hot' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex flex-col items-center text-center px-1">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-[10px] font-extrabold text-stone-900 mt-1.5">{title}</div>
              <div className="text-[9px] text-stone-500">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Role Selection */}
      <div className="px-4 pt-5 pb-6 flex-1">
        <div className="flex items-center justify-between mb-2.5">
          <div>
            <h2 className="font-display font-black text-stone-900 text-sm tracking-tight">
              Explore the Demo
            </h2>
            <p className="text-[10px] text-stone-500 mt-0.5">
              Choose a perspective to experience Quick Bite
            </p>
          </div>
          <span className="qb-pill px-2 py-1 bg-stone-900 text-amber-300">
            4 Roles
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {roles.map(({ key, title, subtitle, demoId, icon: Icon, accent, onClick }) => (
            <button
              key={key}
              onClick={onClick}
              className="qb-card w-full p-3 flex items-center gap-3 text-left hover:border-amber-300 hover:shadow-md transition-all active:scale-[0.99] group"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accent}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-stone-900 text-xs">{title}</div>
                <div className="text-[10px] text-stone-500 mt-0.5 truncate">{subtitle}</div>
                <div className="mt-1.5 inline-flex max-w-full items-center rounded-md bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-stone-600">
                  <span className="mr-1 text-stone-400">Demo ID:</span>
                  <span className="truncate">{demoId}</span>
                </div>
              </div>
              <div className="w-7 h-7 rounded-lg bg-stone-100 group-hover:bg-amber-500 group-hover:text-stone-900 text-stone-500 flex items-center justify-center transition-colors">
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          ))}
        </div>

        <div className="mt-5 text-center">
          <p className="text-[10px] text-stone-400 leading-relaxed">
            Interactive presentation prototype · Sample data stored locally in this browser
          </p>
        </div>
      </div>
    </div>
  );
};
