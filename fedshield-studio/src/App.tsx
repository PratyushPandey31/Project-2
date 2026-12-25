import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Compass,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  Lock,
  Menu,
  Radar,
  Search,
  Shield,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { OverviewView, NavTab } from './views/OverviewView';
import { CyberAnalyticsView } from './views/CyberAnalyticsView';
import { LiveSandboxView } from './views/LiveSandboxView';
import { VectorLabView } from './views/VectorLabView';
import { BenchmarksView } from './views/BenchmarksView';
import { PrivacyView } from './views/PrivacyView';
import { ThresholdLabView } from './views/ThresholdLabView';
import { SecurityView } from './views/SecurityView';
import { VivaView } from './views/VivaView';
import { CommandPalette } from './components/CommandPalette';
import { PAPER_META } from './data/paperData';

const NAV_GROUPS: {
  title: string;
  items: { id: NavTab; label: string; key: string; icon: React.ReactNode }[];
}[] = [
  {
    title: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', key: '1', icon: <LayoutDashboard className="h-[15px] w-[15px]" /> },
      { id: 'cyber', label: 'Cyber Analytics', key: '2', icon: <Radar className="h-[15px] w-[15px]" /> },
      { id: 'sandbox', label: 'Live FL Engine', key: '3', icon: <FlaskConical className="h-[15px] w-[15px]" /> },
      { id: 'vector', label: 'Vector Proof Lab', key: '4', icon: <Compass className="h-[15px] w-[15px]" /> },
    ],
  },
  {
    title: 'Evaluation',
    items: [
      { id: 'benchmarks', label: 'Benchmarks (165)', key: '5', icon: <BarChart3 className="h-[15px] w-[15px]" /> },
      { id: 'privacy', label: 'Privacy & RDP', key: '6', icon: <Lock className="h-[15px] w-[15px]" /> },
      { id: 'threshold', label: 'ROC & Threshold', key: '7', icon: <SlidersHorizontal className="h-[15px] w-[15px]" /> },
    ],
  },
  {
    title: 'Governance',
    items: [
      { id: 'security', label: 'Security & Audit', key: '8', icon: <Shield className="h-[15px] w-[15px]" /> },
      { id: 'viva', label: 'Defense & Q&A', key: '9', icon: <GraduationCap className="h-[15px] w-[15px]" /> },
    ],
  },
];

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);

const BrandMark: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2.5L20 6.5V12.2C20 17 16.6 20.6 12 21.9C7.4 20.6 4 17 4 12.2V6.5L12 2.5Z"
      fill="rgba(255,255,255,0.06)"
      stroke="rgba(255,255,255,0.88)"
      strokeWidth="1.5"
    />
    <path
      d="M12 7L16 9V12.2C16 14.7 14.3 16.7 12 17.5C9.7 16.7 8 14.7 8 12.2V9L12 7Z"
      stroke="#38bdf8"
      strokeWidth="1.25"
    />
    <circle cx="12" cy="12" r="1.4" fill="#fafafa" />
  </svg>
);

export default function App() {
  const [tab, setTab] = useState<NavTab>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        setPaletteOpen(false);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const match = ALL_NAV.find((n) => n.key === e.key);
      if (match) setTab(match.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSelect = (next: NavTab) => {
    setTab(next);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderContent = () => {
    switch (tab) {
      case 'overview':
        return <OverviewView onNavigate={handleSelect} />;
      case 'cyber':
        return <CyberAnalyticsView />;
      case 'sandbox':
        return <LiveSandboxView />;
      case 'vector':
        return <VectorLabView />;
      case 'benchmarks':
        return <BenchmarksView />;
      case 'privacy':
        return <PrivacyView />;
      case 'threshold':
        return <ThresholdLabView />;
      case 'security':
        return <SecurityView />;
      case 'viva':
        return <VivaView onNavigate={handleSelect} />;
    }
  };

  const activeNav = ALL_NAV.find((n) => n.id === tab)!;

  return (
    <div className="architectural-bg relative min-h-screen overflow-x-clip text-zinc-100">
      <div className="grid-overlay pointer-events-none fixed inset-0 z-0 no-print" />

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onSelect={handleSelect} />

      <div className="relative z-10 flex min-h-screen">
        {/* Smoked Glass Sidebar (232px) */}
        <aside className="no-print sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-r border-white/[0.065] bg-[#0a0c11]/80 px-3 py-4 backdrop-blur-2xl lg:flex">
          <button
            onClick={() => handleSelect('overview')}
            className="mb-5 flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/[0.04]"
          >
            <BrandMark />
            <div className="leading-none">
              <div className="text-[14px] font-semibold tracking-[-0.02em] text-zinc-50">
                FedShield
              </div>
              <div className="mt-1 font-mono text-[10px] text-zinc-500">
                Federated IDS Console
              </div>
            </div>
          </button>

          {/* Cmd+K Search Trigger */}
          <button
            onClick={() => setPaletteOpen(true)}
            className="mb-5 flex items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[12px] text-zinc-400 transition hover:border-white/15 hover:text-zinc-200"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-zinc-500" />
              Quick jump…
            </span>
            <kbd className="rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[9.5px] text-zinc-500">
              Ctrl K
            </kbd>
          </button>

          <nav className="flex-1 space-y-5 overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <div className="mb-1.5 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = item.id === tab;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.id)}
                        className={`relative flex w-full items-center justify-between rounded-lg px-2.5 py-[7px] text-left text-[12.5px] font-medium transition-colors ${
                          active
                            ? 'bg-white/[0.08] text-white'
                            : 'text-zinc-400 hover:bg-white/[0.035] hover:text-zinc-200'
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-sky-400" />
                        )}
                        <span className="flex items-center gap-2.5">
                          <span className={active ? 'text-sky-400' : 'text-zinc-500'}>
                            {item.icon}
                          </span>
                          {item.label}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-600">{item.key}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Minimal footer spec */}
          <div className="mt-4 border-t border-white/[0.065] pt-3 px-2">
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              NSL-KDD · 20 Clients
            </div>
            <div className="mt-1 font-mono text-[10px] text-zinc-500">
              v1.0 · TCET Cyber Security
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden no-print">
            <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <div className="relative z-10 flex w-64 flex-col border-r border-white/10 bg-[#0a0c11]/95 p-4 backdrop-blur-2xl">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BrandMark />
                  <span className="text-sm font-semibold text-white">FedShield</span>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md border border-white/10 p-1 text-zinc-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="space-y-4">
                {NAV_GROUPS.map((group) => (
                  <div key={group.title} className="space-y-0.5">
                    <div className="mb-1 px-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      {group.title}
                    </div>
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium ${
                          item.id === tab
                            ? 'bg-white/[0.09] text-white'
                            : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {item.icon}
                        {item.label}
                      </button>
                    ))}
                  </div>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Sleek 48px Glass Topbar */}
          <header className="no-print sticky top-0 z-30 flex h-12 items-center justify-between border-b border-white/[0.065] bg-[#07080b]/75 px-4 backdrop-blur-xl md:px-7">
            <div className="flex items-center gap-3 text-[12.5px]">
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-md border border-white/10 p-1 text-zinc-300 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="hidden text-zinc-500 sm:inline">FedShield</span>
              <span className="hidden text-zinc-700 sm:inline">/</span>
              <span className="font-medium text-zinc-100">{activeNav.label}</span>
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-400">
              <span className="hidden md:inline">
                K={PAPER_META.clients} · T={PAPER_META.rounds} · α={PAPER_META.defaultAlpha}
              </span>
              <span className="hidden h-3 w-px bg-white/10 md:inline" />
              <span className="text-zinc-300">165 Runs Verified</span>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 md:px-8 md:py-7">
            {renderContent()}
          </main>

          <footer className="no-print border-t border-white/[0.06] px-6 py-3.5 text-center font-mono text-[10.5px] text-zinc-500">
            FedShield · {PAPER_META.authors.join(' · ')} · TCET Mumbai (Mentor: {PAPER_META.mentor})
          </footer>
        </div>
      </div>
    </div>
  );
}
