# KiCad Schematic Netlist, Pinout & 4-Layer Guard-Ring Layout Specification

This engineering specification gives every net name, IC pin assignment, passive value, and physical 4-layer stackup rule needed to enter **NeuroStat-USB v1.0** into **KiCad 8/9** and export Gerbers + CPL/BOM directly to **JLCPCB**.

---

## 1. Complete Signal-Chain Block Diagram

```text
                        ┌──────────────────────┐
                        │   REF5040 (+4.096V)  │
                        └────┬───────────┬─────┘
                             │           ├──────────────────► RN1 (10k/10k 0.05%) ──► U4A Buffer ──► V_VGND (+2.048V)
                             ▼           ▼                                                             │ (Drives Guard Ring
┌──────────────┐   SPI   ┌────────────────────┐  Ch-A   ┌────────────────────┐                         │  & WE Coax Inner Shield)
│  ESP32-S3    ├────────►│  DAC8563 (16-Bit)  ├────────►│ 25 kHz 2-Pole RC   ├──► U3A (+) Control Amp ─┴──► CE (Counter Elec.)
│  (100 kHz    │         │  62.5 uV/LSB       │         │ Reconstruction     │         ▲
│   Timer ISR) │         └─────────┬──────────┘         └────────────────────┘         │ U3A (-)
│              │                   │ Ch-B (Optional ABS)                       ┌───────┴────────────┐
│              │                   ▼                                           │ U3B Electrometer   │◄───── RE (Ag/AgCl Ref)
│              │            JP_ABS ──► R_ABS (2.00 MΩ) ──┐                     │ Buffer (0.2 pA Ib) │
│              │                                         ▼                     └────────────────────┘
│              │                                 (WE Summing Node) ◄═══════════════════ Guarded WE Coax ◄── WE (7 µm CFME / SPCE)
│              │                                         │
│              │                                 ┌───────┴──────────────┐
│              │                                 │  U2: LMP7721 (3 fA)  │  IN+ = V_VGND (+2.048V)
│              │                                 │  Transimpedance Amp  │  Pins 2 & 7 = V_VGND Guard Ring
│              │                                 └───────┬──────────────┘
│              │   GPIO                                  │───────┬──────────┬──────────┬──────────┐
│              ├────A0,A1──────────────────────┐         │  100kΩ│     1.0MΩ│    4.02MΩ│    10.0MΩ│ (Each || C_F0..C_F3)
│              │                               ▼         │   S1  ▼      S2  ▼      S3  ▼      S4  ▼
│              │                        ┌────────────────┴────────────────────────────────────────┐
│              │                        │       U7: TMUX1104 (3 pA Leakage 4:1 Multiplexer)       │
│              │                        └────────────────────────┬────────────────────────────────┘
│              │   SPI (40 MHz)         ┌────────────────────────▼───────┐
│              │◄───────────────────────┤  ADS8860 (16-Bit 1 MSPS SAR)   │◄── U4B Driver + 15 kHz Anti-Alias Filter
└──────┬───────┘                        └────────────────────────────────┘
       │ Native USB-CDC (WebSerial)
       ▼
  Chrome / Edge Dashboard (Module 8 Live CV + False-Color Plot)
```

---

## 2. IC-by-IC Exact Pinout & Netlist Connectivity

### 2.1 `U1` — `ESP32-S3-WROOM-1-N8R2` (MCU & Native USB-C)
| GPIO / Pin | Net Name | Direction | Function |
| :--- | :--- | :---: | :--- |
| `GPIO19` (Pin 13) | `USB_D_N` | BiDir | Native USB-CDC/JTAG `D-` (via `USBLC6-2SC6` to USB-C `A7/B7`) |
| `GPIO20` (Pin 14) | `USB_D_P` | BiDir | Native USB-CDC/JTAG `D+` (via `USBLC6-2SC6` to USB-C `A6/B6`) |
| `GPIO12` (Pin 20) | `SPI_SCLK` | Out | Dedicated `FSPI` `40 MHz` Clock (`22 Ω` series damping resistor near MCU!) |
| `GPIO11` (Pin 19) | `SPI_MOSI` | Out | `DAC8563` `DIN` (`22 Ω` series damping resistor) |
| `GPIO13` (Pin 21) | `SPI_MISO` | In | `ADS8860` `DOUT` |
| `GPIO10` (Pin 18) | `DAC_SYNC_N` | Out | `DAC8563` `/SYNC` (Active-Low Frame Sync, `10 kΩ` pull-up to `DVDD`) |
| `GPIO14` (Pin 22) | `ADC_CONVST` | Out | `ADS8860` `CONVST` (Rising edge triggers `710 ns` SAR conversion) |
| `GPIO4` (Pin 4) | `TIA_SEL_A0` | Out | `TMUX1104` `A0` Gain Select Bit 0 |
| `GPIO5` (Pin 5) | `TIA_SEL_A1` | Out | `TMUX1104` `A1` Gain Select Bit 1 |
| `GPIO6` (Pin 6) | `CELL_ENABLE` | Out | Optional solid-state cell-disconnect switch / status LED |
| `3V3` (Pin 2) | `DVDD_3V3` | Power | `+3.3 V` Digital Rail (`22 µF + 100 nF` decoupling at pin) |
| `EN` (Pin 3) | `MCU_RST_N` | In | `10 kΩ` pull-up to `DVDD_3V3` + `1 µF` to `DGND` |

---

### 2.2 `U2` — `LMP7721MA/NOPB` (`SOIC-8` Femtoampere TIA)
> **CRITICAL PINOUT NOTE:** `LMP7721` in `SOIC-8` does **NOT** follow standard single-op-amp `741` pinout! Verify against TI datasheet SNOSAW6:

| Pin # | Pin Name | Net Name | Layout & Connection Rule |
| :---: | :--- | :--- | :--- |
| **1** | `IN+` | `V_VGND` | Tie directly to `+2.048 V` precision virtual ground + `100 nF C0G` to `AGND` |
| **2** | `NC (Guard)` | `V_VGND_GUARD` | **Connect directly to the `WE` Copper Guard Ring** (`+2.048 V`) |
| **3** | `V-` | `AGND` | Analog Ground plane |
| **4** | `VOUT` | `TIA_AMP_OUT` | Drives the 4 parallel `R_F0..R_F3 || C_F0..C_F3` branches; **also connect to `D` (Drain) of `TMUX1104` (`U7 Pin 8`)!** *(See Kelvin feedback topology below)* |
| **5** | `NC` | Unconnected | Leave floating |
| **6** | `V+` | `AVDD_5V0` | `+5.00 V` Ultra-Low-Noise Analog Rail (`10 µF X5R + 100 nF C0G` within `2 mm`) |
| **7** | `NC (Guard)` | `V_VGND_GUARD` | **Connect directly to the `WE` Copper Guard Ring** (`+2.048 V`) |
| **8** | `IN-` | `WE_SUM_NODE` | **Working Electrode Summing Node** — keep copper pad minimal (`< 2.5 mm²`), surrounded 360° by exposed-gold `V_VGND_GUARD` ring! |

#### Zero-Leakage Output-Switched TIA Topology (Why `U7` Sits on the Low-Impedance Side!)
Never place an analog multiplexer directly in series with `WE_SUM_NODE` (`Pin 8`), where its `12 pF` parasitic capacitance degrades noise gain! Instead:
- Tie one side of all four `R_Fk || C_Fk` networks together at `WE_SUM_NODE` (`LMP7721 Pin 8`)—or, to avoid idle networks loading `IN-`, connect `S1..S4` of `TMUX1104` (`U7`) between each `R_Fk || C_Fk` right-hand terminal and **`LMP7721 Pin 4` (`TIA_AMP_OUT` = `U7 Pin 8 Drain`)**:
  - `WE_SUM_NODE` ──► `R_F0 (100k) || C_F0 (100pF)` ──► `U7 Pin 1 (S1)`
  - `WE_SUM_NODE` ──► `R_F1 (1.00M) || C_F1 (10pF)` ──► `U7 Pin 2 (S2)`
  - `WE_SUM_NODE` ──► `R_F2 (4.02M) || C_F2 (3.3pF)` ──► `U7 Pin 10 (S3)`
  - `WE_SUM_NODE` ──► `R_F3 (10.0M) || C_F3 (2.2pF)` ──► `U7 Pin 9 (S4)`
  - `U7 Pin 8 (D)` ──► **`TIA_AMP_OUT` (`LMP7721 Pin 4`)** AND **`U4B Pin 5` (ADC Anti-Alias Buffer)**!
- **Why this works cleanly:** `TMUX1104` on-resistance is only `4 Ω` (`0.004%` of `100 kΩ`, `0.00004%` of `10 MΩ`), off-leakage is `< 3 pA`, and `LMP7721` closes its feedback loop directly around `TMUX1104` when driving `TIA_AMP_OUT` (`V_ADC_IN` senses the selected `S_k` or `D` node with `< 0.004%` gain error)! For strict zero-`R_ON` error even below `10 kΩ`, swap `TMUX1104` (`1× 4:1`) for `TMUX1109` (`Dual 4:1` in the same `VSSOP-12` family: Channel A switches `LMP7721` drive, Channel B Kelvin-senses the resistor terminal to `U4B`).

---

### 2.3 `U3` — `OPA2320AIDR` (3-Electrode Control Amp & Reference Electrometer)
- **`U3B` (Reference Electrometer Buffer):**
  - `Pin 5 (INB+)`: Connected to **`RE_INPUT`** (via `1 kΩ` ESD protection resistor surrounded by `RE` driven guard, since `U3B` output `Pin 7` equals `V_RE`! Driving a guard ring around `RE` with `U3B Pin 7` reduces `RE` cable effective capacitance to near zero!).
  - `Pin 6 (INB-)`: Shorted to `Pin 7 (OUTB)` = `V_RE_BUF`.
- **`U3A` (Potentiostat Control Amplifier):**
  - `Pin 3 (INA+)`: Driven by **`V_CMD_FILT`** (`DAC8563 VOUTA` passed through 2-pole RC reconstruction filter: `R1 = 3.3 kΩ`, `C1 = 2.2 nF C0G` to `AGND`, `R2 = 3.3 kΩ`, `C2 = 1.0 nF C0G` to `AGND`, $f_c \approx 24\text{ kHz}$).
  - `Pin 2 (INA-)`: Driven by `V_RE_BUF` through `R_FB_RE = 1.0 kΩ`.
  - **Loop Stability Network:** Place `C_COMP = 47 pF C0G` directly from `U3A Pin 1 (OUTA)` to `U3A Pin 2 (INA-)`, and `R_ISO_CE = 47 Ω` between `U3A Pin 1` and the physical **`CE_OUTPUT`** pin. This guarantees unconditional stability across capacitive cells from `100 pF` to `1 µF`!

---

### 2.4 `U5` (`DAC8563SDSCR`) & `U6` (`ADS8860IDGSR`)
- **`DAC8563` (`WSON-10`):**
  - `Pin 1 (/LDAC)`: Tie to `DGND` (synchronous update on 24th SCLK or software LDAC).
  - `Pin 2 (/SYNC)`: `DAC_SYNC_N` (`GPIO10`).
  - `Pin 3 (AVDD)`: `AVDD_5V0` (`+5.00 V`).
  - `Pin 4 (VOUTA)`: `DAC_CH_A` $\to$ `24 kHz` reconstruction filter $\to$ `V_CMD_FILT`.
  - `Pin 5 (/CLR)`: Tie to `DVDD_3V3` (on boot, firmware writes mid-scale `32768` = `0.00 V` cell potential immediately, then ramps smoothly to `-0.40 V` holding potential!).
  - `Pin 7 (VREFIN/VREFOUT)`: Disable internal `2.5 V` ref via SPI init command `0x380000` and drive from **`VREF_4V096` (`U8 REF5040`)**, setting software Gain = `1` (`0x020003`) so `VOUTA` and `VOUTB` span **`0.000 V → 4.096 V`** ratiometrically!
  - `Pin 8 (SCLK)`: `SPI_SCLK`, `Pin 9 (DIN)`: `SPI_MOSI`.
  - `Pin 10 (VOUTB)`: `DAC_CH_B` $\to$ `R_ABS_LPF (3.3 kΩ) + C_ABS_LPF (3.3 nF C0G to V_VGND)` $\to$ `JP_ABS` jumper $\to$ `R_ABS (2.00 MΩ 0.1%)` $\to$ `WE_SUM_NODE` *(matches `DAC_CH_A` reconstruction time constant so `10 MΩ` TIA never clips at the `+1.30 V` turnaround corner)*.
- **`ADS8860` (`VSSOP-10`, 3-Wire SPI Mode Without Busy Indicator):**
  - `Pin 1 (REF)`: `VREF_4V096` (`+4.096 V` with dedicated `10 µF X5R 0805` ceramic right across `Pin 1` and `Pin 2 GND`!).
  - `Pin 3 (AINP)`: Driven by `U4B` unity-gain buffer through `R_AA = 22 Ω` + `C_AA = 2.2 nF C0G` (`Pin 3` to `Pin 4 AINN/AGND`).
  - `Pin 4 (AINN)`: Tie cleanly to local star `AGND` right under `RN1`.
  - `Pin 5 (AVDD)`: `+3.3 V` (dedicated clean LDO or `10 Ω + 10 µF` filtered analog `3.3 V` — `ADS8860` specifies `AVDD = 2.7 V to 3.6 V` even when `REF = 4.096 V`! **Important datasheet rule:** Do NOT connect `5.0 V` to `ADS8860 Pin 5 AVDD`—its max `AVDD` is `3.6 V` while `REF` supports up to `5.0 V`!).
  - `Pin 6 (SDO)`: `SPI_MISO`, `Pin 7 (CONVST)`: `ADC_CONVST`, `Pin 8 (SCLK)`: `SPI_SCLK`, `Pin 9 (DVDD)`: `DVDD_3V3`, `Pin 10 (DIN)`: Tie to `DVDD_3V3` (`3-Wire CS Mode`).

---

## 3. 4-Layer JLCPCB Stackup & Femtoampere Guard-Ring Rules

Select **JLCPCB `JLC04161H-7628` (`1.6 mm`, `ENIG 1U"` Gold Surface Finish)** — never use HASL on high-impedance potentiostats because flux-trapped tin-lead/SN100C rough pads leak tens of picoamps under humidity!

### 3.1 Layer Stackup Assignment
| Layer | Copper Name | Assignment & Routing Rules |
| :---: | :--- | :--- |
| **L1 (Top)** | `F.Cu` | Analog precision components (`U2, U3, U4, U5, U6, U7, U8`), short signal traces, **`V_VGND` Exposed Gold Guard Ring** around `WE_SUM_NODE`, and `ESP32-S3` on far opposite edge (`> 35 mm` separation). |
| **L2 (Inner 1)** | `In1.Cu` | **Unbroken Solid Ground Plane (`GND`)** with a clean `2 mm` moat separating Digital return loops (`ESP32-S3` + USB-C) from Analog quiet island, joined at a **single star bridge directly beneath `ADS8860`**. **VOID (`Keepout`) all inner/bottom planes directly underneath `WE_SUM_NODE` (`8 × 8 mm` window) except a `V_VGND` shield pour on `In1.Cu`!** |
| **L3 (Inner 2)** | `In2.Cu` | Split Power Pours: `AVDD_5V0`, `VREF_4V096`, `V_VGND` on the Analog Left Half; `DVDD_3V3` on the Digital Right Half. Zero digital traces ever cross onto the Analog Left Half. |
| **L4 (Bottom)** | `B.Cu` | Bottom `V_VGND` mirror guard ring around `J_WE` SMA/triax through-hole pin + bulk decoupling capacitors. |

### 3.2 `WE` Guard-Ring Geometry (Critical for `< 50 fA` PCB Leakage)
1. **360° Closed `V_VGND` Ring:** Route a **`0.4 mm` wide copper track** connected to `V_VGND` (`U4A` output + `LMP7721 Pins 2 & 7`) completely encircling:
   - `J_WE` center pin
   - `LMP7721 Pin 8` pad
   - The left-hand pads of `R_F0, R_F1, R_F2, R_F3, R_ABS` (their resistor bodies straddle *across* the guard ring!).
2. **Solder-Mask Pullback (`F.Mask` & `B.Mask` Keepout):** Place an explicit solder-mask opening over the `0.4 mm` guard ring track (`ENIG` bare gold). Surface leakage currents from nearby `+5 V` or `0 V` traces hit the bare gold ring and are shunted harmlessly into the low-impedance `U4A` buffer instead of `WE_SUM_NODE`!
3. **Coax / Triax Shielding:** If using a short coaxial cable to a micromanipulator headstage, tie the **coax shield to `V_VGND` (`+2.048 V`), NOT `AGND`** (with an outer foil Faraday shield at `AGND` if triaxial)! Because `WE` is at `+2.048 V`, tying the inner shield to `+2.048 V` nulls both DC insulator leakage ($\Delta V = 0$) and AC cable dielectric absorption!
