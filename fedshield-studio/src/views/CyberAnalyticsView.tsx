import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Crosshair,
  Radar as RadarIcon,
  ShieldCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  AggregatorKey,
  CLIENT_ORGS,
  DATASET_COMPOSITION,
  METHOD_COLORS,
  METHOD_LABELS,
  PAPER_TRAJECTORY_SIGN40,
  TABLE_VI_ACCURACY,
  TABLE_VIII_FPR,
  TABLE_IX_AUC,
  UNSEEN_TEST_RECORDS,
} from '../data/paperData';
import { Badge, GlassCard, GlassTooltip, SectionHeader, SegmentedTabs } from '../components/GlassUI';

// 1. Multi-Axis Cyber Defense Posture Radar (normalized 0–100 from exact paper tables)
const RADAR_DATA = [
  { metric: 'Sign-Flip Acc', FedShield: 77.9, FedAvg: 42.3, Median: 83.4, MultiKrum: 78.0 },
  { metric: 'Low FPR (Sign)', FedShield: 93.4, FedAvg: 34.5, Median: 82.4, MultiKrum: 93.3 },
  { metric: 'Clean Precision', FedShield: 94.9, FedAvg: 93.7, Median: 93.2, MultiKrum: 93.7 },
  { metric: 'Worst-Case AUC', FedShield: 90.7, FedAvg: 45.3, Median: 90.3, MultiKrum: 91.0 },
  { metric: 'No-f Autonomy', FedShield: 100, FedAvg: 100, Median: 100, MultiKrum: 30 },
  { metric: 'Agg. Speed', FedShield: 58, FedAvg: 100, Median: 64, MultiKrum: 88 },
];

// 2. Radial SVG Posture Gauge component
const GlassGauge: React.FC<{
  label: string;
  sublabel: string;
  value: number;
  color: string;
  alert?: boolean;
}> = ({ label, sublabel, value, color, alert = false }) => {
  const r = 40;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, value)) / 100) * c;

  return (
    <div className="glass glass-hover relative flex flex-col items-center justify-center rounded-xl px-4 py-5 text-center overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-6 top-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${color}88, transparent)` }}
      />
      <div className="relative flex h-24 w-24 items-center justify-center">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c}`}
            style={{
              filter: `drop-shadow(0 0 8px ${color}66)`,
              transition: 'stroke-dasharray 500ms ease',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-mono text-lg font-semibold tabular-nums ${alert ? 'text-rose-400' : 'text-zinc-50'}`}>
            {value.toFixed(1)}%
          </span>
        </div>
      </div>
      <div className="mt-2.5 text-[12.5px] font-semibold text-zinc-100">{label}</div>
      <div className="mt-0.5 font-mono text-[10px] text-zinc-400">{sublabel}</div>
    </div>
  );
};

type BubbleScenario = 'Sign40' | 'Flip40' | 'Noise40';

export const CyberAnalyticsView: React.FC = () => {
  const [radarMethods, setRadarMethods] = useState<AggregatorKey[]>(['FedShield', 'FedAvg', 'Median']);
  const [bubbleScenario, setBubbleScenario] = useState<BubbleScenario>('Sign40');
  const [topologyMode, setTopologyMode] = useState<'clean' | 'sign40' | 'sybil50'>('sign40');

  const toggleRadar = (m: AggregatorKey) => {
    setRadarMethods((prev) =>
      prev.includes(m) ? (prev.length > 1 ? prev.filter((x) => x !== m) : prev) : [...prev, m]
    );
  };

  // Protection Margin Area data (FedShield − FedAvg delta over rounds)
  const marginData = useMemo(
    () =>
      PAPER_TRAJECTORY_SIGN40.map((d) => ({
        round: `R${d.round}`,
        FedShield: d.FedShield,
        FedAvg: d.FedAvg,
        SavedDelta: Number((d.FedShield - d.FedAvg).toFixed(2)),
      })),
    []
  );

  // Risk-Utility Scatter (FPR vs Accuracy, size = ±std stability!)
  const scatterData = useMemo(() => {
    const keys: AggregatorKey[] = ['FedShield', 'FedAvg', 'Median', 'Trimmed', 'MultiKrum'];
    return keys.map((k) => {
      const acc = TABLE_VI_ACCURACY[k][bubbleScenario].mean;
      const std = TABLE_VI_ACCURACY[k][bubbleScenario].std ?? 1;
      const fpr = TABLE_VIII_FPR[k][bubbleScenario];
      const auc = TABLE_IX_AUC[k][bubbleScenario];
      return {
        name: METHOD_LABELS[k],
        key: k,
        fpr,
        acc,
        std: Number(std.toFixed(2)),
        auc,
        z: Math.max(80, Math.min(700, std * 28 + 90)),
        color: METHOD_COLORS[k],
      };
    });
  }, [bubbleScenario]);

  // Diverging / Share comparison dataset shift (KDDTrain+ vs KDDTest+)
  const shiftData = useMemo(
    () =>
      DATASET_COMPOSITION.map((r) => ({
        family: r.family,
        Train: r.shareTrain,
        Test: r.shareTest,
        ratio: Number((r.shareTest / r.shareTrain).toFixed(2)),
      })),
    []
  );

  // 20-Node Radial Consortium Threat Map
  const attackSet = useMemo(() => {
    if (topologyMode === 'clean') return new Set<number>();
    if (topologyMode === 'sign40') return new Set([2, 5, 7, 10, 13, 15, 17, 19]); // 8/20 = 40%
    return new Set([1, 3, 5, 7, 9, 11, 13, 15, 17, 19]); // 10/20 = 50% Sybil breach!
  }, [topologyMode]);

  const radialNodes = useMemo(() => {
    const cx = 250;
    const cy = 205;
    const radius = 152;
    return CLIENT_ORGS.map((org, idx) => {
      const angle = (idx / 20) * Math.PI * 2 - Math.PI / 2;
      const isMal = attackSet.has(idx);
      const isBlocked = isMal && topologyMode === 'sign40';
      return {
        idx,
        name: org.name,
        sector: org.sector,
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
        isMal,
        isBlocked,
      };
    });
  }, [attackSet, topologyMode]);

  const radarCandidates: AggregatorKey[] = ['FedShield', 'FedAvg', 'Median', 'MultiKrum'];

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Executive Cyber Telemetry & Multi-Metric Intelligence"
        title="Cyber Analytics Suite"
        subtitle="Publication-grade glassmorphic visualizations built from verified NSL-KDD & FedShield runs: 6-axis defense radar, SOC optimal quadrant, protection margin envelope, distribution-shift bars, and 20-node radial threat map."
      />

      {/* Row 1: 4 Smoked-Glass Radial Posture Gauges */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <GlassGauge label="Clean Precision" sublabel="Table V · Lowest FPR 4.49%" value={94.89} color="#38bdf8" />
        <GlassGauge label="Byzantine AUC (40%)" sublabel="Sign Reversal · Robust" value={91.75} color="#34d399" />
        <GlassGauge label="DoS Containment" sublabel="Table VII · High-volume" value={80.3} color="#e4e4e7" />
        <GlassGauge label="R2L Recall (Blind Spot)" sublabel="16× Test Shift · Open" value={5.8} color="#e11d48" alert />
      </div>

      {/* Row 2: Defense Posture Radar + Protection Margin Envelope */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Multi-Axis Radar */}
        <GlassCard className="p-5 xl:col-span-6">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[14.5px] font-semibold text-zinc-100">
                <RadarIcon className="h-4 w-4 text-sky-400" />
                6-Axis Defense Posture Radar
              </div>
              <p className="mt-0.5 text-[11.5px] text-zinc-400">
                Higher = stronger security posture. Notice Multi-Krum drops on No-f Autonomy.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {radarCandidates.map((m) => {
                const active = radarMethods.includes(m);
                return (
                  <button
                    key={m}
                    onClick={() => toggleRadar(m)}
                    className={`rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                      active
                        ? 'border-white/25 bg-white/[0.1] text-white'
                        : 'border-white/[0.06] bg-white/[0.02] text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    <span
                      className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: METHOD_COLORS[m] }}
                    />
                    {m === 'MultiKrum' ? 'Krum' : m}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={RADAR_DATA} cx="50%" cy="50%" outerRadius="74%">
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: '#a1a1aa', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                />
                <PolarRadiusAxis
                  domain={[0, 100]}
                  tickCount={4}
                  tick={{ fill: '#52525b', fontSize: 9, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                />
                <Tooltip content={<GlassTooltip suffix=" / 100" />} />
                {radarMethods.map((m) => (
                  <Radar
                    key={m}
                    name={METHOD_LABELS[m]}
                    dataKey={m}
                    stroke={METHOD_COLORS[m]}
                    fill={METHOD_COLORS[m]}
                    fillOpacity={m === 'FedShield' ? 0.22 : m === 'FedAvg' ? 0.12 : 0.08}
                    strokeWidth={m === 'FedShield' ? 2.4 : 1.7}
                  />
                ))}
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Glass Area Protection Margin */}
        <GlassCard className="p-5 xl:col-span-6">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-[14.5px] font-semibold text-zinc-100">
                <ShieldCheck className="h-4 w-4 text-sky-400" />
                FedShield Protection Margin Envelope
              </div>
              <p className="mt-0.5 text-[11.5px] text-zinc-400">
                Shaded glass gap = accuracy preserved over plain FedAvg across 25 rounds (Sign 40%).
              </p>
            </div>
            <Badge tone="cyan">+35.61 pts @ R25</Badge>
          </div>

          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={marginData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="glassShieldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.34} />
                    <stop offset="85%" stopColor="#38bdf8" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="glassAvgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e11d48" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#e11d48" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.055)" vertical={false} />
                <XAxis
                  dataKey="round"
                  axisLine={{ stroke: 'rgba(255,255,255,0.09)' }}
                  tickLine={false}
                  tick={{ fill: '#71717a', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  domain={[30, 90]}
                  ticks={[30, 45, 60, 75, 90]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#71717a', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip content={<GlassTooltip />} />
                <Area
                  type="monotone"
                  dataKey="FedShield"
                  name="FedShield (Protected)"
                  stroke="#38bdf8"
                  strokeWidth={2.4}
                  fill="url(#glassShieldGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="FedAvg"
                  name="FedAvg (Unprotected)"
                  stroke="#e11d48"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="url(#glassAvgGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex items-center justify-center gap-6 text-[11.5px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-sky-400/70" /> FedShield Accuracy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-rose-500/70" /> FedAvg Collapse
            </span>
          </div>
        </GlassCard>
      </div>

      {/* Row 3: SOC Optimal Quadrant Bubble Chart + Radial 20-Node Threat Map */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* SOC Risk–Utility Bubble Quadrant */}
        <GlassCard className="p-5 xl:col-span-6">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[14.5px] font-semibold text-zinc-100">
                <Crosshair className="h-4 w-4 text-sky-400" />
                SOC Risk–Utility Quadrant
              </div>
              <p className="mt-0.5 text-[11.5px] text-zinc-400">
                Top-left = High Acc + Low FPR. Bubble size = ±std instability across 3 seeds.
              </p>
            </div>
            <SegmentedTabs
              options={[
                { id: 'Sign40', label: 'Sign 40%' },
                { id: 'Flip40', label: 'Flip 40%' },
                { id: 'Noise40', label: 'Noise 40%' },
              ]}
              value={bubbleScenario}
              onChange={(v) => setBubbleScenario(v as BubbleScenario)}
            />
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 14, right: 18, left: -12, bottom: 12 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.055)" />
                {/* Highlight SOC Optimal Zone (Low FPR <= 10%, High Acc >= 75%) */}
                <ReferenceArea
                  x1={0}
                  x2={10}
                  y1={75}
                  y2={90}
                  fill="rgba(56,189,248,0.075)"
                  stroke="rgba(56,189,248,0.28)"
                  strokeDasharray="3 3"
                  label={{ value: 'SOC OPTIMAL', fill: '#7dd3fc', fontSize: 9.5, position: 'insideTopLeft' }}
                />
                <ReferenceLine x={10} stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="fpr"
                  name="FPR"
                  domain={[0, bubbleScenario === 'Sign40' ? 72 : bubbleScenario === 'Flip40' ? 40 : 12]}
                  tick={{ fill: '#71717a', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                  label={{ value: 'False Positive Rate (lower is better) →', fill: '#71717a', fontSize: 10, position: 'insideBottom', offset: -6 }}
                />
                <YAxis
                  type="number"
                  dataKey="acc"
                  name="Accuracy"
                  domain={[bubbleScenario === 'Sign40' ? 35 : 64, 88]}
                  tick={{ fill: '#71717a', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <ZAxis type="number" dataKey="z" range={[110, 900]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: 'rgba(255,255,255,0.2)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="glass-strong rounded-lg px-3 py-2 text-[11.5px]">
                        <div className="mb-1 font-semibold text-white">{p.name}</div>
                        <div className="space-y-0.5 font-mono text-[10.5px] text-zinc-300">
                          <div>Accuracy: <span className="text-white">{p.acc}% (±{p.std})</span></div>
                          <div>FPR: <span className="text-white">{p.fpr}%</span></div>
                          <div>AUC: <span className="text-white">{p.auc}%</span></div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter data={scatterData}>
                  {scatterData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      fillOpacity={0.78}
                      stroke={entry.key === 'FedShield' ? '#fafafa' : entry.color}
                      strokeWidth={entry.key === 'FedShield' ? 2 : 1}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-zinc-400">
            {scatterData.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                {s.key}
              </span>
            ))}
          </div>
        </GlassCard>

        {/* 20-Node Radial Consortium Threat Map */}
        <GlassCard className="p-5 xl:col-span-6">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[14.5px] font-semibold text-zinc-100">
                <Activity className="h-4 w-4 text-sky-400" />
                20-Node Consortium Threat Ring
              </div>
              <p className="mt-0.5 text-[11.5px] text-zinc-400">
                Interactive live topology showing honest majority vs Sybil breach (50%).
              </p>
            </div>
            <SegmentedTabs
              options={[
                { id: 'clean', label: 'Clean' },
                { id: 'sign40', label: 'Sign 40%' },
                { id: 'sybil50', label: 'Sybil 50%' },
              ]}
              value={topologyMode}
              onChange={(v) => setTopologyMode(v as 'clean' | 'sign40' | 'sybil50')}
            />
          </div>

          <div className="overflow-hidden rounded-lg border border-white/[0.06] bg-[#06080d]">
            <svg viewBox="0 0 500 410" className="h-[300px] w-full select-none">
              {/* Radar concentric rings */}
              {[62, 108, 152].map((rad) => (
                <circle
                  key={rad}
                  cx={250}
                  cy={205}
                  r={rad}
                  fill="none"
                  stroke="rgba(255,255,255,0.055)"
                  strokeDasharray={rad === 152 ? undefined : '3 5'}
                />
              ))}

              {/* Uplink vectors from all 20 sites */}
              {radialNodes.map((n) => (
                <g key={`link-${n.idx}`}>
                  <line
                    x1={n.x}
                    y1={n.y}
                    x2={250}
                    y2={205}
                    stroke={
                      n.isMal
                        ? n.isBlocked
                          ? 'rgba(225,29,72,0.45)'
                          : 'rgba(244,63,94,0.85)'
                        : 'rgba(56,189,248,0.28)'
                    }
                    strokeWidth={n.isMal ? 1.5 : 1}
                    strokeDasharray={n.isBlocked ? '3 4' : undefined}
                  />
                  {!n.isBlocked && (
                    <circle r={n.isMal ? 2.6 : 2} fill={n.isMal ? '#f43f5e' : '#38bdf8'}>
                      <animateMotion
                        dur={`${2 + (n.idx % 5) * 0.25}s`}
                        repeatCount="indefinite"
                        path={`M ${n.x} ${n.y} L 250 205`}
                      />
                    </circle>
                  )}
                </g>
              ))}

              {/* Central Aggregator Core */}
              <circle
                cx={250}
                cy={205}
                r={34}
                fill="#0b0e15"
                stroke={topologyMode === 'sybil50' ? '#e11d48' : '#38bdf8'}
                strokeWidth="1.8"
              />
              <text x={250} y={201} textAnchor="middle" fill="#fafafa" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono">
                {topologyMode === 'sybil50' ? 'BREACH' : 'SHIELD'}
              </text>
              <text
                x={250}
                y={215}
                textAnchor="middle"
                fill={topologyMode === 'sybil50' ? '#fb7185' : '#7dd3fc'}
                fontSize="8.5"
                fontFamily="JetBrains Mono"
              >
                {topologyMode === 'clean' ? '20/20 OK' : topologyMode === 'sign40' ? '8 BLOCKED' : '10/20 SYBIL'}
              </text>

              {/* 20 Client Nodes */}
              {radialNodes.map((n) => (
                <g key={`node-${n.idx}`}>
                  <title>{`C${n.idx + 1} · ${n.name} (${n.sector}) — ${n.isMal ? (n.isBlocked ? 'Poisoned & Zero-Weighted' : 'ACTIVE BREACH') : 'Trusted Honest'}`}</title>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.isMal ? 7 : 5.5}
                    fill={n.isMal ? '#e11d48' : '#0f172a'}
                    stroke={n.isMal ? '#fda4af' : '#38bdf8'}
                    strokeWidth={n.isMal ? 1.5 : 1.2}
                  />
                  <text
                    x={n.x + (n.x >= 250 ? 11 : -11)}
                    y={n.y + 3}
                    textAnchor={n.x >= 250 ? 'start' : 'end'}
                    fill={n.isMal ? '#fda4af' : '#71717a'}
                    fontSize="8.5"
                    fontFamily="JetBrains Mono"
                  >
                    C{n.idx + 1}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {topologyMode === 'sybil50' && (
            <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Honest majority broken (10/20 Sybil). PKI/mTLS identity enforcement is required.</span>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Row 4: Dataset Shift Bar Chart (Table IV Mystery Explained) */}
      <GlassCard className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[14.5px] font-semibold text-zinc-100">
              NSL-KDD Distribution Shift: KDDTrain+ vs KDDTest+
            </h2>
            <p className="mt-0.5 text-[11.5px] text-zinc-400">
              Class share (%) across official splits. Explains both why R2L recall is low and why Median jumped under Sign 40%.
            </p>
          </div>
          <Badge tone="amber">Unseen Attacks in Test: {UNSEEN_TEST_RECORDS.toLocaleString()} (16.6%)</Badge>
        </div>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={shiftData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }} barGap={6} barCategoryGap="28%">
              <CartesianGrid stroke="rgba(255,255,255,0.055)" vertical={false} />
              <XAxis
                dataKey="family"
                scale="band"
                axisLine={{ stroke: 'rgba(255,255,255,0.09)' }}
                tickLine={false}
                tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#71717a', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} content={<GlassTooltip />} />
              <Bar dataKey="Train" name="KDDTrain+ Share" fill="#52525b" radius={[2, 2, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              <Bar dataKey="Test" name="KDDTest+ Share" fill="#38bdf8" radius={[2, 2, 0, 0]} maxBarSize={32} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-2 flex items-center justify-center gap-6 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-zinc-600" /> KDDTrain+ (125,973 rows)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-sky-400" /> KDDTest+ (22,544 rows)</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {shiftData.map((r) => (
            <div key={r.family} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <div className="font-mono text-[10px] text-zinc-500">{r.family}</div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <span className="font-mono text-xs font-medium text-zinc-200">{r.Test}%</span>
                <span
                  className={`font-mono text-[10px] ${
                    r.ratio >= 2 ? 'text-rose-400 font-semibold' : 'text-zinc-400'
                  }`}
                >
                  {r.ratio}× shift
                </span>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};
