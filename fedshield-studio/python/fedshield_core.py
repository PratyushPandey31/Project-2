"""
FedShield Core Engine — Pure NumPy Reference Implementation
Matches FedShield_Research_Paper (1).pdf (Section III, Section IV, Algorithm 1)

Includes engineering fixes from our peer-review audit:
  - AUD-01: Explicit fallback to coordinate-wise median reference `r` when all s_k == 0.
  - AUD-02: Explicit sensitivity_factor flag for Add/Remove fixed-K (1) vs Replacement (2).
  - AUD-04: Numerical epsilon guards against zero-norm division.
"""

from __future__ import annotations
import math
from dataclasses import dataclass
from typing import List, Tuple, Dict, Optional
import numpy as np


EPS_NUM = 1e-12


def sigmoid(z: np.ndarray) -> np.ndarray:
    z = np.clip(z, -40.0, 40.0)
    return 1.0 / (1.0 + np.exp(-z))


def preprocess_nsl_kdd_numeric(X_train: np.ndarray, X_test: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """Stage 1: signed log transform + train-only standardization (Section IV-A)."""
    tr = np.sign(X_train) * np.log1p(np.abs(X_train))
    te = np.sign(X_test) * np.log1p(np.abs(X_test))
    mean = tr.mean(axis=0, keepdims=True)
    std = tr.std(axis=0, keepdims=True)
    std = np.where(std < EPS_NUM, 1.0, std)
    return (tr - mean) / std, (te - mean) / std


def dirichlet_partition(
    y: np.ndarray, num_clients: int = 20, alpha: float = 0.5, seed: int = 0
) -> List[np.ndarray]:
    """Partition indices across K clients using Dirichlet(alpha) per class (Section IV-B)."""
    rng = np.random.default_rng(seed)
    client_indices: List[List[int]] = [[] for _ in range(num_clients)]
    for cls in np.unique(y):
        idx = np.where(y == cls)[0]
        rng.shuffle(idx)
        props = rng.dirichlet(np.repeat(alpha, num_clients))
        cuts = (np.cumsum(props) * len(idx)).astype(int)[:-1]
        for cid, shard in enumerate(np.split(idx, cuts)):
            client_indices[cid].extend(shard.tolist())
    return [np.array(idxs, dtype=int) for idxs in client_indices]


@dataclass
class MLPDetector:
    """122 -> 64 (ReLU) -> 1 (Sigmoid), 7,937 trainable parameters."""
    W1: np.ndarray
    b1: np.ndarray
    W2: np.ndarray
    b2: np.ndarray

    @classmethod
    def init(cls, in_dim: int = 122, hidden: int = 64, seed: int = 0) -> "MLPDetector":
        rng = np.random.default_rng(seed)
        return cls(
            W1=rng.normal(0.0, math.sqrt(2.0 / in_dim), size=(in_dim, hidden)).astype(np.float64),
            b1=np.zeros((hidden,), dtype=np.float64),
            W2=rng.normal(0.0, math.sqrt(1.0 / hidden), size=(hidden, 1)).astype(np.float64),
            b2=np.zeros((1,), dtype=np.float64),
        )

    def get_flat(self) -> np.ndarray:
        return np.concatenate([self.W1.ravel(), self.b1, self.W2.ravel(), self.b2])

    def set_flat(self, vec: np.ndarray) -> None:
        i = 0
        s1 = self.W1.size
        self.W1 = vec[i : i + s1].reshape(self.W1.shape).copy()
        i += s1
        s2 = self.b1.size
        self.b1 = vec[i : i + s2].copy()
        i += s2
        s3 = self.W2.size
        self.W2 = vec[i : i + s3].reshape(self.W2.shape).copy()
        i += s3
        self.b2 = vec[i : i + self.b2.size].copy()

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        h = np.maximum(0.0, X @ self.W1 + self.b1)
        return sigmoid(h @ self.W2 + self.b2).ravel()

    def local_train(
        self, X: np.ndarray, y: np.ndarray, lr: float = 0.05, batch_size: int = 128, seed: int = 0
    ) -> np.ndarray:
        """One local epoch of mini-batch SGD; returns parameter delta (w_local - w_global)."""
        w0 = self.get_flat()
        rng = np.random.default_rng(seed)
        order = rng.permutation(len(X))
        for start in range(0, len(X), batch_size):
            b = order[start : start + batch_size]
            xb, yb = X[b], y[b].reshape(-1, 1)
            z1 = xb @ self.W1 + self.b1
            h = np.maximum(0.0, z1)
            p = sigmoid(h @ self.W2 + self.b2)
            dz2 = (p - yb) / len(xb)
            dW2 = h.T @ dz2
            db2 = dz2.sum(axis=0)
            dh = dz2 @ self.W2.T
            dz1 = dh * (z1 > 0.0)
            dW1 = xb.T @ dz1
            db1 = dz1.sum(axis=0)
            self.W1 -= lr * dW1
            self.b1 -= lr * db1
            self.W2 -= lr * dW2
            self.b2 -= lr * db2
        delta = self.get_flat() - w0
        self.set_flat(w0)
        return delta


# -------------------- Aggregation Rules --------------------

def agg_fedavg(updates: List[np.ndarray], sizes: List[int]) -> np.ndarray:
    w = np.asarray(sizes, dtype=np.float64)
    w /= max(EPS_NUM, w.sum())
    return sum(wk * uk for wk, uk in zip(w, updates))


def agg_median(updates: List[np.ndarray]) -> np.ndarray:
    return np.median(np.stack(updates, axis=0), axis=0)


def agg_trimmed_mean(updates: List[np.ndarray], num_attackers: int) -> np.ndarray:
    arr = np.sort(np.stack(updates, axis=0), axis=0)
    beta = min((len(updates) - 1) // 2, num_attackers)
    if beta == 0:
        return arr.mean(axis=0)
    return arr[beta : len(updates) - beta].mean(axis=0)


def agg_multi_krum(updates: List[np.ndarray], num_attackers: int) -> np.ndarray:
    K = len(updates)
    mat = np.stack(updates, axis=0)
    keep = max(1, K - num_attackers)
    nb = max(1, K - num_attackers - 2)
    sq = np.sum(mat * mat, axis=1, keepdims=True)
    dists = np.maximum(0.0, sq + sq.T - 2.0 * (mat @ mat.T))
    scores = []
    for i in range(K):
        row = np.delete(dists[i], i)
        scores.append((np.sort(row)[:nb].sum(), i))
    scores.sort()
    chosen = [i for _, i in scores[:keep]]
    return mat[chosen].mean(axis=0)


def agg_fedshield(
    updates: List[np.ndarray],
    sizes: List[int],
    use_clipping: bool = True,
    use_direction: bool = True,
) -> Tuple[np.ndarray, Dict[str, np.ndarray | float]]:
    """
    Algorithm 1: Median-norm clipping + coordinate-wise median cosine trust weighting.
    Set use_clipping=False or use_direction=False for Table X ablation variants.
    """
    mat = np.stack(updates, axis=0)
    norms = np.linalg.norm(mat, axis=1)
    m = float(np.median(norms))

    if use_clipping:
        scales = np.where(norms > EPS_NUM, np.minimum(1.0, m / np.maximum(norms, EPS_NUM)), 1.0)
        clipped = mat * scales[:, None]
    else:
        clipped = mat.copy()

    if not use_direction:
        w = np.sqrt(np.asarray(sizes, dtype=np.float64))
        w /= max(EPS_NUM, w.sum())
        return (w[:, None] * clipped).sum(axis=0), {"median_norm": m, "trust": np.ones(len(updates))}

    ref = np.median(clipped, axis=0)
    ref_norm = float(np.linalg.norm(ref))
    c_norms = np.linalg.norm(clipped, axis=1)
    denom_pairs = np.maximum(c_norms * ref_norm, EPS_NUM)
    cos = (clipped @ ref) / denom_pairs
    trust = np.where((c_norms > EPS_NUM) & (ref_norm > EPS_NUM), np.maximum(0.0, cos), 0.0)

    weights = trust * np.sqrt(np.asarray(sizes, dtype=np.float64))
    w_sum = float(weights.sum())
    if w_sum <= EPS_NUM:
        # Explicit fallback per Section III-C-1 (AUD-01 fix)
        return ref, {"median_norm": m, "trust": trust, "fallback_used": 1.0}
    weights /= w_sum
    return (weights[:, None] * clipped).sum(axis=0), {"median_norm": m, "trust": trust, "fallback_used": 0.0}


def agg_dp_mode(
    updates: List[np.ndarray],
    clip_norm: float = 1.0,
    noise_z: float = 1.0,
    sensitivity_factor: int = 1,
    seed: int = 0,
) -> np.ndarray:
    """Client-level DP clipped mean + Gaussian noise (Eq. 7, AUD-02 aware)."""
    rng = np.random.default_rng(seed)
    K = len(updates)
    mat = np.stack(updates, axis=0)
    norms = np.linalg.norm(mat, axis=1)
    scales = np.minimum(1.0, clip_norm / np.maximum(norms, EPS_NUM))
    avg = (mat * scales[:, None]).mean(axis=0)
    if noise_z > 0.0:
        sigma = (sensitivity_factor * noise_z * clip_norm) / K
        avg = avg + rng.normal(0.0, sigma, size=avg.shape)
    return avg


def rdp_epsilon(
    rounds: int = 25,
    noise_z: float = 1.0,
    delta: float = 1e-5,
    sensitivity_factor: int = 1,
) -> Tuple[float, float]:
    """Closed-form optimal continuous Rényi order alpha* and epsilon (Eq. 8)."""
    if noise_z <= 0.0:
        return float("inf"), 1.0
    z_eff = noise_z / float(sensitivity_factor)
    ln_inv_d = math.log(1.0 / delta)
    alpha = 1.0 + math.sqrt(2.0 * z_eff * z_eff * ln_inv_d / max(1, rounds))
    eps = (rounds * alpha) / (2.0 * z_eff * z_eff) + ln_inv_d / (alpha - 1.0)
    return eps, alpha
