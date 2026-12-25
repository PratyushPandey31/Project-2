// REAL Browser-Side Federated Learning Engine implementing FedShield Algorithm 1,
// FedAvg, Coordinate Median, Trimmed Mean, Multi-Krum, Clipping-Only, Direction-Only, and DP Mode.
// Runs genuine gradient descent on a realistic synthetic NSL-KDD-calibrated non-IID dataset
// with Dirichlet partitioning so every round, trust score, norm clip, and metric is LIVE math.

import { CLIENT_ORGS } from '../data/paperData';
import { pseudoSha256 } from './mathUtils';

export type SimAggregator =
  | 'FedShield'
  | 'FedAvg'
  | 'Median'
  | 'Trimmed'
  | 'MultiKrum'
  | 'ClippingOnly'
  | 'DirectionOnly'
  | 'DPMode';

export type SimAttack = 'none' | 'flip' | 'sign' | 'noise' | 'stealth';

export interface SimConfig {
  aggregator: SimAggregator;
  attack: SimAttack;
  maliciousPct: number; // 0..50
  alpha: number; // Dirichlet concentration
  rounds: number; // 5..30
  lr: number;
  dpNoiseZ: number;
  dpClipC: number;
  seed: number;
}

export interface ClientRoundTelemetry {
  clientId: number;
  orgName: string;
  sector: string;
  samples: number;
  isMalicious: boolean;
  rawNorm: number;
  clippedNorm: number;
  wasClipped: boolean;
  trustScore: number; // cosine ReLU [0..1]
  effectiveWeight: number;
  attackLabel: string;
}

export interface RoundMetrics {
  round: number;
  accuracy: number;
  fpr: number;
  recall: number;
  precision: number;
  auc: number;
  loss: number;
  medianNorm: number;
  rejectedCount: number;
  clippedCount: number;
  globalNorm: number;
  digest: string;
  clients: ClientRoundTelemetry[];
}

export interface SimulationState {
  config: SimConfig;
  weights: Float64Array;
  bias: number;
  attackers: Set<number>;
  clientData: ClientDataset[];
  testX: Float64Array[];
  testY: Uint8Array;
  history: RoundMetrics[];
  prevDigest: string;
  dim: number;
}

interface ClientDataset {
  id: number;
  X: Float64Array[];
  y: Uint8Array;
  n: number;
}

// Deterministic Mulberry32 PRNG
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// Gamma sampling for Dirichlet(alpha) using Marsaglia & Tsang
function sampleGamma(shape: number, rng: () => number): number {
  if (shape < 1) {
    return sampleGamma(shape + 1, rng) * Math.pow(Math.max(1e-7, rng()), 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  while (true) {
    let x = gaussian(rng);
    let v = 1 + c * x;
    if (v <= 0) continue;
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

function sampleDirichlet(k: number, alpha: number, rng: () => number): number[] {
  const raw = Array.from({ length: k }, () => Math.max(1e-4, sampleGamma(alpha, rng)));
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => v / sum);
}

function sigmoid(z: number): number {
  if (z >= 0) {
    const e = Math.exp(-z);
    return 1 / (1 + e);
  }
  const e = Math.exp(z);
  return e / (1 + e);
}

function vecNorm(v: Float64Array): number {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  return Math.sqrt(s);
}

function dot(a: Float64Array, b: Float64Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function medianOfArray(vals: number[]): number {
  if (vals.length === 0) return 0;
  const s = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

function coordWiseMedian(vecs: Float64Array[], dim: number): Float64Array {
  const out = new Float64Array(dim);
  const col = new Array<number>(vecs.length);
  for (let j = 0; j < dim; j++) {
    for (let i = 0; i < vecs.length; i++) col[i] = vecs[i][j];
    out[j] = medianOfArray(col);
  }
  return out;
}

// Create a realistic NSL-KDD-inspired 24-feature IDS dataset with:
//  - Clear DoS/Probe separable signal
//  - Subtle overlapping R2L-like attacks (hard to classify, mirroring Table IV!)
//  - Unseen attack cluster in the test set (mirroring KDDTest+ shift!)
function generateIDSDataset(seed: number, alpha: number) {
  const rng = mulberry32(seed * 7919 + 42);
  const dim = 24;
  const K = 20;

  // Ground-truth feature direction + subtle noise features
  const protoNormal = new Float64Array(dim);
  const protoDoS = new Float64Array(dim);
  const protoProbe = new Float64Array(dim);
  const protoR2L = new Float64Array(dim);
  const protoUnseen = new Float64Array(dim);

  for (let j = 0; j < dim; j++) {
    protoNormal[j] = -0.35 + 0.1 * gaussian(rng);
    protoDoS[j] = (j < 8 ? 1.45 : j < 14 ? 0.55 : 0.05) + 0.12 * gaussian(rng);
    protoProbe[j] = (j >= 4 && j < 12 ? 1.15 : j >= 12 && j < 18 ? 0.45 : -0.1) + 0.12 * gaussian(rng);
    protoR2L[j] = (j >= 14 && j < 20 ? 0.55 : -0.26) + 0.15 * gaussian(rng); // overlaps normal!
    protoUnseen[j] = (j >= 8 && j < 20 ? 0.72 : -0.22) + 0.15 * gaussian(rng); // shifted test cluster
  }

  const samplePoint = (proto: Float64Array, noiseScale: number) => {
    const x = new Float64Array(dim);
    for (let j = 0; j < dim; j++) x[j] = proto[j] + noiseScale * gaussian(rng);
    return x;
  };

  // Generate 2,400 training points (split across 20 clients via Dirichlet alpha)
  const poolNormal: Float64Array[] = [];
  const poolAttack: Float64Array[] = [];
  for (let i = 0; i < 1280; i++) poolNormal.push(samplePoint(protoNormal, 1.05));
  for (let i = 0; i < 820; i++) poolAttack.push(samplePoint(protoDoS, 1.0));
  for (let i = 0; i < 240; i++) poolAttack.push(samplePoint(protoProbe, 1.05));
  for (let i = 0; i < 60; i++) poolAttack.push(samplePoint(protoR2L, 1.1));

  const shareNormal = sampleDirichlet(K, alpha, rng);
  const shareAttack = sampleDirichlet(K, alpha, rng);

  const clientData: ClientDataset[] = Array.from({ length: K }, (_, id) => ({
    id,
    X: [],
    y: new Uint8Array(0),
    n: 0,
  }));

  const assignPool = (pool: Float64Array[], shares: number[], label: number, buckets: { X: Float64Array[]; y: number[] }[]) => {
    let cursor = 0;
    for (let k = 0; k < K; k++) {
      const count = k === K - 1 ? pool.length - cursor : Math.max(4, Math.round(shares[k] * pool.length));
      const end = Math.min(pool.length, cursor + count);
      for (let i = cursor; i < end; i++) {
        buckets[k].X.push(pool[i]);
        buckets[k].y.push(label);
      }
      cursor = end;
    }
    // Distribute any leftover
    let kk = 0;
    while (cursor < pool.length) {
      buckets[kk % K].X.push(pool[cursor]);
      buckets[kk % K].y.push(label);
      cursor++;
      kk++;
    }
  };

  const buckets = Array.from({ length: K }, () => ({ X: [] as Float64Array[], y: [] as number[] }));
  assignPool(poolNormal, shareNormal, 0, buckets);
  assignPool(poolAttack, shareAttack, 1, buckets);

  for (let k = 0; k < K; k++) {
    // Guarantee minimal samples so every client can train cleanly
    if (buckets[k].X.length < 12) {
      for (let i = 0; i < 12; i++) {
        buckets[k].X.push(samplePoint(i % 2 === 0 ? protoNormal : protoDoS, 1.05));
        buckets[k].y.push(i % 2 === 0 ? 0 : 1);
      }
    }
    clientData[k] = {
      id: k,
      X: buckets[k].X,
      y: Uint8Array.from(buckets[k].y),
      n: buckets[k].X.length,
    };
  }

  // Test set (600 records) mirroring KDDTest+ shift (higher attack share, more R2L & unseen!)
  const testX: Float64Array[] = [];
  const testYList: number[] = [];
  for (let i = 0; i < 258; i++) {
    testX.push(samplePoint(protoNormal, 1.08));
    testYList.push(0);
  }
  for (let i = 0; i < 170; i++) {
    testX.push(samplePoint(protoDoS, 1.05));
    testYList.push(1);
  }
  for (let i = 0; i < 62; i++) {
    testX.push(samplePoint(protoProbe, 1.1));
    testYList.push(1);
  }
  for (let i = 0; i < 60; i++) {
    testX.push(samplePoint(protoR2L, 1.12));
    testYList.push(1);
  }
  for (let i = 0; i < 50; i++) {
    testX.push(samplePoint(protoUnseen, 1.1));
    testYList.push(1);
  }

  return { clientData, testX, testY: Uint8Array.from(testYList), dim };
}

function evaluateModel(weights: Float64Array, bias: number, testX: Float64Array[], testY: Uint8Array) {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let lossSum = 0;
  const scores: { p: number; y: number }[] = [];

  for (let i = 0; i < testX.length; i++) {
    const z = dot(weights, testX[i]) + bias;
    const p = sigmoid(z);
    const y = testY[i];
    const pc = Math.min(1 - 1e-7, Math.max(1e-7, p));
    lossSum += -(y * Math.log(pc) + (1 - y) * Math.log(1 - pc));
    const pred = p >= 0.5 ? 1 : 0;
    if (pred === 1 && y === 1) tp++;
    else if (pred === 1 && y === 0) fp++;
    else if (pred === 0 && y === 0) tn++;
    else fn++;
    scores.push({ p, y });
  }

  // Exact Mann-Whitney AUC
  scores.sort((a, b) => a.p - b.p);
  let posCount = 0;
  let negCount = 0;
  let rankSumPos = 0;
  for (let i = 0; i < scores.length; i++) {
    if (scores[i].y === 1) {
      posCount++;
      rankSumPos += i + 1;
    } else {
      negCount++;
    }
  }
  const auc =
    posCount > 0 && negCount > 0
      ? (rankSumPos - (posCount * (posCount + 1)) / 2) / (posCount * negCount)
      : 0.5;

  const accuracy = (tp + tn) / Math.max(1, testX.length);
  const fpr = fp / Math.max(1, fp + tn);
  const recall = tp / Math.max(1, tp + fn);
  const precision = tp / Math.max(1, tp + fp);

  return {
    accuracy: Number((accuracy * 100).toFixed(2)),
    fpr: Number((fpr * 100).toFixed(2)),
    recall: Number((recall * 100).toFixed(2)),
    precision: Number((precision * 100).toFixed(2)),
    auc: Number((auc * 100).toFixed(2)),
    loss: Number((lossSum / Math.max(1, testX.length)).toFixed(4)),
  };
}

export function initSimulation(config: SimConfig): SimulationState {
  const { clientData, testX, testY, dim } = generateIDSDataset(config.seed, config.alpha);
  const rng = mulberry32(config.seed * 1337 + 99);

  // Small initial weights (plus 1 bias stored separately -> total vector dim+1 for aggregation)
  const weights = new Float64Array(dim);
  for (let j = 0; j < dim; j++) weights[j] = 0.05 * gaussian(rng);

  // Select attackers deterministically
  const numAttackers = Math.round((config.maliciousPct / 100) * 20);
  const idxs = Array.from({ length: 20 }, (_, i) => i);
  for (let i = idxs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
  }
  const attackers = new Set(config.attack === 'none' ? [] : idxs.slice(0, numAttackers));

  return {
    config,
    weights,
    bias: 0,
    attackers,
    clientData,
    testX,
    testY,
    history: [],
    prevDigest: '0000000000000000fed5h1e1d000000000000000000000000000000000000000',
    dim,
  };
}

export function stepSimulationRound(state: SimulationState): SimulationState {
  const { config, weights, bias, attackers, clientData, testX, testY, dim } = state;
  const round = state.history.length + 1;
  const K = clientData.length;
  const aggDim = dim + 1; // pack [w..., bias]
  const rng = mulberry32(config.seed * 9973 + round * 313 + 17);

  // 1. Local training (1 epoch SGD per client)
  const updates: Float64Array[] = [];
  const rawNorms: number[] = [];
  const attackLabels: string[] = [];

  for (let k = 0; k < K; k++) {
    const cd = clientData[k];
    const isMal = attackers.has(k);
    const localW = new Float64Array(weights);
    let localB = bias;

    // 1 local epoch mini-batch-like SGD updates
    const stepLr = config.lr;
    const gradW = new Float64Array(dim);
    let gradB = 0;
    const flip = isMal && config.attack === 'flip';

    for (let i = 0; i < cd.n; i++) {
      const y = flip ? 1 - cd.y[i] : cd.y[i];
      const pred = sigmoid(dot(localW, cd.X[i]) + localB);
      const err = pred - y;
      for (let j = 0; j < dim; j++) gradW[j] += err * cd.X[i][j];
      gradB += err;
    }

    const delta = new Float64Array(aggDim);
    for (let j = 0; j < dim; j++) {
      delta[j] = (-stepLr * gradW[j]) / Math.max(1, cd.n) - 0.002 * localW[j];
    }
    delta[dim] = (-stepLr * gradB) / Math.max(1, cd.n);

    // Apply model poisoning attacks
    let label = 'Honest';
    if (isMal) {
      if (config.attack === 'flip') {
        label = 'Label Flip';
      } else if (config.attack === 'sign') {
        for (let j = 0; j < aggDim; j++) delta[j] *= -4.0;
        label = 'Sign (-4×)';
      } else if (config.attack === 'noise') {
        const honestNorm = Math.max(0.05, vecNorm(delta));
        const rawG = new Float64Array(aggDim);
        for (let j = 0; j < aggDim; j++) rawG[j] = gaussian(rng);
        const gn = Math.max(1e-8, vecNorm(rawG));
        const target = 5.0 * honestNorm;
        for (let j = 0; j < aggDim; j++) delta[j] = (rawG[j] / gn) * target;
        label = 'Noise (5×)';
      } else if (config.attack === 'stealth') {
        // Adaptive stealth tilted attack: keep norm ~ 0.98× median, tilt ~55° from honest direction!
        // Positive cosine (~0.55) slips past naive cosine gating!
        const honestNorm = Math.max(0.05, vecNorm(delta));
        const orth = new Float64Array(aggDim);
        for (let j = 0; j < aggDim; j++) orth[j] = j % 2 === 0 ? -0.65 : 0.45;
        const proj = dot(orth, delta) / Math.max(1e-9, dot(delta, delta));
        for (let j = 0; j < aggDim; j++) orth[j] -= proj * delta[j];
        const on = Math.max(1e-9, vecNorm(orth));
        for (let j = 0; j < aggDim; j++) {
          delta[j] = 0.55 * delta[j] + 0.82 * (orth[j] / on) * honestNorm;
        }
        label = 'Tilted Stealth';
      }
    }

    updates.push(delta);
    rawNorms.push(vecNorm(delta));
    attackLabels.push(label);
  }

  // 2. Aggregation rules
  const m = medianOfArray(rawNorms);
  const clipped: Float64Array[] = updates.map((u, k) => {
    const n = rawNorms[k];
    const cap = config.aggregator === 'DPMode' ? config.dpClipC : m;
    const shouldClip =
      config.aggregator === 'FedShield' ||
      config.aggregator === 'ClippingOnly' ||
      config.aggregator === 'DPMode';
    if (!shouldClip || n <= cap || n < 1e-12) return new Float64Array(u);
    const scale = cap / n;
    const out = new Float64Array(aggDim);
    for (let j = 0; j < aggDim; j++) out[j] = u[j] * scale;
    return out;
  });

  const globalUpdate = new Float64Array(aggDim);
  const trustScores = new Array<number>(K).fill(1);
  const effWeights = new Array<number>(K).fill(0);

  const totalN = clientData.reduce((acc, c) => acc + c.n, 0);
  const refVec = coordWiseMedian(
    config.aggregator === 'DirectionOnly' ? updates : clipped,
    aggDim
  );
  const refNorm = vecNorm(refVec);

  if (config.aggregator === 'FedAvg') {
    for (let k = 0; k < K; k++) {
      const w = clientData[k].n / Math.max(1, totalN);
      effWeights[k] = w;
      for (let j = 0; j < aggDim; j++) globalUpdate[j] += w * updates[k][j];
    }
  } else if (config.aggregator === 'ClippingOnly') {
    for (let k = 0; k < K; k++) {
      const w = Math.sqrt(clientData[k].n);
      effWeights[k] = w;
    }
    const wSum = effWeights.reduce((a, b) => a + b, 0);
    for (let k = 0; k < K; k++) {
      effWeights[k] /= Math.max(1e-9, wSum);
      for (let j = 0; j < aggDim; j++) globalUpdate[j] += effWeights[k] * clipped[k][j];
    }
  } else if (config.aggregator === 'Median') {
    const med = coordWiseMedian(updates, aggDim);
    globalUpdate.set(med);
    for (let k = 0; k < K; k++) {
      const c = refNorm > 1e-12 && rawNorms[k] > 1e-12 ? Math.max(0, dot(updates[k], med) / (rawNorms[k] * Math.max(1e-12, vecNorm(med)))) : 0;
      trustScores[k] = c;
      effWeights[k] = 1 / K;
    }
  } else if (config.aggregator === 'Trimmed') {
    const f = attackers.size;
    const beta = Math.min(Math.floor((K - 1) / 2), f);
    for (let j = 0; j < aggDim; j++) {
      const col = updates.map((u) => u[j]).sort((a, b) => a - b);
      const sliced = col.slice(beta, K - beta);
      globalUpdate[j] = sliced.reduce((a, b) => a + b, 0) / Math.max(1, sliced.length);
    }
    const gn = vecNorm(globalUpdate);
    for (let k = 0; k < K; k++) {
      trustScores[k] = gn > 1e-12 && rawNorms[k] > 1e-12 ? Math.max(0, dot(updates[k], globalUpdate) / (rawNorms[k] * gn)) : 0;
      effWeights[k] = 1 / Math.max(1, K - 2 * beta);
    }
  } else if (config.aggregator === 'MultiKrum') {
    const f = attackers.size;
    const keep = Math.max(1, K - f);
    const nb = Math.max(1, K - f - 2);
    const scores = updates.map((ui, i) => {
      const dists = updates
        .map((uj, j) => {
          if (i === j) return Infinity;
          let d2 = 0;
          for (let t = 0; t < aggDim; t++) {
            const diff = ui[t] - uj[t];
            d2 += diff * diff;
          }
          return d2;
        })
        .sort((a, b) => a - b);
      return { i, score: dists.slice(0, nb).reduce((a, b) => a + b, 0) };
    });
    scores.sort((a, b) => a.score - b.score);
    const keptSet = new Set(scores.slice(0, keep).map((x) => x.i));
    for (let k = 0; k < K; k++) {
      if (keptSet.has(k)) {
        trustScores[k] = 1;
        effWeights[k] = 1 / keep;
        for (let j = 0; j < aggDim; j++) globalUpdate[j] += updates[k][j] / keep;
      } else {
        trustScores[k] = 0;
        effWeights[k] = 0;
      }
    }
  } else if (config.aggregator === 'DPMode') {
    for (let k = 0; k < K; k++) {
      effWeights[k] = 1 / K;
      for (let j = 0; j < aggDim; j++) globalUpdate[j] += clipped[k][j] / K;
    }
    const sigma = (config.dpNoiseZ * config.dpClipC) / K;
    if (sigma > 0) {
      for (let j = 0; j < aggDim; j++) globalUpdate[j] += sigma * gaussian(rng);
    }
  } else {
    // FedShield (Algorithm 1 with zero-norm guards & all-zero fallback!) OR DirectionOnly
    const src = config.aggregator === 'DirectionOnly' ? updates : clipped;
    let denom = 0;
    for (let k = 0; k < K; k++) {
      const sn = vecNorm(src[k]);
      const cos = sn > 1e-12 && refNorm > 1e-12 ? Math.max(0, dot(src[k], refVec) / (sn * refNorm)) : 0;
      trustScores[k] = cos;
      const w = cos * Math.sqrt(clientData[k].n);
      effWeights[k] = w;
      denom += w;
    }
    if (denom <= 1e-12) {
      // Explicit fallback from Paper Sec. III-C-1 (missing in pseudocode line 11!)
      globalUpdate.set(refVec);
    } else {
      for (let k = 0; k < K; k++) {
        const wn = effWeights[k] / denom;
        effWeights[k] = wn;
        for (let j = 0; j < aggDim; j++) globalUpdate[j] += wn * src[k][j];
      }
    }
  }

  // Apply global update
  const nextWeights = new Float64Array(dim);
  for (let j = 0; j < dim; j++) nextWeights[j] = weights[j] + globalUpdate[j];
  const nextBias = bias + globalUpdate[dim];

  // Evaluate
  const metrics = evaluateModel(nextWeights, nextBias, testX, testY);

  // Build telemetry
  let rejectedCount = 0;
  let clippedCount = 0;
  const clients: ClientRoundTelemetry[] = clientData.map((cd, k) => {
    const cNorm = vecNorm(clipped[k]);
    const wasClipped =
      (config.aggregator === 'FedShield' ||
        config.aggregator === 'ClippingOnly' ||
        config.aggregator === 'DPMode') &&
      rawNorms[k] > (config.aggregator === 'DPMode' ? config.dpClipC : m) + 1e-6;
    if (wasClipped) clippedCount++;
    if (trustScores[k] <= 0.01) rejectedCount++;
    return {
      clientId: k,
      orgName: CLIENT_ORGS[k]?.name ?? `Client ${k + 1}`,
      sector: CLIENT_ORGS[k]?.sector ?? 'Enterprise',
      samples: cd.n,
      isMalicious: attackers.has(k),
      rawNorm: Number(rawNorms[k].toFixed(4)),
      clippedNorm: Number(cNorm.toFixed(4)),
      wasClipped,
      trustScore: Number(trustScores[k].toFixed(3)),
      effectiveWeight: Number(effWeights[k].toFixed(4)),
      attackLabel: attackLabels[k],
    };
  });

  const digest = pseudoSha256(
    `${state.prevDigest}|r=${round}|acc=${metrics.accuracy}|m=${m.toFixed(4)}|rej=${rejectedCount}`
  );

  const roundRecord: RoundMetrics = {
    round,
    ...metrics,
    medianNorm: Number(m.toFixed(4)),
    rejectedCount,
    clippedCount,
    globalNorm: Number(vecNorm(globalUpdate).toFixed(4)),
    digest,
    clients,
  };

  return {
    ...state,
    weights: nextWeights,
    bias: nextBias,
    history: [...state.history, roundRecord],
    prevDigest: digest,
  };
}
