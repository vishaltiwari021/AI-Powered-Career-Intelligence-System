import React from 'react';

export const SurfaceCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg' | 'none';
}> = ({ children, className = '', padding = 'md' }) => {
  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
      ? 'p-4'
      : padding === 'lg'
      ? 'p-6 sm:p-7'
      : 'p-5 sm:p-6';
  return (
    <section
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl ${padClass} ${className}`}
    >
      {children}
    </section>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  meta?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, meta, action, className = '' }) => (
  <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${className}`}>
    <div className="min-w-0">
      {meta && (
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{meta}</p>
      )}
      <h2 className="font-display font-semibold text-base sm:text-lg text-slate-900 dark:text-white tracking-tight">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const SegmentedTabs = <T extends string>({
  items,
  active,
  onChange,
  ariaLabel,
}: {
  items: Array<{ id: T; label: string; count?: number }>;
  active: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}) => (
  <div
    role="tablist"
    aria-label={ariaLabel}
    className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-lg"
  >
    {items.map((item) => {
      const isActive = item.id === active;
      return (
        <button
          key={item.id}
          role="tab"
          type="button"
          aria-selected={isActive}
          onClick={() => onChange(item.id)}
          className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
            isActive
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <span>{item.label}</span>
          {item.count !== undefined && (
            <span className="ml-1.5 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
              {item.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

export const ProgressBar: React.FC<{
  value: number;
  label?: string;
  tone?: 'indigo' | 'teal' | 'emerald' | 'amber';
}> = ({ value, label, tone = 'indigo' }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const fillClass =
    tone === 'emerald'
      ? 'bg-emerald-600 dark:bg-emerald-500'
      : tone === 'teal'
      ? 'bg-teal-600 dark:bg-teal-500'
      : tone === 'amber'
      ? 'bg-amber-600 dark:bg-amber-500'
      : 'bg-indigo-600 dark:bg-indigo-500';

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600 dark:text-slate-400">{label}</span>
          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
            {clamped}%
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
      >
        <div
          className={`h-full rounded-full transition-all duration-200 ${fillClass}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="py-10 px-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-slate-950/40">
    <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">{title}</p>
    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const FormField: React.FC<{
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}> = ({ label, hint, error, children }) => (
  <div>
    <div className="flex items-baseline justify-between gap-2 mb-1.5">
      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{label}</label>
      {hint && <span className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</span>}
    </div>
    {children}
    {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
  </div>
);

export const INPUT_CLASS =
  'w-full px-3.5 py-2.5 min-h-[40px] text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60 transition-colors';
