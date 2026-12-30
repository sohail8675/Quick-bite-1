import React from 'react';
import { X, CheckCircle2, AlertCircle, Info, ChevronRight } from 'lucide-react';

export const inputClass =
  'w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 transition';
export const selectClass =
  'h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 transition';
export const tableHeaderClass =
  'px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap';
export const tableCellClass = 'px-4 py-3 text-xs text-slate-700 whitespace-nowrap';

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
    <div>
      <h1 className="font-display text-xl md:text-2xl font-black text-ink-900 tracking-tight">{title}</h1>
      {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Card: React.FC<{
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClass?: string;
}> = ({ title, subtitle, actions, children, className = '', bodyClass = '' }) => (
  <section className={`admin-card ${className}`}>
    {(title || actions) && (
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-100">
        <div>
          {title && <h2 className="font-display text-sm font-bold text-ink-900">{title}</h2>}
          {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {actions}
      </div>
    )}
    <div className={`p-5 ${bodyClass}`}>{children}</div>
  </section>
);

type Tone = 'green' | 'orange' | 'red' | 'slate' | 'blue' | 'amber' | 'navy';
const toneStyles: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  orange: 'bg-orange-50 text-orange-700 border-orange-200',
  red: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
  blue: 'bg-sky-50 text-sky-700 border-sky-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  navy: 'bg-navy-900/5 text-navy-900 border-navy-900/15',
};

export const Badge: React.FC<{ tone?: Tone; children: React.ReactNode; dot?: boolean }> = ({
  tone = 'slate',
  children,
  dot,
}) => (
  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${toneStyles[tone]}`}>
    {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
    {children}
  </span>
);

export function statusTone(status: string): Tone {
  const s = status.toLowerCase();
  if (['active', 'delivered', 'verified', 'paid', 'open', 'approved', 'completed'].includes(s)) return 'green';
  if (['pending', 'preparing', 'busy', 'out for delivery', 'confirmed', 'placed'].includes(s)) return 'amber';
  if (['suspended', 'rejected', 'cancelled', 'missed', 'refunded', 'closed', 'disabled', 'inactive', 'maintenance'].includes(s)) return 'red';
  return 'blue';
}

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'orange' | 'navy' | 'green' | 'blue' | 'rose';
}> = ({ label, value, sub, icon: Icon, tone = 'orange' }) => {
  const tones = {
    orange: 'bg-brand-50 text-brand-600',
    navy: 'bg-navy-900/5 text-navy-900',
    green: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-sky-50 text-sky-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <div className="admin-card p-4 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-slate-500 truncate">{label}</div>
        <div className="font-display text-xl font-black text-ink-900 mt-1 tracking-tight">{value}</div>
        {sub && <div className="text-[10px] text-slate-400 mt-0.5 truncate">{sub}</div>}
      </div>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tones[tone]}`}>
        <Icon className="w-4 h-4" />
      </div>
    </div>
  );
};

export const AdminButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  className?: string;
  disabled?: boolean;
  title?: string;
}> = ({ children, onClick, type = 'button', variant = 'primary', size = 'md', className = '', disabled, title }) => {
  const variants = {
    primary: 'bg-brand-500 hover:bg-brand-600 text-white shadow-sm shadow-brand-500/25',
    outline: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-600',
    danger: 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200',
  };
  const sizes = { sm: 'h-8 px-3 text-[11px]', md: 'h-9 px-3.5 text-xs' };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-bold transition disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
};

export const Modal: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}> = ({ open, title, subtitle, onClose, children, footer, wide }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className={`bg-white w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col`}>
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="font-display text-base font-bold text-ink-900">{title}</h3>
            {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
        {footer && <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50/60 rounded-b-2xl">{footer}</div>}
      </div>
    </div>
  );
};

export const Field: React.FC<{ label: string; children: React.ReactNode; hint?: string }> = ({ label, children, hint }) => (
  <label className="block">
    <span className="block text-[11px] font-bold text-slate-700 mb-1.5">{label}</span>
    {children}
    {hint && <span className="block text-[10px] text-slate-400 mt-1">{hint}</span>}
  </label>
);

export const EmptyState: React.FC<{ title: string; description?: string }> = ({ title, description }) => (
  <div className="py-10 text-center">
    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2">
      <Info className="w-5 h-5" />
    </div>
    <div className="text-sm font-bold text-slate-700">{title}</div>
    {description && <p className="text-xs text-slate-400 mt-1">{description}</p>}
  </div>
);

export const Tabs: React.FC<{ tabs: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void }> = ({ tabs, active, onChange }) => (
  <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto no-scrollbar">
    {tabs.map((t) => (
      <button
        key={t.id}
        onClick={() => onChange(t.id)}
        className={`px-4 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition ${
          active === t.id ? 'border-brand-500 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800'
        }`}
      >
        {t.label}
        {t.count !== undefined && (
          <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] ${active === t.id ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-500'}`}>
            {t.count}
          </span>
        )}
      </button>
    ))}
  </div>
);

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const ToastStack: React.FC<{ items: ToastItem[] }> = ({ items }) => (
  <div className="fixed bottom-5 right-5 z-[90] space-y-2 max-w-sm">
    {items.map((t) => (
      <div
        key={t.id}
        className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl shadow-lg border text-xs font-semibold bg-white ${
          t.type === 'success' ? 'border-emerald-200 text-emerald-800' : t.type === 'error' ? 'border-rose-200 text-rose-800' : 'border-sky-200 text-sky-800'
        }`}
      >
        {t.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : t.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" /> : <Info className="w-4 h-4 text-sky-600 shrink-0" />}
        <span>{t.message}</span>
      </div>
    ))}
  </div>
);

export const TableScroll: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="overflow-x-auto">
    <table className="w-full border-collapse min-w-[720px]">{children}</table>
  </div>
);

export const DetailRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 py-2 border-b border-slate-100 last:border-0">
    <span className="text-[11px] font-medium text-slate-500">{label}</span>
    <span className="text-xs font-semibold text-slate-900 text-right">{value}</span>
  </div>
);

export const BreadcrumbArrow = ChevronRight;

// ---------------- SVG CHARTS (data-driven, no chart library) ----------------

export const BarChart: React.FC<{
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  formatValue?: (v: number) => string;
}> = ({ data, color = '#f97316', height = 180, formatValue = (v) => String(v) }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="w-full" style={{ height }}>
      <div className="h-full flex items-end gap-1.5" role="img" aria-label="Bar chart">
        {data.map((d, i) => (
          <div key={i} className="flex-1 h-full flex flex-col justify-end items-center gap-1 group">
            <span className="text-[9px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition">{formatValue(d.value)}</span>
            <div
              className="w-full rounded-t-md transition-all duration-300 group-hover:opacity-85"
              style={{ height: `${Math.max(3, (d.value / max) * 82)}%`, background: color }}
              title={`${d.label}: ${formatValue(d.value)}`}
            />
            <span className="text-[9px] font-medium text-slate-400 truncate max-w-full">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const HorizontalBars: React.FC<{
  data: { label: string; value: number; sub?: string }[];
  color?: string;
  formatValue?: (v: number) => string;
}> = ({ data, color = '#f97316', formatValue = (v) => String(v) }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-3">
      {data.map((d, i) => (
        <div key={i}>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-semibold text-slate-700 truncate">{d.label}{d.sub && <span className="text-slate-400 font-normal"> · {d.sub}</span>}</span>
            <span className="text-[11px] font-bold text-ink-900">{formatValue(d.value)}</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(2, (d.value / max) * 100)}%`, background: i % 2 === 0 ? color : '#fb923c' }} />
          </div>
        </div>
      ))}
    </div>
  );
};

export const DonutChart: React.FC<{
  data: { label: string; value: number }[];
  colors?: string[];
  size?: number;
}> = ({ data, colors = ['#f97316', '#0e2140', '#38bdf8', '#10b981', '#a855f7'], size = 160 }) => {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth="20" />
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const dashArray = `${len} ${c - len}`;
          const dashOffset = -offset;
          offset += len;
          return (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={colors[i % colors.length]}
              strokeWidth="20"
              strokeDasharray={dashArray}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
        })}
        <text x="50%" y="47%" textAnchor="middle" className="font-display font-black" fontSize="22" fill="#0f172a">
          {total.toLocaleString('en-IN')}
        </text>
        <text x="50%" y="60%" textAnchor="middle" fontSize="9" fontWeight="600" fill="#94a3b8">
          TOTAL ORDERS
        </text>
      </svg>
      <div className="space-y-2 flex-1 min-w-[140px]">
        {data.map((d, i) => (
          <div key={i} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex items-center gap-2 text-slate-600 truncate">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: colors[i % colors.length] }} />
              {d.label}
            </span>
            <span className="font-bold text-ink-900">{Math.round((d.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AreaChart: React.FC<{
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  formatValue?: (v: number) => string;
}> = ({ data, color = '#f97316', height = 170, formatValue = (v) => String(v) }) => {
  const w = 600;
  const h = height;
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = data.length > 1 ? (w - 20) / (data.length - 1) : w - 20;
  const pts = data.map((d, i) => ({ x: 10 + i * step, y: h - 24 - (d.value / max) * (h - 44), ...d }));
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const area = `${line} L ${pts[pts.length - 1]?.x ?? w - 10} ${h - 20} L ${pts[0]?.x ?? 10} ${h - 20} Z`;
  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth="1" />
        ))}
        <path d={area} fill={`url(#grad-${color.replace('#', '')})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#fff" stroke={color} strokeWidth="2">
            <title>{`${p.label}: ${formatValue(p.value)}`}</title>
          </circle>
        ))}
      </svg>
      <div className="flex justify-between text-[9px] font-medium text-slate-400 mt-1 px-1">
        {data.filter((_, i) => i % Math.max(1, Math.floor(data.length / 6)) === 0).map((d, i) => (
          <span key={i}>{d.label}</span>
        ))}
      </div>
    </div>
  );
};
