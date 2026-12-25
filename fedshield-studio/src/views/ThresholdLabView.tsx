import React, { useMemo, useState } from 'react';
import { BellRing, SlidersHorizontal, Target } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { buildROCCurve, evaluateAtThreshold, ROC_PROFILES } from '../engine/mathUtils';
import { Badge, GlassCard, GlassTooltip, SectionHeader } from '../components/GlassUI';

export const ThresholdLabView: React.FC = () => {
  const [selectedKey, setSelectedKey] = useState('fedshield_clean');
  const [threshold, setThreshold] = useState(0.5);
  const [dailyFlows, setDailyFlows] = useState(100000);

  const profile = ROC_PROFILES.find((p) => p.key === selectedKey) ?? ROC_PROFILES[0];
  const metrics = useMemo(() => evaluateAtThreshold(profile, threshold), [profile, threshold]);

  // Compute Youden-J optimal threshold
  const optimal = useMemo(() => {
    let best = evaluateAtThreshold(profile, 0.5);
    for (let t = 0.05; t <= 0.95; t += 0.01) {
      const m = evaluateAtThreshold(profile, t);
      if (m.youdenJ > best.youdenJ) best = m;
    }
    return best;
  }, [profile]);

  // Build combined multi-curve ROC points sampled on shared FPR grid
  const curves = useMemo(() => {
    const compareKeys = ['fedshield_clean', 'dp_z4', 'fedavg_sign40'];
    const map: Record<string, { fpr: number; tpr: number }[]> = {};
    for (const k of compareKeys) {
      const p = ROC_PROFILES.find((x) => x.key === k)!;
      map[k] = buildROCCurve(p, 70);
    }
    if (!compareKeys.includes(selectedKey)) {
      map[selectedKey] = buildROCCurve(profile, 70);
    }
    return map;
  }, [selectedKey, profile]);

  const dailyFalseAlarms = Math.round(dailyFlows * 0.43 * (metrics.fprPct / 100)); // ~43% normal baseline share

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Paper Sec. V-F Operational Recommendation"
        title="Threshold & ROC Operating Point Lab"
        subtitle="“Do not fix the decision threshold at 0.5 by habit.” Drag the threshold slider to balance attack recall against SOC analyst alert fatigue on calibrated KDDTest+ curves."
        right={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setThreshold(0.5)}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/40"
            >
              Default 0.50
            </button>
            <button
              onClick={() => setThreshold(Number(optimal.threshold.toFixed(2)))}
              className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              Apply Optimal Youden-J ({optimal.threshold.toFixed(2)})
            </button>
            <button
              onClick={() => setThreshold(0.72)}
              className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
            >
              Low-FPR SOC (0.72)
            </button>
          </div>
        }
      />

      {/* Profile Picker */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROC_PROFILES.map((p) => {
          const active = p.key === selectedKey;
          return (
            <button
              key={p.key}
              onClick={() => setSelectedKey(p.key)}
              className={`glass rounded-xl p-3 text-left transition ${
                active ? 'border-cyan-400/50 bg-cyan-500/10 shadow-glow' : 'hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="truncate text-xs font-semibold text-white">{p.label}</span>
              </div>
              <div className="mt-1.5 font-mono text-[11px] text-slate-400">
                Paper AUC: <span className="font-semibold text-white">{p.aucPct.toFixed(2)}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* ROC Chart */}
        <GlassCard strong className="p-5 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Calibrated ROC Space (TPR vs FPR)
              </h2>
              <p className="text-xs text-slate-400">
                Glowing dot marks your current operating point at τ = {threshold.toFixed(2)}.
              </p>
            </div>
            <Badge tone="cyan">AUC ≈ {profile.aucPct.toFixed(2)}%</Badge>
          </div>

          <div className="h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart margin={{ top: 10, right: 16, left: -10, bottom: 8 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="fpr"
                  domain={[0, 100]}
                  stroke="#64748b"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                  label={{ value: 'False Positive Rate (FPR)', position: 'insideBottom', offset: -4, fill: '#94a3b8', fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  dataKey="tpr"
                  domain={[0, 100]}
                  stroke="#64748b"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip content={<GlassTooltip labelPrefix="FPR: " suffix="%" />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} iconType="circle" />
                <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]} stroke="rgba(148,163,184,0.35)" strokeDasharray="4 4" />
                <Line data={curves.fedshield_clean} type="monotone" dataKey="tpr" name="FedShield Clean (90.9%)" stroke="#10b981" strokeWidth={2.6} dot={false} />
                <Line data={curves.dp_z4} type="monotone" dataKey="tpr" name="DP z=4 (79.9%)" stroke="#f59e0b" strokeWidth={2.1} dot={false} />
                <Line data={curves.fedavg_sign40} type="monotone" dataKey="tpr" name="FedAvg Sign 40% (45.3%)" stroke="#f43f5e" strokeWidth={2.1} strokeDasharray="5 3" dot={false} />
                {selectedKey !== 'fedshield_clean' && selectedKey !== 'dp_z4' && selectedKey !== 'fedavg_sign40' && (
                  <Line data={curves[selectedKey]} type="monotone" dataKey="tpr" name={profile.label} stroke={profile.color} strokeWidth={2.8} dot={false} />
                )}
                <ReferenceDot
                  x={Number(metrics.fprPct.toFixed(2))}
                  y={Number(metrics.tprPct.toFixed(2))}
                  r={7}
                  fill={profile.color}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Controls + Confusion Matrix + Alert Fatigue */}
        <div className="space-y-5 xl:col-span-5">
          <GlassCard className="p-5">
            <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
              <SlidersHorizontal className="h-4 w-4 text-cyan-300" />
              Decision Threshold τ
            </div>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min={0.08}
                max={0.92}
                step={0.01}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="studio-slider flex-1"
              />
              <span className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-mono text-base font-bold text-white tabular-nums">
                {threshold.toFixed(2)}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 font-mono">
              {[
                { k: 'Accuracy', v: `${metrics.accPct.toFixed(1)}%`, c: 'text-white' },
                { k: 'Recall', v: `${metrics.recPct.toFixed(1)}%`, c: 'text-cyan-300' },
                { k: 'Precision', v: `${metrics.precPct.toFixed(1)}%`, c: 'text-emerald-300' },
                { k: 'FPR', v: `${metrics.fprPct.toFixed(1)}%`, c: metrics.fprPct > 12 ? 'text-rose-300' : 'text-amber-300' },
              ].map((m) => (
                <div key={m.k} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-center">
                  <div className="text-[10px] uppercase text-slate-400">{m.k}</div>
                  <div className={`mt-0.5 text-sm font-bold tabular-nums ${m.c}`}>{m.v}</div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Confusion Matrix */}
          <GlassCard className="p-5">
            <div className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-white">
              <Target className="h-4 w-4 text-emerald-300" />
              Estimated Confusion Matrix (KDDTest+ = 22,544)
            </div>
            <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3">
                <div className="text-[10px] text-emerald-200">TRUE POSITIVE (Attack Caught)</div>
                <div className="mt-1 text-xl font-bold text-white tabular-nums">{metrics.tp.toLocaleString()}</div>
              </div>
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 p-3">
                <div className="text-[10px] text-rose-200">FALSE POSITIVE (False Alarm)</div>
                <div className="mt-1 text-xl font-bold text-white tabular-nums">{metrics.fp.toLocaleString()}</div>
              </div>
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3">
                <div className="text-[10px] text-amber-200">FALSE NEGATIVE (Missed Attack)</div>
                <div className="mt-1 text-xl font-bold text-white tabular-nums">{metrics.fn.toLocaleString()}</div>
              </div>
              <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3">
                <div className="text-[10px] text-sky-200">TRUE NEGATIVE (Normal Pass)</div>
                <div className="mt-1 text-xl font-bold text-white tabular-nums">{metrics.tn.toLocaleString()}</div>
              </div>
            </div>
          </GlassCard>

          {/* SOC Alert Fatigue Calculator */}
          <GlassCard className="p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-sm font-semibold text-white">
                <BellRing className="h-4 w-4 text-amber-300" />
                SOC Daily False Alarm Load
              </div>
              <select
                value={dailyFlows}
                onChange={(e) => setDailyFlows(Number(e.target.value))}
                className="rounded-lg border border-white/10 bg-obsidian-850 px-2 py-1 font-mono text-[11px] text-white outline-none"
              >
                <option value={10000}>10k flows/day</option>
                <option value={100000}>100k flows/day</option>
                <option value={1000000}>1M flows/day</option>
              </select>
            </div>
            <div className="flex items-baseline justify-between">
              <div className="font-display text-2xl font-bold text-white tabular-nums">
                {dailyFalseAlarms.toLocaleString()}{' '}
                <span className="font-sans text-xs font-normal text-slate-400">false alerts / day</span>
              </div>
              <Badge tone={metrics.fprPct > 12 ? 'rose' : metrics.fprPct > 6 ? 'amber' : 'emerald'}>
                {metrics.fprPct > 12 ? 'High Fatigue' : metrics.fprPct > 6 ? 'Moderate' : 'Manageable'}
              </Badge>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Assumes 43% benign traffic share. Explains why FedShield’s lower FPR beats higher-accuracy Median in real security operations!
            </p>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
