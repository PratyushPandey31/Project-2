import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { NavTab } from '../views/OverviewView';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint: string;
  tab: NavTab;
}

const COMMANDS: CommandItem[] = [
  { id: 'overview', label: 'Command Overview', group: 'Workspace', hint: '1', tab: 'overview' },
  { id: 'cyber', label: 'Cyber Analytics Suite (Radar & Threat Ring)', group: 'Workspace', hint: '2', tab: 'cyber' },
  { id: 'sandbox', label: 'Live Federated Learning Sandbox', group: 'Workspace', hint: '3', tab: 'sandbox' },
  { id: 'vector', label: 'Geometric Vector Lab (Eq. 3–5)', group: 'Workspace', hint: '4', tab: 'vector' },
  { id: 'benchmarks', label: 'Benchmark Suite (165 Paper Runs)', group: 'Workspace', hint: '5', tab: 'benchmarks' },
  { id: 'privacy', label: 'Differential Privacy & RDP Accountant', group: 'Workspace', hint: '6', tab: 'privacy' },
  { id: 'threshold', label: 'ROC & Threshold Calibration Lab', group: 'Workspace', hint: '7', tab: 'threshold' },
  { id: 'security', label: 'Threat Model & Checkpoint Rollback', group: 'Workspace', hint: '8', tab: 'security' },
  { id: 'viva', label: 'Defense Script & Examiner Q&A', group: 'Workspace', hint: '9', tab: 'viva' },
  { id: 'demo-radar', label: 'Charts: 6-Axis Radar & SOC Quadrant', group: 'Quick Jump', hint: 'NEW', tab: 'cyber' },
  { id: 'demo-sign', label: 'Demo: Sign Reversal 40% Attack', group: 'Quick Jump', hint: 'Fig. 3', tab: 'sandbox' },
  { id: 'demo-stealth', label: 'Demo: Adaptive Tilted Stealth Bypass', group: 'Quick Jump', hint: 'Sec. III-C-2', tab: 'vector' },
  { id: 'demo-dp', label: 'Demo: Flat Accuracy vs Collapsing AUC', group: 'Quick Jump', hint: 'Fig. 4', tab: 'privacy' },
  { id: 'demo-audit', label: 'Audit: Eq. (7) & Algorithm 1 Notes', group: 'Quick Jump', hint: 'AUD-01..06', tab: 'security' },
];

export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelect: (tab: NavTab) => void;
}> = ({ open, onClose, onSelect }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        c.hint.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[14vh] backdrop-blur-sm no-print"
      onClick={onClose}
    >
      <div
        className="glass-strong w-full max-w-lg overflow-hidden rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-4 py-3">
          <Search className="h-4 w-4 text-zinc-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, equation, or defense demo…"
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 outline-none"
          />
          <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-zinc-500">No matching commands.</div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onSelect(item.tab);
                  onClose();
                }}
                className="group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition hover:bg-white/[0.07]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 w-[72px]">
                    {item.group}
                  </span>
                  <span className="text-[13px] text-zinc-200 group-hover:text-white">
                    {item.label}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-zinc-500">{item.hint}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-zinc-300" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
