# Implantable Neurochemical Biosensors & CMOS AFE Dashboard

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0f766e?style=for-the-badge&logo=github)](https://qauzrck.github.io/Implantable-Neurochemical-Biosensors-MEAs/)
[![Language](https://img.shields.io/badge/Bilingual-Thai_%2F_English-0f172a?style=for-the-badge)](https://qauzrck.github.io/Implantable-Neurochemical-Biosensors-MEAs/?lang=en)
[![Stack](https://img.shields.io/badge/Stack-HTML5_·_Tailwind_·_Chart.js_·_KaTeX-334155?style=for-the-badge)](#project-structure)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569?style=for-the-badge)](LICENSE)

An interactive, bilingual (**Thai / English**) biomedical & electrical engineering synthesis dashboard exploring **implantable electrochemical biosensors**, **low-noise CMOS potentiostats**, **chemometric/AI decoders**, and **closed-loop Deep Brain Stimulation (DBS)** for real-time neurotransmitter monitoring.

<p align="center">
  <img src="assets/biochip-overview.jpg" alt="Implantable Neurochemical Biochip Overview" width="760" />
</p>

---

## Key Engineering Highlights

| Subsystem | Benchmark / Specification | Significance |
| :--- | :--- | :--- |
| **Electrode Footprint** | `7 µm` CFME (`~100 µm` tip) | ~30–40× smaller than microdialysis (`200–300 µm`), minimizing tissue & vascular damage |
| **Nanomaterial Sensitivity** | `2.03 nM` LoD (`PEDOT-CNT` SWV) · `46 nA/µM` (`PEDOT:Nafion`) | Resolves nanomolar dopamine & serotonin with `1540×` AA interferent rejection |
| **Mechanical Compliance** | `< 30 kPa` brain vs. `1.9 MPa` (`SEBS` / `PDMS`) | Eliminates `10⁵–10⁶×` silicon stiffness mismatch to suppress glial scarring |
| **CMOS Potentiostat AFE** | `26.5 / 39.2 pArms` noise (`5 kHz` BW) · `3.74 µW` power | `83 dB` effective dynamic range while rejecting `290 nApp` charging backgrounds |
| **Closed-Loop DBS Control** | `10 Hz` FSCV → `100 Hz` Butterworth → `150N` ANN | Tunes stimulation frequency (`~100 Hz`) & pulse width (`0.1–2.0 ms`) in real time |

---

## What's Inside (Modules 0–8 + Open-Source Benchtop PCB)

| Module | Topic | Interactive Features |
| :--- | :--- | :--- |
| **0. Start Here (Intro)** | Plain-language guide with visual analogies | 4-question beginner overview & 4-step visual story (`assets/how-it-works-steps.jpg`) |
| **1. Overview & Bottlenecks** | System co-design & translational barriers | Interactive SVG signal-chain diagram & 4-pillar bottleneck explorer |
| **2. FSCV Physics** | Mixed adsorption/diffusion & Phasic–Tonic | **Analytical V2 / 1D Cylindrical Radial PDE Toggle (`r ∈ [3.5, 80] µm` Thomas Solver + Depletion Profile Widget)**, **PCR Deconvolution & Keithley `Q`-Stat Lab**, KaTeX equations, & 7-modality table |
| **3. Electrode Materials** | Nanomaterials & cross-paradigm sensing | `LoD`/`Sensitivity` chart, **LoD vs. Temporal Pareto**, **Chronic Degradation Sim**, **Transduction Physics Sandbox**, & **5-Paradigm Matrix (incl. E-AB SWV)** |
| **4. CMOS AFE** | Low-noise potentiostats & implant budgets | Noise vs. Area plot, **Hall et al. Noise Calculator**, **Log-Log Input-Referred PSD & ENOB/FoM Lab**, 6-chip table, & **ISO 14708-3 Implant Budgets** |
| **5. Clinical & DBS** | Chemometrics, disease models & safe DBS | 4 clinical domain tabs, 5-stage DBS pipeline, **30 s 2-State ODE Race (Open-Loop vs. PI vs. MPC)**, & **Log-Log Shannon (`k<1.85`) + Cogan `Q_inj` + `V_comp` Safety Map** |
| **6. Real-World (IRL)** | Clinical & industrial translation | 6-scenario IRL deployment explorer & legacy vs. modern readiness table |
| **7. Research Report** | Complete technical synthesis (**35 Citations**) | Collapsible report, **Lab-Notebook PDF (Prose + Live Chart Snapshots)**, **IEEE TBioCAS LaTeX/BibTeX & Wet-Lab Kit Strip**, **Searchable 35-Ref Evidence Matrix & `.bib` Exporter**, inline hover popovers, **300-DPI PNG Export**, & **Permalink** |
| **8. USB FSCV Hardware** | **NeuroStat-USB v1.0** (`~$77` 4-layer PCB) | **Live Chrome/Edge WebSerial Studio**, `10 Hz` Loopback with **1.5 kHz LPF / 60 Hz Hum / +40 mV Drift**, **Real-Data CSV/JSON FSCV Uploader & PCR Lab**, **4-Analyte PCR + Keithley `Q`-Alarm**, & **KiCad 8 / CPL / 90-Day SOP Package** |

---

## Features & UX

- **Bilingual Thai / English Switcher (`TH ไทย` / `EN`)** with `localStorage` persistence and `?lang=en` / `?lang=th` URL support.
- **Light / Dark Mode Toggle** that dynamically updates card surfaces, KaTeX governing physics equations, SVG diagrams, and all Chart.js visualizations in a calm monochrome + single deep-teal editorial palette.
- **Comfort Reading & Navigation**: Slim `Prompt` + `Inter` + `JetBrains Mono` typography, reading progress bar, Scroll-Spy active navigation pills, and Back-to-Top button.

---

## Project Structure

```text
Implantable-Neurochemical-Biosensors-MEAs/
├── index.html                  # Semantic 8-module dashboard layout
├── css/
│   └── styles.css              # Light/Dark CSS variables, typography, accordions, print styles
├── js/
│   ├── data.js                 # Bilingual (TH/EN) datasets for Modules 1–6
│   ├── i18n.js                 # TH/EN translation engine, theme switcher, Chart.js theming
│   ├── electrochem_lab.js      # V2 FSCV Surface-ODE + iR_u, PCR/Q-Stat Lab, Mod 3 Pareto/Deg/Sandbox & E-AB
│   ├── cmos_dbs_lab.js         # Log-Log CMOS PSD/ENOB/FoM Lab, 30 s DBS ODE Race & Shannon/Cogan Safety Map
│   ├── refs_export.js          # 35-Ref Evidence Matrix, .bib Exporter, Citation Popovers, 300-DPI PNG & Permalink
│   ├── pde_upload_lab.js       # 1D Cylindrical Radial FSCV PDE Solver, Depletion Profile Widget & Real-Data CSV/JSON Uploader
│   └── app.js                  # Interactive simulators, Chart.js charts, WebSerial Studio, Lab-Notebook PDF & UX controls
├── assets/
│   ├── biochip-overview.jpg    # Hair-scale biochip & microelectrode illustration
│   └── how-it-works-steps.jpg  # 4-step closed-loop neurochemical workflow illustration
├── hardware/                   # NeuroStat-USB v1.0 Open-Source Benchtop FSCV Potentiostat (~$77)
│   ├── README_HARDWARE.md      # Signal-chain math, staged RC Dummy → PBS Beaker test plan & FMEA
│   ├── WETLAB_90DAY_SOP.md     # 90-day university wet-lab execution SOP (4 quantitative pass/fail gates)
│   ├── BOM_JLCPCB_LCSC.csv     # Ready-to-order JLCPCB / LCSC SMT Bill of Materials with C-numbers
│   ├── CPL_JLCPCB.csv          # JLCPCB SMT Pick-and-Place centroid file (29/29 designators)
│   ├── kicad_netlist_pinout.md # Pin-by-pin IC netlist, 4-layer ENIG stackup & 2.048V guard-ring rules
│   ├── kicad/                  # KiCad 8 schematic starter (NeuroStat_USB_v1.kicad_sch)
│   ├── validate_bom_cpl.js     # Automated BOM, CPL, canonical gain & KiCad S-expression validator
│   ├── spice/                  # Ngspice/LTspice netlist (fscv_afe_tia.cir) & numerical ODE/noise verifier
│   └── firmware/               # Deterministic 100 kHz ESP32-S3 PlatformIO C++ firmware + virtual loopback
├── paper/                      # Publication-Ready IEEE TBioCAS Two-Column Manuscript & BibTeX Kit
│   ├── main.tex                # IEEEtran two-column LaTeX manuscript (Sections I–VII, Eqs. 1–16, 3 tables)
│   ├── references.bib          # Auto-generated 35-entry BibTeX database (35/35 valid)
│   └── build_bib.js            # BibTeX generator & \cite{} audit validator
├── prototype/                  # Track 3 Full-System SPICE + Firmware + False-Color HIL Digital Twin
│   ├── bench.html              # Live 10 Hz 2D False-Color FSCV Waterfall, TIA Scope & Closed-Loop DBS
│   ├── fscv_potentiostat.cir   # LTspice/Ngspice netlist (+5V/4.096V/2.048V, LMP7721, DAC-B ABS)
│   ├── firmware_sim.js         # Node.js 16-bit ADC, 4-analyte OLS/PCR & 30-s Closed-Loop DBS verifier
│   ├── run_regression.js       # End-to-end automated hardware + firmware + SPICE regression suite
│   └── README.md               # Digital Twin verification benchmarks & run instructions
├── .gitignore
├── LICENSE
└── README.md
```

---

## Quick Local Preview

No build step or package installation is required—everything runs with pure static HTML/CSS/JS (plus Tailwind & Chart.js CDNs).

**Option 1 — Open directly**
Double-click `index.html` in your file explorer.

**Option 2 — Run a local static server (Node.js)**
```powershell
npx serve .
```
Or using **VS Code Live Server** (`Right-click index.html` → `Open with Live Server`).

---

## References & Primary Literature

### CMOS Potentiostats, Analog Front-Ends & SoCs
- **Hall et al. (IEEE TBioCAS, 2022)** — [26.5 / 39.2 pArms Class-AB Background-Subtracting FSCV Front-End (PDF)](https://bioee.ucsd.edu/papers/A%2026.5%20pArms%20Neurotransmitter%20Front-End%20With%20Class-AB%20Background%20Subtraction%20-%20Hall%20(TBioCAS,%202022).pdf)
- **White, Darroudi, Park & Kim (bioRxiv 2023 / IEEE Sensors J. 2024)** — [128-Ch Resistive-Feedback TIA Array (220 pArms, 400 V/s)](https://www.biorxiv.org/content/10.1101/2023.06.20.545834v1)
- **Hybrid CMOS–Graphene Sensor Array** — [Dual-Slope ROI ADC (70.7 dB SNR) — PMC5936076](https://pmc.ncbi.nlm.nih.gov/articles/PMC5936076/)
- **180 nm SC-TIA + 3-Bit PGA + SAR ADC (2026)** — [0.21 mW from 1.8 V (Frontiers in Nanotechnology)](https://www.frontiersin.org/journals/nanotechnology/articles/10.3389/fnano.2026.1888883/full)
- **Bozorgzadeh, Mohseni et al. (2016)** — [Neurochemostat Closed-Loop Dopamine SoC — PMC4809062](https://pmc.ncbi.nlm.nih.gov/articles/PMC4809062/)
- **Bozorgzadeh et al. (IEEE JSSC, 2014)** — [Neurochemical Pattern Generator SoC (9.3 µW, 78 pArms)](https://www.semanticscholar.org/paper/A-Neurochemical-Pattern-Generator-SoC-With-for-and-Bozorgzadeh-Covey/83c52c33ec068356bd8f0f51be5c0526397a5a9f)
- **Alkhalifa, Eskandari, Sawan & Salama (IEEE Sensors Reviews, 2026)** — [CMOS Potentiostats for Electrochemical Biosensors](https://www.researchgate.net/figure/General-multimodal-potentiostat-architecture_fig4_408851646)

### Electrochemical Modalities, Waveforms & Chemometrics
- **Steered FSCV** — [0.17 nM Dopamine LoD & 39× Serotonin LoD Reduction (ACS Omega)](https://pubs.acs.org/doi/10.1021/acsomega.1c04475)
- **SDBR & Analog Background Subtraction** — [Dopamine Detection with FSCV Used with Analog Background Subtraction](https://www.researchgate.net/publication/5420055_Dopamine_Detection_with_Fast-Scan_Cyclic_Voltammetry_Used_with_Analog_Background_Subtraction)
- **RPV-PLSR** — [Rapid-Pulse Voltammetry with Partial Least Squares Regression (UC eScholarship)](https://escholarship.org/uc/item/3tb4231s)
- **Keithley, Heien & Wightman** — [PCR Rank Estimation & Malinowski's F-test for In Vivo FSCV (PubMed)](https://pubmed.ncbi.nlm.nih.gov/20527815/)
- **DPV, SWV & FSCV Review** — [Comparative Review on Carbon-Fiber Microelectrodes — PMC7922317](https://pmc.ncbi.nlm.nih.gov/articles/PMC7922317/)

### Implantable Electrode Materials, Coatings & Flexible Probes
- **Taylor, Cui et al. (Analytical Chemistry, 2019)** — [PEDOT-CNT SWV Resting Dopamine Detection (2.03 nM LoD)](https://doi.org/10.1021/acs.analchem.9b02904)
- **Vreeland, Heien et al. (Analytical Chemistry, 2015)** — [Biocompatible PEDOT:Nafion Coatings (46 nA/µM, 1540× AA Selectivity)](https://doi.org/10.1021/ac502165f)
- **Li, Bao et al. (Nature, 2022)** — [NeuroString: Tissue-Like Neurotransmitter Sensor for Brain & Gut](https://doi.org/10.1038/s41586-022-04615-2)
- **B-NCD on CFMEs** — [Boron-Doped Nanocrystalline Diamond Characterization (PubMed)](https://pubmed.ncbi.nlm.nih.gov/41409014/)
- **BDD Neurointerfaces** — [Boron-Doped Diamond Biotechnology — PMC9855027](https://pmc.ncbi.nlm.nih.gov/articles/PMC9855027/)
- **Puthongkham & Venton (2019)** — [Carboxylated Nanodiamond (ND-COOH) Coatings on CFMEs (ACS)](https://pubs.acs.org/ascefj/article/4/9/2403/504275/Nanodiamond-Coating-Improves-the-Sensitivity-and)
- **PSB Antifouling Coatings (2026)** — [PSB-Coated Ag/AgCl Reference & PEDOT/CNT Flexible MEAs — PMC12918813](https://pmc.ncbi.nlm.nih.gov/articles/PMC12918813/)
- **Antifouling Carbon Nanofibers** — [Porous Carbon-Nanofiber Electrodes & >+1.3 V Oxidation (ChemRxiv)](https://chemrxiv.org/doi/10.26434/chemrxiv.10002065)

### Translational Neuroscience, Human DBS, M-CSWV & Closed-Loop Systems
- **Kishida, Montague et al. (PNAS, 2016)** — [Subsecond Dopamine in Human Striatum Encodes Actual & Counterfactual RPEs](https://doi.org/10.1073/pnas.1513619112)
- **Lee et al. (Scientific Reports, 2017)** — [WINCS Harmoni: Closed-Loop Dynamic Neurochemical Control](https://doi.org/10.1038/srep46675)
- **Yuen et al. (2021)** — [M-CSWV for Tonic & Phasic NAcc Dopamine Under Cocaine — PMC8290896](https://pmc.ncbi.nlm.nih.gov/articles/PMC8290896/)
- **Yuen et al. (2023)** — [High-Frequency DBS & M-CSWV Tonic Dopamine in Rat NAcc (Frontiers in Neuroscience)](https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2023.1061578/full)
- **Oxycodone N-MCSWV & MAVEN** — [Tonic & Phasic Serotonin in Rat NAcc — PMC13110376](https://pmc.ncbi.nlm.nih.gov/articles/PMC13110376/)
- **Grahn et al. (2014)** — [Closed-Loop DBS via Dopamine FSCV & Levenberg–Marquardt ANN — PMC4070176](https://pmc.ncbi.nlm.nih.gov/articles/PMC4070176/)
- **Adaptive Neuromodulation Review** — [Neurochemical Closed-Loop Neuromodulation — PMC6710388](https://pmc.ncbi.nlm.nih.gov/articles/PMC6710388/)

### Adsorption Kinetics, Cross-Paradigm Biosensors (Optical / Aptamer-FET / Enzymatic) & Stimulation Safety
- **Bath, Michael & Wightman et al. (Analytical Chemistry, 2000)** — [Subsecond Adsorption and Desorption of Dopamine at Carbon-Fiber Microelectrodes](https://doi.org/10.1021/ac000849y)
- **Nakatsuka, Yang, Weiss, Stojanović & Andrews et al. (Science, 2018)** — [Aptamer–Field-Effect Transistors Overcome Debye Length Limitations for Small-Molecule Sensing](https://doi.org/10.1126/science.aao6750)
- **Sun, Zeng, Jing & Li et al. (Cell, 2018)** — [Genetically Encoded Fluorescent Sensor GRAB_DA Enables Rapid and Specific Dopamine Detection](https://doi.org/10.1016/j.cell.2018.06.042)
- **Patriarchi, Cho, Merten & Tian et al. (Science, 2018)** — [Ultrafast Neuronal Imaging of Dopamine Dynamics with Designed dLight1 Sensors](https://doi.org/10.1126/science.aat4422)
- **Burmeister & Gerhardt (Analytical Chemistry, 2001)** — [Self-Referencing Ceramic-Based Multisite Microelectrodes for L-Glutamate & Non-Electroactive Analytes](https://doi.org/10.1021/ac0010429)
- **Shannon, R. V. (IEEE Transactions on Biomedical Engineering, 1992)** — [A Model of Safe Levels for Electrical Stimulation (`k < 1.85`)](https://doi.org/10.1109/10.126616)
- **Cogan, S. F. (Annual Review of Biomedical Engineering, 2008)** — [Neural Stimulation and Recording Electrodes (`Q_inj` Charge-Injection Limits)](https://doi.org/10.1146/annurev.bioeng.10.061807.160518)
- **Arroyo-Curras, N., Somerson, J., Vieira, P. A., Ploense, K. L., Kippin, T. E. & Plaxco, K. W. (PNAS, 2017)** — [Real-Time Measurement of Small Molecules Directly in Awake, Ambulatory Animals (E-AB SWV)](https://doi.org/10.1073/pnas.1613458114)

---

## License

This project is licensed under the [MIT License](LICENSE).
