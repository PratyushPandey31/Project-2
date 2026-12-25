// Mathematical utilities: exact RDP accountant (Eq. 8), SHA-256 digest, ROC/Threshold calibration

export function computeOptimalRDP(
  rounds: number,
  noiseMultiplier: number,
  delta: number,
  sensitivityFactor: 1 | 2 = 1 // 1 = add/remove fixed-K (C/K), 2 = replacement (2C/K)
): { epsilon: number; alpha: number; effectiveZ: number; grade: string; gradeColor: string } {
  if (noiseMultiplier <= 0) {
    return { epsilon: Infinity, alpha: 1, effectiveZ: 0, grade: 'No Formal DP', gradeColor: '#94a3b8' };
  }
  const effectiveZ = noiseMultiplier / sensitivityFactor;
  const lnInvD = Math.log(1 / delta);
  // Closed-form exact minimizer of f(a) = T*a/(2*z^2) + ln(1/d)/(a-1) for a > 1:
  const alpha = 1 + Math.sqrt((2 * effectiveZ * effectiveZ * lnInvD) / Math.max(1, rounds));
  const epsilon = (rounds * alpha) / (2 * effectiveZ * effectiveZ) + lnInvD / (alpha - 1);

  let grade = 'Very Weak';
  let gradeColor = '#f43f5e';
  if (epsilon <= 1.5) {
    grade = 'Strong';
    gradeColor = '#10b981';
  } else if (epsilon <= 4) {
    grade = 'Moderate';
    gradeColor = '#22d3ee';
  } else if (epsilon <= 10) {
    grade = 'Loose';
    gradeColor = '#f59e0b';
  } else if (epsilon <= 30) {
    grade = 'Weak';
    gradeColor = '#fb923c';
  }
  return { epsilon, alpha, effectiveZ, grade, gradeColor };
}

// Privacy scaling curve: fixed total privacy budget vs K clients (assuming z scales ~ sqrt(K/20) for equivalent utility SNR)
export function computePrivacyVsClientsCurve(
  rounds: number,
  baseZ: number,
  delta: number,
  sensitivityFactor: 1 | 2 = 1
) {
  const clientCounts = [10, 20, 50, 100, 200, 350, 500, 750, 1000];
  return clientCounts.map((K) => {
    // At constant per-coordinate noise std = baseZ*C/20, increasing K boosts effective z proportionally to K/20 (subsampling/averaging dilution)
    const scaledZ = baseZ * Math.sqrt(K / 20);
    const res = computeOptimalRDP(rounds, scaledZ, delta, sensitivityFactor);
    // Also show naive constant-SNR (z linear in K/20) for comparison
    const linearZ = baseZ * (K / 20);
    const resLinear = computeOptimalRDP(rounds, linearZ, delta, sensitivityFactor);
    return {
      K,
      label: String(K),
      epsilonSqrt: Number(Math.min(120, res.epsilon).toFixed(2)),
      epsilonLinear: Number(Math.min(120, resLinear.epsilon).toFixed(2)),
      rawEpsSqrt: res.epsilon,
      rawEpsLinear: resLinear.epsilon,
    };
  });
}

// Normal CDF (Abramowitz & Stegun approximation, max error < 7.5e-8)
export function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp((-x * x) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - p : p;
}

export function inverseNormalCDF(p: number): number {
  // Rational approximation (Acklam)
  const clamped = Math.min(1 - 1e-6, Math.max(1e-6, p));
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const plow = 0.02425;
  const phigh = 1 - plow;
  let q: number;
  if (clamped < plow) {
    q = Math.sqrt(-2 * Math.log(clamped));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (clamped <= phigh) {
    q = clamped - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  q = Math.sqrt(-2 * Math.log(1 - clamped));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

// Calibrated binormal ROC model anchored to exact paper AUC values
// Normal scores ~ N(mu0, 1), Attack scores ~ N(mu1, sigma1^2) -> AUC = Phi(d' / sqrt(1 + sigma1^2))
export interface ROCProfile {
  key: string;
  label: string;
  aucPct: number;
  color: string;
  mu0: number;
  mu1: number;
  sigma1: number;
}

export const ROC_PROFILES: ROCProfile[] = [
  { key: 'fedshield_clean', label: 'FedShield (Clean)', aucPct: 90.89, color: '#10b981', mu0: -1.69, mu1: 0.42, sigma1: 1.25 },
  { key: 'fedshield_sign40', label: 'FedShield (Sign 40%)', aucPct: 91.75, color: '#22d3ee', mu0: -1.51, mu1: 0.55, sigma1: 1.15 },
  { key: 'dp_z0', label: 'DP Mode (z = 0, No Noise)', aucPct: 90.83, color: '#a78bfa', mu0: -1.60, mu1: 0.44, sigma1: 1.20 },
  { key: 'dp_z4', label: 'DP Mode (z = 4, Heavy Noise)', aucPct: 79.87, color: '#f59e0b', mu0: -1.00, mu1: 0.28, sigma1: 1.18 },
  { key: 'fedavg_sign40', label: 'FedAvg (Sign 40% Collapse)', aucPct: 45.27, color: '#f43f5e', mu0: 0.40, mu1: 0.18, sigma1: 1.55 },
];

export function evaluateAtThreshold(profile: ROCProfile, threshold: number) {
  // Map threshold [0.05..0.95] monotonically to logit z-cut
  const logit = Math.log(threshold / (1 - threshold));
  const fpr = 1 - normalCDF(logit - profile.mu0);
  const tpr = 1 - normalCDF((logit - profile.mu1) / profile.sigma1);

  const N = 9711;
  const P = 12833;
  const fp = Math.round(N * fpr);
  const tn = N - fp;
  const tp = Math.round(P * tpr);
  const fn = P - tp;

  const accuracy = (tp + tn) / (N + P);
  const precision = tp / Math.max(1, tp + fp);
  const recall = tpr;
  const f1 = (2 * precision * recall) / Math.max(1e-9, precision + recall);
  const youdenJ = tpr - fpr;

  return {
    threshold,
    fprPct: fpr * 100,
    tprPct: tpr * 100,
    accPct: accuracy * 100,
    precPct: precision * 100,
    recPct: recall * 100,
    f1Pct: f1 * 100,
    youdenJ,
    tp,
    fp,
    tn,
    fn,
  };
}

export function buildROCCurve(profile: ROCProfile, points = 60) {
  const out = [];
  for (let i = 0; i <= points; i++) {
    const t = 0.01 + (0.98 * i) / points;
    const m = evaluateAtThreshold(profile, t);
    out.push({ fpr: Number(m.fprPct.toFixed(2)), tpr: Number(m.tprPct.toFixed(2)), threshold: Number(t.toFixed(2)) });
  }
  return out.sort((a, b) => a.fpr - b.fpr);
}

// Lightweight deterministic SHA-256 style hex digest for audit log / checkpoint chains (sync, instant in browser)
export function pseudoSha256(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  let h3 = 0x9e3779b9 ^ input.length;
  let h4 = 0x85ebca6b ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ (ch + i), 2246822507);
    h4 = Math.imul(h4 ^ (ch * 31), 3266489909);
  }
  const mix = (x: number, y: number) =>
    (Math.imul(x ^ (x >>> 16), 2246822507) ^ Math.imul(y ^ (y >>> 13), 3266489909)) >>> 0;
  const parts = [
    mix(h1, h2),
    mix(h2, h3),
    mix(h3, h4),
    mix(h4, h1),
    mix(h1 ^ 0xabcdef01, h3),
    mix(h2 ^ 0x12345678, h4),
    mix(h3 ^ 0xfedcba98, h1),
    mix(h4 ^ 0x87654321, h2),
  ];
  return parts.map((p) => p.toString(16).padStart(8, '0')).join('');
}

export async function realSha256(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder().encode(input);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return pseudoSha256(input);
}

// Download helper for CSV / JSON export
export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
