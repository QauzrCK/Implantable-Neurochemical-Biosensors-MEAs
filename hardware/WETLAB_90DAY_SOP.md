# NeuroStat-USB v1.0 — 90-Day University Wet-Lab Execution SOP

**Document ID:** NS-SOP-001  
**Revision:** 1.0  
**Scope:** Benchtop In-Vitro Potentiostat Bring-Up, Flow-Injection Calibration, 7 um CFME Fabrication, PEDOT:Nafion Coating, Interferent Challenge, and Chemometric PCR/Q-Statistic Validation  
**Safety Classification:** Strictly Non-Clinical / Non-Human / In-Vitro Research Hardware Only

---

## 0. Laboratory Safety, PPE, and Equipment Checklist

### 0.1 Mandatory Personal Protective Equipment (PPE) & Chemical Safety
1. **Standard PPE:** Nitrile gloves (minimum 4 mil, ASTM D6319), ANSI Z87.1 chemical splash goggles, knee-length cotton/poly lab coat, and closed-toe shoes at all times in wet-lab zones.
2. **Perchloric Acid (`0.1 M HClO4`):** Used as antioxidant stock solvent for dopamine HCl and serotonin HCl. Prepare dilutions strictly inside a certified chemical fume hood (face velocity 80–120 fpm). Never allow concentrated `HClO4` to contact organic solvents or dry wooden surfaces.
3. **Potassium Ferricyanide (`K3[Fe(CN)6]`):** Avoid contact with strong acids (risk of HCN gas evolution). Dispose of spent aqueous ferricyanide in labeled inorganic heavy-metal/cyanide-complex waste carboys—never pour down sanitary drains.
4. **Hydrofluoric Acid Prohibition:** Do **not** use HF to etch borosilicate capillaries. Use mechanical micro-beveling or scalpel trimming under a stereo microscope.
5. **Glass Capillary & Carbon-Fiber Sharps:** Dispose of pulled borosilicate pipettes and trimmed 7 um carbon fibers in rigid, puncture-resistant sharps containers.
6. **Electrical Isolation:** Power `NeuroStat-USB v1.0` exclusively through a USB 5 V port with an inline galvanic isolator (`ADuM3160`, 2.5 kVrms) or a battery-powered laptop disconnected from AC mains to prevent ground loops and 50/60 Hz mains pickup. Never connect any electrode lead to human or animal subjects.

### 0.2 Master Reagents & Consumables List
| Reagent / Consumable | Grade / Specification | Preparation / Storage | Primary Phase |
| :--- | :--- | :--- | :--- |
| 1x Phosphate-Buffered Saline (PBS) | pH 7.40 +/- 0.02 (137 mM NaCl, 2.7 mM KCl, 10 mM PO4) | Filter 0.22 um, degas with N2/Ar 15 min before FIA | Weeks 4–12 |
| Potassium Ferricyanide (`K3[Fe(CN)6]`) | ACS >= 99.0% | 1.0 mM stock in 1x PBS, store amber bottle at 4 degC | Weeks 4–6 |
| Dopamine Hydrochloride (DA HCl) | >= 98% (Sigma H8502 or equiv.) | 10 mM stock in N2-purged `0.1 M HClO4` at -20 degC; dilute fresh in PBS | Weeks 4–12 |
| Serotonin Hydrochloride (5-HT HCl) | >= 98% | 10 mM stock in N2-purged `0.1 M HClO4` at -20 degC | Weeks 10–12 |
| L-Ascorbic Acid (AA) | ACS >= 99.0% | Prepare 10 mM fresh daily in PBS (oxidizes rapidly in air) | Weeks 10–12 |
| EDOT (3,4-ethylenedioxythiophene) | 97% | 100 uM monomer in `1 mg/mL` Nafion/acetonitrile-water (1:1) | Weeks 7–9 |
| Nafion Perfluorinated Resin | 5 wt% in lower aliphatic alcohols | Dilute to `1 mg/mL` for PEDOT:Nafion co-deposition | Weeks 7–9 |
| Bovine Serum Albumin (BSA) | >= 98%, lyophilized | `40 mg/mL` (4% w/v) in 1x PBS for 2-hour biofouling stress test | Weeks 10–12 |
| Screen-Printed Carbon Electrodes (SPCE) | Metrohm DropSens DRP-110 or Pine RRPE1001C | Rinse in DI water, dry under N2 | Weeks 4–6 |
| Polyacrylonitrile (PAN) Carbon Fiber | T-650 / AS4, 7 um diameter | Aspirate single filament into borosilicate capillary | Weeks 7–9 |
| Borosilicate Glass Capillaries | 1.2 mm OD / 0.68 mm ID, 100 mm length | Pull on Sutter P-97 / Narishige PE-22 | Weeks 7–9 |
| Silver Wire (Ag) | 0.5 mm dia, 99.99% purity | Bleach-chloridize in 5% NaOCl (30 min) or 0.1 M HCl anodize | Weeks 4–6 |
| Epoxy Sealant | Epo-Tek 301 or Loctite EA 9462 (low viscosity) | Cure 24 h at 25 degC or 2 h at 65 degC | Weeks 7–9 |
| Conductive Backfill | 1 M KCl + 100 mM KNO3 or Ag conductive paint | Electrical contact between carbon fiber and NiCr/Cu wire | Weeks 7–9 |

### 0.3 Benchtop Equipment Checklist
- **Hardware Under Test:** Assembled `NeuroStat-USB v1.0` 4-layer ENIG PCB (`U1..U12`) in Hammond `1455C801` anodized aluminum enclosure, `< 15 cm` PTFE low-capacitance RG-178 coax/triax WE cable.
- **Electronics Test Bench:** 6.5-digit DMM (Keysight 34461A or Keithley DMM6500), 100 MHz oscilloscope, USB current/voltage inline meter, `ADuM3160` USB isolator, ultrasonic bath with >= 99.5% IPA.
- **Faraday Cage:** Grounded aluminum/copper mesh enclosure (minimum 40 x 40 x 40 cm) bonded via single star braid to `AGND` banana jack.
- **Fluidics & Microfabrication:** Syringe pump (1.0–2.0 mL/min continuous PBS), 6-port manual or pneumatic FIA loop injector (500 uL loop), vertical/horizontal micropipette puller (Narishige PE-22 or Sutter P-97), stereo microscope (40x–100x with calibrated reticle), rotary micro-beveler (optional for 45 deg disc tips).
- **Host PC:** Chrome or Edge browser running `index.html#module-8` (WebSerial Studio) + Node.js v18+ for offline verification scripts (`hardware/validate_bom_cpl.js`, `prototype/run_regression.js`).

---

## 1. Weeks 1–3: PCB Bring-Up, Guard-Ring Leakage & RC Dummy Cell

**Objective:** Qualify all power rails, ratiometric references, femtoampere guard-ring isolation, 4-range TIA stability, and DAC-B Analog Background Subtraction (ABS) with zero wet chemicals.

### 1.1 Step-by-Step Procedure
1. **Pre-Power Inspection & Cleaning (Week 1):**
   - Inspect `U2` (`LMP7721MA/NOPB`), `U5` (`DAC8563SDSCR`), `U6` (`ADS8860IDGSR`), `U7` (`TMUX1104DGSR`), and `R_F0..R_F3` / `C_F0..C_F3` under 20x magnification for solder bridges or tombstone passives.
   - Verify `J_WE` guard ring (`V_VGND_GUARD`, `LMP7721` Pins 2 & 7) has exposed ENIG gold finish with solder-mask pullback intact.
   - Ultrasonically clean PCB in anhydrous 99.9% IPA for 10 min, rinse with fresh IPA, and bake at 60 degC for 30 min to eliminate ionic flux residues.
2. **Power Rail & Reference Qualification (Week 1):**
   - Power PCB via inline USB current meter (no electrodes attached). Confirm quiescent draw is `48–65 mA` (Wi-Fi/BLE disabled in firmware).
   - Measure test points with DMM referenced to star `AGND`:
     - `TP_DVDD` (`U11` `TLV75533`): `3.300 +/- 0.030 V`
     - `TP_BOOST` (`U10` `TLV61220`): `5.500 +/- 0.150 V`
     - `TP_AVDD` (`U9` `LP5907-5.0`): `5.000 +/- 0.025 V`
     - `TP_VREF` (`U8` `REF5040AIDR`): `4.096 +/- 0.003 V`
     - `TP_VGND` (`RN1` + `U4A`): `2.048 +/- 0.002 V`
   - Verify `ADS8860` Pin 5 (`AVDD`) is `+3.3 V` (never `5.0 V`).
3. **Open-Circuit Guard-Ring Leakage Test (Week 2):**
   - Cap `J_WE` with a shielded open-circuit SMA dust cap tied to `V_VGND` inside the grounded Faraday cage.
   - Select `GAIN 3 (10.0 MOhm || 2.2 pF)`, `ABS OFF`, hold `E_cell = 0.000 V` (DAC code `32768`), record 60 s DC baseline.
   - Compute input leakage current: `I_leak = (V_TIA - V_VGND) / 10.0e6`.
4. **Canonical 4-Range RC Dummy Cell & ABS Verification (Weeks 2–3):**
   - Engage on-board switchable RC dummy cell (`R_RU = 200 Ohm` in series with `C_DUMMY = 1.0 nF C0G +-1%` || `R_DUMMY = 10.0 MOhm`).
   - Run FSCV triangular sweep (`-0.400 V -> +1.300 V -> -0.400 V`, `400 V/s`, `10 Hz`, 850 points/sweep, exact DAC codes `39168 -> 11968`, `64 LSB / 10 us`) across all 4 ranges:
     - `GAIN 0` (`100 kOhm || 100 pF`, `f_-3dB = 15.92 kHz`)
     - `GAIN 1` (`1.00 MOhm || 10 pF`, `f_-3dB = 15.92 kHz`)
     - `GAIN 2` (`4.02 MOhm || 3.3 pF`, `f_-3dB = 12.00 kHz`)
     - `GAIN 3 + ABS` (`10.0 MOhm || 2.2 pF`, `f_-3dB = 7.23 kHz`, `R_ABS = 2.00 MOhm`)
   - Capture background in Module 8 and measure post-subtraction noise floor (`5 kHz` analog and `1.5 kHz` zero-phase digital LPF).

### 1.2 Quantitative Pass/Fail Gate 1 (End of Week 3)
| Metric | Pass Criterion | Failure Action |
| :--- | :--- | :--- |
| Quiescent USB Current | `48.0–65.0 mA` | Check `U10` boost inductor `L1` and `ESP32-S3` RF shutdown |
| Rail Accuracy (`AVDD / VREF / VGND`) | `5.000 +/- 0.025 V`, `4.096 +/- 0.003 V`, `2.048 +/- 0.002 V` | Inspect `U8`, `U9`, `RN1` solder joints |
| Open-Circuit `GAIN 3` Guard-Ring Leakage | `|I_leak| < 10 pA` (target `< 2 pA`) | Re-wash PCB in ultrasonic IPA + 60 degC bake |
| Dummy Cell `I_BG` @ `400 V/s` (`GAIN 2`) | `400 +/- 12 nA` rectangular plateau + `-40 to +130 nA` resistive tilt | Verify `C_DUMMY` (1.0 nF) and `R_F2` (4.02 MOhm) |
| TIA Oscillation / Ringing | Zero sustained ringing on all 4 ranges (`PM > 75 deg`) | Verify `C_F0..3` (`100 / 10 / 3.3 / 2.2 pF` C0G) |
| Noise Floor (`GAIN 2`, 5 kHz analog) | `<= 45 pA_rms` (model: `38.6 pA_rms`) | Check Faraday ground bond & USB isolator |
| Noise Floor (`GAIN 3 + ABS`, 1.5 kHz LPF) | `<= 15 pA_rms` (model: `11.2 pA_rms`), 0 ADC clips | Verify `DAC8563` Ch-B `R_ABS = 2.00 MOhm` timing |

---

## 2. Weeks 4–6: Flow-Injection PBS Cell, Ag/AgCl Prep & Ferricyanide/DA Calibration

**Objective:** Establish reproducible hydrodynamic flow-injection analysis (FIA), verify Nernstian reversibility with potassium ferricyanide on SPCEs, and perform first dopamine HCl calibration curves.

### 2.1 Step-by-Step Procedure
1. **Ag/AgCl Pseudo-Reference Fabrication & Potential Check (Week 4):**
   - Polish 0.5 mm Ag wire with 1200-grit SiC paper, rinse in DI water and ethanol, immerse in 5% NaOCl (household bleach) for 30 min until uniform matte-gray AgCl layer forms.
   - Rinse thoroughly in DI water and condition in `1x PBS` for 2 h.
   - Measure open-circuit potential (OCP) against a commercial saturated `Ag/AgCl (3 M KCl)` master reference in `1x PBS`.
2. **Flow-Injection Analysis (FIA) Cell Assembly (Week 4):**
   - Connect syringe pump (`1.5 mL/min` degassed `1x PBS`, pH 7.40) -> 6-port injection valve (`500 uL` sample loop) -> PEEK tubing (`0.5 mm ID`) -> acrylic/glass flow cell inside Faraday cage.
   - Position electrode tip `2–3 mm` downstream of inlet jet to minimize diffusion broadening while preventing mechanical vibration.
3. **SPCE Ferricyanide Benchmark (`GAIN 0`, Week 5):**
   - Insert DropSens `DRP-110` SPCE into `J_CELL`.
   - Run slow-scan CV (`-0.20 V -> +0.60 V -> -0.20 V` at `50, 100, 200 mV/s`) in `1.0 mM K3[Fe(CN)6]` + `1x PBS` on `GAIN 0 (100 kOhm || 100 pF)`.
   - Verify Randles-Sevcik linearity (`I_p` vs. `sqrt(v)`) and peak separation `Delta E_p = E_pa - E_pc`.
4. **Dopamine Calibration Curve in FIA (`GAIN 0` SPCE & Pilot Microelectrode, Week 6):**
   - Prepare fresh DA standards in N2-purged `1x PBS`: `100 nM`, `250 nM`, `500 nM`, `1.0 uM`, `2.0 uM`.
   - Inject triplicate 5 s boluses (`1.5 mL/min`) at `400 V/s`, `10 Hz` (`-0.40 V -> +1.30 V -> -0.40 V`).
   - Record background-subtracted anodic oxidation peak (`+0.60 V +/- 0.05 V`) and cathodic reduction peak (`-0.20 V +/- 0.05 V`).

### 2.2 Quantitative Pass/Fail Gate 2 (End of Week 6)
| Metric | Pass Criterion | Failure Action |
| :--- | :--- | :--- |
| `Ag/AgCl` OCP Drift in `1x PBS` | `< +/- 5 mV` over 4 h vs. master reference | Re-chloridize Ag wire; check PBS Cl- concentration |
| Ferricyanide `Delta E_p` @ `100 mV/s` | `65–110 mV` (`E_1/2 = +0.22 +/- 0.03 V vs. Ag/AgCl`) | Pretreat SPCE in PBS (+1.2 V for 30 s) or replace strip |
| Randles-Sevcik Linearity (`I_p` vs. `v^0.5`) | `R^2 >= 0.990` | Check `J_CELL` contact resistance |
| FIA Bolus Repeatability (500 nM DA, n=3) | `%RSD <= 6.0%` | Purge air bubbles from 6-port loop; stabilize flow rate |
| DA Linear Calibration (`100 nM – 2 uM`) | `R^2 >= 0.990`; visible `+0.60 V` ox / `-0.20 V` red peaks | Verify fresh `HClO4` stock (discard yellowed/oxidized DA) |

---

## 3. Weeks 7–9: 7 um CFME Pulling/Beveling & PEDOT:Nafion Electrodeposition

**Objective:** Fabricate low-noise 7 um carbon-fiber microelectrodes (CFMEs) with `C_dl ~ 1.0 nF`, qualify bare sensitivity on `GAIN 2` and `GAIN 3 + ABS`, and deposit anti-fouling PEDOT:Nafion nanocomposite films.

### 3.1 Step-by-Step Procedure
1. **7 um CFME Fabrication (Week 7):**
   - Aspirate a single `7 um` PAN carbon fiber (T-650) into a borosilicate glass capillary (`1.2 mm OD / 0.68 mm ID`) using vacuum suction.
   - Pull capillary on Narishige PE-22 / Sutter P-97 to form a tight glass-carbon taper seal.
   - Under 60x stereo microscope, wick low-viscosity epoxy (`Epo-Tek 301`) into the tip junction for 15 s, wipe excess, and cure (`65 degC` for 2 h).
   - Trim protruding cylindrical carbon fiber to `100 +/- 10 um` exposed length using a fresh scalpel blade against a calibrated reticle (optional: bevel 45 deg disc tips on diamond lapping wheel for planar comparison).
   - Backfill capillary with `1 M KCl` (or conductive Ag epoxy) and insert a `0.25 mm` NiCr/Cu lead wire; seal rear end with heat-shrink tubing.
2. **Electrochemical Conditioning & Bare CFME Qualification (Week 8):**
   - Mount CFME in FIA cell on `GAIN 2 (4.02 MOhm || 3.3 pF)`.
   - Condition at `400 V/s`, `60 Hz` (`-0.40 V -> +1.30 V`) for 15 min, then `10 Hz` for 10 min until `I_BG` stabilizes (`< 1%` drift per minute).
   - Verify `I_BG` amplitude at `400 V/s` (target `300–450 nA`, corresponding to `C_dl ~ 0.75–1.13 nF`).
   - Run DA calibration (`50 nM – 2.0 uM`) on `GAIN 2` and `GAIN 3 + ABS`; compute sensitivity (`nA/uM`) and 3-sigma Limit of Detection (`LoD = 3 * sigma_blank / S`).
3. **PEDOT:Nafion Nanocomposite Electrodeposition (Week 9):**
   - Prepare deposition bath: `100 uM EDOT` + `1 mg/mL Nafion` in 1:1 acetonitrile/DI water, sonicate 15 min.
   - Using `NeuroStat-USB v1.0` in slow-scan CV mode (`GAIN 0` or `GAIN 1`), sweep `+1.50 V -> -0.80 V` at `100 mV/s` for 15 cycles (or galvanostatic `+1.0 V` vs. Ag/AgCl for 10 s, total charge `~20–40 uC/cm^2`).
   - Rinse coated CFME gently in DI water, dry 10 min in air, and re-condition in `1x PBS` at `400 V/s`, `10 Hz` for 10 min.
   - Re-measure DA calibration (`25 nM – 1.0 uM`) on `GAIN 3 + ABS` to quantify sensitivity enhancement and anionic rejection.

### 3.2 Quantitative Pass/Fail Gate 3 (End of Week 9)
| Metric | Bare 7 um CFME Gate | PEDOT:Nafion CFME Gate |
| :--- | :--- | :--- |
| Exposed Tip Length & Seal Integrity | `100 +/- 10 um`; no capillary air/fluid leak under 60x | Uniform translucent dark-blue film; no delamination |
| Stabilized `I_BG` @ `400 V/s` | `280–480 nA` (`C_dl = 0.7–1.2 nF`) | `<= 2.2x` bare `I_BG` (stays linear on `GAIN 3 + ABS`) |
| Dopamine Sensitivity (`400 V/s`, `10 Hz`) | `>= 10.0 nA/uM` (target `13.0 nA/uM`) | `>= 25.0 nA/uM` (`>= 2.0x` bare gain) |
| Limit of Detection (`3*sigma`, `1.5 kHz LPF`) | `<= 15 nM` DA | `<= 5.0 nM` DA |
| Sweep-to-Sweep Baseline Drift (10 min) | `< 1.0 nA/min` | `< 1.0 nA/min` |

---

## 4. Weeks 10–12: AA/5-HT/pH Interferent Challenge, Biofouling Benchmark & PCR Q-Stat Validation

**Objective:** Validate real-world selectivity against physiological interferents, quantify biofouling resistance in 4% BSA, and verify 4-analyte Principal Component Regression (PCR) + Keithley Residual Q-Statistic drift alarms against the digital twin (`prototype/firmware_sim.js`).

### 4.1 Step-by-Step Procedure
1. **Pure-Analyte Calibration Training Set (Week 10):**
   - Collect 850-point background-subtracted CVs (`GAIN 3 + ABS`, `400 V/s`, `10 Hz`) for 4 pure standards in `1x PBS`:
     - Dopamine (`DA`): `100, 250, 500, 1000 nM`
     - Serotonin (`5-HT`): `50, 120, 250, 500 nM`
     - L-Ascorbic Acid (`AA`): `100, 200, 400 uM`
     - pH shift (`Delta pH`): `-0.20, -0.10, +0.10, +0.20` pH units (titrated with `0.1 M HCl/NaOH`)
   - Export training CSV sweeps from Module 8 (`index.html#module-8`) and compute the 4-component PCR calibration matrix `K` and 95% Jackson-Mudholkar / Keithley residual threshold `Q_alpha` (`dof = 846`).
2. **Multi-Analyte Mixture & Selectivity Challenge (Week 10–11):**
   - Inject blinded physiological mixture: `250 nM DA + 120 nM 5-HT + 200 uM AA + Delta pH +0.08`.
   - Compare single-potential naive peak quantification (`+0.60 V`) against 850-point 4-analyte PCR deconvolution.
   - Measure DA-to-AA selectivity ratio (`S_DA / S_AA`) on bare CFME vs. PEDOT:Nafion CFME.
3. **Biofouling Stress Test in 4% BSA (Week 11):**
   - Measure baseline `500 nM DA` FIA response (`I_pre`) for both bare CFME (`n >= 3`) and PEDOT:Nafion CFME (`n >= 3`).
   - Immerse electrodes in `40 mg/mL` (4% w/v) BSA in `1x PBS` at `37 degC` for `120 min` (simulating acute protein adsorption).
   - Return to `1x PBS` FIA cell without re-polishing and measure post-fouling `500 nM DA` response (`I_post`). Compute retention `% = 100 * (I_post / I_pre)`.
4. **Ag/AgCl Reference Drift & Keithley Q-Statistic Alarm Verification (Week 12):**
   - Induce a controlled `+40 mV` reference offset (by shifting software holding offset or inserting a `+40 mV` series battery/DAC bias on `RE`) during `250 nM DA` mixture injection.
   - Verify that residual `Q` exceeds `Q_alpha`, automatically triggering `CALIBRATION INVALID` in Module 8 / `firmware_sim.js` rather than outputting silently corrupted `[DA]` estimates.
5. **Final Regression & Archival (Week 12):**
   - Run `node hardware/validate_bom_cpl.js` and `node prototype/run_regression.js` to confirm 100% digital-twin and BOM/CPL invariance alongside archived experimental CSV datasets.

### 4.2 Quantitative Pass/Fail Gate 4 (Final Sign-Off, End of Week 12)
| Metric | Pass Criterion | Notes |
| :--- | :--- | :--- |
| Clean Mixture PCR `[DA]` Error (`250 nM` truth) | `|Error| <= 8.0%` (digital twin `< 3.0%`) | Naive `+0.60 V` peak error typically `> +50%` |
| Clean Mixture Keithley Residual `Q` | `Q <= Q_alpha` (`CALIBRATION VALID`) | `dof = 846`, 95% confidence |
| `+40 mV` Ag/AgCl Drift Detection | `Q > 2.0 * Q_alpha` (`CALIBRATION INVALID`) | 100% alarm trigger rate across `n >= 5` sweeps |
| PEDOT:Nafion DA/AA Selectivity Ratio | `>= 500:1` (molar basis) | Bare CFME baseline typically `100–250:1` |
| 2-Hour 4% BSA Biofouling Sensitivity Retention | Bare CFME `40–65%`; PEDOT:Nafion `>= 80%` | Paired `n >= 3` electrodes per group |
| End-to-End Automated Software Regression | `validate_bom_cpl.js` & `run_regression.js` exit `0` | Archive `sim_results.json` + lab CSVs |

---

## 5. Troubleshooting & Deviation Protocol

- **50/60 Hz Diagonal Stripes on Color Plot:** Confirm laptop is on battery or `ADuM3160` USB isolator is inline; verify single-point star ground from Faraday cage to `AGND` jack (no double ground loops).
- **Sudden `I_BG` Drop (> 30%) During FIA:** Inspect CFME tip under stereo microscope for fiber fracture or air bubble trapped on carbon surface; flush flow cell with degassed PBS at `3 mL/min` for 10 s.
- **TIA Rail Clipping on `GAIN 3`:** Confirm `JP_ABS` jumper is installed and `ABS_ON` is enabled in Module 8 so `DAC8563` Ch-B injects `~395 nA` via `R_ABS (2.00 MOhm)`.
- **Persistent `Q > Q_alpha` on Clean Standard:** Check `Ag/AgCl` wire coating for silver exposure (re-chloridize if shiny patches appear) and re-acquire 4-analyte training templates.
