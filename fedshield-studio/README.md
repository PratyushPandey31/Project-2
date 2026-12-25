# FedShield Studio — Final-Year BE Defense Platform

An interactive, glassmorphic **Research & SOC Command Center** built directly from:
> **FedShield: A Privacy-Aware and Poisoning-Resilient Federated Learning Framework for Network Intrusion Detection**  
> Pratyush Pandey, Neev Jain, Ankush Sahu · Mentor: Pramod Patil (TCET Mumbai)

## Modules
1. **Command Overview** — Executive KPI cards, Fig. 2 / Fig. 3 trajectories, Attack Family chart (Table VII), and animated Client–Aggregator–Analyst topology (Fig. 1).
2. **Live FL Sandbox** — **Real browser-side 20-client non-IID SGD engine** running Algorithm 1 (`FedShield`), `FedAvg`, `Coordinate Median`, `Trimmed Mean`, `Multi-Krum`, ablations, DP mode, and an extra **Adaptive Tilted Stealth Attack**. Includes live Trust Score Heatmap, Update Norm chart, and SHA-256 chain digest export (JSON/CSV).
3. **Geometric Vector Lab** — Draggable 2D interactive proof of Eq. (3)–(5) worked example + median-norm circle + cosine half-plane + live Adaptive Stealth bypass demo.
4. **Benchmark Suite** — All 165-run tables (Tables III, V–XI, XIII) with interactive **Poisoning Heatmap** (Accuracy / FPR / AUC / **Back-Calculated Implied Recall**) and enterprise scaling latency estimator.
5. **Privacy & RDP Lab** — Fig. 4 flat-accuracy vs plunging-AUC proof + live Rényi DP `(ε, δ)` accountant with Add/Remove vs Replacement sensitivity toggle and `ε vs K` curve (`10 → 1,000`).
6. **ROC & Threshold Lab** — Interactive operating-point slider (`0.08 → 0.92`), Youden-J optimizer, confusion matrix, and SOC daily false-alarm fatigue estimator.
7. **Security & Rollback** — Filterable Table XIV Threat Matrix, versioned SHA-256 checkpoint rollback console, and Principal Architect Peer-Review Audit Notes (`AUD-01`–`AUD-06`).
8. **Viva Defense Mode** — Guided 7-minute live demo script, searchable 15-question examiner Q&A vault, printable PDF brief, and keyboard shortcuts (`1–8`).

## Quick Start
```powershell
cd "d:\new project part 2\fedshield-studio"
npm install
npm run dev
```
Open the URL printed by Vite (default `http://localhost:5173`).

## Companion Pure-NumPy Pipeline
```powershell
cd python
pip install -r requirements.txt
python run_experiments.py --demo
```
