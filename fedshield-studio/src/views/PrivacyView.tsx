import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calculator, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TABLE_XII_PRIVACY } from '../data/paperData';
import { computeOptimalRDP, computePrivacyVsClientsCurve } from '../engine/mathUtils';
import { Badge, GlassCard, GlassTooltip, SectionHeader, SegmentedTabs } from '../components/GlassUI';

export const PrivacyView: React.FC = () => {
  const [clientsK, setClientsK] = useState(20);
  const [roundsT, setRoundsT] = useState(25);
  const [noiseZ, setNoiseZ] = useState(2.0);
  const [deltaExp, setDeltaExp] = useState(-5);
  const [sensMode, setSensMode] = useState<'add_remove' | 'replacement'>('add_remove');

  const delta = Math.pow(10, deltaExp);
  const sensFactor: 1 | 2 = sensMode === 'add_remove' ? 1 : 2;

  // Paper baseline RDP calculation (scaled slightly if user changes K? Keep exact Eq. 8 + separate scaling chart)
  const rdp = useMemo(
    () => computeOptimalRDP(roundsT, noiseZ, delta, sensFactor),
    [roundsT, noiseZ, delta, sensFactor]
  );

  const scalingCurve = useMemo(
    () => computePrivacyVsClientsCurve(roundsT, noiseZ, delta, sensFactor),
    [roundsT, noiseZ, delta, sensFactor]
  );

  const atSelectedK = useMemo(() => {
    const scaledZ = noiseZ * Math.sqrt(clientsK / 20);
    return computeOptimalRDP(roundsT, scaledZ, delta, sensFactor);
  }, [clientsK, roundsT, noiseZ, delta, sensFactor]);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Eq. (6) – Eq. (8) · Table XII & Fig. 4 · Client-Level RDP"
        title="Differential Privacy & RDP Accountant"
        subtitle="Proves why reporting accuracy alone hides severe privacy-utility degradation, and lets you calculate exact (ε, δ)-DP budgets across consortium sizes K = 10 to 1,000."
      />

      {/* Signature Paper Chart: Flat Accuracy vs Collapsing AUC */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <GlassCard className="p-5 xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Fig. 4 · Accuracy Stays Flat While Ranking AUC Collapses
              </h2>
              <p className="text-xs text-slate-400">
                Fixed clipping C = 1, δ = 10⁻⁵, 25 rounds (equal-weight clipped mean, separate from robust mode).
              </p>
            </div>
            <Badge tone="rose">AUC Δ: −10.96 pts</Badge>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={TABLE_XII_PRIVACY} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="aucDrop" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#64748b"
                  tick={{ fill: '#cbd5e1', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  domain={[72, 95]}
                  stroke="#64748b"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip content={<GlassTooltip />} />
                <Area type="monotone" dataKey="auc" fill="url(#aucDrop)" stroke="none" legendType="none" tooltipType="none" />
                <Line type="monotone" dataKey="accuracy" name="Accuracy (@ 0.5)" stroke="#e4e4e7" strokeWidth={2.2} dot={{ r: 3.5, fill: '#e4e4e7' }} />
                <Line type="monotone" dataKey="f1" name="F1 Score" stroke="#71717a" strokeWidth={1.6} strokeDasharray="4 4" dot={{ r: 2.5, fill: '#71717a' }} />
                <Line type="monotone" dataKey="auc" name="AUC (Ranking Quality)" stroke="#e11d48" strokeWidth={2.5} dot={{ r: 4, fill: '#e11d48' }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5"><span className="h-[2px] w-3 bg-zinc-200" /> Accuracy (@ 0.5)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-[2px] w-3 bg-zinc-500" /> F1 Score</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-[2px] w-3 bg-rose-500" /> AUC (Ranking Quality)</span>
          </div>
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-100">
            <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Notice that <span className="font-mono text-white">z = 0</span> (clipping alone, no noise) gives AUC <span className="font-mono">90.83%</span> vs unclipped FedAvg <span className="font-mono">91.58%</span> (−0.75 pts). Adding noise to <span className="font-mono">z = 4</span> leaves accuracy at <span className="font-mono">76.51%</span> while destroying ranking ability to <span className="font-mono text-rose-300">79.87%</span>!
            </span>
          </div>
        </GlassCard>

        {/* Table XII Breakdown */}
        <GlassCard className="flex flex-col justify-between p-5 xl:col-span-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Table XII · Exact Paper Privacy Budget
            </h2>
            <p className="mb-3 text-xs text-slate-400">
              Optimal continuous Rényi order α* verified independently against Eq. (8).
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase text-slate-400">
                    <th className="py-2 text-left">z</th>
                    <th className="py-2 text-right">ε (Eq. 8)</th>
                    <th className="py-2 text-right">Acc</th>
                    <th className="py-2 text-right">F1</th>
                    <th className="py-2 text-right">AUC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {TABLE_XII_PRIVACY.map((row) => (
                    <tr key={row.z} className="hover:bg-white/[0.03]">
                      <td className="py-2.5 text-white">{row.z}</td>
                      <td className="py-2.5 text-right">
                        {row.epsilon === null ? (
                          <Badge tone="slate">No DP</Badge>
                        ) : (
                          <span className={row.epsilon > 20 ? 'text-rose-300 font-bold' : 'text-amber-300 font-bold'}>
                            {row.epsilon.toFixed(1)}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right text-sky-300">{row.accuracy.toFixed(2)}%</td>
                      <td className="py-2.5 text-right text-slate-300">{row.f1.toFixed(2)}%</td>
                      <td className="py-2.5 text-right text-rose-200 font-semibold">{row.auc.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-indigo-400/25 bg-indigo-500/10 p-3.5 text-xs text-slate-200">
            <div className="mb-1 flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase text-indigo-300">
              <Lock className="h-3.5 w-3.5" /> Architectural Trade-off
            </div>
            Robust mode (<span className="font-mono">A_shield</span>) and DP mode (<span className="font-mono">A_dp</span>) are intentionally separate because data-dependent median/cosine weights break simple <span className="font-mono">Δ₂ = C/K</span> global sensitivity.
          </div>
        </GlassCard>
      </div>

      {/* Live Interactive RDP Accountant */}
      <GlassCard strong className="p-6">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 font-display text-xl font-semibold text-white">
              <Calculator className="h-5 w-5 text-cyan-300" />
              Live Rényi Differential Privacy (RDP) Accountant
            </div>
            <p className="text-xs text-slate-400">
              Compute ε = min<sub>α&gt;1</sub> [ Tα / (2z_eff²) + ln(1/δ) / (α − 1) ] — includes add/remove vs replacement adjacency toggle!
            </p>
          </div>
          <SegmentedTabs
            value={sensMode}
            onChange={(v) => setSensMode(v as 'add_remove' | 'replacement')}
            options={[
              { id: 'add_remove', label: 'Add/Remove (C/K)', badge: 'Paper Eq. 7' },
              { id: 'replacement', label: 'Replacement (2C/K)', badge: 'Strict' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Sliders */}
          <div className="space-y-4 xl:col-span-4">
            <div>
              <div className="mb-1 flex justify-between font-mono text-xs">
                <span className="text-slate-400">Noise Multiplier (z)</span>
                <span className="text-cyan-300 font-semibold">{noiseZ.toFixed(1)}</span>
              </div>
              <input type="range" min={0.5} max={8} step={0.1} value={noiseZ} onChange={(e) => setNoiseZ(Number(e.target.value))} className="studio-slider w-full" />
            </div>
            <div>
              <div className="mb-1 flex justify-between font-mono text-xs">
                <span className="text-slate-400">Communication Rounds (T)</span>
                <span className="text-indigo-300 font-semibold">{roundsT}</span>
              </div>
              <input type="range" min={5} max={100} step={5} value={roundsT} onChange={(e) => setRoundsT(Number(e.target.value))} className="studio-slider w-full" />
            </div>
            <div>
              <div className="mb-1 flex justify-between font-mono text-xs">
                <span className="text-slate-400">Failure Probability (δ)</span>
                <span className="text-violet-300 font-semibold">10^{deltaExp}</span>
              </div>
              <input type="range" min={-7} max={-3} step={1} value={deltaExp} onChange={(e) => setDeltaExp(Number(e.target.value))} className="studio-slider w-full" />
            </div>
            <div>
              <div className="mb-1 flex justify-between font-mono text-xs">
                <span className="text-slate-400">Consortium Scale (K clients)</span>
                <span className="text-emerald-300 font-semibold">{clientsK}</span>
              </div>
              <input type="range" min={10} max={1000} step={10} value={clientsK} onChange={(e) => setClientsK(Number(e.target.value))} className="studio-slider w-full" />
            </div>

            {/* Result Cards */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="font-mono text-[10px] uppercase text-slate-400">Paper K=20 ε</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums" style={{ color: rdp.gradeColor }}>
                  {rdp.epsilon.toFixed(2)}
                </div>
                <div className="font-mono text-[10px] text-slate-400">α* = {rdp.alpha.toFixed(2)} · {rdp.grade}</div>
              </div>
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3">
                <div className="font-mono text-[10px] uppercase text-emerald-300">Scaled K={clientsK} ε</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums" style={{ color: atSelectedK.gradeColor }}>
                  {atSelectedK.epsilon.toFixed(2)}
                </div>
                <div className="font-mono text-[10px] text-emerald-200/80">z_eff = {atSelectedK.effectiveZ.toFixed(2)} · {atSelectedK.grade}</div>
              </div>
            </div>

            {sensMode === 'replacement' && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-[11px] text-rose-100">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                <span>
                  Switching from Add/Remove (fixed K) to Replacement adjacency doubles sensitivity to <span className="font-mono">2C/K</span>, halving effective z!
                </span>
              </div>
            )}
          </div>

          {/* Scaling Curve */}
          <div className="xl:col-span-8">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Why Client-Level DP Needs Hundreds of Institutions (ε vs K)
              </div>
              <Badge tone="emerald">
                <ShieldCheck className="h-3 w-3" /> Target: ε ≤ 3
              </Badge>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scalingCurve} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" stroke="#64748b" tick={{ fill: '#cbd5e1', fontSize: 11, fontFamily: 'JetBrains Mono' }} label={{ value: 'Participating Clients (K)', position: 'insideBottom', offset: -2, fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis domain={[0, 'auto']} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                  <Tooltip content={<GlassTooltip suffix=" ε" labelPrefix="K = " />} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="circle" />
                  <ReferenceLine
                    y={3}
                    stroke="#10b981"
                    strokeDasharray="5 4"
                    label={{ value: 'Strong DP Target (ε = 3)', fill: '#6ee7b7', fontSize: 10, position: 'insideTopRight' }}
                  />
                  <Line type="monotone" dataKey="epsilonSqrt" name="√K Noise Dilution (Realistic)" stroke="#38bdf8" strokeWidth={2.3} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="epsilonLinear" name="Linear K Dilution (Optimistic)" stroke="#a1a1aa" strokeWidth={1.8} strokeDasharray="4 4" dot={{ r: 2.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
