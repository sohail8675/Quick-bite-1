import React from 'react';
import { useApp } from '../../context/AppContext';
import { Smartphone, Monitor, LogOut, ShieldCheck, Store, User, Lock, ClipboardList } from 'lucide-react';

interface MobileShellProps {
  children: React.ReactNode;
}

export const MobileShell: React.FC<MobileShellProps> = ({ children }) => {
  const {
    currentUserRole,
    currentCustomer,
    currentRestaurant,
    restaurants,
    isAdmin,
    logout,
    isPhoneFramePreview,
    setIsPhoneFramePreview,
    loginCustomer,
    loginRestaurant,
  } = useApp();

  return (
    <div className="min-h-screen bg-stone-900 text-stone-900 flex flex-col items-center justify-start p-0 md:py-6 md:px-4">
      {/* Top Device & Fast Role Switch Bar (Desktop only, subtle & unobtrusive) */}
      <div className="hidden md:flex items-center justify-between w-full max-w-5xl mb-4 px-4 py-2 bg-stone-800/80 backdrop-blur rounded-2xl border border-stone-700/60 text-stone-300 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-white tracking-wide flex items-center gap-1.5 font-display text-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
            Quick Bite
          </span>
          <span className="text-stone-500">·</span>
          <span className="text-stone-400">Workplace & Bus Route Food Delivery</span>
        </div>

        {/* Quick Testing Role Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-stone-400 text-[11px] mr-1">Active Role:</span>
          {currentUserRole ? (
            <div className="flex items-center gap-1.5 bg-stone-900/90 px-2.5 py-1 rounded-lg border border-stone-700 text-stone-200">
              {currentUserRole === 'customer' && (
                <>
                  <User className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-medium text-amber-300">
                    {currentCustomer?.name} ({currentCustomer?.id})
                  </span>
                </>
              )}
              {currentUserRole === 'restaurant' && (
                <>
                  <Store className="w-3.5 h-3.5 text-orange-400" />
                  <span className="font-medium text-orange-300">
                    {currentRestaurant?.name} ({currentRestaurant?.id})
                  </span>
                </>
              )}
              {currentUserRole === 'admin' && (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-medium text-emerald-300">Super Admin · QB-ADMIN-0001</span>
                </>
              )}
              {currentUserRole === 'ops' && (
                <>
                  <ClipboardList className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-medium text-amber-300">Operations Head · QB-OPS-00001</span>
                </>
              )}
              <button
                onClick={logout}
                className="ml-2 text-stone-400 hover:text-rose-400 transition-colors p-0.5"
                title="Log out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <span className="text-stone-500 italic">Not logged in</span>
          )}

          <div className="h-4 w-px bg-stone-700 mx-1"></div>

          {/* Quick Direct Role Jumper */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => loginCustomer('EMP-4102')}
              className={`px-2 py-1 rounded text-[11px] transition-colors ${
                currentUserRole === 'customer'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-stone-400 hover:text-stone-200 hover:bg-stone-700/50'
              }`}
            >
              Demo Customer
            </button>
            <button
              onClick={() => {
                const target =
                  currentRestaurant ||
                  restaurants[0];
                if (target) {
                  loginRestaurant(target.id, target.password);
                }
              }}
              className={`px-2 py-1 rounded text-[11px] transition-colors ${
                currentUserRole === 'restaurant'
                  ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                  : 'text-stone-400 hover:text-stone-200 hover:bg-stone-700/50'
              }`}
            >
              Demo Restaurant
            </button>
            <button
              onClick={logout}
              className={`px-2 py-1 rounded text-[11px] transition-colors flex items-center gap-1 ${
                currentUserRole === 'admin' || currentUserRole === 'ops'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-stone-400 hover:text-stone-200 hover:bg-stone-700/50'
              }`}
              title="Sign in with Staff ID and password"
            >
              <Lock className="w-3 h-3" />
              Staff Sign In
            </button>
          </div>

          <div className="h-4 w-px bg-stone-700 mx-1"></div>

          {/* Viewport frame toggle */}
          <button
            onClick={() => setIsPhoneFramePreview(!isPhoneFramePreview)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-700/60 hover:bg-stone-700 text-stone-200 transition-colors text-[11px]"
            title="Toggle between phone shell and wide responsive view"
          >
            {isPhoneFramePreview ? (
              <>
                <Monitor className="w-3.5 h-3.5 text-stone-300" />
                <span>Full Width</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                <span>Mobile Shell</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Container: either simulated iPhone/Android mobile shell or responsive mobile canvas */}
      <div
        className={`w-full transition-all duration-300 ${
          isPhoneFramePreview
            ? 'max-w-[420px] md:rounded-[40px] md:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] md:border-[8px] md:border-stone-800'
            : 'max-w-md md:max-w-2xl md:rounded-3xl md:border border-stone-800'
        } bg-stone-50 min-h-screen md:min-h-[844px] md:max-h-[92vh] flex flex-col overflow-hidden relative`}
      >
        {/* Mobile Phone Top Notch / Speaker (Simulated on frame mode) */}
        {isPhoneFramePreview && (
          <div className="hidden md:flex justify-center items-center h-5 w-full bg-stone-900 select-none">
            <div className="w-24 h-3.5 bg-black rounded-b-xl flex items-center justify-center">
              <div className="w-8 h-1 bg-stone-700 rounded-full"></div>
            </div>
          </div>
        )}

        {/* Scrollable screen content area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col relative bg-stone-50">
          {children}
        </div>
      </div>
    </div>
  );
};
