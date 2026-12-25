// Exact verified data extracted from FedShield_Research_Paper (1).pdf
// Authors: Pratyush Pandey, Neev Jain, Ankush Sahu, Mr. Pramod Patil (TCET Mumbai)

export const PAPER_META = {
  title: 'FedShield: A Privacy-Aware and Poisoning-Resilient Federated Learning Framework for Network Intrusion Detection',
  shortTitle: 'FedShield Studio',
  authors: ['Pratyush Pandey', 'Neev Jain', 'Ankush Sahu'],
  mentor: 'Pramod Patil (Assistant Professor)',
  institution: 'Thakur College of Engineering and Technology, Mumbai',
  department: 'CSE (Cyber Security)',
  dataset: 'NSL-KDD (KDDTrain+ / KDDTest+)',
  clients: 20,
  rounds: 25,
  features: 122,
  hiddenUnits: 64,
  params: 7937,
  updateSizeKB: 31.0,
  totalCommMB: 31.75,
  totalRuns: 165,
  seeds: [0, 1, 2],
  defaultAlpha: 0.5,
  delta: 1e-5,
  clipNormDP: 1.0,
  learningRate: 0.05,
  batchSize: 128,
};

export type AggregatorKey = 'FedAvg' | 'Median' | 'Trimmed' | 'MultiKrum' | 'FedShield';

export const METHOD_LABELS: Record<AggregatorKey, string> = {
  FedAvg: 'FedAvg',
  Median: 'Coordinate Median',
  Trimmed: 'Trimmed Mean',
  MultiKrum: 'Multi-Krum',
  FedShield: 'FedShield (Ours)',
};

export const METHOD_COLORS: Record<AggregatorKey, string> = {
  FedAvg: '#e11d48',
  Median: '#a1a1aa',
  Trimmed: '#d4a574',
  MultiKrum: '#64748b',
  FedShield: '#38bdf8',
};

export const DATASET_COMPOSITION = [
  { family: 'Normal', train: 67343, test: 9711, shareTrain: 53.46, shareTest: 43.08, note: 'Majority baseline class' },
  { family: 'DoS', train: 45927, test: 7460, shareTrain: 36.46, shareTest: 33.09, note: 'High-volume flooding; well detected' },
  { family: 'Probe', train: 11656, test: 2421, shareTrain: 9.25, shareTest: 10.74, note: 'Port scanning & reconnaissance' },
  { family: 'R2L', train: 995, test: 2885, shareTrain: 0.79, shareTest: 12.80, note: '16× higher prevalence in test set!' },
  { family: 'U2R', train: 52, test: 67, shareTrain: 0.04, shareTest: 0.30, note: 'Extremely rare privilege escalation' },
];

export const UNSEEN_TEST_RECORDS = 3750; // 16.63% of KDDTest+ (22,544)

// Table V — Performance Without Attackers on KDDTest+ (%, mean of 3 seeds)
export interface CleanRow {
  method: string;
  key: string;
  accuracy: number;
  std: number;
  precision: number;
  recall: number;
  f1: number;
  fpr: number;
  auc: number;
  needsAttackerCount: boolean;
  needsServerData: boolean;
}

export const TABLE_V_CLEAN: CleanRow[] = [
  { method: 'Centralised', key: 'Centralised', accuracy: 77.83, std: 2.02, precision: 92.21, recall: 66.66, f1: 77.34, fpr: 7.42, auc: 92.63, needsAttackerCount: false, needsServerData: false },
  { method: 'FedAvg', key: 'FedAvg', accuracy: 76.12, std: 0.64, precision: 93.68, recall: 62.27, f1: 74.81, fpr: 5.57, auc: 91.58, needsAttackerCount: false, needsServerData: false },
  { method: 'Coordinate Median', key: 'Median', accuracy: 76.25, std: 0.47, precision: 93.22, recall: 62.88, f1: 75.08, fpr: 6.09, auc: 90.25, needsAttackerCount: false, needsServerData: false },
  { method: 'Trimmed Mean', key: 'Trimmed', accuracy: 76.34, std: 0.73, precision: 93.72, recall: 62.65, f1: 75.09, fpr: 5.56, auc: 90.81, needsAttackerCount: true, needsServerData: false },
  { method: 'Multi-Krum', key: 'MultiKrum', accuracy: 76.34, std: 0.73, precision: 93.72, recall: 62.65, f1: 75.09, fpr: 5.56, auc: 90.81, needsAttackerCount: true, needsServerData: false },
  { method: 'FedShield (Ours)', key: 'FedShield', accuracy: 76.45, std: 0.51, precision: 94.89, recall: 62.02, f1: 74.99, fpr: 4.49, auc: 90.89, needsAttackerCount: false, needsServerData: false },
];

// Table VI (Acc ± std), Table VIII (FPR), Table IX (AUC)
export type AttackScenarioKey = 'Flip20' | 'Flip40' | 'Sign20' | 'Sign40' | 'Noise20' | 'Noise40';

export const ATTACK_SCENARIOS: { key: AttackScenarioKey; label: string; short: string; group: string }[] = [
  { key: 'Flip20', label: 'Label Flip (20%)', short: 'Flip 20%', group: 'Data Poisoning' },
  { key: 'Flip40', label: 'Label Flip (40%)', short: 'Flip 40%', group: 'Data Poisoning' },
  { key: 'Sign20', label: 'Sign Reversal (20%)', short: 'Sign 20%', group: 'Model Poisoning' },
  { key: 'Sign40', label: 'Sign Reversal (40%)', short: 'Sign 40%', group: 'Model Poisoning' },
  { key: 'Noise20', label: 'Random Noise (20%)', short: 'Noise 20%', group: 'Model Poisoning' },
  { key: 'Noise40', label: 'Random Noise (40%)', short: 'Noise 40%', group: 'Model Poisoning' },
];

export interface MetricCell {
  mean: number;
  std?: number;
}

export const TABLE_VI_ACCURACY: Record<AggregatorKey, Record<AttackScenarioKey, MetricCell>> = {
  FedAvg: {
    Flip20: { mean: 76.55, std: 1.04 },
    Flip40: { mean: 68.40, std: 10.29 },
    Sign20: { mean: 60.47, std: 23.88 },
    Sign40: { mean: 42.32, std: 22.62 },
    Noise20: { mean: 76.22, std: 0.50 },
    Noise40: { mean: 76.39, std: 0.87 },
  },
  Median: {
    Flip20: { mean: 76.94, std: 0.48 },
    Flip40: { mean: 78.53, std: 2.12 },
    Sign20: { mean: 78.28, std: 1.61 },
    Sign40: { mean: 83.41, std: 2.75 },
    Noise20: { mean: 77.04, std: 0.78 },
    Noise40: { mean: 77.05, std: 1.20 },
  },
  Trimmed: {
    Flip20: { mean: 76.97, std: 0.15 },
    Flip40: { mean: 77.06, std: 1.41 },
    Sign20: { mean: 77.85, std: 1.66 },
    Sign40: { mean: 83.16, std: 2.63 },
    Noise20: { mean: 76.77, std: 0.23 },
    Noise40: { mean: 77.03, std: 1.14 },
  },
  MultiKrum: {
    Flip20: { mean: 76.44, std: 0.15 },
    Flip40: { mean: 76.49, std: 0.81 },
    Sign20: { mean: 76.63, std: 0.06 },
    Sign40: { mean: 77.99, std: 1.33 },
    Noise20: { mean: 76.47, std: 0.09 },
    Noise40: { mean: 76.63, std: 0.59 },
  },
  FedShield: {
    Flip20: { mean: 76.74, std: 0.29 },
    Flip40: { mean: 77.81, std: 1.91 },
    Sign20: { mean: 76.81, std: 0.40 },
    Sign40: { mean: 77.93, std: 3.04 },
    Noise20: { mean: 76.46, std: 0.37 },
    Noise40: { mean: 76.84, std: 0.76 },
  },
};

export const TABLE_VIII_FPR: Record<AggregatorKey, Record<AttackScenarioKey, number>> = {
  FedAvg: { Flip20: 6.82, Flip40: 35.43, Sign20: 36.89, Sign40: 65.53, Noise20: 5.60, Noise40: 6.06 },
  Median: { Flip20: 5.78, Flip40: 8.05, Sign20: 7.36, Sign40: 17.57, Noise20: 6.52, Noise40: 6.25 },
  Trimmed: { Flip20: 5.39, Flip40: 7.52, Sign20: 6.89, Sign40: 12.88, Noise20: 5.80, Noise40: 6.22 },
  MultiKrum: { Flip20: 5.84, Flip40: 5.84, Sign20: 5.23, Sign40: 6.74, Noise20: 5.26, Noise40: 6.25 },
  FedShield: { Flip20: 4.66, Flip40: 6.46, Sign20: 5.90, Sign40: 6.58, Noise20: 6.44, Noise40: 6.50 },
};

export const TABLE_IX_AUC: Record<AggregatorKey, Record<AttackScenarioKey, number>> = {
  FedAvg: { Flip20: 91.86, Flip40: 81.77, Sign20: 68.47, Sign40: 45.27, Noise20: 91.69, Noise40: 91.45 },
  Median: { Flip20: 90.33, Flip40: 90.25, Sign20: 90.97, Sign40: 92.92, Noise20: 91.17, Noise40: 91.12 },
  Trimmed: { Flip20: 90.30, Flip40: 90.11, Sign20: 90.83, Sign40: 92.80, Noise20: 90.93, Noise40: 91.20 },
  MultiKrum: { Flip20: 91.48, Flip40: 91.57, Sign20: 91.31, Sign40: 90.97, Noise20: 91.17, Noise40: 91.24 },
  FedShield: { Flip20: 90.65, Flip40: 90.82, Sign20: 91.75, Sign40: 91.75, Noise20: 91.71, Noise40: 91.94 },
};

// Back-calculated exact Implied Recall on KDDTest+ (N=9711, P=12833)
export function computeImpliedRecall(accPct: number, fprPct: number): number {
  const N = 9711;
  const P = 12833;
  const fp = (N * fprPct) / 100;
  const tn = N - fp;
  const tp = (accPct / 100) * (N + P) - tn;
  return Number(((100 * tp) / P).toFixed(2));
}

export function computeImpliedPrecision(accPct: number, fprPct: number): number {
  const N = 9711;
  const P = 12833;
  const fp = (N * fprPct) / 100;
  const tn = N - fp;
  const tp = (accPct / 100) * (N + P) - tn;
  return Number(((100 * tp) / Math.max(1e-9, tp + fp)).toFixed(2));
}

// Table VII — Detection Rate by Attack Family Without Attackers (%)
export const TABLE_VII_FAMILIES = [
  { family: 'DoS', Centralised: 83.8, FedAvg: 80.2, FedShield: 80.3 },
  { family: 'Probe', Centralised: 80.9, FedAvg: 74.5, FedShield: 73.5 },
  { family: 'R2L', Centralised: 10.8, FedAvg: 6.5, FedShield: 5.8 },
  { family: 'U2R', Centralised: 45.3, FedAvg: 29.4, FedShield: 27.4 },
];

// Table X — Ablation Study: Accuracy with 40% Attackers (%)
export const TABLE_X_ABLATION = [
  { variant: 'Clipping Only', None: 76.18, Flip: 76.91, Sign: 68.89, Noise: 76.18 },
  { variant: 'Direction Only', None: 76.46, Flip: 77.75, Sign: 68.93, Noise: 76.50 },
  { variant: 'FedShield (Both)', None: 76.45, Flip: 77.81, Sign: 77.93, Noise: 76.84 },
];

// Table XI — Effect of Client Heterogeneity (No Attackers)
export const TABLE_XI_HETEROGENEITY = [
  { alpha: 0.1, method: 'FedAvg', accuracy: 75.72, recall: 61.20, fpr: 5.09, auc: 91.80 },
  { alpha: 0.1, method: 'FedShield', accuracy: 79.81, recall: 75.25, fpr: 14.17, auc: 91.96 },
  { alpha: 0.5, method: 'FedAvg', accuracy: 76.12, recall: 62.27, fpr: 5.57, auc: 91.58 },
  { alpha: 0.5, method: 'FedShield', accuracy: 76.45, recall: 62.02, fpr: 4.49, auc: 90.89 },
  { alpha: 1.0, method: 'FedAvg', accuracy: 74.86, recall: 61.12, fpr: 6.98, auc: 90.12 },
  { alpha: 1.0, method: 'FedShield', accuracy: 75.31, recall: 60.84, fpr: 5.56, auc: 89.45 },
  { alpha: 10, method: 'FedAvg', accuracy: 75.63, recall: 61.80, fpr: 6.10, auc: 90.76 },
  { alpha: 10, method: 'FedShield', accuracy: 75.79, recall: 62.00, fpr: 6.00, auc: 90.61 },
];

// Table XII — Privacy and Utility Trade-off (δ = 10^-5, 25 rounds)
export const TABLE_XII_PRIVACY = [
  { z: 0, epsilon: null, label: 'No DP', accuracy: 76.36, f1: 75.12, auc: 90.83 },
  { z: 0.5, epsilon: 98.0, label: 'z = 0.5', accuracy: 76.56, f1: 75.45, auc: 86.22 },
  { z: 1, epsilon: 36.5, label: 'z = 1', accuracy: 76.30, f1: 75.15, auc: 83.69 },
  { z: 2, epsilon: 15.1, label: 'z = 2', accuracy: 76.70, f1: 75.77, auc: 81.50 },
  { z: 4, epsilon: 6.8, label: 'z = 4', accuracy: 76.51, f1: 75.56, auc: 79.87 },
];

// Table XIII — Server Aggregation Time per Round (ms)
export const TABLE_XIII_LATENCY = [
  { method: 'FedAvg', key: 'FedAvg' as AggregatorKey, timeMs: 0.27, complexity: 'O(Kd)' },
  { method: 'Multi-Krum', key: 'MultiKrum' as AggregatorKey, timeMs: 0.65, complexity: 'O(K²d)' },
  { method: 'Trimmed Mean', key: 'Trimmed' as AggregatorKey, timeMs: 1.19, complexity: 'O(Kd log K)' },
  { method: 'Coord. Median', key: 'Median' as AggregatorKey, timeMs: 2.71, complexity: 'O(Kd)' },
  { method: 'FedShield', key: 'FedShield' as AggregatorKey, timeMs: 3.71, complexity: 'O(Kd log K)' },
];

// Digitized paper curves matching Fig. 2 & Fig. 3 trajectories (rounded checkpoints anchored at exact paper final values)
export const PAPER_TRAJECTORY_CLEAN = [
  { round: 1, FedAvg: 76.2, Median: 76.8, Trimmed: 76.9, MultiKrum: 76.6, FedShield: 76.0 },
  { round: 3, FedAvg: 77.1, Median: 77.6, Trimmed: 77.5, MultiKrum: 77.3, FedShield: 77.2 },
  { round: 5, FedAvg: 76.8, Median: 76.9, Trimmed: 77.0, MultiKrum: 76.8, FedShield: 76.6 },
  { round: 8, FedAvg: 76.3, Median: 76.2, Trimmed: 76.3, MultiKrum: 76.2, FedShield: 76.1 },
  { round: 10, FedAvg: 76.0, Median: 75.9, Trimmed: 76.1, MultiKrum: 76.0, FedShield: 75.9 },
  { round: 13, FedAvg: 76.2, Median: 76.1, Trimmed: 76.3, MultiKrum: 76.2, FedShield: 76.2 },
  { round: 15, FedAvg: 76.4, Median: 76.3, Trimmed: 76.4, MultiKrum: 76.4, FedShield: 76.4 },
  { round: 18, FedAvg: 76.1, Median: 76.2, Trimmed: 76.3, MultiKrum: 76.3, FedShield: 76.4 },
  { round: 20, FedAvg: 76.0, Median: 76.1, Trimmed: 76.3, MultiKrum: 76.2, FedShield: 76.3 },
  { round: 22, FedAvg: 76.1, Median: 76.2, Trimmed: 76.3, MultiKrum: 76.3, FedShield: 76.4 },
  { round: 25, FedAvg: 76.12, Median: 76.25, Trimmed: 76.34, MultiKrum: 76.34, FedShield: 76.45 },
];

export const PAPER_TRAJECTORY_SIGN40 = [
  { round: 1, FedAvg: 39.2, Median: 64.5, Trimmed: 66.2, MultiKrum: 79.4, FedShield: 81.2 },
  { round: 3, FedAvg: 44.1, Median: 65.2, Trimmed: 74.8, MultiKrum: 79.8, FedShield: 80.5 },
  { round: 5, FedAvg: 43.8, Median: 65.9, Trimmed: 78.6, MultiKrum: 79.1, FedShield: 79.6 },
  { round: 8, FedAvg: 42.9, Median: 68.4, Trimmed: 81.1, MultiKrum: 78.4, FedShield: 79.0 },
  { round: 10, FedAvg: 42.2, Median: 76.2, Trimmed: 82.0, MultiKrum: 78.2, FedShield: 78.8 },
  { round: 13, FedAvg: 42.0, Median: 79.8, Trimmed: 82.6, MultiKrum: 78.1, FedShield: 78.5 },
  { round: 15, FedAvg: 42.8, Median: 81.5, Trimmed: 83.2, MultiKrum: 78.3, FedShield: 78.6 },
  { round: 18, FedAvg: 42.6, Median: 82.9, Trimmed: 83.5, MultiKrum: 78.1, FedShield: 78.4 },
  { round: 20, FedAvg: 42.4, Median: 83.3, Trimmed: 83.4, MultiKrum: 78.0, FedShield: 78.2 },
  { round: 22, FedAvg: 42.3, Median: 83.5, Trimmed: 83.3, MultiKrum: 78.0, FedShield: 78.1 },
  { round: 25, FedAvg: 42.32, Median: 83.41, Trimmed: 83.16, MultiKrum: 77.99, FedShield: 77.93 },
];

// Table XIV + Extended Security Matrix
export interface ThreatRow {
  threat: string;
  vector: string;
  treatment: string;
  status: 'Tested' | 'Assumed' | 'Partial' | 'Open' | 'Enhanced';
  severity: 'Critical' | 'High' | 'Medium';
  notes: string;
}

export const THREAT_MATRIX: ThreatRow[] = [
  { threat: 'Eavesdropping in transit', vector: 'Network MITM', treatment: 'TLS 1.3 with mutual authentication (mTLS)', status: 'Assumed', severity: 'High', notes: 'Authenticates identity of member sites, not honesty of gradients.' },
  { threat: 'Amplified / sign-reversed updates', vector: 'Model Poisoning', treatment: 'Median-norm clipping + cosine trust weighting', status: 'Tested', severity: 'Critical', notes: 'Prevents FedAvg collapse (42.32% → 77.93% at 40% attackers).' },
  { threat: 'Label flipping', vector: 'Data Poisoning', treatment: 'FedShield aggregation rule', status: 'Tested', severity: 'High', notes: 'Holds 77.81% accuracy & 6.46% FPR vs FedAvg 35.43% FPR at 40%.' },
  { threat: 'High-norm random noise', vector: 'Model Poisoning', treatment: 'Median-norm clipping + direction check', status: 'Tested', severity: 'Medium', notes: 'Large random vectors largely cancel in high dimensions; FedShield keeps 76.84%.' },
  { threat: 'Adaptive / tilted stealth attack', vector: 'Adaptive Poisoning', treatment: 'Demonstrated in Vector Lab & Live Sandbox', status: 'Enhanced', severity: 'Critical', notes: 'Paper marks Open; our studio simulates tilted updates + proposes historical trust decay.' },
  { threat: 'Model backdoor injection', vector: 'Targeted Poisoning', treatment: 'No dedicated defence yet', status: 'Open', severity: 'Critical', notes: 'Future work: temporal trust score history & trigger-norm auditing.' },
  { threat: 'Sybil client flooding', vector: 'Identity / Consensus', treatment: 'Administrative enrollment, 1 cert/member', status: 'Assumed', severity: 'Critical', notes: 'If one actor registers ≥50% identities, honest-majority breaks.' },
  { threat: 'Client inference from updates', vector: 'Privacy Leakage', treatment: 'DP mode (fixed clip C + Gaussian noise)', status: 'Partial', severity: 'High', notes: 'Not simultaneously composable with data-dependent trust weights.' },
  { threat: 'Curious or malicious server', vector: 'Honest-but-curious / Active', treatment: 'Open (future: Secure Agg / TEE / MPC)', status: 'Open', severity: 'Critical', notes: 'Inspecting updates conflicts with cryptographic secure aggregation.' },
  { threat: 'Self-reported dataset inflation', vector: 'Weight Manipulation', treatment: 'sqrt(n_k) damping + server-side cap', status: 'Partial', severity: 'Medium', notes: 'Paper flags n_k as untrusted in real deployments; verify or cap.' },
];

// Architecture Comparison (Table III)
export const ARCHITECTURE_TABLE = [
  { method: 'FedAvg [1]', idea: 'Size-weighted mean', needsF: 'No', needsServerData: 'No', weakness: 'One amplified update dominates linearly' },
  { method: 'Multi-Krum [13]', idea: 'Select updates close to neighbours', needsF: 'Yes', needsServerData: 'No', weakness: 'May drop honest non-IID edge sites' },
  { method: 'Coord. Median [14]', idea: 'Per-weight middle value', needsF: 'No', needsServerData: 'No', weakness: 'Ignores client size; shifts operating point under attack' },
  { method: 'Trimmed Mean [14]', idea: 'Drop β extremes per weight', needsF: 'Yes', needsServerData: 'No', weakness: 'Trim level must track unknown attacker count' },
  { method: 'FLTrust [15]', idea: 'Compare with server root update', needsF: 'No', needsServerData: 'Yes', weakness: 'Clean trusted root dataset rarely exists' },
  { method: 'FedShield (Ours)', idea: 'Median clip + cosine trust × √n_k', needsF: 'No', needsServerData: 'No', weakness: 'Assumes honest majority (<50% malicious)' },
];

// Paper Review & Technical Audit Notes (30+ Year Principal Architect additions!)
export const AUDIT_NOTES = [
  { id: 'AUD-01', severity: 'Technical', title: 'Algorithm 1 All-Zero Score Fallback', detail: 'Paper prose specifies falling back to median reference r when all s_k = 0, but Algorithm 1 line 11 omits it. Fixed in both FedShield Studio TS engine and companion Python core.' },
  { id: 'AUD-02', severity: 'Technical', title: 'Eq. (7) DP Sensitivity Clarification', detail: 'σ = zC/K holds strictly for add/remove adjacency with fixed public denominator K. Replacement adjacency doubles sensitivity to 2C/K — our Privacy Accountant lets you toggle both!' },
  { id: 'AUD-03', severity: 'Insight', title: 'Why Median Hit 83.41% Under Sign 40%', detail: 'Implied recall jumped 62.88% → 84.15% AND AUC rose +2.67 pts (90.25% → 92.92%) because KDDTest+ has 16× more R2L & 56.9% attack share vs 46.5% in train.' },
  { id: 'AUD-04', severity: 'Editorial', title: 'Zero-Norm Division Guards', detail: 'Eqs. (3) and (4) need ε_num stability guards (e.g., 1e-12) when ||Δ_k||_2 = 0 or ||r||_2 = 0.' },
  { id: 'AUD-05', severity: 'Editorial', title: 'IEEE Citation Ordering & LaTeX Accent', detail: 'PDF cites [2],[3] before [1] and has combining accent glitch on "Rényi" (p.4 & Ref [22]). Fix before conference submission.' },
  { id: 'AUD-06', severity: 'Roadmap', title: 'Modern Benchmark & Adaptive Tests', detail: 'Upgrade path: add CICIDS2017/UNSW-NB15, ALIE/Fang adaptive attacks, 5–10 seeds with paired t-tests, and multi-class attack attribution.' },
];

// 15 Tough Viva Questions & Authoritative Lead-Level Answers
export const VIVA_QA = [
  {
    tag: 'Core Design',
    q: 'Why does FedShield combine median-norm clipping AND cosine direction weighting instead of using just one?',
    a: 'Our Table X ablation proves neither works alone under 40% sign reversal: Clipping Only drops to 68.89% because reversed updates still pull in the wrong direction; Direction Only drops to 68.93% because −4× amplified updates distort the coordinate-wise median reference r itself. Together they achieve 77.93% (+9.04 points) without knowing the attacker count.',
  },
  {
    tag: 'Results Analysis',
    q: 'Coordinate Median got 83.41% under Sign 40% while FedShield got 77.93%. Isn’t your method worse?',
    a: 'On raw accuracy at threshold 0.5, yes — we report that honestly. However, Median’s false positive rate surged from 6.09% to 17.57% (nearly 1 in 5 normal connections flagged!), creating severe SOC alert fatigue. FedShield kept FPR at 6.58% with 93.0% implied precision. Furthermore, Median’s accuracy jump stems from KDDTest+ distribution shift (16× more R2L attacks, 56.9% attack share).',
  },
  {
    tag: 'Differential Privacy',
    q: 'Why did accuracy stay ~76.5% even at heavy DP noise (z = 4), and why does that matter?',
    a: 'Accuracy at a fixed 0.5 threshold only checks which side of the boundary samples fall on — it completely hides score-ranking degradation! As z increased 0 → 4, AUC plunged from 90.83% to 79.87% (−10.96 points). Any SOC dashboard that ranks alerts by risk score or lets analysts tune thresholds will severely degrade.',
  },
  {
    tag: 'DP Theory',
    q: 'Why can’t you run FedShield’s trust weights and differential privacy at the exact same time?',
    a: 'DP sensitivity bounds how much one client can change the aggregate output. With FedShield, every client’s trust score s_k depends on the median norm m and coordinate-wise median r computed across ALL updates simultaneously. That couples sensitivity globally, breaking the simple Δ_2 = C/K Gaussian mechanism proof. Therefore we cleanly separate robust mode and formal DP mode.',
  },
  {
    tag: 'DP Math',
    q: 'Is ε = 6.8 at z = 4 strong enough for real healthcare or banking deployments?',
    a: 'No — ε = 6.8 to 98.0 is weak/loose by modern privacy standards (often ε ≤ 1–3 is desired). With only K = 20 clients, each client accounts for 5% of the average, so hiding one client demands huge noise. As our live RDP Accountant demonstrates, scaling to K = 500–1,000 participating institutions drops ε dramatically for the exact same noise multiplier z.',
  },
  {
    tag: 'Dataset',
    q: 'Why is your clean accuracy ~76–78% when online papers claim 99% on NSL-KDD?',
    a: 'Papers claiming 99% usually randomly split KDDTrain+ into train and test subsets, so every attack type is already seen. We strictly evaluate on the official KDDTest+ benchmark, where 16.6% (3,750 records) are completely unseen attack types and R2L prevalence jumps 16× (0.79% → 12.80%). Centralised training on the exact same MLP only reaches 77.83% — federation loses <2 points.',
  },
  {
    tag: 'Attack Model',
    q: 'Why did random Gaussian noise with 5× norm barely hurt plain FedAvg?',
    a: 'In a 7,937-dimensional parameter space, independent random Gaussian vectors are nearly orthogonal and point in unrelated directions. Across multiple attackers and rounds, their harmful components partially cancel out. This is a critical security lesson: large norm alone does not make an effective poisoning attack — coherent direction matters far more.',
  },
  {
    tag: 'Weaknesses',
    q: 'Can an attacker who knows FedShield’s algorithm bypass it?',
    a: 'Yes — and we prove it live in our Geometric Vector Lab! A smart adaptive attacker can match its norm to the median m and send a vector with positive cosine similarity slightly tilted in a harmful direction. Over many rounds, small accepted nudges accumulate. Defences include temporal trust history tracking, validation-based rollback, and adaptive detection (like ALIE / Fang tests).',
  },
  {
    tag: 'Cryptography',
    q: 'Why didn’t you use Secure Aggregation (Bonawitz et al.) alongside FedShield?',
    a: 'There is a fundamental tension: Secure Aggregation hides individual updates cryptographically so the server only learns the sum. FedShield requires inspecting individual norms and directions to reject malicious updates. Bridging both requires expensive MPC/zero-knowledge norm proofs or Trusted Execution Environments (TEEs).',
  },
  {
    tag: 'Fairness',
    q: 'Why do you weight clients by √n_k instead of n_k?',
    a: 'Pure n_k weighting lets a single huge institution dominate the global model (or amplify poisoning if compromised and inflating its reported count). √n_k gives larger genuine sites more influence while dampening size manipulation. In production, n_k must also be audited, verified, or capped by the consortium.',
  },
  {
    tag: 'Complexity',
    q: 'Isn’t FedShield too slow for real-time network intrusion detection?',
    a: 'No — aggregation happens only once per training round, NOT per network packet. At 3.71 ms/round on a single CPU core (for 20 clients, 7,937 params), server aggregation overhead is negligible compared to local training and TLS network latency. Detection inference at each site is a single tiny matrix multiply (<0.1 ms).',
  },
  {
    tag: 'Deployment',
    q: 'How does FedShield prevent Sybil attacks where one hacker joins as 15 fake clients?',
    a: 'Statistically, no median-based rule survives when ≥50% of identities are malicious. In an institutional consortium (colleges, hospitals, banks), Sybil prevention is enforced at the identity layer: administrative enrollment with PKI / mutual TLS certificates (1 verified certificate per organization).',
  },
  {
    tag: 'Rare Classes',
    q: 'Why do all models (even Centralised) miss ~90–94% of R2L attacks?',
    a: 'Two reasons: severe imbalance (only 995 R2L records = 0.79% of KDDTrain+, vs 2,885 = 12.8% in KDDTest+) and feature limitation (password guessing & FTP/HTTP R2L traffic looks identical to normal connections in single-record summary features). Resampling or adding session-level temporal features helps address this.',
  },
  {
    tag: 'Reproducibility',
    q: 'Why build the model in raw NumPy instead of PyTorch or Flower?',
    a: 'Zero black boxes! Writing forward/backward pass, Adam/SGD, preprocessing, Dirichlet split, all 5 aggregators, and RDP accounting directly in NumPy ensures every line of math is transparent, auditable, CPU-reproducible on any laptop, and free from hidden framework defaults.',
  },
  {
    tag: 'Practical Advice',
    q: 'If you deployed FedShield tomorrow at a hospital consortium, what three safeguards would you add first?',
    a: '1) Site-specific threshold calibration on held-out validation data instead of fixed 0.5 (shown in our Threshold Lab). 2) Persistent per-client norm/trust telemetry logging to distinguish faulty hardware from hostile actors. 3) Versioned model checkpoints with SHA-256 hash chain and automated rollback if aggregate anomaly triggers fire (demoed in Security Audit tab).',
  },
];

// 6-Step Guided Viva Demo Script
export const VIVA_SCRIPT = [
  { step: 1, title: 'Set the Stage: Problem & Gap', tab: 'overview' as const, duration: '60s', pitch: 'Show Table V clean results: federation costs <2% vs Centralised (76.45% vs 77.83%), while FedShield cuts false alarms to 4.49%. Point out the 16× R2L shift on NSL-KDD.' },
  { step: 2, title: 'Geometric Proof (Instant Impact!)', tab: 'vector' as const, duration: '90s', pitch: 'Walk through the exact Eq. (3)–(5) worked example. Then click "Adaptive Tilted Stealth" — prove honestly to the panel how a small tilted vector bypasses cosine gating!' },
  { step: 3, title: 'Live Browser FL Attack Demo', tab: 'sandbox' as const, duration: '90s', pitch: 'Run a real 20-client federated training simulation live: Sign Reversal 40% comparing FedAvg vs FedShield. Show the Client Trust Heatmap catching attackers in crimson!' },
  { step: 4, title: 'Benchmark Deep Dive (165 Runs)', tab: 'benchmarks' as const, duration: '60s', pitch: 'Switch the Heatmap to Implied Recall & AUC. Explain why Median hit 83.41% (17.57% FPR + +2.67 AUC shift) — examiners LOVE this nuanced critique.' },
  { step: 5, title: 'Why Accuracy Lies Under DP', tab: 'privacy' as const, duration: '60s', pitch: 'Show flat Accuracy vs plunging AUC (−10.96 pts). Then slide K from 20 → 500 clients in the live RDP Accountant to show when ε becomes practical!' },
  { step: 6, title: 'SOC Threshold & Rollback Ops', tab: 'security' as const, duration: '60s', pitch: 'Show versioned SHA-256 checkpoint rollback, Threat Matrix (Table XIV), and highlight our Technical Audit Notes + companion NumPy script.' },
];

export const CLIENT_ORGS = [
  { name: 'TCET Campus Net', sector: 'Education' },
  { name: 'Metro General Hosp.', sector: 'Healthcare' },
  { name: 'FinTrust Core', sector: 'Banking' },
  { name: 'CivicCloud SME', sector: 'Cloud' },
  { name: 'NorthGrid Utility', sector: 'Energy' },
  { name: 'PortLink Logistics', sector: 'Supply' },
  { name: 'MedVault Labs', sector: 'Healthcare' },
  { name: 'Apex Univ. WiFi', sector: 'Education' },
  { name: 'PayStream Edge', sector: 'FinTech' },
  { name: 'SkyRetail HQ', sector: 'Retail' },
  { name: 'BioCore Research', sector: 'BioTech' },
  { name: 'CityTransit SOC', sector: 'Transit' },
  { name: 'CloudNine SaaS', sector: 'Cloud' },
  { name: 'Meridian Insure', sector: 'Finance' },
  { name: 'AeroParts Plant', sector: 'Industry' },
  { name: 'EduMesh West', sector: 'Education' },
  { name: 'PulseCare Clinic', sector: 'Healthcare' },
  { name: 'VeloBank Branch', sector: 'Banking' },
  { name: 'HarborNet ISP', sector: 'Telecom' },
  { name: 'QuantumOps SME', sector: 'Tech' },
];
