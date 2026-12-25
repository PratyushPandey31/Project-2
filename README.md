<div align="center">

# FedShield Studio

### Privacy-Aware & Poisoning-Resilient Federated Learning Framework for Network Intrusion Detection

[![Dataset](https://img.shields.io/badge/Dataset-NSL--KDD-0ea5e9?style=flat-square)](https://www.unb.ca/cic/datasets/nsl.html)
[![Frontend](https://img.shields.io/badge/UI-React%2018%20%2B%20TypeScript%20%2B%20Vite-18181b?style=flat-square&logo=react)](https://react.dev/)
[![Styling](https://img.shields.io/badge/Design-Smoked%20Glassmorphism-38bdf8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Core](https://img.shields.io/badge/Research%20Core-Pure%20NumPy-0f172a?style=flat-square&logo=numpy)](https://numpy.org/)
[![Runs](https://img.shields.io/badge/Verified%20Runs-165%20(3%20Seeds)-10b981?style=flat-square)](#verified-experimental-results)

**Final-Year BE Cyber Security Project · Thakur College of Engineering and Technology (TCET), Mumbai**  
Pratyush Pandey · Neev Jain · Ankush Sahu &nbsp;|&nbsp; *Mentor:* Pramod Patil (Assistant Professor)

</div>

---

## Problem Statement

- **Privacy Constraint:** Organisations (colleges, hospitals, banks, SMEs) cannot pool raw network traffic logs for centralized IDS training due to privacy and compliance rules.
- **Poisoning Vulnerability:** Standard Federated Learning (`FedAvg`) collapses under coordinated model poisoning — at 40% sign-reversed updates, accuracy falls to **`42.32%`** (`±22.62%`) with **`65.53%`** false positive rate (FPR).
- **Hidden Privacy Cost:** Under differential privacy (DP), accuracy at a fixed `0.50` threshold appears flat (`76.30–76.70%`) even while ranking quality (**AUC**) drops by **`−10.96`** points (`90.83% → 79.87%`).
- **Operational Gap:** Static research metrics alone do not let analysts inspect per-client trust scores, test stealth attacks, verify geometric bounds, tune SOC alert thresholds, or roll back compromised model checkpoints.

## Baseline vs. What Was Delivered

| Stage | Baseline | Delivered in This Repository |
|---|---|---|
| **Core Model & Results** | 165 benchmark evaluations on NSL-KDD (`K=20`, `T=25`, seeds `0, 1, 2`, `7,937`-param MLP) | Full verified dataset tables + pure-NumPy reference implementation (`fedshield-studio/python/`) |
| **Interactive Demo** | None | **FedShield Studio** — 9-module monochrome smoked-glass React + TypeScript console with `Ctrl+K` Command Palette |
| **Live Simulation** | Static tables only | Real browser-side 20-client non-IID SGD engine (not mocked) + Trust Heatmap + SHA-256 signed CSV/JSON export |
| **Visual Analytics** | Basic plots | **Cyber Analytics Suite** — 4 radial gauges, 6-axis Defense Radar, Protection Margin Envelope, SOC Risk–Utility Quadrant, 20-Node Threat Ring, & NSL-KDD Shift chart |
| **Mathematical Proof** | Static worked example | Draggable 2D **Geometric Vector Lab** (Eq. 3–5) including live **Adaptive Tilted Stealth** bypass demo |
| **Engineering Audit** | Draft equations | 6 verified engineering improvements (`AUD-01`–`AUD-06`) fixed in code & documented in-app |

## Key Numbers at a Glance

| Metric | FedAvg | FedShield (Ours) | Impact |
|---|---:|---:|---|
| Clean Accuracy / FPR | 76.12% / 5.57% | **76.45% / 4.49%** | Lowest clean false alarms (`94.89%` precision) |
| Sign Reversal (40%) | 42.32% (±22.62%) | **77.93% (±3.04%)** | **`+35.61 pts`** saved; FPR `65.53% → 6.58%` |
| Ablation (Sign 40%) | Clip `68.89%` / Dir `68.93%` | **Both `77.93%`** | **`+9.04 pts`** synergy combining both |
| DP @ `z = 4` (`ε = 6.8`) | — | Acc `76.51%`, AUC **`79.87%`** | Accuracy hides **`−10.96 pts`** AUC loss |
| Server Agg. Time | 0.27 ms | **3.71 ms / round** | Negligible overhead vs local training & TLS |

---

## Overview

**FedShield** enables multiple organisations (colleges, hospitals, banks, SMEs) to collaboratively train a shared Network Intrusion Detection System (IDS) **without pooling raw traffic logs**, while defending against Byzantine/poisoned model updates and measuring client-level differential privacy trade-offs.

This repository delivers **two integrated artifacts**:

1. **FedShield Studio (`fedshield-studio/`)** — An enterprise-grade **monochrome obsidian smoked-glass** web console featuring a **live browser-side 20-client FL engine**, draggable 2D geometric proof, 6-axis defense radar, 20-node radial threat ring, live RDP privacy accountant, ROC threshold lab, checkpoint rollback simulator, and a guided viva defense mode.
2. **Companion Pure-NumPy Pipeline (`fedshield-studio/python/`)** — Zero-black-box CPU-reproducible implementation of NSL-KDD preprocessing, Dirichlet partitioning, the 7,937-parameter MLP, all 5 aggregators, and exact Rényi DP accounting.

---

## Architecture

```mermaid
flowchart LR
    subgraph Clients["20 Non-IID Institutions (Raw Data Stays Local)"]
        C1["Client 1 · Campus Net"]
        C2["Client 2 · Hospital SOC"]
        CK["Client K · Compromised (-4x / Flip / Noise)"]
    end

    subgraph Agg["FedShield Aggregator (Algorithm 1)"]
        A1["1. Median-Norm Clipping\nm = median ||Δₖ||₂"]
        A2["2. Coordinate-Wise Median Ref.\nr = median(Δ̃₁..Δ̃ₖ)"]
        A3["3. ReLU Cosine Trust\nsₖ = max(0, cos(Δ̃ₖ, r))"]
        A4["4. Weighted Update\nΣ sₖ√nₖ·Δ̃ₖ / Σ sₖ√nₖ"]
        A1 --> A2 --> A3 --> A4
    end

    SOC["Analyst Console\nThreshold τ · Trust Logs · SHA-256 Rollback"]

    C1 -- "mTLS: Δₖ, nₖ (31 KB)" --> A1
    C2 -- "mTLS: Δₖ, nₖ (31 KB)" --> A1
    CK -. "poisoned Δ* (zero-weighted)" .-> A1
    A4 -- "Global wᵗ⁺¹ + Trust Telemetry" --> SOC
    A4 -. "Broadcast wᵗ" .-> Clients
```

### Operating Modes (Intentionally Separated)

| Mode | Rule | Key Guarantee / Trade-off |
|---|---|---|
| **Robust Mode (`A_shield`)** | Median-norm clip → coordinate median reference `r` → `max(0, cos(Δ̃ₖ, r))` × `√nₖ` | Needs **no attacker count** and **no clean server root dataset**. Bounds `‖A_shield‖₂ ≤ m`. |
| **Privacy Mode (`A_dp`)** | Fixed clip `C = 1` + equal-weight mean + Gaussian noise `𝒩(0, (zC/K)²I)` | Exact Rényi DP `(ε, δ)` accounting (Eq. 8). Separated because global trust weights couple client sensitivity. |

---

## Verified Experimental Results (`NSL-KDD · KDDTest+`)

All metrics below are **mean values over seeds 0, 1, 2** (`K = 20` clients, `T = 25` rounds, Dirichlet `α = 0.5`, threshold `τ = 0.50`, `165` total runs):

### Clean Performance Without Attackers (Table V)

| Method | Accuracy (%) | Precision (%) | Recall (%) | F1 (%) | FPR (%) | AUC (%) |
|---|---:|---:|---:|---:|---:|---:|
| Centralised | 77.83 ± 2.02 | 92.21 | 66.66 | 77.34 | 7.42 | 92.63 |
| FedAvg | 76.12 ± 0.64 | 93.68 | 62.27 | 74.81 | 5.57 | 91.58 |
| Coordinate Median | 76.25 ± 0.47 | 93.22 | 62.88 | 75.08 | 6.09 | 90.25 |
| Trimmed Mean | 76.34 ± 0.73 | 93.72 | 62.65 | 75.09 | 5.56 | 90.81 |
| Multi-Krum | 76.34 ± 0.73 | 93.72 | 62.65 | 75.09 | 5.56 | 90.81 |
| **FedShield (Ours)** | **76.45 ± 0.51** | **94.89** | **62.02** | **74.99** | **4.49** | **90.89** |

### Under Strongest Poisoning: Sign Reversal, 40% Attackers (Tables VI, VIII, IX)

| Method | Accuracy (%) | FPR (%) | AUC (%) | Server Time / Round |
|---|---:|---:|---:|---:|
| FedAvg | 42.32 ± 22.62 | 65.53 | 45.27 | 0.27 ms |
| Coordinate Median | 83.41 ± 2.75 | 17.57 | 92.92 | 2.71 ms |
| Trimmed Mean | 83.16 ± 2.63 | 12.88 | 92.80 | 1.19 ms |
| Multi-Krum | 77.99 ± 1.33 | 6.74 | 90.97 | 0.65 ms |
| **FedShield (Ours)** | **77.93 ± 3.04** | **6.58** | **91.75** | **3.71 ms** |

> **Ablation Synergy (Table X, Sign 40%):** Clipping Only = `68.89%` · Direction Only = `68.93%` · **FedShield (Both) = `77.93%` (`+9.04` pts)**.

### Differential Privacy Trade-off (Table XII · `δ = 10⁻⁵`, 25 Rounds)

| Noise Multiplier `z` | Privacy Budget `ε` | Accuracy (%) | F1 (%) | AUC (%) |
|---:|---:|---:|---:|---:|
| 0 (Clip Only) | No DP | 76.36 | 75.12 | 90.83 |
| 0.5 | 98.0 | 76.56 | 75.45 | 86.22 |
| 1 | 36.5 | 76.30 | 75.15 | 83.69 |
| 2 | 15.1 | 76.70 | 75.77 | 81.50 |
| **4** | **6.8** | **76.51** | **75.56** | **79.87 (−10.96 pts)** |

> **Core Privacy Insight:** Accuracy stays completely flat at a fixed `0.5` threshold while ranking quality (**AUC**) collapses by **10.96 points**.

---

## FedShield Studio Modules (Shortcuts `1`–`9` & `Ctrl+K`)

| Key | Module | Highlights |
|---:|---|---|
| `1` | **Command Overview** | Executive KPIs, Fig. 2/3 accuracy trajectories, Table VII family detection, orthogonal mTLS topology SVG & audit log |
| `2` | **Cyber Analytics Suite** | 4 radial posture gauges, **6-axis Defense Posture Radar**, Protection Margin Area Envelope, **SOC Risk–Utility Quadrant**, **20-Node Threat Ring**, & NSL-KDD Distribution Shift chart |
| `3` | **Live FL Engine** | **Real browser-side 20-client non-IID SGD training** (FedShield, FedAvg, Median, Trimmed, Multi-Krum, Ablations, DP Mode, + bonus **Adaptive Tilted Stealth Attack**), Trust Score Heatmap, Update Norm chart, & signed CSV/JSON export |
| `4` | **Vector Proof Lab** | Draggable 2D interactive proof of Eq. (3)–(5) worked example, median norm circle `m`, accepted cosine half-plane, and live stealth bypass demonstration |
| `5` | **Benchmark Suite** | Interactive poisoning heatmap (Accuracy / FPR / AUC / **back-calculated Implied Recall**), Table III/V/X/XI views & enterprise latency scaling estimator |
| `6` | **Privacy & RDP Lab** | Fig. 4 dual-metric chart + live RDP `(ε, δ)` accountant with **Add/Remove vs Replacement** sensitivity toggle & `ε vs K` curve (`K = 10 → 1,000`) |
| `7` | **ROC & Threshold Lab** | Live threshold slider (`0.08 → 0.92`), Youden-J optimizer, KDDTest+ confusion matrix & SOC daily false-alarm fatigue calculator |
| `8` | **Security & Audit** | Filterable Table XIV threat matrix, SHA-256 versioned checkpoint rollback console, & principal peer-review audit notes (`AUD-01`–`AUD-06`) |
| `9` | **Defense & Q&A** | Guided 7-minute viva demo script, searchable 15-question examiner Q&A vault, & print/PDF brief |

---

## Engineering Audit Fixes Over Paper Draft

While implementing the reference core, six subtle improvements were verified and documented inside the app (`Security & Audit` tab):
- **`AUD-01`** — Explicit fallback to coordinate-wise median reference `r` when all trust scores `sₖ = 0` (added to Algorithm 1 in both TypeScript & NumPy cores).
- **`AUD-02`** — Clarified DP sensitivity `Δ₂ = C/K` (fixed-`K` add/remove adjacency) vs `2C/K` (replacement adjacency) via interactive toggle.
- **`AUD-03`** — Back-calculated Implied Recall explaining why Median hit `83.41%` under Sign 40% (`62.88% → 84.15%` recall, `+2.67` AUC shift, `17.57%` FPR due to `16×` R2L test shift).
- **`AUD-04`** — Numerical `ε_num = 1e-12` guards against zero-norm divisions in Eqs. (3)–(4).
- **`AUD-05`** — Noted IEEE citation ordering & `Rényi` LaTeX accent glitch in the PDF draft.
- **`AUD-06`** — Roadmap for CICIDS2017/UNSW-NB15, adaptive ALIE/Fang attacks, and multi-class attack attribution.

---

## Repository Structure

```text
.
├── README.md                            # Project documentation (this file)
├── .gitignore
└── fedshield-studio/
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── src/
    │   ├── App.tsx                      # Smoked-glass shell, sidebar & Ctrl+K shortcuts
    │   ├── index.css                    # Architectural obsidian glassmorphism tokens
    │   ├── components/
    │   │   ├── GlassUI.tsx              # Reusable surface, KPI, badge & tooltip primitives
    │   │   └── CommandPalette.tsx       # Instant Ctrl+K quick switcher
    │   ├── data/
    │   │   └── paperData.ts             # Verified metrics from all 14 tables & Q&A vault
    │   ├── engine/
    │   │   ├── flEngine.ts              # Real browser 20-client FL engine (Algorithm 1 + baselines)
    │   │   └── mathUtils.ts             # Exact RDP accountant, binormal ROC, SHA-256 chain
    │   └── views/
    │       ├── OverviewView.tsx
    │       ├── CyberAnalyticsView.tsx   # Radar, gauges, margin area, quadrant & threat ring
    │       ├── LiveSandboxView.tsx
    │       ├── VectorLabView.tsx
    │       ├── BenchmarksView.tsx
    │       ├── PrivacyView.tsx
    │       ├── ThresholdLabView.tsx
    │       ├── SecurityView.tsx
    │       └── VivaView.tsx
    └── python/
        ├── fedshield_core.py            # Pure NumPy MLP, aggregators & RDP accountant
        ├── run_experiments.py           # Reproducible verifier & synthetic smoke runner
        └── requirements.txt
```

---

## Quick Start

### 1. Run FedShield Studio (Web Console)

```bash
cd fedshield-studio
npm install
npm run dev
```

Open `http://localhost:5173`. Press **`Ctrl + K`** (or keys **`1`–`9`**) to navigate between views.

For a production build:

```bash
npm run build
npm run preview
```

### 2. Run the Companion Pure-NumPy Core

```bash
cd fedshield-studio/python
pip install -r requirements.txt
python run_experiments.py --demo
```

Verifies exact Paper Table XII RDP budgets, Section III-C-2 worked example, and runs a 20-client Sign Reversal 40% aggregation check outputting `results/smoke_summary.csv`.

---

## Limitations & Future Work

- **Benchmark:** Evaluated on NSL-KDD; extend to `CICIDS2017` / `UNSW-NB15` / IoT traffic partitioned by real device/network origin.
- **Adaptive Attacks:** Non-adaptive attacks only in the paper; add optimization-based attacks (Fang et al., ALIE) and backdoor defenses.
- **Privacy + Robustness Together:** Investigate MPC/TEE-assisted norm and cosine verification alongside cryptographic secure aggregation.
- **Multi-Class Attribution:** Extend binary normal-vs-attack scoring to family-level classification with session-level R2L features.
