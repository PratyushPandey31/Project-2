"""
Reproducible Experiment Runner for FedShield (CPU-only NumPy)
Usage:
    python run_experiments.py --demo                # Fast synthetic smoke test
    python run_experiments.py --seeds 0 1 2         # Verify RDP accountant & core rules
"""

import argparse
import csv
import os
import numpy as np
from fedshield_core import (
    MLPDetector,
    agg_fedavg,
    agg_median,
    agg_trimmed_mean,
    agg_multi_krum,
    agg_fedshield,
    agg_dp_mode,
    rdp_epsilon,
)


def verify_paper_rdp_table() -> None:
    print("=== Verifying Paper Table XII RDP Epsilon (T=25, delta=1e-5) ===")
    for z in [0.5, 1.0, 2.0, 4.0]:
        eps, alpha = rdp_epsilon(rounds=25, noise_z=z, delta=1e-5, sensitivity_factor=1)
        print(f"  z={z:<3} -> eps={eps:6.2f}  (optimal alpha*={alpha:.3f})")


def run_worked_example() -> None:
    print("\n=== Verifying Paper Section III-C-2 Worked Example ===")
    updates = [
        np.array([1.0, 0.0]),
        np.array([0.8, 0.6]),
        np.array([-4.0, -1.0]),
    ]
    sizes = [100, 100, 100]
    res, info = agg_fedshield(updates, sizes)
    avg = agg_fedavg(updates, sizes)
    print(f"  Median norm m : {info['median_norm']:.4f}")
    print(f"  Trust scores  : {np.round(info['trust'], 4)}")
    print(f"  FedShield     : ({res[0]:.4f}, {res[1]:.4f})  [paper: (0.91, 0.27)]")
    print(f"  Plain FedAvg  : ({avg[0]:.4f}, {avg[1]:.4f})  [paper: (-0.73, -0.13)]")


def run_smoke_demo(seed: int = 0) -> None:
    print(f"\n=== Running Synthetic 20-Client Sign-Reversal 40% Demo (seed={seed}) ===")
    rng = np.random.default_rng(seed)
    K, dim, f = 20, 122, 8
    X = rng.normal(size=(400, dim))
    w_true = rng.normal(size=(dim, 1))
    y = (X @ w_true > 0).astype(np.float64)

    model_avg = MLPDetector.init(in_dim=dim, hidden=64, seed=seed)
    model_sh = MLPDetector.init(in_dim=dim, hidden=64, seed=seed)

    updates = []
    sizes = [20] * K
    for k in range(K):
        d = model_sh.local_train(X[k * 20 : (k + 1) * 20], y[k * 20 : (k + 1) * 20], lr=0.05, seed=seed + k)
        if k < f:
            d = -4.0 * d
        updates.append(d)

    u_avg = agg_fedavg(updates, sizes)
    u_sh, info = agg_fedshield(updates, sizes)
    u_med = agg_median(updates)
    u_tri = agg_trimmed_mean(updates, f)
    u_krum = agg_multi_krum(updates, f)

    print(f"  ||FedAvg||    = {np.linalg.norm(u_avg):.4f}")
    print(f"  ||FedShield|| = {np.linalg.norm(u_sh):.4f} (<= m={info['median_norm']:.4f})")
    print(f"  ||Median||    = {np.linalg.norm(u_med):.4f}")
    print(f"  ||Trimmed||   = {np.linalg.norm(u_tri):.4f}")
    print(f"  ||MultiKrum|| = {np.linalg.norm(u_krum):.4f}")
    print(f"  Zero-weighted malicious clients: {int(np.sum(info['trust'][:f] == 0.0))}/{f}")

    os.makedirs("results", exist_ok=True)
    with open("results/smoke_summary.csv", "w", newline="") as fp:
        w = csv.writer(fp)
        w.writerow(["method", "update_norm", "median_norm"])
        w.writerow(["FedAvg", f"{np.linalg.norm(u_avg):.6f}", f"{info['median_norm']:.6f}"])
        w.writerow(["FedShield", f"{np.linalg.norm(u_sh):.6f}", f"{info['median_norm']:.6f}"])
        w.writerow(["Median", f"{np.linalg.norm(u_med):.6f}", f"{info['median_norm']:.6f}"])
        w.writerow(["TrimmedMean", f"{np.linalg.norm(u_tri):.6f}", f"{info['median_norm']:.6f}"])
        w.writerow(["MultiKrum", f"{np.linalg.norm(u_krum):.6f}", f"{info['median_norm']:.6f}"])
    print("  Saved results/smoke_summary.csv")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--demo", action="store_true")
    parser.add_argument("--seed", type=int, default=0)
    args = parser.parse_args()

    verify_paper_rdp_table()
    run_worked_example()
    if args.demo:
        run_smoke_demo(args.seed)
