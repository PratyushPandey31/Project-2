import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, Download, Layers, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ARCHITECTURE_TABLE,
  ATTACK_SCENARIOS,
  AggregatorKey,
  computeImpliedPrecision,
  computeImpliedRecall,
  METHOD_COLORS,
  METHOD_LABELS,
  TABLE_IX_AUC,
  TABLE_V_CLEAN,
  TABLE_VI_ACCURACY,
  TABLE_VIII_FPR,
  TABLE_X_ABLATION,
  TABLE_XI_HETEROGENEITY,
  TABLE_XIII_LATENCY,
} from '../data/paperData';
import { downloadTextFile } from '../engine/mathUtils';
import { Badge, GlassCard, GlassTooltip, SectionHeader, SegmentedTabs } from '../components/GlassUI';

type BenchTab = 'poison' | 'clean' | 'ablation' | 'hetero' | 'latency';
type HeatMetric = 'accuracy' | 'fpr' | 'auc' | 'recall';

const METHODS: AggregatorKey[] = ['FedAvg', 'Median', 'Trimmed', 'MultiKrum', 'FedShield'];

export const BenchmarksView: React.FC = () => {
  const [subTab, setSubTab] = useState<BenchTab>('poison');
  const [heatMetric, setHeatMetric] = useState<HeatMetric>('accuracy');
  const [scaleK, setScaleK] = useState(20);
  const [scaleD, setScaleD] = useState(7937);

  const exportBenchmarksCsv = () => {
    const rows = ['method,scenario,accuracy,std,fpr,auc,implied_recall,implied_precision'];
    for (const m of METHODS) {
      for (const s of ATTACK_SCENARIOS) {
        const acc = TABLE_VI_ACCURACY[m][s.key];
        const fpr = TABLE_VIII_FPR[m][s.key];
        const auc = TABLE_IX_AUC[m][s.key];
        const rec = computeImpliedRecall(acc.mean, fpr);
        const prec = computeImpliedPrecision(acc.mean, fpr);
        rows.push(`${m},${s.key},${acc.mean},${acc.std ?? ''},${fpr},${auc},${rec},${prec}`);
      }
    }
    downloadTextFile('fedshield-paper-benchmarks-165runs.csv', rows.join('\n'), 'text/csv');
  };

  // Latency scaling projection relative to paper's K=20, d=7937 single-core timings
  const scaledLatency = useMemo(() => {
    const ratioKD = (scaleK * scaleD) / (20 * 7937);
    const ratioKDlogK = (scaleK * Math.log2(Math.max(2, scaleK)) * scaleD) / (20 * Math.log2(20) * 7937);
    const ratioK2D = (scaleK * scaleK * scaleD) / (20 * 20 * 7937);
    return TABLE_XIII_LATENCY.map((r) => {
      let mult = ratioKD;
      if (r.key === 'MultiKrum') mult = ratioK2D;
      else if (r.key === 'Trimmed' || r.key === 'FedShield') mult = ratioKDlogK;
      return {
        ...r,
        projectedMs: Number((r.timeMs * mult).toFixed(2)),
      };
    });
  }, [scaleK, scaleD]);

  const heteroChartData = useMemo(() => {
    return [0.1, 0.5, 1.0, 10].map((a) => {
      const fa = TABLE_XI_HETEROGENEITY.find((r) => r.alpha === a && r.method === 'FedAvg')!;
      const fs = TABLE_XI_HETEROGENEITY.find((r) => r.alpha === a && r.method === 'FedShield')!;
      return {
        alpha: `α = ${a}`,
        'FedAvg Acc': fa.accuracy,
        'FedShield Acc': fs.accuracy,
        'FedAvg FPR': fa.fpr,
        'FedShield FPR': fs.fpr,
        'FedAvg AUC': fa.auc,
        'FedShield AUC': fs.auc,
      };
    });
  }, []);

  const getCellStyle = (metric: HeatMetric, val: number) => {
    if (metric === 'fpr') {
      if (val >= 30) return 'bg-rose-500/45 text-rose-100 border-rose-400/40';
      if (val >= 12) return 'bg-amber-500/35 text-amber-100 border-amber-400/35';
      if (val >= 7) return 'bg-yellow-500/18 text-yellow-100 border-yellow-400/20';
      return 'bg-emerald-500/25 text-emerald-100 border-emerald-400/30';
    }
    // Higher is better (accuracy, auc, recall)
    if (val < 55) return 'bg-rose-500/45 text-rose-100 border-rose-400/40';
    if (val < 70) return 'bg-amber-500/30 text-amber-100 border-amber-400/30';
    if (val < 80) return 'bg-cyan-500/20 text-cyan-100 border-cyan-400/25';
    return 'bg-emerald-500/28 text-emerald-100 border-emerald-400/35';
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Tables III, V – XI, XIII · 165 Verified Experimental Runs"
        title="Benchmark & Ablation Suite"
        subtitle="Explore every experimental table from the FedShield paper as interactive visualizations — including expert-computed Implied Recall & Precision under poisoning attacks."
        right={
          <button
            onClick={exportBenchmarksCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/40"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        }
      />

      <SegmentedTabs
        value={subTab}
        onChange={(v) => setSubTab(v as BenchTab)}
        options={[
          { id: 'poison', label: 'Poisoning Matrix', badge: 'VI·VIII·IX' },
          { id: 'clean', label: 'Clean & Literature', badge: 'III·V' },
          { id: 'ablation', label: 'Ablation Study', badge: 'X' },
          { id: 'hetero', label: 'Non-IID Dirichlet α', badge: 'XI' },
          { id: 'latency', label: 'Latency & Scaling', badge: 'XIII' },
        ]}
      />

      {/* Poisoning Heatmap */}
      {subTab === 'poison' && (
        <div className="space-y-6">
          <GlassCard className="p-5">
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Multi-Metric Poisoning Robustness Heatmap
                </h2>
                <p className="text-xs text-slate-400">
                  Switch metrics to see how accuracy alone can mislead — especially on Median &amp; Trimmed Mean under Sign 40%.
                </p>
              </div>
              <SegmentedTabs
                value={heatMetric}
                onChange={(v) => setHeatMetric(v as HeatMetric)}
                options={[
                  { id: 'accuracy', label: 'Accuracy' },
                  { id: 'fpr', label: 'FPR (↓ better)' },
                  { id: 'auc', label: 'AUC' },
                  { id: 'recall', label: 'Implied Recall*' },
                ]}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-separate border-spacing-1.5 text-xs">
                <thead>
                  <tr>
                    <th className="px-3 py-2 text-left font-mono text-[11px] uppercase tracking-wider text-slate-400">
                      Method
                    </th>
                    {ATTACK_SCENARIOS.map((s) => (
                      <th key={s.key} className="px-2 py-2 text-center font-mono text-[11px] text-slate-300">
                        <div>{s.short}</div>
                        <div className="text-[9px] font-normal text-slate-500">{s.group}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {METHODS.map((m) => (
                    <tr key={m}>
                      <td className="rounded-lg bg-white/[0.03] px-3 py-2.5 font-medium text-white">
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: METHOD_COLORS[m] }}
                          />
                          {METHOD_LABELS[m]}
                        </span>
                      </td>
                      {ATTACK_SCENARIOS.map((s) => {
                        const acc = TABLE_VI_ACCURACY[m][s.key];
                        const fpr = TABLE_VIII_FPR[m][s.key];
                        const auc = TABLE_IX_AUC[m][s.key];
                        const rec = computeImpliedRecall(acc.mean, fpr);
                        const val =
                          heatMetric === 'accuracy'
                            ? acc.mean
                            : heatMetric === 'fpr'
                            ? fpr
                            : heatMetric === 'auc'
                            ? auc
                            : rec;
                        return (
                          <td
                            key={s.key}
                            className={`rounded-lg border px-2 py-2.5 text-center font-mono tabular-nums transition-transform hover:scale-[1.03] ${getCellStyle(
                              heatMetric,
                              val
                            )}`}
                          >
                            <div className="text-sm font-bold">{val.toFixed(2)}%</div>
                            {heatMetric === 'accuracy' && acc.std !== undefined && (
                              <div className="text-[10px] opacity-75">±{acc.std.toFixed(2)}</div>
                            )}
                            {heatMetric === 'recall' && (
                              <div className="text-[10px] opacity-75">
                                P: {computeImpliedPrecision(acc.mean, fpr).toFixed(1)}%
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-500/[0.07] p-3.5 text-xs text-slate-200">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
              <div>
                <strong className="text-cyan-200">*Lead Reviewer Insight (Back-Calculated from KDDTest+ N=9,711, P=12,833):</strong>{' '}
                Under <span className="font-mono text-white">Sign 40%</span>, Coordinate Median’s accuracy rose from 76.25% → <span className="font-mono text-emerald-300">83.41%</span> not just from threshold shifting — its implied recall surged from <span className="font-mono">62.88% → 84.15%</span> AND AUC jumped <span className="font-mono text-emerald-300">+2.67 pts</span> (90.25% → 92.92%), because KDDTest+ has higher attack share (56.9%) &amp; 16× more R2L records. However, its <span className="font-mono text-amber-300">17.57% FPR</span> creates severe analyst fatigue compared to FedShield’s <span className="font-mono text-cyan-200">6.58% FPR</span>.
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Clean + Literature */}
      {subTab === 'clean' && (
        <div className="space-y-6">
          <GlassCard className="p-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Table V · Clean Performance Without Attackers (KDDTest+)
            </h2>
            <p className="mb-4 text-xs text-slate-400">
              Mean of 3 seeds (0, 1, 2). Note why Trimmed Mean and Multi-Krum report identical values: with f = 0 both reduce to unweighted mean.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 font-mono text-[10.5px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-3">Method</th>
                    <th className="py-2.5 px-3 text-right">Accuracy</th>
                    <th className="py-2.5 px-3 text-right">Precision</th>
                    <th className="py-2.5 px-3 text-right">Recall</th>
                    <th className="py-2.5 px-3 text-right">F1</th>
                    <th className="py-2.5 px-3 text-right">FPR (↓)</th>
                    <th className="py-2.5 pl-3 text-right">AUC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {TABLE_V_CLEAN.map((r) => {
                    const isOurs = r.key === 'FedShield';
                    return (
                      <tr key={r.key} className={isOurs ? 'bg-emerald-500/10' : 'hover:bg-white/[0.03]'}>
                        <td className="py-3 pr-3 font-sans font-semibold text-white">
                          {r.method}{' '}
                          {isOurs && <Badge tone="emerald" className="ml-1.5">Lowest FPR</Badge>}
                        </td>
                        <td className="py-3 px-3 text-right text-white">
                          {r.accuracy.toFixed(2)}±{r.std.toFixed(2)}%
                        </td>
                        <td className={`py-3 px-3 text-right ${isOurs ? 'text-emerald-300 font-bold' : 'text-slate-300'}`}>
                          {r.precision.toFixed(2)}%
                        </td>
                        <td className="py-3 px-3 text-right text-slate-300">{r.recall.toFixed(2)}%</td>
                        <td className="py-3 px-3 text-right text-slate-300">{r.f1.toFixed(2)}%</td>
                        <td className={`py-3 px-3 text-right ${isOurs ? 'text-emerald-300 font-bold' : 'text-slate-300'}`}>
                          {r.fpr.toFixed(2)}%
                        </td>
                        <td className="py-3 pl-3 text-right text-cyan-200">{r.auc.toFixed(2)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Table III · Architectural Comparison in Literature
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 font-mono text-[10.5px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3">Method</th>
                    <th className="py-2 px-3">Core Idea</th>
                    <th className="py-2 px-3 text-center">Needs Attacker Count?</th>
                    <th className="py-2 px-3 text-center">Needs Server Data?</th>
                    <th className="py-2 pl-3">Main Weakness</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {ARCHITECTURE_TABLE.map((row) => {
                    const ours = row.method.includes('FedShield');
                    return (
                      <tr key={row.method} className={ours ? 'bg-cyan-500/10' : ''}>
                        <td className="py-3 pr-3 font-semibold text-white">{row.method}</td>
                        <td className="py-3 px-3 text-slate-300">{row.idea}</td>
                        <td className="py-3 px-3 text-center">
                          <Badge tone={row.needsF === 'No' ? 'emerald' : 'amber'}>{row.needsF}</Badge>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <Badge tone={row.needsServerData === 'No' ? 'emerald' : 'rose'}>
                            {row.needsServerData}
                          </Badge>
                        </td>
                        <td className="py-3 pl-3 text-slate-400">{row.weakness}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Ablation */}
      {subTab === 'ablation' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <GlassCard className="p-5 xl:col-span-8">
            <h2 className="font-display text-lg font-semibold text-white">
              Table X · Ablation Study (40% Attackers)
            </h2>
            <p className="mb-4 text-xs text-slate-400">
              Removing either component collapses defence under sign reversal by ~9 percentage points.
            </p>
            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={TABLE_X_ABLATION} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="variant" stroke="#64748b" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                  <YAxis domain={[60, 82]} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<GlassTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                  <Bar dataKey="None" name="Clean (None)" fill="#52525b" radius={[2, 2, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="Flip" name="Label Flip 40%" fill="#a1a1aa" radius={[2, 2, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="Sign" name="Sign Reversal 40%" fill="#e11d48" radius={[2, 2, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="Noise" name="Random Noise 40%" fill="#38bdf8" radius={[2, 2, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard className="flex flex-col justify-between gap-4 p-5 xl:col-span-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
                <Layers className="h-4 w-4 text-cyan-300" /> Why Both Parts Are Mandatory
              </div>
              <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 p-3 text-xs text-slate-200">
                <div className="font-mono font-semibold text-rose-300">Clipping Only → 68.89%</div>
                Bounds the attacker magnitude to median norm <span className="font-mono">m</span>, but reversed updates still pull the global model strictly backwards every round.
              </div>
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-slate-200">
                <div className="font-mono font-semibold text-amber-300">Direction Only → 68.93%</div>
                Without clipping first, −4× amplified malicious updates corrupt the coordinate-wise median reference <span className="font-mono">r</span> itself before cosine scoring runs!
              </div>
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-slate-200">
                <div className="font-mono font-semibold text-emerald-300">FedShield (Both) → 77.93% (+9.04%)</div>
                Norm clipping protects the reference <span className="font-mono">r</span>; cosine gating zeroes out opposing directions.
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Heterogeneity */}
      {subTab === 'hetero' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <GlassCard className="p-5 xl:col-span-8">
            <h2 className="font-display text-lg font-semibold text-white">
              Table XI · Effect of Dirichlet Non-IID Concentration (α)
            </h2>
            <p className="mb-4 text-xs text-slate-400">
              Smaller α = drastically skewed institutions (e.g., one site sees mostly DoS, another mostly normal).
            </p>
            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={heteroChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="alpha" stroke="#64748b" tick={{ fill: '#cbd5e1', fontSize: 12, fontFamily: 'JetBrains Mono' }} />
                  <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<GlassTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                  <Bar dataKey="FedAvg Acc" fill="#52525b" radius={[2, 2, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="FedShield Acc" fill="#38bdf8" radius={[2, 2, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="FedAvg FPR" fill="#71717a" radius={[2, 2, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="FedShield FPR" fill="#e11d48" radius={[2, 2, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard className="p-5 xl:col-span-4 flex flex-col gap-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <div className="font-semibold text-amber-200">Extreme Non-IID Caveat (α = 0.1)</div>
                FedShield reached <span className="font-mono">79.81%</span> accuracy vs <span className="font-mono">75.72%</span> FedAvg, but FPR jumped from <span className="font-mono">5.09% → 14.17%</span> while AUC stayed flat (<span className="font-mono">91.80% → 91.96%</span>). Do not misread it as pure detection gain!
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase text-slate-400">
                    <th className="py-1.5 text-left">α / Method</th>
                    <th className="py-1.5 text-right">Acc</th>
                    <th className="py-1.5 text-right">FPR</th>
                    <th className="py-1.5 text-right">AUC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {TABLE_XI_HETEROGENEITY.map((r, i) => (
                    <tr key={i} className={r.method === 'FedShield' ? 'text-emerald-200' : 'text-slate-400'}>
                      <td className="py-1.5">{r.alpha} · {r.method}</td>
                      <td className="py-1.5 text-right">{r.accuracy.toFixed(2)}</td>
                      <td className="py-1.5 text-right">{r.fpr.toFixed(2)}</td>
                      <td className="py-1.5 text-right">{r.auc.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Latency & Scaling */}
      {subTab === 'latency' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <GlassCard className="p-5 xl:col-span-7">
            <h2 className="font-display text-lg font-semibold text-white">
              Table XIII · Projected Server Aggregation Time / Round
            </h2>
            <p className="mb-4 text-xs text-slate-400">
              Anchored to paper single-core benchmarks (K=20, d=7,937). Move sliders to project enterprise scale!
            </p>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scaledLatency} layout="vertical" margin={{ top: 4, right: 24, left: 20, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} tickFormatter={(v) => `${v}ms`} />
                  <YAxis type="category" dataKey="method" stroke="#64748b" width={105} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                  <Tooltip content={<GlassTooltip suffix=" ms" />} />
                  <Bar dataKey="projectedMs" name="Agg Time / Round" radius={[0, 6, 6, 0]} maxBarSize={28}>
                    {scaledLatency.map((r, i) => (
                      <Cell key={i} fill={METHOD_COLORS[r.key]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard className="flex flex-col gap-5 p-5 xl:col-span-5">
            <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Clock className="h-4 w-4 text-cyan-300" /> Enterprise Scaling Estimator
            </div>
            <div>
              <div className="mb-1 flex justify-between font-mono text-xs">
                <span className="text-slate-400">Participating Clients (K)</span>
                <span className="text-cyan-300 font-semibold">{scaleK}</span>
              </div>
              <input type="range" min={10} max={500} step={10} value={scaleK} onChange={(e) => setScaleK(Number(e.target.value))} className="studio-slider w-full" />
            </div>
            <div>
              <div className="mb-1 flex justify-between font-mono text-xs">
                <span className="text-slate-400">Model Parameters (d)</span>
                <span className="text-indigo-300 font-semibold">{scaleD.toLocaleString()}</span>
              </div>
              <input type="range" min={5000} max={250000} step={5000} value={scaleD} onChange={(e) => setScaleD(Number(e.target.value))} className="studio-slider w-full" />
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-slate-300 space-y-2">
              <div>
                At <span className="font-mono text-white">K = {scaleK}</span>, <span className="font-mono text-white">d = {scaleD.toLocaleString()}</span>:
              </div>
              <div className="font-mono text-[11px] text-emerald-300">
                FedShield ≈ {scaledLatency.find((r) => r.key === 'FedShield')?.projectedMs} ms / round
              </div>
              <div className="font-mono text-[11px] text-sky-300">
                Multi-Krum (O(K²d)) ≈ {scaledLatency.find((r) => r.key === 'MultiKrum')?.projectedMs} ms / round
              </div>
              <p className="text-[11px] text-slate-400">
                Notice how Multi-Krum grows quadratically with K and overtakes FedShield at large consortium sizes!
              </p>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
};
