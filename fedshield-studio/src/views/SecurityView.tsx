import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  GitCommit,
  History,
  RotateCcw,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import { AUDIT_NOTES, THREAT_MATRIX, ThreatRow } from '../data/paperData';
import { pseudoSha256 } from '../engine/mathUtils';
import { Badge, GlassCard, SectionHeader, SegmentedTabs } from '../components/GlassUI';

interface Checkpoint {
  round: number;
  version: string;
  acc: number;
  fpr: number;
  medianNorm: number;
  rejected: number;
  status: 'Verified' | 'Warning' | 'Suspicious';
  hash: string;
}

const INITIAL_CHECKPOINTS: Checkpoint[] = [
  { round: 20, version: 'v20-prod', acc: 77.62, fpr: 5.91, medianNorm: 0.34, rejected: 2, status: 'Verified', hash: pseudoSha256('fedshield-r20-verified') },
  { round: 21, version: 'v21-prod', acc: 77.81, fpr: 6.12, medianNorm: 0.35, rejected: 3, status: 'Verified', hash: pseudoSha256('fedshield-r21-verified') },
  { round: 22, version: 'v22-prod', acc: 77.95, fpr: 6.24, medianNorm: 0.33, rejected: 2, status: 'Verified', hash: pseudoSha256('fedshield-r22-verified') },
  { round: 23, version: 'v23-cand', acc: 76.10, fpr: 8.85, medianNorm: 0.62, rejected: 7, status: 'Warning', hash: pseudoSha256('fedshield-r23-warn') },
  { round: 24, version: 'v24-bad', acc: 64.40, fpr: 21.30, medianNorm: 1.48, rejected: 10, status: 'Suspicious', hash: pseudoSha256('fedshield-r24-breach') },
];

export const SecurityView: React.FC = () => {
  const [filter, setFilter] = useState<'All' | ThreatRow['status']>('All');
  const [activeVersion, setActiveVersion] = useState('v24-bad');
  const [rolledBack, setRolledBack] = useState(false);

  const filteredThreats = useMemo(
    () => (filter === 'All' ? THREAT_MATRIX : THREAT_MATRIX.filter((t) => t.status === filter)),
    [filter]
  );

  const statusTone = (s: ThreatRow['status']) => {
    switch (s) {
      case 'Tested':
        return 'emerald';
      case 'Enhanced':
        return 'cyan';
      case 'Assumed':
        return 'violet';
      case 'Partial':
        return 'amber';
      default:
        return 'rose';
    }
  };

  const handleRollback = (v: string) => {
    setActiveVersion(v);
    setRolledBack(v === 'v22-prod');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Table XIV · Incident Response · Principal Architect Audit"
        title="Threat Model, Rollback & Security Audit"
        subtitle="Separates what FedShield proves, what it assumes, and what remains open — plus an interactive model-version rollback console implementing Paper Sec. VI-B-4."
      />

      {/* Threat Matrix */}
      <GlassCard className="p-5">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Shield className="h-5 w-5 text-cyan-300" />
            Threat &amp; Treatment Matrix (Table XIV Extended)
          </div>
          <SegmentedTabs
            value={filter}
            onChange={(v) => setFilter(v as typeof filter)}
            options={[
              { id: 'All', label: 'All', badge: String(THREAT_MATRIX.length) },
              { id: 'Tested', label: 'Tested' },
              { id: 'Enhanced', label: 'Enhanced' },
              { id: 'Assumed', label: 'Assumed' },
              { id: 'Partial', label: 'Partial' },
              { id: 'Open', label: 'Open' },
            ]}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 font-mono text-[10.5px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-3">Threat</th>
                <th className="py-2.5 px-3">Vector</th>
                <th className="py-2.5 px-3">Treatment in FedShield</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 pl-3">Security Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredThreats.map((t) => (
                <tr key={t.threat} className="hover:bg-white/[0.03]">
                  <td className="py-3 pr-3 font-semibold text-white">{t.threat}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-400">{t.vector}</td>
                  <td className="py-3 px-3 text-slate-200">{t.treatment}</td>
                  <td className="py-3 px-3 text-center">
                    <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                  </td>
                  <td className="py-3 pl-3 text-slate-400">{t.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Model Registry & Rollback Simulator + Principal Architect Audit */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <GlassCard strong className="p-5 xl:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <History className="h-4 w-4 text-emerald-300" />
              Versioned Checkpoint &amp; Rollback Console
            </div>
            <Badge tone={activeVersion === 'v22-prod' ? 'emerald' : 'rose'}>
              Active: {activeVersion}
            </Badge>
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Simulated incident scenario (Paper Sec. VI-B-4): coordinated Sybil/adaptive attack hit round 24. Inspect SHA-256 chain digests and roll back safely.
          </p>

          <div className="space-y-2.5">
            {INITIAL_CHECKPOINTS.map((cp) => {
              const isActive = cp.version === activeVersion;
              return (
                <div
                  key={cp.version}
                  className={`flex flex-col gap-2 rounded-xl border p-3 transition sm:flex-row sm:items-center sm:justify-between ${
                    isActive
                      ? 'border-cyan-400/50 bg-cyan-500/10'
                      : cp.status === 'Suspicious'
                      ? 'border-rose-400/30 bg-rose-500/10'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <GitCommit className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-mono text-xs font-bold text-white">{cp.version}</span>
                      <Badge tone={cp.status === 'Verified' ? 'emerald' : cp.status === 'Warning' ? 'amber' : 'rose'}>
                        {cp.status}
                      </Badge>
                      {isActive && <Badge tone="cyan">Serving</Badge>}
                    </div>
                    <div className="mt-1 font-mono text-[10.5px] text-slate-400">
                      Acc {cp.acc.toFixed(1)}% · FPR {cp.fpr.toFixed(1)}% · m={cp.medianNorm} · rej={cp.rejected}/20 · sha256:{cp.hash.slice(0, 12)}…
                    </div>
                  </div>
                  {!isActive && (
                    <button
                      onClick={() => handleRollback(cp.version)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono text-[10.5px] font-medium text-white hover:border-emerald-400/50 hover:bg-emerald-500/15"
                    >
                      <RotateCcw className="h-3 w-3" /> Rollback
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {rolledBack && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 p-3 text-xs text-emerald-100">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              Successfully rolled consortium back to verified checkpoint <span className="font-mono font-bold">v22-prod</span>. Compromised rounds quarantined for forensic review.
            </div>
          )}
          {activeVersion === 'v24-bad' && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/15 p-3 text-xs text-rose-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>
                Anomaly trigger: <span className="font-mono font-semibold text-white">rejected = 10/20</span> &amp; <span className="font-mono font-semibold text-white">FPR jumped +15%</span>. Roll back to <span className="font-mono font-semibold text-emerald-200">v22-prod</span>!
              </span>
            </div>
          )}
        </GlassCard>

        {/* Principal Architect Review Notes */}
        <GlassCard className="p-5 xl:col-span-6">
          <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
            <FileSearch className="h-4 w-4 text-violet-300" />
            Peer-Review &amp; Engineering Audit Notes
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Subtle technical, mathematical, and editorial catches identified directly from <span className="font-mono text-slate-200">FedShield_Research_Paper (1).pdf</span> — shows true research lead depth during Q&amp;A!
          </p>
          <div className="space-y-2.5">
            {AUDIT_NOTES.map((n) => (
              <div key={n.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10.5px] font-semibold text-cyan-300">{n.id}</span>
                    <span className="text-xs font-semibold text-white">{n.title}</span>
                  </div>
                  <Badge tone={n.severity === 'Technical' ? 'amber' : n.severity === 'Insight' ? 'emerald' : n.severity === 'Roadmap' ? 'violet' : 'slate'}>
                    {n.severity}
                  </Badge>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-400">{n.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/[0.07] p-3 text-[11px] text-amber-100/90">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              Tip: Mentioning <span className="font-mono text-white">AUD-01</span> (all-zero fallback) and <span className="font-mono text-white">AUD-02</span> (fixed-K add/remove vs replacement sensitivity) proactively impresses senior faculty reviewers instantly!
            </span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
