import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Printer,
  Search,
  Sparkles,
  FileCode2,
} from 'lucide-react';
import { PAPER_META, VIVA_QA, VIVA_SCRIPT } from '../data/paperData';
import { Badge, GlassCard, SectionHeader } from '../components/GlassUI';
import { NavTab } from './OverviewView';

export const VivaView: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [activeStep, setActiveStep] = useState<number>(1);

  const filteredQA = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return VIVA_QA;
    return VIVA_QA.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Final-Year BE Defense & Panel Command Center"
        title="Viva Deck, Demo Script & Reproducibility"
        subtitle="A crisp 7-minute guided live presentation flow, 15 tough examiner questions with exact paper-backed answers, printable summary, and companion NumPy codebase overview."
        right={
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 rounded-lg bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF Brief
          </button>
        }
      />

      {/* 6-Step Guided Demo Script */}
      <GlassCard strong className="p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Sparkles className="h-5 w-5 text-cyan-300" />
            7-Minute Live Panel Demo Script
          </div>
          <Badge tone="cyan">Press keys 1–9 or Ctrl+K anytime to jump</Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {VIVA_SCRIPT.map((s) => {
            const active = activeStep === s.step;
            return (
              <div
                key={s.step}
                onClick={() => setActiveStep(s.step)}
                className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                  active
                    ? 'border-cyan-400/50 bg-cyan-500/10 shadow-glow'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-cyan-300">
                    STEP 0{s.step} · {s.duration}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(s.tab);
                    }}
                    className="no-print inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-white hover:border-cyan-400/50"
                  >
                    Open <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
                <div className="mt-1.5 font-display text-sm font-semibold text-white">{s.title}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{s.pitch}</p>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* Examiner Q&A Vault */}
      <GlassCard className="p-5 md:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <GraduationCap className="h-5 w-5 text-emerald-300" />
            Tough Examiner Q&amp;A Vault ({filteredQA.length}/{VIVA_QA.length})
          </div>
          <div className="relative no-print w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search DP, R2L, Sybil, Median, AUC…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-obsidian-850 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400/50"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredQA.map((item, idx) => {
            const isOpen = openIdx === idx || query.trim().length > 0;
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
              >
                <button
                  onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.03]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="cyan">{item.tag}</Badge>
                    <span className="text-sm font-medium text-white">{item.q}</span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>
                {isOpen && (
                  <div className="border-t border-white/5 bg-white/[0.02] px-4 py-3 text-xs leading-relaxed text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* Companion Python Repo & Paper Attribution */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <GlassCard className="p-5">
          <div className="mb-2 flex items-center gap-2 font-display text-base font-semibold text-white">
            <FileCode2 className="h-4 w-4 text-cyan-300" />
            Companion Python / NumPy Pipeline
          </div>
          <p className="text-xs text-slate-400">
            Included inside <span className="font-mono text-cyan-200">fedshield-studio/python/</span> — exact NumPy implementation of Paper Sec. IV &amp; Algorithm 1 (with zero-norm &amp; all-zero fallback fixes).
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-[#050912] p-3.5 font-mono text-[11px] leading-relaxed text-slate-300">
{`# Run full 165-run benchmark suite (CPU-only NumPy)
cd fedshield-studio/python
pip install -r requirements.txt
python run_experiments.py --data_dir ./nsl_kdd --seeds 0 1 2

# Output: results/table_v_clean.csv, table_vi_poison.csv,
#         table_x_ablation.csv, table_xii_privacy.csv`}
          </pre>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mb-2 font-display text-base font-semibold text-white">
            Research Attribution &amp; Team Metadata
          </div>
          <div className="space-y-2 text-xs text-slate-300">
            <div>
              <span className="text-slate-400">Paper:</span>{' '}
              <span className="font-medium text-white">{PAPER_META.title}</span>
            </div>
            <div>
              <span className="text-slate-400">Authors:</span>{' '}
              <span className="text-cyan-200">{PAPER_META.authors.join(' · ')}</span>
            </div>
            <div>
              <span className="text-slate-400">Mentor:</span> {PAPER_META.mentor}
            </div>
            <div>
              <span className="text-slate-400">Department:</span> {PAPER_META.department}, {PAPER_META.institution}
            </div>
            <div>
              <span className="text-slate-400">Protocol:</span> K={PAPER_META.clients} clients, T={PAPER_META.rounds} rounds, α=0.5, {PAPER_META.totalRuns} total runs (seeds 0, 1, 2)
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
