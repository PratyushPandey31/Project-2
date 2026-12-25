import React from 'react';

export const GlassCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  strong?: boolean;
}> = ({ children, className = '', hover = false, strong = false }) => (
  <div
    className={`${strong ? 'glass-strong' : 'glass'} ${
      hover ? 'glass-hover' : ''
    } rounded-xl ${className}`}
  >
    {children}
  </div>
);

export const SectionHeader: React.FC<{
  eyebrow: string;
  title: string;
  subtitle: string;
  right?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, right }) => (
  <div className="flex flex-col gap-3 border-b border-white/[0.07] pb-5 md:flex-row md:items-end md:justify-between">
    <div>
      <div className="mb-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-zinc-400">
        {eyebrow}
      </div>
      <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-zinc-50 md:text-[26px]">
        {title}
      </h1>
      <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-zinc-400">{subtitle}</p>
    </div>
    {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'cyan' | 'emerald' | 'rose' | 'amber' | 'violet' | 'slate';
  className?: string;
}> = ({ children, tone = 'slate', className = '' }) => {
  // Restrained enterprise status chips — muted borders & desaturated tints
  const styles: Record<string, string> = {
    cyan: 'border-sky-400/20 bg-sky-400/[0.07] text-sky-300',
    emerald: 'border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300',
    rose: 'border-rose-400/25 bg-rose-400/[0.08] text-rose-300',
    amber: 'border-amber-400/20 bg-amber-400/[0.07] text-amber-300',
    violet: 'border-zinc-500/30 bg-zinc-400/[0.08] text-zinc-200',
    slate: 'border-white/[0.08] bg-white/[0.04] text-zinc-300',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-medium tracking-tight ${styles[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const KpiCard: React.FC<{
  label: string;
  value: string;
  delta?: string;
  deltaTone?: 'emerald' | 'rose' | 'amber' | 'cyan';
  caption: string;
  icon: React.ReactNode;
  accent?: string;
}> = ({ label, value, delta, deltaTone = 'emerald', caption, icon }) => {
  const deltaColor =
    deltaTone === 'rose'
      ? 'text-rose-400'
      : deltaTone === 'amber'
      ? 'text-amber-300'
      : deltaTone === 'cyan'
      ? 'text-sky-300'
      : 'text-emerald-400';

  return (
    <GlassCard hover className="p-4 md:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-zinc-400">
          {label}
        </span>
        <span className="text-zinc-500">{icon}</span>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-[28px] font-semibold leading-none tracking-[-0.035em] text-zinc-50 tabular-nums">
          {value}
        </span>
        {delta && (
          <span className={`whitespace-nowrap font-mono text-[11px] font-medium ${deltaColor}`}>
            {delta}
          </span>
        )}
      </div>
      <p className="mt-2.5 text-[11.5px] leading-relaxed text-zinc-400">{caption}</p>
    </GlassCard>
  );
};

export const GlassTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string; color?: string; tooltipType?: string }>;
  label?: string | number;
  suffix?: string;
  labelPrefix?: string;
}> = ({ active, payload, label, suffix = '%', labelPrefix = '' }) => {
  if (!active || !payload || payload.length === 0) return null;
  // Filter out helper/duplicate area series
  const clean = payload.filter(
    (entry) => entry.tooltipType !== 'none' && entry.name && entry.name !== '__hide__'
  );
  if (clean.length === 0) return null;
  return (
    <div className="glass-strong rounded-lg px-3 py-2 text-[11.5px]">
      {label !== undefined && (
        <div className="mb-1.5 border-b border-white/[0.08] pb-1 font-mono text-[10.5px] font-medium text-zinc-300">
          {labelPrefix}
          {label}
        </div>
      )}
      <div className="space-y-1">
        {clean.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-zinc-300">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: entry.color || '#a1a1aa' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium text-zinc-50 tabular-nums">
              {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}
              {typeof entry.value === 'number' ? suffix : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SegmentedTabs: React.FC<{
  options: { id: string; label: string; badge?: string }[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}> = ({ options, value, onChange, className = '' }) => (
  <div
    className={`inline-flex shrink-0 items-center rounded-lg border border-white/[0.08] bg-black/35 p-0.5 ${className}`}
  >
    {options.map((opt) => {
      const active = opt.id === value;
      return (
        <button
          key={opt.id}
          onClick={() => onChange(opt.id)}
          className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-all ${
            active
              ? 'bg-zinc-100/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {opt.label}
          {opt.badge && (
            <span className="font-mono text-[9.5px] text-zinc-400">{opt.badge}</span>
          )}
        </button>
      );
    })}
  </div>
);
