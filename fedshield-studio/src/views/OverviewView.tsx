import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Lock,
  ShieldCheck,
  Target,
  AlertCircle,
  Terminal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  METHOD_COLORS,
  METHOD_LABELS,
  PAPER_META,
  PAPER_TRAJECTORY_CLEAN,
  PAPER_TRAJECTORY_SIGN40,
  TABLE_VII_FAMILIES,
  UNSEEN_TEST_RECORDS,
  AggregatorKey,
} from '../data/paperData';
import { GlassCard, GlassTooltip, KpiCard, SegmentedTabs } from '../components/GlassUI';

export type NavTab =
  | 'overview'
  | 'cyber'
  | 'sandbox'
  | 'vector'
  | 'benchmarks'
  | 'privacy'
  | 'threshold'
  | 'security'
  | 'viva';

const AUDIT_FEED = [
  { ts: 'R25 · AGG', tag: 'OK', msg: 'FedShield held 77.93% acc (6.58% FPR) under 40% sign reversal', tone: 'text-sky-300' },
  { ts: 'R25 · BASE', tag: 'FAIL', msg: 'FedAvg collapsed to 42.32% (±22.62%) with 65.53% false alarms', tone: 'text-rose-400' },
  { ts: 'PRIV · z=4', tag: 'WARN', msg: 'Accuracy flat (76.51%) while AUC fell −10.96 pts (90.83 → 79.87)', tone: 'text-amber-300' },
  { ts: 'DATA · R2L', tag: 'INFO', msg: 'KDDTest+ shift: R2L prevalence 16× higher than train (0.79% → 12.80%)', tone: 'text-zinc-400' },
];

export const OverviewView: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const [trajMode, setTrajMode] = useState<'sign40' | 'clean'>('sign40');
  const data = trajMode === 'sign40' ? PAPER_TRAJECTORY_SIGN40 : PAPER_TRAJECTORY_CLEAN;
  const methods: AggregatorKey[] = ['FedShield', 'MultiKrum', 'Median', 'Trimmed', 'FedAvg'];

  return (
    <div className="space-y-6">
      {/* Executive Minimalist Hero */}
      <div className="flex flex-col gap-6 border-b border-white/[0.07] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="mb-2 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            Federated Network Intrusion Detection · Research Console
          </div>
          <h1 className="text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-white md:text-[36px]">
            FedShield Defense Platform
          </h1>
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-zinc-400">
            Byzantine-resilient aggregation and client-level differential privacy across{' '}
            <span className="text-zinc-200 font-medium">20 non-IID institutions</span> on NSL-KDD. No clean server dataset, no prior attacker count, raw logs remain local.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onNavigate('sandbox')}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-50 px-4 py-2 text-[12.5px] font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              Launch Live Simulation
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onNavigate('cyber')}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-[12.5px] font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08]"
            >
              Cyber Analytics
            </button>
            <button
              onClick={() => onNavigate('vector')}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-[12.5px] font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08]"
            >
              Geometric Proof
            </button>
            <button
              onClick={() => onNavigate('viva')}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium text-zinc-400 transition hover:text-white"
            >
              Defense Script →
            </button>
          </div>
        </div>

        {/* Hairline Spec Strip */}
        <div className="glass grid grid-cols-3 gap-x-6 gap-y-3 rounded-xl px-5 py-3.5 sm:min-w-[360px]">
          {[
            { k: 'Clients', v: `${PAPER_META.clients} Sites` },
            { k: 'Parameters', v: PAPER_META.params.toLocaleString() },
            { k: 'Payload', v: `${PAPER_META.updateSizeKB} KB` },
            { k: 'Agg. Time', v: '3.71 ms' },
            { k: 'Unseen Test', v: `${UNSEEN_TEST_RECORDS.toLocaleString()} (16.6%)` },
            { k: 'Total Runs', v: `${PAPER_META.totalRuns} (3 seeds)` },
          ].map((item) => (
            <div key={item.k}>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-zinc-500">
                {item.k}
              </div>
              <div className="mt-0.5 font-mono text-[12px] font-medium text-zinc-100 tabular-nums">
                {item.v}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Sign Reversal (40%)"
          value="77.93%"
          delta="+35.6 pts"
          deltaTone="emerald"
          caption="FedAvg collapses to 42.32% (±22.62%, 65.53% FPR). FedShield bounds updates at 6.58% FPR."
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <KpiCard
          label="Clean False Positive"
          value="4.49%"
          delta="Lowest FPR"
          deltaTone="cyan"
          caption="94.89% precision, 76.45% accuracy without attackers — within 1.38 pts of Centralised."
          icon={<Target className="h-4 w-4" />}
        />
        <KpiCard
          label="Ablation Gain"
          value="+9.04"
          delta="pts synergy"
          deltaTone="amber"
          caption="Clipping alone drops to 68.89% and direction alone to 68.93% under sign reversal."
          icon={<Activity className="h-4 w-4" />}
        />
        <KpiCard
          label="DP Ranking Loss"
          value="−10.96"
          delta="ε = 6.8 @ z=4"
          deltaTone="rose"
          caption="Accuracy stays ~76.5% while ranking AUC drops sharply from 90.83% to 79.87%."
          icon={<Lock className="h-4 w-4" />}
        />
      </div>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Trajectory Chart — Razor-thin monochrome + cobalt + crimson */}
        <GlassCard className="p-5 xl:col-span-8">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-zinc-100">
                {trajMode === 'sign40'
                  ? 'Accuracy Trajectory · Sign Reversal (40% Malicious)'
                  : 'Accuracy Trajectory · Clean Baseline (No Attackers)'}
              </h2>
              <p className="mt-0.5 text-[12px] text-zinc-400">
                {trajMode === 'sign40'
                  ? 'Paper Fig. 3 · Mean across seeds 0, 1, 2 on KDDTest+ (threshold = 0.50).'
                  : 'Paper Fig. 2 · Zoomed y-axis (74–79%) showing tight federated convergence.'}
              </p>
            </div>
            <SegmentedTabs
              options={[
                { id: 'sign40', label: 'Sign 40%' },
                { id: 'clean', label: 'Clean' },
              ]}
              value={trajMode}
              onChange={(v) => setTrajMode(v as 'sign40' | 'clean')}
            />
          </div>

          <div className="h-[296px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.055)" vertical={false} />
                <XAxis
                  dataKey="round"
                  axisLine={{ stroke: 'rgba(255,255,255,0.09)' }}
                  tickLine={false}
                  tick={{ fill: '#71717a', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `R${v}`}
                />
                <YAxis
                  domain={trajMode === 'sign40' ? [30, 90] : [74, 79]}
                  ticks={trajMode === 'sign40' ? [30, 45, 60, 75, 90] : [74, 75, 76, 77, 78, 79]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#71717a', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeWidth: 1 }}
                  content={<GlassTooltip labelPrefix="Round " />}
                />
                {methods.map((m) => (
                  <Line
                    key={m}
                    type="monotone"
                    dataKey={m}
                    name={METHOD_LABELS[m]}
                    stroke={METHOD_COLORS[m]}
                    strokeWidth={m === 'FedShield' ? 2.4 : m === 'FedAvg' ? 1.9 : 1.5}
                    strokeDasharray={m === 'FedAvg' && trajMode === 'sign40' ? '4 4' : undefined}
                    dot={false}
                    activeDot={{ r: 4, fill: METHOD_COLORS[m], stroke: '#07080b', strokeWidth: 2 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-zinc-400">
              {methods.map((m) => (
                <span key={m} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-[2px] w-3 rounded-full"
                    style={{ backgroundColor: METHOD_COLORS[m] }}
                  />
                  <span className={m === 'FedShield' ? 'text-zinc-100 font-medium' : ''}>
                    {METHOD_LABELS[m]}
                  </span>
                </span>
              ))}
            </div>
            {trajMode === 'sign40' && (
              <button
                onClick={() => onNavigate('benchmarks')}
                className="font-mono text-[10.5px] text-sky-400 hover:text-sky-300"
              >
                Why Median hit 83.41% (17.57% FPR) →
              </button>
            )}
          </div>
        </GlassCard>

        {/* Attack Family Bar Chart */}
        <GlassCard className="flex flex-col p-5 xl:col-span-4">
          <div className="mb-4">
            <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-zinc-100">
              Detection Rate by Traffic Family
            </h2>
            <p className="mt-0.5 text-[12px] text-zinc-400">
              Table VII · Clean KDDTest+ recall breakdown.
            </p>
          </div>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={TABLE_VII_FAMILIES} margin={{ top: 6, right: 4, left: -18, bottom: 0 }} barGap={3}>
                <CartesianGrid stroke="rgba(255,255,255,0.055)" vertical={false} />
                <XAxis
                  dataKey="family"
                  axisLine={{ stroke: 'rgba(255,255,255,0.09)' }}
                  tickLine={false}
                  tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#71717a', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} content={<GlassTooltip />} />
                <Bar dataKey="Centralised" fill="#e4e4e7" radius={[2, 2, 0, 0]} maxBarSize={14} />
                <Bar dataKey="FedAvg" fill="#52525b" radius={[2, 2, 0, 0]} maxBarSize={14} />
                <Bar dataKey="FedShield" fill="#38bdf8" radius={[2, 2, 0, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-zinc-200" /> Centralised</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-zinc-600" /> FedAvg</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-sky-400" /> FedShield</span>
          </div>

          <div className="mt-auto pt-4">
            <div className="flex items-start gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] p-3 text-[11.5px] leading-relaxed text-zinc-400">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-300" />
              <span>
                <span className="text-zinc-200 font-medium">R2L shift:</span> 0.79% of training vs 12.80% of test (<span className="font-mono text-zinc-200">16× surge</span>). Missed even by centralised training.
              </span>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Orthogonal Blueprint Architecture Diagram + Live Event Log */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <GlassCard className="p-5 xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-zinc-100">
                System Topology · Client–Aggregator–Analyst
              </h2>
              <p className="text-[12px] text-zinc-400">
                Paper Fig. 1 · Mutual-TLS transport; raw traffic never exits client perimeter.
              </p>
            </div>
            <span className="font-mono text-[10.5px] text-zinc-400">TLS 1.3 · mTLS</span>
          </div>

          <div className="overflow-x-auto">
            <svg viewBox="0 0 860 198" className="w-full min-w-[640px] select-none">
              {/* Clean orthogonal broadcast rail */}
              <path
                d="M 442 54 L 442 22 L 106 22 L 106 42"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <rect x="196" y="11" width="166" height="20" rx="4" fill="#0d1016" stroke="rgba(255,255,255,0.12)" />
              <text x="279" y="24.5" textAnchor="middle" fill="#a1a1aa" fontSize="10" fontFamily="JetBrains Mono">
                wᵗ broadcast · 31 KB
              </text>

              {/* Client -> Aggregator orthogonal buses */}
              <path d="M 206 64 L 270 64 L 270 106 L 320 106" fill="none" stroke="rgba(56,189,248,0.45)" strokeWidth="1.3" />
              <path d="M 206 112 L 320 112" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />
              <path d="M 206 160 L 270 160 L 270 120 L 320 120" fill="none" stroke="rgba(225,29,72,0.55)" strokeWidth="1.3" strokeDasharray="3 3" />

              {/* Animated telemetry pulses */}
              <circle r="2.8" fill="#38bdf8">
                <animateMotion dur="2.6s" repeatCount="indefinite" path="M 206 64 L 270 64 L 270 106 L 320 106" />
              </circle>
              <circle r="2.8" fill="#e4e4e7">
                <animateMotion dur="2.2s" repeatCount="indefinite" path="M 206 112 L 320 112" />
              </circle>
              <circle r="2.8" fill="#f43f5e">
                <animateMotion dur="2.0s" repeatCount="indefinite" path="M 206 160 L 270 160 L 270 120 L 320 120" />
              </circle>

              {/* Aggregator -> Analyst */}
              <path d="M 566 112 L 650 112" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.3" />
              <circle r="2.8" fill="#34d399">
                <animateMotion dur="2.1s" repeatCount="indefinite" path="M 566 112 L 650 112" />
              </circle>
              <text x="608" y="103" textAnchor="middle" fill="#a1a1aa" fontSize="9.5" fontFamily="JetBrains Mono">
                wᵗ⁺¹ + logs
              </text>

              {/* Client Cards */}
              {[
                { y: 44, id: 'C01', name: 'Campus Net', meta: 'Local NSL-KDD', dot: '#38bdf8' },
                { y: 92, id: 'C02', name: 'Hospital SOC', meta: 'Non-IID shard', dot: '#a1a1aa' },
                { y: 140, id: 'C20', name: 'Compromised', meta: 'Sign −4× · Blocked', dot: '#e11d48' },
              ].map((c) => (
                <g key={c.id}>
                  <rect x="12" y={c.y} width="194" height="40" rx="7" fill="rgba(17,20,27,0.85)" stroke="rgba(255,255,255,0.1)" />
                  <circle cx="28" cy={c.y + 20} r="3.2" fill={c.dot} />
                  <text x="40" y={c.y + 17} fill="#f4f4f5" fontSize="11.5" fontWeight="600" fontFamily="Inter">
                    {c.id} · {c.name}
                  </text>
                  <text x="40" y={c.y + 31} fill="#71717a" fontSize="9.5" fontFamily="JetBrains Mono">
                    {c.meta}
                  </text>
                </g>
              ))}

              {/* Aggregator Block */}
              <rect x="320" y="54" width="246" height="116" rx="10" fill="rgba(17,20,27,0.92)" stroke="rgba(255,255,255,0.18)" />
              <line x1="320" y1="80" x2="566" y2="80" stroke="rgba(255,255,255,0.08)" />
              <text x="336" y="71" fill="#f4f4f5" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono">
                FEDSHIELD AGGREGATOR
              </text>
              <text x="550" y="71" textAnchor="end" fill="#38bdf8" fontSize="9.5" fontFamily="JetBrains Mono">
                ALG.1
              </text>
              <text x="336" y="102" fill="#d4d4d8" fontSize="10.5" fontFamily="JetBrains Mono">
                01  clip(Δₖ, m = median ‖Δ‖₂)
              </text>
              <text x="336" y="124" fill="#d4d4d8" fontSize="10.5" fontFamily="JetBrains Mono">
                02  sₖ = max(0, cos(Δ̃ₖ, r))
              </text>
              <text x="336" y="146" fill="#d4d4d8" fontSize="10.5" fontFamily="JetBrains Mono">
                03  Σ sₖ√nₖ·Δ̃ₖ  (or DP mode)
              </text>

              {/* Analyst Node */}
              <rect x="650" y="72" width="198" height="80" rx="10" fill="rgba(17,20,27,0.88)" stroke="rgba(255,255,255,0.14)" />
              <text x="666" y="96" fill="#f4f4f5" fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono">
                ANALYST CONSOLE
              </text>
              <text x="666" y="117" fill="#a1a1aa" fontSize="11" fontFamily="Inter">
                Alerts · Threshold τ
              </text>
              <text x="666" y="135" fill="#71717a" fontSize="9.5" fontFamily="JetBrains Mono">
                SHA-256 Rollback Ready
              </text>
            </svg>
          </div>
        </GlassCard>

        {/* Compact Telemetry Event Feed */}
        <GlassCard className="flex flex-col p-5 xl:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-zinc-100">
              <Terminal className="h-3.5 w-3.5 text-zinc-400" />
              Verified Audit Findings
            </div>
            <span className="font-mono text-[10px] text-zinc-500">LOG</span>
          </div>
          <div className="flex-1 divide-y divide-white/[0.06]">
            {AUDIT_FEED.map((ev, i) => (
              <div key={i} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-zinc-500">{ev.ts}</span>
                  <span className={ev.tone}>{ev.tag}</span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-300">{ev.msg}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
