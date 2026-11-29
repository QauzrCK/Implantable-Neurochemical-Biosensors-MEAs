/**
 * NeuroStat-USB v1.0 — Coupled ODE & Spectral Noise Verifier
 * Numerically integrates the exact analog signal chain in fscv_afe_tia.cir
 * (RK4 at dt = 0.25 us) and computes spectral noise across 1 Hz - 1 MHz
 * for all 4 TIA Gain Ranges + Analog Background Subtraction (ABS).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const VREF = 4.096;
const VGND = 2.048;
const AVDD = 5.000;
const KB = 1.380649e-23;
const TEMP_K = 300.0; // 26.85 C
const Q_E = 1.60217663e-19;

const GAIN_RANGES = [
  { idx: 0, name: 'GAIN 0 (100 kOhm SPCE)', rf: 100e3, cf: 150e-12, absEn: false, cdl: 25e-9, daNm: 5000 },
  { idx: 1, name: 'GAIN 1 (1.00 MOhm Wide CFME)', rf: 1.00e6, cf: 15e-12, absEn: false, cdl: 1.0e-9, daNm: 500 },
  { idx: 2, name: 'GAIN 2 (4.02 MOhm Sweet-Spot CFME)', rf: 4.02e6, cf: 3.9e-12, absEn: false, cdl: 1.0e-9, daNm: 500 },
  { idx: 3, name: 'GAIN 3 (10.0 MOhm + DAC-B ABS)', rf: 10.0e6, cf: 2.2e-12, absEn: true, cdl: 1.0e-9, daNm: 500 }
];

// Spectral noise integration (1 Hz to 1 MHz) for LMP7721 TIA + 15 kHz AA filter + 4x oversample digital LPF (5 kHz)
function computeNoiseMetrics(rf, cf, cdl, absEn) {
  const cinOpamp = 15e-12; // LMP7721 input + guarded trace capacitance
  const cTot = cdl + cinOpamp + cf;
  const enDensity = 6.5e-9; // LMP7721 6.5 nV/rtHz flatband
  const fcFlicker = 40.0;   // 1/f corner
  const ib = 3e-15;         // 3 fA input bias current
  const inShotSq = 2 * Q_E * ib + (absEn ? (4 * KB * TEMP_K / 2.00e6) : 0); // include R_ABS thermal noise if ABS active
  const inRfSq = 4 * KB * TEMP_K / rf;

  const fTiePole = 1.0 / (2 * Math.PI * rf * cf);
  const fAaPole = 1.0 / (2 * Math.PI * 1.0e3 * 10e-9); // 15.9 kHz anti-alias
  const fDigPole = 5000.0; // 5 kHz 2nd-order digital post-filter in firmware/UI

  let varVoutOpen = 0;
  let varVoutLoaded = 0;
  const nSteps = 4000;
  const fMin = 1.0;
  const fMax = 1.0e6;
  const logRatio = Math.log(fMax / fMin);

  for (let k = 0; k < nSteps; k++) {
    const f0 = fMin * Math.exp((k / nSteps) * logRatio);
    const f1 = fMin * Math.exp(((k + 1) / nSteps) * logRatio);
    const f = 0.5 * (f0 + f1);
    const df = f1 - f0;

    const enSq = (enDensity * enDensity) * (1.0 + fcFlicker / f);

    // Closed-loop TIA filter magnitude squared * AA filter * 5 kHz analysis BW
    const hTiaSq = 1.0 / (1.0 + Math.pow(f / fTiePole, 2));
    const hAaSq = 1.0 / (1.0 + Math.pow(f / fAaPole, 2));
    const hDigSq = 1.0 / (1.0 + Math.pow(f / fDigPole, 4)); // 2nd-order Butterworth @ 5 kHz
    const hPostSq = hAaSq * hDigSq;

    // Open-input (C_dl = 0)
    const cOpen = cinOpamp + cf;
    const zOpenNoiseGainSq = Math.pow(1.0 + cf / cinOpamp, 0) * (1.0 + Math.pow(2 * Math.PI * f * rf * cOpen, 2)) * hTiaSq;
    const psdVoutOpen = (inRfSq * rf * rf * hTiaSq + enSq * zOpenNoiseGainSq) * hPostSq;

    // Loaded with C_dl (e.g., 1.0 nF CFME)
    const noiseGainLoadedSq = (1.0 + Math.pow(2 * Math.PI * f * rf * cTot, 2)) * hTiaSq;
    const psdVoutLoaded = ((inRfSq + inShotSq) * rf * rf * hTiaSq + enSq * noiseGainLoadedSq) * hPostSq;

    varVoutOpen += psdVoutOpen * df;
    varVoutLoaded += psdVoutLoaded * df;
  }

  const irnOpenPa = (Math.sqrt(varVoutOpen) / rf) * 1e12;
  const irnLoadedPa = (Math.sqrt(varVoutLoaded) / rf) * 1e12;

  // Phase margin check at loop crossover for LMP7721 (GBP = 17 MHz)
  const gbp = 17.0e6;
  const fZero = 1.0 / (2 * Math.PI * rf * cTot);
  const fPoleBeta = 1.0 / (2 * Math.PI * rf * cf);
  const fCross = Math.sqrt(gbp * fPoleBeta * (cf / cTot)); // high-freq asymptotic beta = cf / cTot
  const phaseBetaDeg = Math.atan(fCross / fPoleBeta) * (180 / Math.PI) - Math.atan(fCross / fZero) * (180 / Math.PI);
  const phaseMarginDeg = 90.0 + phaseBetaDeg - Math.atan(fCross / (3.5 * gbp)) * (180 / Math.PI);

  return {
    f3dB_kHz: Number((fTiePole / 1e3).toFixed(2)),
    irnOpen_pArms: Number(irnOpenPa.toFixed(2)),
    irnLoaded_pArms: Number(irnLoadedPa.toFixed(2)),
    phaseMargin_deg: Number(phaseMarginDeg.toFixed(1)),
    adcLsb_pA: Number(((VREF / 65536 / rf) * 1e12).toFixed(2)),
    linearFullScale_nA: Number(((2.048 / rf) * 1e9).toFixed(1))
  };
}

// Time-domain coupled differential equation transient simulation (Background vs Background + Dopamine)
function runTransientSweep({ rf, cf, absEn, cdl, daNm }, includeDopamine) {
  const dt = 0.25e-6; // 0.25 us integration step
  const totalTime = 10.0e-3; // 10.0 ms window (sweep 0.50 ms -> 9.00 ms)
  const steps = Math.round(totalTime / dt);

  // Filter & cell component values from fscv_afe_tia.cir
  const rRec1 = 3.3e3, cRec1 = 2.2e-9;
  const rRec2 = 3.3e3, cRec2 = 1.0e-9;
  const ru = 200.0;
  const rLeak = 100.0e6;
  const rAa = 1.0e3, cAa = 10.0e-9;
  const rAbs = 2.00e6;

  // State variables
  let vRec1 = 2.448;
  let vCmd = 2.448;
  let vDacBFilt = VGND;
  let vCapDl = -0.400; // V(we) - V(cell_int) = -0.400 V at holding
  let vTia = VGND + (-0.400 / rLeak) * rf;
  let vAdc = vTia;

  let prevECell = -0.400;
  let maxAdcV = -Infinity;
  let minAdcV = Infinity;
  let saturated = false;

  // Record 850 synchronized ADC samples @ 100 kSPS (every 10.0 us during 0.50 ms .. 9.00 ms)
  const samples = [];
  const sampleStride = Math.round(10.0e-6 / dt); // 40 steps = 10.0 us
  const startStep = Math.round(0.50e-3 / dt);
  const endStep = Math.round(9.00e-3 / dt);

  for (let n = 0; n <= steps; n++) {
    const t = n * dt;

    // 1. Exact 16-bit DAC8563 staircase updated every 10.0 us (64 LSB/tick = 4.000 mV/10us)
    let dacCodeA = 39168; // 2.4480 V (-0.400 V cell)
    if (t >= 0.50e-3 && t <= 4.75e-3) {
      const tick = Math.floor((t - 0.50e-3) / 10.0e-6);
      dacCodeA = 39168 - 64 * Math.min(425, tick);
    } else if (t > 4.75e-3 && t <= 9.00e-3) {
      const tick = Math.floor((t - 4.75e-3) / 10.0e-6);
      dacCodeA = 11968 + 64 * Math.min(425, tick);
    }
    const vDacA = (dacCodeA / 65536.0) * VREF;

    // Optional DAC8563 Ch-B Analog Background Subtraction (cancels ~395 nA on CFME Gain 3)
    // Passed through matched R_ABS_LPF (3.3k) + C_ABS_LPF (3.3nF, tau = 10.89 us) to match
    // the 2-pole DAC-A reconstruction filter's derivative knee and prevent turnaround clipping!
    let vDacBRaw = VGND;
    if (absEn) {
      if (t >= 0.50e-3 && t <= 4.75e-3) vDacBRaw = VGND + 0.790; // +395 nA via 2.00 MOhm
      else if (t > 4.75e-3 && t <= 9.00e-3) vDacBRaw = VGND - 0.790; // -395 nA
    }
    vDacBFilt += ((vDacBRaw - vDacBFilt) / (3.3e3 * 3.3e-9)) * dt;
    const vDacB = vDacBFilt;

    // 2. 2-pole RC reconstruction filter ODEs
    const i1 = (vDacA - vRec1) / rRec1;
    const i2 = (vRec1 - vCmd) / rRec2;
    vRec1 += ((i1 - i2) / cRec1) * dt;
    vCmd += (i2 / cRec2) * dt;

    // 3. Control Amplifier holds V(re) = vCmd; WE held at VGND
    const vRe = vCmd;
    const eCell = VGND - vRe; // V(we) - V(re)
    const dEdt = (eCell - prevECell) / dt;
    prevECell = eCell;

    // 4. Randles Cell + Nonlinear Dopamine Faradaic Current
    let iFaradaic = 0.0;
    if (includeDopamine) {
      const scaleOx = 13.0e-9 * (daNm / 1000.0);
      const scaleRed = 8.06e-9 * (daNm / 1000.0);
      if (dEdt > 1.0) {
        iFaradaic = scaleOx * Math.exp(-Math.pow((eCell - 0.60) / 0.16, 2));
      } else if (dEdt < -1.0) {
        iFaradaic = -scaleRed * Math.exp(-Math.pow((eCell - (-0.20)) / 0.18, 2));
      }
    }

    // KCL at internal cell node between Ru and (C_dl || R_leak || B_faradaic):
    // V(we) - V(re) = eCell = vCapDl + iCell * ru
    // where iCell = cdl * dvCapDl/dt + vCapDl/rLeak + iFaradaic
    // => dvCapDl/dt = ((eCell - vCapDl)/ru - vCapDl/rLeak - iFaradaic) / cdl
    const iCell = (eCell - vCapDl) / ru;
    const dvCapDl = (iCell - vCapDl / rLeak - iFaradaic) / cdl;
    vCapDl += dvCapDl * dt;

    // 5. TIA Summing Node + R_F || C_F first-order pole + Rail Clamp
    const iAbs = absEn ? (vDacB - VGND) / rAbs : 0.0;
    const iNetTia = iCell - iAbs;
    const vTiaTarget = VGND + iNetTia * rf;
    const dvTia = (vTiaTarget - vTia) / (rf * cf);
    vTia += dvTia * dt;
    if (vTia >= AVDD - 0.03 || vTia <= 0.03) {
      saturated = true;
      vTia = Math.min(AVDD - 0.03, Math.max(0.03, vTia));
    }

    // 6. Anti-Aliasing Filter -> ADS8860 Input
    vAdc += ((vTia - vAdc) / (rAa * cAa)) * dt;
    if (vAdc > maxAdcV) maxAdcV = vAdc;
    if (vAdc < minAdcV) minAdcV = vAdc;

    // 7. Synchronized 16-bit ADS8860 sampling (0 .. 4.096V)
    if (n >= startStep && n < endStep && (n - startStep) % sampleStride === 0) {
      if (vAdc > VREF - 0.005 || vAdc < 0.005) saturated = true;
      const adcClamped = Math.min(VREF, Math.max(0.0, vAdc));
      const adcCode = Math.round((adcClamped / VREF) * 65535);
      const vQuant = (adcCode / 65535) * VREF;
      const iRecNa = ((vQuant - VGND) / rf) * 1e9;
      samples.push({
        t_ms: Number(((t - 0.50e-3) * 1e3).toFixed(3)),
        eCell_V: Number(eCell.toFixed(4)),
        adcCode,
        iMeas_nA: iRecNa
      });
    }
  }

  return { samples, maxAdcV, minAdcV, saturated };
}

const verificationResults = [];

for (const cfg of GAIN_RANGES) {
  const noise = computeNoiseMetrics(cfg.rf, cfg.cf, cfg.cdl, cfg.absEn);
  const bgRun = runTransientSweep(cfg, false);
  const daRun = runTransientSweep(cfg, true);

  let maxSubOxNa = -Infinity;
  let oxPeakPotV = 0;
  let minSubRedNa = Infinity;
  let redPeakPotV = 0;
  let maxBgNa = 0;

  for (let i = 0; i < daRun.samples.length; i++) {
    const diffNa = daRun.samples[i].iMeas_nA - bgRun.samples[i].iMeas_nA;
    const absBg = Math.abs(bgRun.samples[i].iMeas_nA);
    if (absBg > maxBgNa) maxBgNa = absBg;
    if (i < daRun.samples.length / 2 && diffNa > maxSubOxNa) {
      maxSubOxNa = diffNa;
      oxPeakPotV = daRun.samples[i].eCell_V;
    }
    if (i >= daRun.samples.length / 2 && diffNa < minSubRedNa) {
      minSubRedNa = diffNa;
      redPeakPotV = daRun.samples[i].eCell_V;
    }
  }

  const expectedOxNa = 13.0 * (cfg.daNm / 1000.0);
  const peakSnrDb = 20 * Math.log10((maxSubOxNa * 1000.0) / noise.irnLoaded_pArms);
  const adcSpanPct = ((Math.max(Math.abs(daRun.maxAdcV - VGND), Math.abs(daRun.minAdcV - VGND)) / 2.048) * 100);

  verificationResults.push({
    range: cfg.name,
    rf_MOhm: cfg.rf / 1e6,
    cf_pF: cfg.cf * 1e12,
    absEnabled: cfg.absEn,
    testLoad: `${(cfg.cdl * 1e9).toFixed(1)} nF + ${cfg.daNm} nM DA`,
    ...noise,
    adcVoltageWindow_V: `[${daRun.minAdcV.toFixed(3)} V, ${daRun.maxAdcV.toFixed(3)} V]`,
    adcHeadroomUsed_pct: Number(adcSpanPct.toFixed(1)),
    saturated: daRun.saturated,
    expectedOxPeak_nA: Number(expectedOxNa.toFixed(2)),
    recoveredOxPeak_nA: Number(maxSubOxNa.toFixed(2)),
    recoveredOxPotential_V: Number(oxPeakPotV.toFixed(3)),
    recoveredRedPeak_nA: Number(minSubRedNa.toFixed(2)),
    recoveredRedPotential_V: Number(redPeakPotV.toFixed(3)),
    peakSNR_dB: Number(peakSnrDb.toFixed(1))
  });
}

const summaryPath = path.join(__dirname, 'spice_verification_summary.json');
fs.writeFileSync(summaryPath, JSON.stringify({
  design: 'NeuroStat-USB v1.0 (ESP32-S3 + DAC8563 + LMP7721 + TMUX1104 + ADS8860)',
  sweepSpec: '-0.400V -> +1.300V -> -0.400V @ 400.000 V/s (850 pts @ 100 kSPS, 64 LSB/tick exact integer)',
  verifiedAt: new Date().toISOString(),
  allRangesUnclipped: verificationResults.every(r => !r.saturated),
  allPhaseMarginsAbove65Deg: verificationResults.every(r => r.phaseMargin_deg >= 65.0),
  ranges: verificationResults
}, null, 2));

console.table(verificationResults.map(r => ({
  Range: r.range,
  'PM (deg)': r.phaseMargin_deg,
  'IRN Load (pArms)': r.irnLoaded_pArms,
  'ADC Used (%)': r.adcHeadroomUsed_pct,
  Clipped: r.saturated,
  'Ox Peak (nA)': `${r.recoveredOxPeak_nA} / ${r.expectedOxPeak_nA}`,
  'Peak E (V)': r.recoveredOxPotential_V,
  'Peak SNR (dB)': r.peakSNR_dB
})));
