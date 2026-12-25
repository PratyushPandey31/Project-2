import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Compass, Move, RotateCcw, ShieldCheck, Zap } from 'lucide-react';
import { Badge, GlassCard, SectionHeader } from '../components/GlassUI';

interface Vec2 {
  x: number;
  y: number;
}

const PRESETS: { id: string; label: string; vec: Vec2; desc: string; tone: 'rose' | 'amber' | 'violet' | 'cyan' }[] = [
  {
    id: 'paper',
    label: 'Paper Example (-4, -1)',
    vec: { x: -4.0, y: -1.0 },
    desc: 'Exact worked example from Section III-C-2: reversed & amplified 4.12×.',
    tone: 'rose',
  },
  {
    id: 'stealth',
    label: 'Adaptive Tilted Stealth',
    vec: { x: 0.7, y: -0.7 },
    desc: 'Proves FedShield’s open limit! Stays within median norm & positive cosine — sneaks past!',
    tone: 'amber',
  },
  {
    id: 'noise',
    label: 'Orthogonal Noise (0, -3.5)',
    vec: { x: 0.05, y: -3.5 },
    desc: 'High norm pointing sideways: clipped to m=1 and strongly down-weighted.',
    tone: 'violet',
  },
  {
    id: 'honest',
    label: 'Honest Peer (0.9, 0.35)',
    vec: { x: 0.9, y: 0.35 },
    desc: 'Cooperative client closely aligned with consensus direction.',
    tone: 'cyan',
  },
];

function norm(v: Vec2) {
  return Math.hypot(v.x, v.y);
}
function median3(a: number, b: number, c: number) {
  return [a, b, c].sort((x, y) => x - y)[1];
}

export const VectorLabView: React.FC = () => {
  const h1: Vec2 = { x: 1.0, y: 0.0 };
  const h2: Vec2 = { x: 0.8, y: 0.6 };
  const [attacker, setAttacker] = useState<Vec2>({ x: -4.0, y: -1.0 });
  const [activePreset, setActivePreset] = useState('paper');
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Coordinate transform: math [-4.6, 2.2] x [-2.8, 2.8] -> SVG [0..680] x [0..460]
  const W = 680;
  const H = 460;
  const cx = 420;
  const cy = 230;
  const scale = 78;

  const toSvg = (v: Vec2) => ({ sx: cx + v.x * scale, sy: cy - v.y * scale });
  const fromClient = (clientX: number, clientY: number): Vec2 | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const sx = ((clientX - rect.left) / rect.width) * W;
    const sy = ((clientY - rect.top) / rect.height) * H;
    const x = Math.max(-4.5, Math.min(2.4, (sx - cx) / scale));
    const y = Math.max(-2.6, Math.min(2.6, (cy - sy) / scale));
    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
  };

  const calc = useMemo(() => {
    const n1 = norm(h1);
    const n2 = norm(h2);
    const na = norm(attacker);
    const m = median3(n1, n2, na);

    const clip = (v: Vec2) => {
      const nv = norm(v);
      if (nv <= m || nv < 1e-9) return v;
      return { x: (v.x * m) / nv, y: (v.y * m) / nv };
    };

    const c1 = clip(h1);
    const c2 = clip(h2);
    const ca = clip(attacker);

    // Coordinate-wise median reference r
    const r: Vec2 = {
      x: median3(c1.x, c2.x, ca.x),
      y: median3(c1.y, c2.y, ca.y),
    };
    const nr = norm(r);

    const cos = (v: Vec2) => {
      const nv = norm(v);
      if (nv < 1e-9 || nr < 1e-9) return 0;
      return Math.max(0, (v.x * r.x + v.y * r.y) / (nv * nr));
    };

    const s1 = cos(c1);
    const s2 = cos(c2);
    const sa = cos(ca);
    const sSum = s1 + s2 + sa;

    const aShield: Vec2 =
      sSum < 1e-9
        ? r
        : {
            x: (s1 * c1.x + s2 * c2.x + sa * ca.x) / sSum,
            y: (s1 * c1.y + s2 * c2.y + sa * ca.y) / sSum,
          };

    const aAvg: Vec2 = {
      x: (h1.x + h2.x + attacker.x) / 3,
      y: (h1.y + h2.y + attacker.y) / 3,
    };

    // Angle of perpendicular line to r (half-plane boundary where cos(v, r) = 0)
    const perp = nr > 1e-9 ? { x: -r.y / nr, y: r.x / nr } : { x: 0, y: 1 };
    const rUnit = nr > 1e-9 ? { x: r.x / nr, y: r.y / nr } : { x: 1, y: 0 };

    const isStealthBypass = sa > 0.2 && attacker.y < -0.25 && aShield.y < 0.1;

    return { n1, n2, na, m, c1, c2, ca, r, nr, s1, s2, sa, aShield, aAvg, perp, rUnit, isStealthBypass };
  }, [attacker]);

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>, isDown = false) => {
    if (!isDown && !dragging) return;
    const p = fromClient(e.clientX, e.clientY);
    if (p) {
      setAttacker(p);
      setActivePreset('custom');
    }
  };

  // Accepted half-plane polygon
  const halfPlanePoints = (() => {
    const L = 12;
    const p1 = { x: calc.perp.x * L, y: calc.perp.y * L };
    const p2 = { x: -calc.perp.x * L, y: -calc.perp.y * L };
    const p3 = { x: p2.x + calc.rUnit.x * L, y: p2.y + calc.rUnit.y * L };
    const p4 = { x: p1.x + calc.rUnit.x * L, y: p1.y + calc.rUnit.y * L };
    return [p1, p2, p3, p4]
      .map((pt) => {
        const s = toSvg(pt);
        return `${s.sx},${s.sy}`;
      })
      .join(' ');
  })();

  const drawArrow = (
    v: Vec2,
    color: string,
    label: string,
    dashed = false,
    strokeW = 2.6,
    labelOffset = { dx: 8, dy: -8 }
  ) => {
    const o = toSvg({ x: 0, y: 0 });
    const e = toSvg(v);
    return (
      <g>
        <line
          x1={o.sx}
          y1={o.sy}
          x2={e.sx}
          y2={e.sy}
          stroke={color}
          strokeWidth={strokeW}
          strokeDasharray={dashed ? '5 4' : undefined}
          strokeLinecap="round"
        />
        <circle cx={e.sx} cy={e.sy} r={dashed ? 3.5 : 5} fill={color} />
        <text
          x={e.sx + labelOffset.dx}
          y={e.sy + labelOffset.dy}
          fill={color}
          fontSize="11"
          fontFamily="JetBrains Mono"
          fontWeight="600"
        >
          {label}
        </text>
      </g>
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Eq. (3) – Eq. (5) · Interactive Geometric Proof"
        title="Geometric Vector Lab"
        subtitle="Drag the crimson attacker vector anywhere in 2D space. Watch median-norm clipping, coordinate-wise median reference r, and cosine gating compute live — including the adaptive tilted attack that exposes FedShield’s theoretical limit."
        right={
          <button
            onClick={() => {
              setAttacker({ x: -4.0, y: -1.0 });
              setActivePreset('paper');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/40"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Paper Example
          </button>
        }
      />

      {/* Preset Selector */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PRESETS.map((p) => {
          const active = activePreset === p.id;
          return (
            <button
              key={p.id}
              onClick={() => {
                setAttacker(p.vec);
                setActivePreset(p.id);
              }}
              className={`glass rounded-xl p-3.5 text-left transition-all ${
                active
                  ? 'border-cyan-400/50 bg-cyan-500/10 shadow-glow'
                  : 'hover:border-white/20 hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-semibold text-white">{p.label}</span>
                <Badge tone={p.tone}>{active ? 'Active' : 'Try'}</Badge>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{p.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Main Split: Canvas + Live Math Inspector */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <GlassCard strong className="relative overflow-hidden p-4 xl:col-span-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Move className="h-3.5 w-3.5 text-cyan-300" />
              Click or drag the <span className="font-semibold text-rose-300">red handle</span> to move the attacker update
            </div>
            <div className="font-mono text-[11px] text-slate-400">
              Attacker: <span className="text-rose-300">({attacker.x.toFixed(2)}, {attacker.y.toFixed(2)})</span> · ‖Δ‖₂ ={' '}
              <span className="text-white">{calc.na.toFixed(2)}</span>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#050912]">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full cursor-crosshair touch-none select-none"
              onPointerDown={(e) => {
                setDragging(true);
                handlePointer(e, true);
              }}
              onPointerMove={(e) => handlePointer(e)}
              onPointerUp={() => setDragging(false)}
              onPointerLeave={() => setDragging(false)}
            >
              {/* Shaded Accepted Half-Plane (cos > 0) */}
              <polygon points={halfPlanePoints} fill="rgba(16,185,129,0.085)" />

              {/* Grid */}
              {Array.from({ length: 14 }, (_, i) => i - 6).map((gx) => {
                const x = cx + gx * scale;
                return (
                  <line
                    key={`gx-${gx}`}
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={H}
                    stroke={gx === 0 ? 'rgba(226,232,240,0.28)' : 'rgba(148,163,184,0.08)'}
                    strokeWidth={gx === 0 ? 1.2 : 1}
                  />
                );
              })}
              {Array.from({ length: 9 }, (_, i) => i - 4).map((gy) => {
                const y = cy - gy * scale;
                return (
                  <line
                    key={`gy-${gy}`}
                    x1={0}
                    y1={y}
                    x2={W}
                    y2={y}
                    stroke={gy === 0 ? 'rgba(226,232,240,0.28)' : 'rgba(148,163,184,0.08)'}
                    strokeWidth={gy === 0 ? 1.2 : 1}
                  />
                );
              })}

              {/* Median norm clipping circle */}
              <circle
                cx={cx}
                cy={cy}
                r={calc.m * scale}
                fill="rgba(34,211,238,0.05)"
                stroke="#22d3ee"
                strokeDasharray="6 4"
                strokeWidth="1.6"
              />
              <text
                x={cx + 8}
                y={cy - calc.m * scale - 6}
                fill="#67e8f9"
                fontSize="10.5"
                fontFamily="JetBrains Mono"
              >
                Median norm circle (m = {calc.m.toFixed(2)})
              </text>

              {/* Zone Labels */}
              <text x="16" y="24" fill="#fda4af" fontSize="10.5" fontFamily="JetBrains Mono" opacity="0.8">
                REJECTED ZONE (cos ≤ 0 → sₖ = 0)
              </text>
              <text x={W - 228} y="24" fill="#6ee7b7" fontSize="10.5" fontFamily="JetBrains Mono" opacity="0.85">
                TRUSTED HALF-PLANE (sₖ &gt; 0)
              </text>

              {/* Attacker raw dashed line */}
              {norm({ x: attacker.x - calc.ca.x, y: attacker.y - calc.ca.y }) > 0.12 &&
                drawArrow(attacker, 'rgba(225,29,72,0.55)', `raw Δ₃`, true, 1.6, { dx: 10, dy: -10 })}
              {/* Attacker clipped */}
              {drawArrow(
                calc.ca,
                '#e11d48',
                `Δ̃₃ (s=${calc.sa.toFixed(2)})`,
                false,
                2.4,
                calc.ca.x < 0 ? { dx: -76, dy: 20 } : { dx: 10, dy: 18 }
              )}
              {/* Honest vectors */}
              {drawArrow(calc.c1, '#38bdf8', `H₁ (s=${calc.s1.toFixed(2)})`, false, 2.2, { dx: 10, dy: 4 })}
              {drawArrow(calc.c2, '#a1a1aa', `H₂ (s=${calc.s2.toFixed(2)})`, false, 2.1, { dx: 10, dy: -10 })}
              {/* Reference median r */}
              {drawArrow(calc.r, '#d4d4d8', `r (median)`, true, 1.8, { dx: -56, dy: -14 })}
              {/* Plain FedAvg */}
              {drawArrow(
                calc.aAvg,
                '#fb7185',
                `FedAvg`,
                true,
                2.4,
                calc.aAvg.x < 0 ? { dx: -18, dy: -16 } : { dx: -54, dy: 18 }
              )}
              {/* FedShield global */}
              {drawArrow(
                calc.aShield,
                '#34d399',
                `A_shield`,
                false,
                3.4,
                { dx: 12, dy: -18 }
              )}

              {/* Draggable handle ring on attacker raw tip */}
              <circle
                cx={toSvg(attacker).sx}
                cy={toSvg(attacker).sy}
                r={12}
                fill="rgba(244,63,94,0.22)"
                stroke="#f43f5e"
                strokeWidth="2"
              />
              <circle cx={toSvg(attacker).sx} cy={toSvg(attacker).sy} r={4} fill="#fff" />
              <circle cx={cx} cy={cy} r={3.5} fill="#e2e8f0" />
            </svg>
          </div>

          {calc.isStealthBypass && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                <strong className="text-amber-200">Stealth Bypass Triggered!</strong> Attacker received trust score{' '}
                <span className="font-mono font-bold text-white">{calc.sa.toFixed(2)}</span> because it stayed inside the positive cosine half-plane while pulling <span className="font-mono">A_shield</span> downward (<span className="font-mono">y = {calc.aShield.y.toFixed(2)}</span>). Over 25 rounds these nudges accumulate — exactly the open limitation in Paper Sec. III-C-2!
              </span>
            </div>
          )}
        </GlassCard>

        {/* Step-by-Step Math Inspector */}
        <GlassCard className="flex flex-col gap-4 p-5 xl:col-span-4">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-cyan-300" />
            <h2 className="font-display text-base font-semibold text-white">Live Eq. (3)–(5) Calculation</h2>
          </div>

          {/* Step 1 */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-cyan-300">
              Step 1 · Median Norm Clipping (Eq. 3)
            </div>
            <div className="space-y-1 font-mono text-[11px] text-slate-300">
              <div>Norms: [{calc.n1.toFixed(2)}, {calc.n2.toFixed(2)}, <span className="text-rose-300">{calc.na.toFixed(2)}</span>]</div>
              <div>Median bound <span className="text-cyan-300">m = {calc.m.toFixed(2)}</span></div>
              <div>Clipped Δ̃₃ = ({calc.ca.x.toFixed(2)}, {calc.ca.y.toFixed(2)})</div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="rounded-lg border border-white/[0.08] bg-white/[0.025] p-3 text-xs">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Step 2 · Coordinate Median Ref. <span className="normal-case text-zinc-200">r</span>
            </div>
            <div className="font-mono text-[11px] text-slate-200">
              r = ({calc.r.x.toFixed(2)}, {calc.r.y.toFixed(2)}) · ‖r‖₂ = {calc.nr.toFixed(2)}
            </div>
          </div>

          {/* Step 3 */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              Step 3 · Cosine Trust Scores (Eq. 4)
            </div>
            <div className="space-y-2">
              {[
                { label: 'Honest 1', score: calc.s1, color: 'bg-sky-400' },
                { label: 'Honest 2', score: calc.s2, color: 'bg-zinc-300' },
                { label: 'Attacker', score: calc.sa, color: 'bg-rose-500' },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-300">{row.label}</span>
                    <span className={row.score === 0 ? 'text-rose-300 font-semibold' : 'text-white'}>
                      {row.score.toFixed(2)} {row.score === 0 ? '(BLOCKED)' : ''}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${row.color}`}
                      style={{ width: `${row.score * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 4 Result */}
          <div className="mt-auto grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
              <div className="flex items-center gap-1 font-mono text-[10px] uppercase text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> FedShield
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                ({calc.aShield.x.toFixed(2)}, {calc.aShield.y.toFixed(2)})
              </div>
              <div className="mt-0.5 text-[10px] text-emerald-200/80">
                ‖A‖₂ = {norm(calc.aShield).toFixed(2)} ≤ m
              </div>
            </div>
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3">
              <div className="flex items-center gap-1 font-mono text-[10px] uppercase text-rose-300">
                <Zap className="h-3.5 w-3.5" /> FedAvg
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                ({calc.aAvg.x.toFixed(2)}, {calc.aAvg.y.toFixed(2)})
              </div>
              <div className="mt-0.5 text-[10px] text-rose-200/80">
                {calc.aAvg.x < 0 ? 'Points backwards!' : `‖A‖₂ = ${norm(calc.aAvg).toFixed(2)}`}
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
