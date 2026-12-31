import React, { useEffect } from 'react';
import {
  AlertCircle,
  Bus,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Info,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import type { BusServiceType, OrderStatus } from '../../types';
import { BUS_SERVICE_META } from '../../data/services';

export const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');

export const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;

export const ServiceIcon: React.FC<{ service: BusServiceType; className?: string }> = ({
  service,
  className = 'h-5 w-5',
}) => {
  if (service === 'COLLEGE') return <GraduationCap className={className} />;
  if (service === 'COMPANY') return <Building2 className={className} />;
  return <Bus className={className} />;
};

export const ServiceBadge: React.FC<{ service: BusServiceType; subtle?: boolean }> = ({
  service,
  subtle = false,
}) => (
  <span
    className={cx(
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold',
      subtle ? 'bg-white/10 text-white' : 'bg-orange-50 text-orange-800 ring-1 ring-orange-100',
    )}
  >
    <ServiceIcon service={service} className="h-3.5 w-3.5" />
    {BUS_SERVICE_META[service]?.name || 'Local Bus'}
  </span>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'orange' | 'green' | 'red' | 'blue';
  className?: string;
}> = ({ children, tone = 'neutral', className }) => (
  <span
    className={cx(
      'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold',
      tone === 'orange' && 'bg-orange-50 text-orange-800 ring-1 ring-orange-100',
      tone === 'green' && 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
      tone === 'red' && 'bg-rose-50 text-rose-700 ring-1 ring-rose-100',
      tone === 'blue' && 'bg-sky-50 text-sky-700 ring-1 ring-sky-100',
      tone === 'neutral' && 'bg-stone-100 text-stone-600 ring-1 ring-stone-200/70',
      className,
    )}
  >
    {children}
  </span>
);

export const Modal: React.FC<{
  children: React.ReactNode;
  onClose: () => void;
  label: string;
  className?: string;
}> = ({ children, onClose, label, className }) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cx(
          'max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/60 bg-white shadow-2xl',
          className,
        )}
      >
        {children}
      </section>
    </div>
  );
};

export const Drawer: React.FC<{
  children: React.ReactNode;
  onClose: () => void;
  label: string;
}> = ({ children, onClose, label }) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/40 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-[#fbfaf7] shadow-2xl"
      >
        {children}
      </aside>
    </div>
  );
};

export const CloseButton: React.FC<{ onClick: () => void; label?: string }> = ({
  onClick,
  label = 'Close',
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
  >
    <X className="h-4 w-4" />
  </button>
);

export const QuantityControl: React.FC<{
  quantity: number;
  onChange: (delta: number) => void;
  compact?: boolean;
}> = ({ quantity, onChange, compact = false }) => (
  <div
    className={cx(
      'inline-flex items-center rounded-xl bg-orange-500 text-white shadow-sm',
      compact ? 'h-8 gap-1 px-1' : 'h-10 gap-2 px-1.5',
    )}
  >
    <button
      type="button"
      aria-label="Decrease quantity"
      onClick={() => onChange(-1)}
      className="inline-flex h-6 w-6 items-center justify-center rounded-lg transition hover:bg-orange-600"
    >
      <Minus className="h-3.5 w-3.5" />
    </button>
    <span className="min-w-4 text-center text-xs font-extrabold tabular-nums">{quantity}</span>
    <button
      type="button"
      aria-label="Increase quantity"
      onClick={() => onChange(1)}
      className="inline-flex h-6 w-6 items-center justify-center rounded-lg transition hover:bg-orange-600"
    >
      <Plus className="h-3.5 w-3.5" />
    </button>
  </div>
);

export const AddButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}> = ({ onClick, disabled = false, label = 'Add' }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-stone-900 px-4 text-xs font-bold text-white transition hover:bg-stone-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
  >
    <Plus className="h-3.5 w-3.5" />
    {label}
  </button>
);

export const DemoNotice: React.FC<{ children: React.ReactNode; tone?: 'orange' | 'neutral' }> = ({
  children,
  tone = 'neutral',
}) => (
  <div
    className={cx(
      'flex items-start gap-2 rounded-2xl border px-3.5 py-3 text-xs leading-relaxed',
      tone === 'orange'
        ? 'border-orange-200 bg-orange-50 text-orange-900'
        : 'border-stone-200 bg-white/70 text-stone-500',
    )}
  >
    <Info className="mt-0.5 h-4 w-4 shrink-0" />
    <div>{children}</div>
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-14 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
      {icon || <Bus className="h-7 w-7" />}
    </div>
    <h3 className="text-lg font-extrabold tracking-tight text-stone-900">{title}</h3>
    <p className="mt-2 max-w-sm text-sm leading-relaxed text-stone-500">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Toast: React.FC<{ message: string; onClose: () => void }> = ({ message, onClose }) => (
  <div className="fixed bottom-24 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl bg-stone-900 px-4 py-3 text-sm text-white shadow-2xl @lg:bottom-6">
    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
    <span className="flex-1 leading-snug">{message}</span>
    <button type="button" onClick={onClose} aria-label="Dismiss notification" className="text-stone-400 hover:text-white">
      <X className="h-4 w-4" />
    </button>
  </div>
);

export const statusLabel = (status: OrderStatus): string => {
  const labels: Record<OrderStatus, string> = {
    placed: 'Order placed',
    confirmed: 'Kitchen confirmed',
    cooking: 'Being prepared',
    out_for_delivery: 'Out for handover',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };
  return labels[status] || status.replace(/_/g, ' ');
};

export const StatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const tone = status === 'delivered' ? 'green' : status === 'cancelled' ? 'red' : status === 'placed' ? 'orange' : 'blue';
  return (
    <Badge tone={tone}>
      {status === 'delivered' ? <Check className="h-3 w-3" /> : status === 'cancelled' ? <AlertCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
      {statusLabel(status)}
    </Badge>
  );
};
