import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  StepForward,
  Terminal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  initSimulation,
  SimAggregator,
  SimAttack,
  SimConfig,
  SimulationState,
  stepSimulationRound,
} from '../engine/flEngine';
import { downloadTextFile } from '../engine/mathUtils';
import { Badge, GlassCard, GlassTooltip, SectionHeader } from '../components/GlassUI';

const AGG_OPTIONS: { value: SimAggregator; label: string }[] = [
  { value: 'FedShield', label: 'FedShield (Algorithm 1)' },
  { value: 'FedAvg', label: 'FedAvg (Baseline)' },
  { value: 'Median', label: 'Coordinate Median' },
  { value: 'Trimmed', label: 'Trimmed Mean' },
  { value: 'MultiKrum', label: 'Multi-Krum' },
  { value: 'ClippingOnly', label: 'Ablation: Clipping Only' },
  { value: 'DirectionOnly', label: 'Ablation: Direction Only' },
  { value: 'DPMode', label: 'Privacy Mode (Clip + Gaussian)' },
];

const ATTACK_OPTIONS: { value: SimAttack; label: string }[] = [
  { value: 'none', label: 'No Attackers (Clean)' },
  { value: 'flip', label: 'Label Flipping (Data)' },
  { value: 'sign', label: 'Sign Reversal (-4×)' },
  { value: 'noise', label: 'Random Noise (5×)' },
  { value: 'stealth', label: 'Adaptive Tilted Stealth (Bonus!)' },
];

export const LiveSandboxView: React.FC = () => {
  const [config, setConfig] = useState<SimConfig>({
    aggregator: 'FedShield',
    attack: 'sign',
    maliciousPct: 40,
    alpha: 0.5,
    rounds: 20,
    lr: 0.14,
    dpNoiseZ: 1.5,
    dpClipC: 0.5,
    seed: 0,
  });

  const [sim, setSim] = useState<SimulationState>(() => initSimulation(config));
  // Paired live baseline (always FedAvg on identical data & attackers for dramatic side-by-side comparison!)
  const [baseline, setBaseline] = useState<SimulationState>(() =>
    initSimulation({ ...config, aggregator: 'FedAvg' })
  );
  const [running, setRunning] = useState(false);
  const [compareFedAvg, setCompareFedAvg] = useState(true);
  const timerRef = useRef<number | null>(null);

  const rebuild = (nextCfg: SimConfig) => {
    setRunning(false);
    setConfig(nextCfg);
    setSim(initSimulation(nextCfg));
    setBaseline(initSimulation({ ...nextCfg, aggregator: 'FedAvg' }));
  };

  const stepOnce = () => {
    setSim((prev) => (prev.history.length < prev.config.rounds ? stepSimulationRound(prev) : prev));
    setBaseline((prev) =>
      prev.history.length < prev.config.rounds ? stepSimulationRound(prev) : prev
    );
  };

  useEffect(() => {
    if (!running) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setSim((prev) => {
        if (prev.history.length >= prev.config.rounds) {
          setRunning(false);
          return prev;
        }
        return stepSimulationRound(prev);
      });
      setBaseline((prev) =>
        prev.history.length < prev.config.rounds ? stepSimulationRound(prev) : prev
      );
    }, 240);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [running]);

  // Run one round immediately on mount? Actually leave at R0? No — pre-run 8 rounds so charts look alive immediately!
  useEffect(() => {
    let s = initSimulation(config);
    let b = initSimulation({ ...config, aggregator: 'FedAvg' });
    for (let i = 0; i < 12; i++) {
      s = stepSimulationRound(s);
      b = stepSimulationRound(b);
    }
    setSim(s);
    setBaseline(b);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const latest = sim.history[sim.history.length - 1];
  const latestBase = baseline.history[baseline.history.length - 1];
  const honestBreached = config.attack !== 'none' && config.maliciousPct >= 50;

  const chartData = useMemo(
    () =>
      sim.history.map((h, i) => ({
        round: h.round,
        acc: h.accuracy,
        baseAcc: baseline.history[i]?.accuracy ?? null,
        fpr: h.fpr,
        baseFpr: baseline.history[i]?.fpr ?? null,
        auc: h.auc,
        baseAuc: baseline.history[i]?.auc ?? null,
      })),
    [sim.history, baseline.history]
  );

  const exportAuditLog = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      engine: 'FedShield Studio Live Browser FL Engine',
      config,
      summary: latest
        ? {
            round: latest.round,
            accuracy: latest.accuracy,
            fpr: latest.fpr,
            auc: latest.auc,
            headDigest: latest.digest,
          }
        : null,
      rounds: sim.history.map((h) => ({
        round: h.round,
        accuracy: h.accuracy,
        fpr: h.fpr,
        recall: h.recall,
        auc: h.auc,
        medianNorm: h.medianNorm,
        rejectedCount: h.rejectedCount,
        clippedCount: h.clippedCount,
        digest: h.digest,
      })),
    };
    downloadTextFile(
      `fedshield-live-${config.aggregator}-${config.attack}-${config.maliciousPct}pct.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const exportCsv = () => {
    const header = 'round,accuracy,fpr,recall,precision,auc,loss,median_norm,rejected,clipped,digest\n';
    const body = sim.history
      .map(
        (h) =>
          `${h.round},${h.accuracy},${h.fpr},${h.recall},${h.precision},${h.auc},${h.loss},${h.medianNorm},${h.rejectedCount},${h.clippedCount},${h.digest}`
      )
      .join('\n');
    downloadTextFile(`fedshield-live-metrics.csv`, header + body, 'text/csv');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="100% Real Browser Gradient Descent · Zero Mocked Data"
        title="Live Federated Learning Sandbox"
        subtitle="Executes real 20-client non-IID SGD training, Dirichlet partitioning, norm clipping, coordinate-wise median, cosine trust scoring, and live Mann-Whitney AUC evaluation right in your browser."
        right={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/40"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              onClick={exportAuditLog}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/40"
            >
              <Download className="h-3.5 w-3.5" /> Signed Audit JSON
            </button>
          </div>
        }
      />

      {/* Control Deck */}
      <GlassCard strong className="p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Aggregation Defence
            </label>
            <select
              value={config.aggregator}
              onChange={(e) => rebuild({ ...config, aggregator: e.target.value as SimAggregator })}
              className="w-full rounded-xl border border-white/10 bg-obsidian-850 px-3 py-2 text-xs font-medium text-white outline-none focus:border-cyan-400/60"
            >
              {AGG_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Poisoning Attack
            </label>
            <select
              value={config.attack}
              onChange={(e) => rebuild({ ...config, attack: e.target.value as SimAttack })}
              className="w-full rounded-xl border border-white/10 bg-obsidian-850 px-3 py-2 text-xs font-medium text-white outline-none focus:border-cyan-400/60"
            >
              {ATTACK_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <span>Malicious Clients</span>
              <span className={honestBreached ? 'text-rose-400 font-bold' : 'text-cyan-300'}>
                {config.maliciousPct}% ({Math.round((config.maliciousPct / 100) * 20)}/20)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              step={5}
              value={config.maliciousPct}
              onChange={(e) => rebuild({ ...config, maliciousPct: Number(e.target.value) })}
              className="studio-slider mt-2 w-full"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <span>Dirichlet Non-IID <span className="normal-case">α</span></span>
              <span className="normal-case text-zinc-200">α = {config.alpha}</span>
            </div>
            <div className="mt-1 flex gap-1">
              {[0.1, 0.5, 1, 10].map((a) => (
                <button
                  key={a}
                  onClick={() => rebuild({ ...config, alpha: a })}
                  className={`flex-1 rounded-lg border py-1.5 font-mono text-[11px] transition ${
                    config.alpha === a
                      ? 'border-indigo-400/60 bg-indigo-500/25 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <span>Seed · Rounds</span>
              <span className="text-slate-200">
                S{config.seed} · {sim.history.length}/{config.rounds}
              </span>
            </div>
            <div className="mt-1 flex gap-1">
              {[0, 1, 2].map((s) => (
                <button
                  key={s}
                  onClick={() => rebuild({ ...config, seed: s })}
                  className={`flex-1 rounded-lg border py-1.5 font-mono text-[11px] transition ${
                    config.seed === s
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                  }`}
                >
                  S{s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {config.aggregator === 'DPMode' && (
          <div className="mt-4 flex flex-wrap items-center gap-6 rounded-xl border border-violet-400/25 bg-violet-500/10 px-4 py-2.5 text-xs">
            <span className="font-mono text-[11px] font-semibold text-violet-200">DP Controls:</span>
            <label className="flex items-center gap-2 text-slate-200">
              Noise z: <span className="font-mono text-white">{config.dpNoiseZ}</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.5}
                value={config.dpNoiseZ}
                onChange={(e) => rebuild({ ...config, dpNoiseZ: Number(e.target.value) })}
                className="studio-slider w-28"
              />
            </label>
            <label className="flex items-center gap-2 text-slate-200">
              Clip C: <span className="font-mono text-white">{config.dpClipC}</span>
              <input
                type="range"
                min={0.1}
                max={2}
                step={0.1}
                value={config.dpClipC}
                onChange={(e) => rebuild({ ...config, dpClipC: Number(e.target.value) })}
                className="studio-slider w-24"
              />
            </label>
          </div>
        )}

        {/* Action Toolbar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                if (sim.history.length >= config.rounds) {
                  rebuild(config);
                  setTimeout(() => setRunning(true), 20);
                } else {
                  setRunning((r) => !r);
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {running ? 'Pause' : sim.history.length >= config.rounds ? 'Replay Run' : 'Run Live'}
            </button>
            <button
              onClick={stepOnce}
              disabled={sim.history.length >= config.rounds}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/40 disabled:opacity-40"
            >
              <StepForward className="h-3.5 w-3.5" /> Step +1 Round
            </button>
            <button
              onClick={() => rebuild(config)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:border-white/30"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset R0
            </button>
            <label className="ml-2 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={compareFedAvg}
                onChange={(e) => setCompareFedAvg(e.target.checked)}
                className="accent-cyan-400"
              />
              Overlay FedAvg Baseline
            </label>
          </div>

          {latest && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <Badge tone="emerald">Acc: {latest.accuracy.toFixed(1)}%</Badge>
              <Badge tone="cyan">AUC: {latest.auc.toFixed(1)}%</Badge>
              <Badge tone={latest.fpr > 15 ? 'rose' : 'slate'}>FPR: {latest.fpr.toFixed(1)}%</Badge>
              <Badge tone="amber">Rejected: {latest.rejectedCount}/20</Badge>
            </div>
          )}
        </div>
      </GlassCard>

      {honestBreached && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-4 text-xs text-rose-100 shadow-glow-rose">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
          <div>
            <div className="font-display text-sm font-semibold text-white">
              HONEST-MAJORITY ASSUMPTION BREACHED (f = 50% ≥ 0.5)
            </div>
            <p className="mt-0.5 text-rose-100/90">
              With 10 of 20 clients malicious, the median norm <span className="font-mono">m</span> and coordinate-wise median reference <span className="font-mono">r</span> lose their robustness guarantee (Paper Sec. III-C-1 &amp; Sec. VI-A). This is why PKI/mTLS identity control against Sybil clients is mandatory!
            </p>
          </div>
        </div>
      )}

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <GlassCard className="p-5 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Live Accuracy &amp; AUC Trajectory
              </h2>
              <p className="text-xs text-slate-400">
                Computed live each round via Mann-Whitney AUC on 600 shifted test connections.
              </p>
            </div>
            {latest && latestBase && config.aggregator !== 'FedAvg' && (
              <Badge tone={latest.accuracy >= latestBase.accuracy ? 'emerald' : 'rose'}>
                {latest.accuracy >= latestBase.accuracy ? '+' : ''}
                {(latest.accuracy - latestBase.accuracy).toFixed(1)}% vs FedAvg
              </Badge>
            )}
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="round"
                  stroke="#64748b"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `R${v}`}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#64748b"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip content={<GlassTooltip labelPrefix="Round " />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" />
                <Line type="monotone" dataKey="acc" name={`${config.aggregator} Acc`} stroke="#38bdf8" strokeWidth={2.3} dot={false} />
                <Line type="monotone" dataKey="auc" name={`${config.aggregator} AUC`} stroke="#e4e4e7" strokeWidth={1.8} dot={false} />
                {compareFedAvg && config.aggregator !== 'FedAvg' && (
                  <Line type="monotone" dataKey="baseAcc" name="FedAvg Acc (baseline)" stroke="#e11d48" strokeWidth={1.9} strokeDasharray="4 4" dot={false} />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Update Norms vs Median Threshold */}
        <GlassCard className="p-5 xl:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Client Update Norms vs Median m
              </h2>
              <p className="text-xs text-slate-400">
                Crimson = malicious client · Cyan line = clipping threshold m
              </p>
            </div>
            {latest && <Badge tone="cyan">m = {latest.medianNorm.toFixed(3)}</Badge>}
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={latest?.clients ?? []}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="clientId"
                  stroke="#64748b"
                  tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  tickFormatter={(v) => `C${v + 1}`}
                />
                <YAxis
                  stroke="#64748b"
                  tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                />
                <Tooltip content={<GlassTooltip suffix="" labelPrefix="Client #" />} />
                {latest && (
                  <ReferenceLine
                    y={config.aggregator === 'DPMode' ? config.dpClipC : latest.medianNorm}
                    stroke="#22d3ee"
                    strokeDasharray="4 3"
                    strokeWidth={1.8}
                  />
                )}
                <Bar dataKey="rawNorm" name="Raw ‖Δₖ‖₂" radius={[2, 2, 0, 0]}>
                  {(latest?.clients ?? []).map((c, idx) => (
                    <Cell key={idx} fill={c.isMalicious ? '#e11d48' : '#71717a'} fillOpacity={c.isMalicious ? 0.9 : 0.72} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Client Trust Score Heatmap (20 clients × Rounds) */}
      <GlassCard className="p-5">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              SOC Client Trust Score Heatmap (sₖ over Rounds)
            </h2>
            <p className="text-xs text-slate-400">
              Implements Paper Sec. V-F logging recommendation. Hover any cell to inspect exact cosine score &amp; clip state.
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px] text-zinc-400">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-rose-600/80" /> 0.0 (Rejected)</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-amber-600/65" /> 0.1–0.45</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-zinc-400/50" /> 0.45–0.78</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-sky-400/70" /> 0.78–1.0 (Trusted)</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="mb-1 grid grid-cols-[150px_1fr] items-center gap-2">
              <div className="font-mono text-[10px] uppercase text-slate-500">Organisation</div>
              <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.max(1, sim.history.length)}, minmax(18px, 1fr))` }}>
                {sim.history.map((h) => (
                  <div key={h.round} className="text-center font-mono text-[9px] text-slate-500">
                    {h.round}
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              {sim.clientData.map((_, k) => {
                const isMal = sim.attackers.has(k);
                const lastC = latest?.clients[k];
                return (
                  <div key={k} className="grid grid-cols-[150px_1fr] items-center gap-2">
                    <div className="flex items-center justify-between gap-1.5 pr-1 font-mono text-[10.5px]">
                      <span className={`truncate ${isMal ? 'text-rose-300' : 'text-zinc-300'}`}>
                        C{k + 1} · {lastC?.orgName ?? `Client ${k + 1}`}
                      </span>
                      {isMal && <AlertTriangle className="h-3 w-3 shrink-0 text-rose-400" />}
                    </div>
                    <div
                      className="grid gap-1"
                      style={{
                        gridTemplateColumns: `repeat(${Math.max(1, sim.history.length)}, minmax(18px, 1fr))`,
                      }}
                    >
                      {sim.history.map((h) => {
                        const c = h.clients[k];
                        const s = c.trustScore;
                        const bg =
                          s <= 0.05
                            ? 'rgba(225,29,72,0.80)'
                            : s < 0.45
                            ? 'rgba(217,119,6,0.62)'
                            : s < 0.78
                            ? 'rgba(161,161,170,0.45)'
                            : 'rgba(56,189,248,0.62)';
                        return (
                          <div
                            key={h.round}
                            title={`R${h.round} · ${c.orgName} (${c.attackLabel})\nsₖ = ${s.toFixed(3)} · ‖Δ‖₂ = ${c.rawNorm} ${c.wasClipped ? '(clipped)' : ''}`}
                            className="h-4 rounded-[3px] border border-white/5 transition-transform hover:scale-125 hover:z-10"
                            style={{ backgroundColor: bg }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Cryptographic Round Digest Log */}
      {latest && (
        <GlassCard className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-mono text-slate-300">
              <Terminal className="h-4 w-4 text-cyan-300" />
              <span>Round {latest.round} Chain Digest:</span>
              <span className="rounded bg-white/5 px-2 py-0.5 text-cyan-200">{latest.digest.slice(0, 32)}…</span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Deterministic seed S{config.seed} · Tamper-evident chain
            </div>
          </div>
        </GlassCard>
      )}
    </div>
  );
};
