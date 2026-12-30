import React, { useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import type { OpsOrder, JourneyStatus, Priority } from './opsTypes';

export const inputClass =
  'w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15';
export const selectClass =
  'h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15';
export const thClass = 'px-3.5 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap';
export const tdClass = 'px-3.5 py-2.5 text-[11px] text-slate-700 whitespace-nowrap';

export const PageHeader: React.FC<{ title: string; subtitle?: string; actions?: React.ReactNode }> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
    <div>
      <h1 className="font-display text-xl md:text-2xl font-black text-ink-900 tracking-tight">{title}</h1>
      {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Card: React.FC<{ title?: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string }> =
  ({ title, subtitle, actions, children, className = '', bodyClass = '' }) => (
    <section className={`admin-card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-100">
          <div>
            {title && <h2 className="font-display text-sm font-bold text-ink-900">{title}</h2>}
            {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={`p-4 ${bodyClass}`}>{children}</div>
    </section>
  );

type Tone = 'green' | 'orange' | 'red' | 'slate' | 'blue' | 'amber' | 'navy' | 'violet';
const tones: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  orange: 'bg-orange-50 text-orange-700 border-orange-200',
  red: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  navy: 'bg-navy-900/5 text-navy-900 border-navy-900/15',
  violet: 'bg-violet-50 text-violet-700 border-violet-200',
};

export const Badge: React.FC<{ tone?: Tone; children: React.ReactNode; dot?: boolean }> = ({ tone = 'slate', children, dot }) => (
  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${tones[tone]}`}>
    {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}{children}
  </span>
);

export function orderTone(s: string): Tone {
  if (s === 'DELIVERED') return 'green';
  if (s === 'MISSED' || s === 'REJECTED' || s === 'CANCELLED') return 'red';
  if (s === 'PLACED' || s === 'ACCEPTED') return 'blue';
  if (s === 'PREPARING') return 'orange';
  if (s === 'READY') return 'amber';
  if (s === 'QB_ASSIGNED' || s === 'COLLECTED') return 'violet';
  if (s === 'BUS_APPROACHING' || s === 'OUT_FOR_DELIVERY') return 'navy';
  return 'slate';
}
export function journeyTone(s: JourneyStatus): Tone {
  if (s === 'Completed') return 'green';
  if (s === 'Cancelled') return 'red';
  if (s === 'Delayed') return 'red';
  if (s === 'Approaching Stop' || s === 'Arrived') return 'orange';
  if (s === 'Started') return 'blue';
  return 'slate';
}
export function priorityTone(p: Priority): Tone {
  return p === 'Critical' ? 'red' : p === 'High' ? 'amber' : 'slate';
}

export const StatCard: React.FC<{
  label: string; value: string | number; sub?: string;
  icon: React.ComponentType<{ className?: string }>; tone?: 'orange' | 'navy' | 'green' | 'blue' | 'rose' | 'violet'; urgent?: boolean;
}> = ({ label, value, sub, icon: Icon, tone = 'orange', urgent }) => {
  const colors = {
    orange: 'bg-brand-50 text-brand-600', navy: 'bg-navy-900/5 text-navy-900', green: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-sky-50 text-sky-600', rose: 'bg-rose-50 text-rose-600', violet: 'bg-violet-50 text-violet-600',
  };
  return (
    <div className={`admin-card p-3.5 flex items-start justify-between gap-2 transition hover:shadow-md ${urgent ? '!border-rose-300 ring-1 ring-rose-100' : ''}`}>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold text-slate-500 truncate">{label}</div>
        <div className="font-display text-xl font-black text-ink-900 mt-1 tracking-tight">{value}</div>
        {sub && <div className="text-[10px] text-slate-400 mt-0.5 truncate">{sub}</div>}
      </div>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${colors[tone]}`}><Icon className="w-4 h-4" /></div>
    </div>
  );
};

export const Button: React.FC<{
  children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'dark';
  size?: 'sm' | 'md'; disabled?: boolean; title?: string;
}> = ({ children, onClick, variant = 'primary', size = 'md', disabled, title }) => {
  const v = {
    primary: 'bg-brand-500 hover:bg-brand-600 text-white shadow-sm shadow-brand-500/25',
    outline: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-600',
    danger: 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200',
    dark: 'bg-navy-900 hover:bg-navy-800 text-white',
  };
  const s = { sm: 'h-7 px-2.5 text-[10px]', md: 'h-9 px-3.5 text-xs' };
  return <button type="button" onClick={onClick} disabled={disabled} title={title}
    className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-bold transition disabled:opacity-50 ${v[variant]} ${s[size]}`}>{children}</button>;
};

export const Modal: React.FC<{
  open: boolean; title: string; subtitle?: string; onClose: () => void; children: React.ReactNode;
  footer?: React.ReactNode; wide?: boolean; printable?: boolean;
}> = ({ open, title, subtitle, onClose, children, footer, wide, printable = false }) => {
  useEffect(() => {
    if (!open || !printable) return;
    document.body.classList.add('print-modal-open');
    return () => document.body.classList.remove('print-modal-open');
  }, [open, printable]);

  if (!open) return null;
  return (
    <div className={`fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4 ${printable ? 'print-backdrop' : ''}`}>
      <div className={`bg-white w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col ${printable ? 'print-modal' : ''}`}>
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div><h3 className="font-display text-base font-bold text-ink-900">{title}</h3>{subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}</div>
          <button onClick={onClose} className="no-print p-1.5 rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close dialog"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 overflow-y-auto flex-1 print-modal-body">{children}</div>
        {footer && <div className="no-print px-5 py-3 border-t border-slate-100 flex flex-wrap justify-end gap-2 bg-slate-50/70 rounded-b-2xl">{footer}</div>}
      </div>
    </div>
  );
};

export const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block"><span className="block text-[11px] font-bold text-slate-700 mb-1">{label}</span>{children}</label>
);

export const DetailRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 py-1.5 border-b border-slate-100 last:border-0">
    <span className="text-[11px] text-slate-500">{label}</span>
    <span className="text-[11px] font-semibold text-slate-900 text-right">{value}</span>
  </div>
);

export const Tabs: React.FC<{ tabs: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void }> = ({ tabs, active, onChange }) => (
  <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
    {tabs.map((t) => (
      <button key={t.id} onClick={() => onChange(t.id)} className={`px-3.5 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition ${active === t.id ? 'border-brand-500 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
        {t.label}{t.count !== undefined && <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] ${active === t.id ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-500'}`}>{t.count}</span>}
      </button>
    ))}
  </div>
);

export const TableScroll: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="overflow-x-auto"><table className="w-full border-collapse min-w-[760px]">{children}</table></div>
);

export const EmptyState: React.FC<{ title: string; description?: string }> = ({ title, description }) => (
  <div className="py-10 text-center"><Info className="w-7 h-7 text-slate-300 mx-auto mb-2" /><div className="text-xs font-bold text-slate-700">{title}</div>{description && <p className="text-[11px] text-slate-400 mt-1">{description}</p>}</div>
);

export interface ToastItem { id: number; message: string; type: 'success' | 'error' | 'info' }
export const ToastStack: React.FC<{ items: ToastItem[] }> = ({ items }) => (
  <div className="toast-stack fixed bottom-5 right-5 z-[90] space-y-2 max-w-sm">
    {items.map((t) => (
      <div key={t.id} className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl shadow-lg border text-xs font-semibold bg-white ${t.type === 'success' ? 'border-emerald-200 text-emerald-800' : t.type === 'error' ? 'border-rose-200 text-rose-800' : 'border-sky-200 text-sky-800'}`}>
        {t.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : t.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <Info className="w-4 h-4 text-sky-600" />}{t.message}
      </div>
    ))}
  </div>
);

/** Deterministic decorative QR-like square clearly labelled as a demo code. */
export const DemoQr: React.FC<{ seed: string; size?: number }> = ({ seed, size = 56 }) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (Math.imul(h, 31) + seed.charCodeAt(i)) >>> 0;
  const cells = 9;
  const grid: boolean[][] = Array.from({ length: cells }, (_, y) => Array.from({ length: cells }, (_, x) => {
    if ((x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5)) {
      return x === 0 || x === 2 || y === 0 || y === 2 || (x === 1 && y === 1);
    }
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return (h >>> 24) % 2 === 0;
  }));
  const unit = size / cells;
  return (
    <div className="inline-flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="bg-white p-0.5 rounded border border-slate-200">
        {grid.map((row, y) => row.map((on, x) => on ? <rect key={`${x}-${y}`} x={x * unit} y={y * unit} width={unit} height={unit} fill="#0e2140" /> : null))}
      </svg>
      <span className="text-[8px] font-bold uppercase tracking-wide text-slate-400 mt-0.5">Demo code</span>
    </div>
  );
};

/** A touch-friendly alternative to wide operational tables on small screens. */
export const MobileOrderCard: React.FC<{ order: OpsOrder; actions?: React.ReactNode }> = ({ order, actions }) => (
  <article className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="font-mono text-[10px] font-bold text-slate-800">{order.id}</div>
        <div className="text-sm font-bold text-ink-900 mt-1">{order.customerName}</div>
        <div className="text-[10px] text-slate-400">{order.customerId}</div>
      </div>
      <Badge tone={orderTone(order.status)} dot>{order.status.replace(/_/g, ' ')}</Badge>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
      <div><span className="text-slate-400">Restaurant</span><div className="font-semibold text-slate-800 truncate">{order.restaurantName}</div></div>
      <div><span className="text-slate-400">Amount</span><div className="font-bold text-slate-900">₹{order.amount.toLocaleString('en-IN')}</div></div>
      <div><span className="text-slate-400">Bus</span><div className="font-semibold text-slate-800 truncate">{order.busName}</div></div>
      <div><span className="text-slate-400">Stop ETA</span><div className={`font-bold ${order.etaMinutes <= 6 && order.status !== 'DELIVERED' ? 'text-rose-600' : 'text-slate-800'}`}>{order.eta} · {order.etaMinutes} min</div></div>
    </div>
    <div className="mt-2 text-[11px] text-slate-600"><span className="font-semibold">{order.stopName}</span> · {order.items.map((item) => `${item.qty}× ${item.name}`).join(', ')}</div>
    <div className="mt-1 text-[10px] text-slate-400">Staff: {order.assignedStaffId || 'Unassigned'} · {order.paymentMethod} / {order.paymentStatus}</div>
    {actions && <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">{actions}</div>}
  </article>
);

export const MiniBars: React.FC<{ data: { label: string; value: number }[]; color?: string; height?: number }> = ({ data, color = '#f97316', height = 150 }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-1.5" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex-1 h-full flex flex-col justify-end items-center gap-1 group">
          <span className="text-[9px] font-bold text-slate-500 opacity-0 group-hover:opacity-100">{d.value}</span>
          <div className="w-full rounded-t-md" style={{ height: `${Math.max(3, (d.value / max) * 80)}%`, background: color }} title={`${d.label}: ${d.value}`} />
          <span className="text-[9px] text-slate-400 truncate max-w-full">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

export const StatusDonut: React.FC<{ data: { label: string; value: number }[] }> = ({ data }) => {
  const colors = ['#0e2140', '#f97316', '#10b981', '#38bdf8', '#a855f7', '#f59e0b', '#ef4444'];
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const size = 146, r = size / 2 - 14, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth="18" />
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const dashOffset = -off; off += len;
          return <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors[i % colors.length]} strokeWidth="18" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={dashOffset} transform={`rotate(-90 ${size / 2} ${size / 2})`} />;
        })}
        <text x="50%" y="48%" textAnchor="middle" fontSize="20" fontWeight="900" fill="#0f172a">{total}</text>
        <text x="50%" y="61%" textAnchor="middle" fontSize="8" fontWeight="700" fill="#94a3b8">TOTAL ORDERS</text>
      </svg>
      <div className="space-y-1.5 flex-1 min-w-[140px]">
        {data.map((d, i) => (
          <div key={i} className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-600 truncate"><span className="w-2 h-2 rounded-sm shrink-0" style={{ background: colors[i % colors.length] }} />{d.label}</span>
            <span className="font-bold text-ink-900">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
