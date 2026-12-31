import React from 'react';
import { useApp } from '../../context/AppContext';
import { LogOut, Sparkles } from 'lucide-react';

interface MobileShellProps {
  children: React.ReactNode;
}

export const MobileShell: React.FC<MobileShellProps> = ({ children }) => {
  const { currentUserRole, logout } = useApp();

  // Login and the customer experience are responsive workspaces, not phone mockups.
  // Restaurant and other compact role presentations retain the original shell.
  if (!currentUserRole || currentUserRole === 'customer') {
    return <div className="min-h-screen bg-[#f7f6f2]">{children}</div>;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start py-0 md:py-6 md:px-4">
      {/* Presentation bar (desktop) */}
      <div className="hidden md:flex items-center justify-between w-full max-w-[420px] mb-3 px-1">
        <div className="flex items-center gap-2 text-white">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-900 flex items-center justify-center font-display font-black text-xs shadow-lg">
            QB
          </div>
          <div>
            <div className="font-display font-black text-sm leading-none tracking-tight">Quick Bite</div>
            <div className="text-[10px] text-stone-400 mt-0.5 tracking-wide">
              Your Bus. Your Stop. Your Bite.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="qb-pill px-2.5 py-1 bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <Sparkles className="w-3 h-3" />
            Demo
          </span>
          {currentUserRole && (
            <button
              onClick={logout}
              className="h-8 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-stone-200 flex items-center gap-1.5 text-[11px] font-semibold border border-white/10 transition-colors"
              title="Switch demo role"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch Role
            </button>
          )}
        </div>
      </div>

      {/* Mobile-first presentation canvas */}
      <div className="w-full max-w-[420px] bg-stone-50 min-h-screen md:min-h-[780px] md:max-h-[90vh] flex flex-col overflow-hidden relative md:rounded-[34px] md:border md:border-white/15 md:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.65)]">
        <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col relative bg-stone-50">
          {children}
        </div>
      </div>
    </div>
  );
};
