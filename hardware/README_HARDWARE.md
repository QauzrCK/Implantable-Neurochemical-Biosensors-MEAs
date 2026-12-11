# NeuroStat-USB v1.0 — Open-Source Benchtop USB FSCV Potentiostat

> **Target Cost:** ~$68–$115 USD assembled (2–5 pcs via JLCPCB 4-Layer + LCSC SMT)  
> **Primary Mode:** Fast-Scan Cyclic Voltammetry (`-0.4 V → +1.3 V → -0.4 V vs. Ag/AgCl`, `100–400 V/s`, `10 Hz` repetition) + DC Amperometry / Slow-Scan CV  
> **Companion Host UI:** Live WebSerial Studio built directly into [`../index.html`](../index.html#module-8) (Module 8, Chrome/Edge WebSerial API, zero drivers required)

---

## 1. Requirements, Constraints & Design Philosophy

| Parameter | Target Specification | Engineering Rationale |
| :--- | :--- | :--- |
| **Potential Window ($E_{\text{cell}}$)** | `-1.60 V` to `+2.00 V` (FSCV std: `-0.40 V → +1.30 V`) | Covers dopamine (`+0.60 V` ox / `-0.20 V` red), serotonin, ferricyanide, ascorbate, and `+1.3 V` CFME surface renewal |
| **Scan Rate ($v$)** | `100`, `200`, `400` V/s (`10 Hz` rep rate; `8.50 ms` active sweep @ `400 V/s`) | Exact ratiometric integer DAC stepping (`64 LSB / 10 µs = 400.000 V/s`) eliminates unequal-step $C_{\text{dl}} \cdot dV/dt$ glitches |
| **TIA Transimpedance ($R_F$)** | 4-Range: `100 kΩ` · `1.0 MΩ` · `4.02 MΩ` · `10.0 MΩ` | Spans `±20.48 µA` (macro SPCE beaker tests) down to `±204.8 nA` (`6.25 pA/LSB` for `7 µm` CFMEs) |
| **Analog Background Sub (ABS)** | `DAC8563` Ch-B into `2.00 MΩ` (`±1,024 nA` span, `31.25 pA/LSB`) | Optional hardware analog background subtraction (inspired by *Hall et al., TBioCAS 2022*) prevents `10 MΩ` TIA saturation under `400 nA` $I_{\text{BG}}$ |
| **Input Bias Current ($I_B$)** | `3 fA` typ (`LMP7721` at `25 °C`) with dual `V_VGND` guard pins | Eliminates DC offset across `10 MΩ` (`3 fA × 10 MΩ = 30 nV`) and prevents reference electrode polarization |
| **ADC Digitizer** | `ADS8860` (`16-bit`, up to `1 MSPS` true SAR, `400 kSPS` 4× oversampled to `100 kSPS`) | Captures `850` clean 16/17-bit points across every `8.50 ms` triangular sweep |
| **Safety & Isolation** | Benchtop **In-Vitro / Dummy-Cell / Beaker ONLY** (`USB 5V` powered; optional `ADuM3160` USB isolator) | Strictly non-clinical / non-human research hardware; use `ISO1540`/`ADuM3160` USB isolation to break PC ground loops in Faraday cages |

---

## 2. Architecture Trade-Off Matrix

Before locking the schematic, three candidate architectures were evaluated for JLCPCB/LCSC buildability:

| Architecture Option | Est. BOM (1 board) | Input Noise (`5 kHz`, `1 nF`) | Step Glitch Immunity | Build Effort | Verdict |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **A. MCU Internal 12-bit DAC/ADC** (`STM32G4` bare) | ~$22 | ~3,500 pA<sub>rms</sub> | Poor (`805 µV` DAC step → `80 nA` spikes on `1 nF`) | Easy | ❌ Insufficient dynamic range for `<10 nA` DA atop `400 nA` $I_{\text{BG}}$ |
| **B. Precision Ratiometric 16-bit SPI + 4-Range TIA + ABS (`ESP32-S3` + `DAC8563` + `LMP7721` + `ADS8860`)** | **~$68** | **~38.6 pA<sub>rms</sub>** (`5 kHz` analog) / **~11.2 pA<sub>rms</sub>** (`1.5 kHz` digital LPF) | **Excellent** (`62.5 µV` ratiometric integer steps + `25 kHz` Bessel reconstruction) | **Moderate (JLCPCB 4-Layer SMT)** | ✅ **RECOMMENDED SWEET SPOT** |
| **C. Bipolar `±12 V` Discrete Integrator / Lock-In Benchtop** | ~$195 | ~15 pA<sub>rms</sub> | Excellent | High (split switching rails, large enclosure) | ⚠️ Overkill cost/size for single-channel USB FSCV |

---

## 3. First-Principles Signal-Chain Mathematics

### 3.1 Ratiometric Reference & Zero-Jitter Ramp Arithmetic
A single ultra-precision **`4.096 V` (`0.05%`, `3 ppm/°C`) `REF5040AIDR`** reference drives **both** the `DAC8563` (`Gain = 1`) and the `ADS8860` SAR ADC, while a matched `0.05%` divider (`10 kΩ / 10 kΩ`, `LT5400-1` or `SUSUMU RM2012`) buffered by `OPA2320` establishes the Working Electrode virtual ground:

$$V_{\text{REF}} = 4.096000\text{ V}, \qquad V_{\text{VGND}} = \frac{V_{\text{REF}}}{2} = 2.048000\text{ V} \quad (\text{exact code } 32768)$$

$$1\text{ LSB} = \frac{4.096\text{ V}}{65536} = 62.500\text{ µV}$$

Because electrochemical cell potential is defined as **Working vs. Reference** ($E_{\text{cell}} = V_{\text{WE}} - V_{\text{RE}}$) and the TIA holds $V_{\text{WE}} = V_{\text{VGND}} = 2.048\text{ V}$, the Control Amplifier drives the Reference Electrode to:

$$V_{\text{RE}}(t) = V_{\text{VGND}} - E_{\text{cell}}(t)$$

- **Holding Potential ($E_{\text{cell}} = -0.400\text{ V}$):** $V_{\text{CMD}} = 2.048 - (-0.400) = \mathbf{2.4480\text{ V}}$ $\rightarrow$ **Exact DAC code `39168`**
- **Switching Peak ($E_{\text{cell}} = +1.300\text{ V}$):** $V_{\text{CMD}} = 2.048 - (+1.300) = \mathbf{0.7480\text{ V}}$ $\rightarrow$ **Exact DAC code `11968`**
- **Total Sweep Span ($\Delta E = 1.700\text{ V}$):** $39168 - 11968 = \mathbf{27,200\text{ codes}}$

With a deterministic `100 kHz` (`Δt = 10.0 µs`) hardware timer ISR:
- At **`400 V/s`** (`8.50 ms` sweep = `425` anodic steps + `425` cathodic steps = `850` samples):
  $$\Delta\text{Code} = \frac{27,200}{425} = \mathbf{64\text{ LSB/tick}} \implies \frac{64 \times 62.5\text{ µV}}{10.0\text{ µs}} = \mathbf{400.000\text{ V/s}}$$
- At **`200 V/s`** (`17.0 ms` sweep): $\Delta\text{Code} = \mathbf{32\text{ LSB/tick}}$ (exact integer)
- At **`100 V/s`** (`34.0 ms` sweep): $\Delta\text{Code} = \mathbf{16\text{ LSB/tick}}$ (exact integer)

Every step is **bit-exact**, completely eliminating fractional code-dither spikes in $I_{\text{BG}} = C_{\text{dl}} \frac{dV}{dt}$!

---

### 3.2 TIA Polarity, Gain Table & Phase-Margin Compensation
During the anodic sweep ($dE_{\text{cell}}/dt > 0$, dopamine oxidizing $\text{DA} \to \text{DAQ} + 2e^- + 2\text{H}^+$), electrons enter `WE`, meaning conventional current $I_{\text{cell}} > 0$ flows **out of `WE` into the solution**. By KCL at `LMP7721` `IN-` (`Pin 8`):

$$V_{\text{TIA}} = V_{\text{VGND}} + \left(I_{\text{cell}} - I_{\text{ABS}}\right) R_F$$

Each feedback resistor $R_F$ is paired with a `C0G/NP0` feedback capacitor $C_F$ (switched via `TMUX1104`, $R_{\text{on}} = 2.0\text{ }\Omega$, $C_{\text{off}} = 5.5\text{ pF}$, $C_{\text{on}} = 12\text{ pF}$) chosen for both **`7.2–15.9 kHz` closed-loop signal bandwidth** (preserving the `8.5 ms` CV shape without peak attenuation) and **$>75^\circ$ phase margin** with `C_dl = 1.0 nF` + `29 pF` cable/switch/op-amp input parasitics (`GBP = 17 MHz` for `LMP7721`):

$$C_{F,\text{crit}} = \sqrt{\frac{C_{\text{in}} + C_{\text{cable}} + C_{\text{sw}} + C_{\text{dl}}}{2\pi \cdot R_F \cdot f_{\text{GBP}}}}$$

| Gain Index | $R_F$ (`0.1%`) | $C_F$ (`C0G`) | $f_{-3\text{dB}}$ | Phase Margin (`1 nF`) | Linear Span (`±2.048 V`) | ADC LSB (`16-bit`) | Total Noise (`5 kHz` Analog BW) | Total Noise (`1.5 kHz` Digital LPF) | Target Electrode / Experiment |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`GAIN 0`** | `100 kΩ` | `100 pF` | `15.92 kHz` | `89.5°` | `±20.48 µA` | `625.0 pA` | `106.9 pA_rms` | `93.6 pA_rms` | Macro SPCE (`2–4 mm` carbon screen-printed) in Ferricyanide / Ascorbate |
| **`GAIN 1`** | `1.00 MΩ` | `10 pF` | `15.92 kHz` | `84.6°` | `±2,048 nA` | `62.5 pA` | `47.6 pA_rms` | `18.7 pA_rms` (`11.3` 2nd-ord) | Standard `7 µm` CFME (`400–1000 V/s`) or high-area `PEDOT-CNT` |
| **`GAIN 2`** | `4.02 MΩ` | `3.3 pF` | `12.00 kHz` | `78.1°` | `±509.5 nA` | `15.5 pA` | **`38.6 pA_rms`** | **`13.7 pA_rms`** (`5.4` 2nd-ord) | **Sweet-spot `7 µm` CFME @ `400 V/s`** (`400 nA` $I_{\text{BG}}$ uses `78.5%` ADC FS) |
| **`GAIN 3 + ABS`** | `10.0 MΩ` | `2.2 pF` | `7.23 kHz` | `79.2°` | `±204.8 nA` | `6.25 pA` | **`28.7 pA_rms`** | **`11.2 pA_rms`** (`5.7` 2nd-ord) | Low-noise `100–200 V/s` FSCV, SWV, or **`400 V/s` with `DAC-B` Analog Background Sub (`ABS`)** |

> **Canonical Total Input-Referred Current Noise Budget (`C_dl = 1.0 nF` CFME + `29 pF` cable/switch/op-amp parasitics):**  
> Integrating the full physical PSD across the cascaded TIA closed-loop pole ($f_{-3\text{dB}}$) and analog/digital low-pass filter—including $R_F$ thermal noise ($4k_BT/R_F$, plus $R_{\text{ABS}} = 2.00\text{ M}\Omega$ thermal noise when ABS is active), `LMP7721` current noise ($i_n = 10\text{ fA}/\sqrt{\text{Hz}}$), **both** `LMP7721` ($e_n = 7\text{ nV}/\sqrt{\text{Hz}}$, $f_c = 30\text{ Hz}$) and `OPA2320` Control Amp + `2 kΩ` reconstruction-filter voltage noise ($e_{n,\text{eff}} \approx 11.4\text{ nV}/\sqrt{\text{Hz}}$) coupled across $C_{\text{dl}}$ as $S_{i,v}(f) = S_v(f)\cdot(2\pi f C_{\text{tot}})^2$, and `4×` oversampled `ADS8860` 16-bit quantization noise:
> $$i_{n,\text{total}} = \sqrt{\int_{1\text{ Hz}}^{500\text{ kHz}} \left[\frac{4k_BT}{R_{F,\text{eq}}} + i_n^2 + S_{v,\text{eff}}(f)\!\left(\frac{1}{R_F^2} + (2\pi f C_{\text{tot}})^2\right)\right] |H_{\text{TIA}}(f)|^2 |H_{\text{LPF}}(f)|^2 \, df + \sigma_{q,\text{OSR4}}^2}$$
> - **Analog `5 kHz` BW (1st-order):** **`~38.6 pA_rms`** on `GAIN 2 (4.02 MΩ || 3.3 pF)` (`28.7 pA_rms` on `GAIN 3 + ABS`), giving an unfiltered analog **LoD ($3\sigma$) of `~116 pA`** (`~8.9 nM` DA on bare CFME at `13 nA/µM`, or `~2.5 nM` on `PEDOT:Nafion`).
> - **Digital `1.5 kHz` LPF (1st-order post-ADC):** Drops noise to **`~11.2 pA_rms`** on `GAIN 3 + ABS` (`~13.7 pA_rms` on `GAIN 2`, or `~5.4–5.7 pA_rms` with a 2nd-order zero-phase Butterworth LPF)—a **~3.4× SNR boost** (`LoD ~34 pA` / `~2.6 nM` bare CFME) because the $f^2$-peaked $e_n \cdot 2\pi f C_{\text{dl}}$ term falls as $B^{3/2}$, while preserving `>99%` of the `8.5 ms` dopamine oxidation peak shape!

---

### 3.3 Power Architecture (Clean Analog Island from Noisy USB-C)
USB `VBUS` (`4.65–5.25 V`) cannot directly feed a `5.0 V` LDO without dropout. Our two-stage analog rail guarantees `< 6 µVrms` rail noise under any laptop port:

```text
USB-C 5V VBUS ──► Polyfuse (250 mA) + USBLC6-2SC6 ESD + Ferrite Bead (600Ω @ 100MHz)
   │
   ├──► [Digital Domain] TLV75533PDBVR (3.3V LDO) ──► DVDD (+3.3V): ESP32-S3-WROOM-1 + SPI Digital I/O
   │
   └──► [Analog Domain]  TLV61220 (+5.5V Boost) ──► Pi Filter (10µH + 2×22µF)
                           └──► LP5907MFX-5.0/NOPB (1 µVrms Ultra-Low-Noise LDO) ──► AVDD (+5.00V)
                                  └──► REF5040AIDR (+4.096V) ──► LT5400 ÷2 + OPA2320 ──► V_VGND (+2.048V)
```

---

## 4. Staged Prototyping & Verification Roadmap (Zero-Chemical → Wet Lab)

Follow these 4 vertical milestones in strict order—never connect biological/wet electrodes until Stage 1 passes!

### Stage 0 — MCU-Only Virtual Loopback (`$8 DevKit`, 0 Soldering)
1. Flash [`firmware/src/main.cpp`](firmware/src/main.cpp) onto any `ESP32-S3-DevKitC-1` over USB.
2. Open [`../index.html#module-8`](../index.html#module-8) in Chrome or Edge, click **Connect USB Potentiostat**, and send `MODE SIM` (default when no ADC is attached).
3. Verify `10.0 Hz` frame rate, live `850`-point `I_total`, background subtraction (`ΔI`), and false-color plot rendering.

### Stage 1 — Electronics Bench & RC Dummy Cell (`Zero Chemicals`)
1. Power the assembled PCB through a USB current meter: verify quiescent draw is **`~48–65 mA`** (`~18 mA` analog + `~35 mA` MCU with Wi-Fi/BLE disabled).
2. Verify test points with a multimeter wrt `AGND`:
   - `TP_AVDD` = `5.000 ± 0.025 V`
   - `TP_VREF` = `4.096 ± 0.003 V`
   - `TP_VGND` = `2.048 ± 0.002 V`
3. Connect the **On-Board Switchable RC Dummy Cell** (`SW_DUMMY` jumper: `RE` shorted to `CE`, connected to `WE` through `R_u = 200 Ω` in series with `C_dl = 1.0 nF C0G/NP0 ±1%` in parallel with `R_ct = 10 MΩ`):
   - Sweep `-0.4 V → +1.3 V → -0.4 V` at `400 V/s` on `GAIN 2 (4.02 MΩ)`.
   - Verify rectangular square-wave charging current:
     $$I_{\text{BG}} = 1.0\text{ nF} \times (\pm 400\text{ V/s}) = \mathbf{\pm 400\text{ nA}} \quad (\text{plus } E/10\text{ M}\Omega = -40\text{ to }+130\text{ nA resistive tilt})$$
   - Click **Capture Background** in Module 8 → verify flat **`0.00 nA`** subtracted baseline with **`< 50 pA_rms`** noise floor inside a grounded metal biscuit tin / Faraday box!
4. Enable **Analog Background Subtraction (`ABS_ON`)**, switch to `GAIN 3 (10 MΩ)`, and confirm `DAC-B` cancels `380 nA` so the TIA stays centered near `2.048 V` without saturating.

### Stage 2 — Safe Non-Controlled Wet-Lab Beaker Benchmark (`SPCE` in `PBS`)
1. **Electrolyte:** `1× Phosphate-Buffered Saline (PBS, pH 7.4)` (`137 mM NaCl`, `2.7 mM KCl`, `10 mM Phosphate`) in a `20 mL` glass beaker inside a grounded Faraday cage (even an aluminum-foil-lined metal box grounded to `AGND` jack works!).
2. **Electrodes (Inexpensive & Ready-to-Use):**
   - **Option 2A (Easiest):** Commercial Screen-Printed Carbon Electrode (`SPCE`, e.g., Metrohm DropSens `DRP-110` or Pine `RRPE1001C`, ~$3/strip) on **`GAIN 0 (100 kΩ)`** at `100 V/s`.
   - **Option 2B (Micro-scale):** `7 µm` Carbon-Fiber Microelectrode (`CFME` aspirated into borosilicate capillary, pulled & trimmed to `100 µm` exposed tip) + `Ag/AgCl` pellet/wire reference + `Pt`/stainless counter wire on **`GAIN 2 (4.02 MΩ)`** at `400 V/s`.
3. **Safe Redox Analytes (Over-the-Counter / General Lab):**
   - **L-Ascorbic Acid (Vitamin C, `100 µM – 1 mM`):** Produces an irreversible anodic wave starting near `+0.20 V to +0.45 V` (classic *in vivo* interferent test!).
   - **Potassium Ferricyanide $\text{K}_3[\text{Fe(CN)}_6]$ (`1 µM – 100 µM`):** Textbook reversible 1-electron benchmark ($E_{1/2} \approx +0.22\text{ V vs. Ag/AgCl}$).
   - **Dopamine HCl (`100 nM – 2 µM`, freshly prepared in $\text{N}_2$-purged `0.1 M HClO}_4` stock, bolus-injected via syringe into stirred PBS):** Produces the canonical `+0.60 V` oxidation peak and `-0.20 V` dopamine-o-quinone reduction peak on the false-color plot!

### Stage 3 — Enclosure & Shielding Packaging
- Mount PCB inside an extruded **anodized aluminum Hammond enclosure (`1455C801`, `80 × 54 × 23 mm`)** tied to `CHASSIS / AGND` at the front-panel triaxial/BNC bulkhead.
- Keep `WE` coax cable **`< 15 cm`** (low-noise triax or PTFE low-capacitanceRG-178 coax; ordinary PVC coax exhibits piezoelectric triboelectric microphonics when bumped!).

---

## 5. Failure-Mode & Effects Analysis (FMEA)

| # | Failure Mode | Early Warning Symptom | Root Cause | Built-In Hardware/Firmware Mitigation |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **TIA Ringing / `100–500 kHz` Oscillation** | Huge rail-to-rail fuzzy band or clipped ADC codes when electrode touches solution | High $C_{\text{dl}}$ + cable + `TMUX1104` switch capacitance ($>50\text{ pF}$) eroding op-amp loop phase margin | Matched `C0G` $C_F$ across every $R_F$ (`2.2–100 pF`), `47 Ω + 47 pF` compensation on Control Amp, and `< 15 cm` `WE` lead |
| **2** | **`50 / 60 Hz` Mains Hum (`±10 nA` Ripples)** | Diagonal stripes across the FSCV Color Plot at `50 Hz` (`10 Hz` alias = DC/slow beat!) | Unshielded beaker acting as capacitive antenna to room lighting / laptop charger | Place beaker inside grounded Faraday tin tied to `AGND` banana jack; run laptop on battery or add `ADuM3160` USB isolator |
| **3** | **Surface Leakage Drift on `10 MΩ` Range** | Slow baseline offset (`> 5 nA`) changing with humidity or fingerprints | Flux residue across `LMP7721` `Pin 8` (`WE`) | Driven **`V_VGND` copper guard ring** on Top & Bottom layers with **exposed solder-mask keepout** + ultrasonic IPA cleaning after assembly |
| **4** | **CFME Over-Oxidation / Etching** | Background current $I_{\text{BG}}$ shrinks rapidly over minutes; peak shifts | Holding or sweeping `E_cell > +1.4 V` continuously or open-circuit `RE` | Firmware hard-clamps `E_cell ∈ [-0.6 V, +1.4 V]` in FSCV mode; `10 MΩ` bleed/fault resistor detects disconnected `RE` before `CE` rails |
| **5** | **Wi-Fi / RF Burst Coupling into `WE`** | Periodic `100 ms` sharp glitches even in Dummy Cell | `ESP32-S3` RF PA drawing `350 mA` current spikes | Firmware explicitly disables Wi-Fi & Bluetooth radios (`WiFi.mode(WIFI_OFF); btStop();`) at boot; antenna hangs outside ground plane |
