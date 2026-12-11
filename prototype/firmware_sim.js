// =========================================================================
// Track 3 Full-System Digital Twin (Node.js)
//   1. Bit-Exact Ratiometric DAC8563 + LMP7721 4-Range TIA + DAC-B ABS + ADS8860
//      (Reconciled Canonical NeuroStat-USB v1.0 Spec: 5 kHz Analog & 1.5 kHz LPF)
//   2. 4-Analyte Chemometric Deconvolution + Keithley Q-Statistic + +40 mV Drift Guard
//   3. 30-Second (300-Scan @ 10 Hz) 2-State Vesicle-Depletion + DAT Closed-Loop DBS
//      (Open-Loop vs. PI vs. Constrained MPC with Cogan Q_inj & 100 ms Blanking Lag)
// Run: node prototype/firmware_sim.js
// =========================================================================

const fs = require('fs');
const path = require('path');

// Deterministic PRNG (Mulberry32) + Box-Muller for reproducible lab benchmarks
let seedState = 0x20261126;
function resetSeed(seed = 0x20261126) { seedState = seed; }
function randUniform() {
  seedState |= 0;
  seedState = (seedState + 0x6D2B79F5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() {
  let u = 0, v = 0;
  while (u === 0) u = randUniform();
  while (v === 0) v = randUniform();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// =========================================================================
// Canonical Hardware Constants (NeuroStat-USB v1.0 — Reconciled Spec)
// =========================================================================
const HW = {
  vRef: 4.096,
  vVgnd: 2.048,
  dacBits: 16,
  adcBits: 16,
  lsbV: 4.096 / 65536,       // Exact 62.500 uV / LSB
  codeHold: 39168,           // 2.4480 V -> E_cell = -0.400 V
  codePeak: 11968,           // 0.7480 V -> E_cell = +1.300 V
  stepLsb400: 64,            // 64 LSB / 10 us = 400.000 V/s
  tickS: 10.0e-6,            // 100 kHz DAC update / 4x oversampled ADC output
  oversample: 4,             // ADS8860 @ 400 kSPS -> 4x boxcar avg -> 100 kSPS
  rAbsOhm: 2.00e6,           // DAC-B ABS injection resistor (2.00 MOhm)
  rRecOhm: 2.00e3,           // 2 x 1.0 kOhm DAC reconstruction filter series R
  rSolOhm: 15.0e3,           // Brain / PBS spreading resistance
  rShuntOhm: 100.0e6,        // Biological CFME double-layer parallel resistance (100 MOhm)
  cdlF: 1.0e-9,              // 7 um CFME double-layer capacitance
  cParF: 29.0e-12,           // 18 pF cable + 5.5 pF LMP7721 + 5.5 pF TMUX1104 effective C
  enTiaNvRtHz: 7.0,          // LMP7721 white voltage noise density (7 nV/rtHz)
  fcTiaHz: 30.0,             // LMP7721 1/f corner (Hz)
  enCtrlNvRtHz: 7.0,         // OPA2320 control amp white voltage noise (7 nV/rtHz)
  fcCtrlHz: 100.0,           // OPA2320 1/f corner (Hz)
  inOpPaRtHz: 0.01,          // LMP7721 current noise density (10 fA/rtHz)
  gbwHz: 17.0e6,             // LMP7721 gain-bandwidth product
  tempK: 300.15,             // 27 degC benchtop temperature
  gains: [
    { name: 'GAIN 0 (100 kΩ)', rf: 100e3,  cf: 100e-12 },
    { name: 'GAIN 1 (1.00 MΩ)', rf: 1.00e6, cf: 10e-12 },
    { name: 'GAIN 2 (4.02 MΩ)', rf: 4.02e6, cf: 3.3e-12 },
    { name: 'GAIN 3 (10.0 MΩ)', rf: 10.0e6, cf: 2.2e-12 }
  ]
};

// Exact physical input-referred RMS noise (Amperes) via log-spaced PSD integration
// Includes R_F + optional R_ABS thermal, LMP7721 + OPA2320 + R_rec white+1/f voltage noise
// coupled across C_dl + C_par + C_F, current noise, and 4x-oversampled 16-bit ADC quantization
function computeInputNoiseArms(rfOhm, cfF, cdlF, { bwHz = 5000, lpfOrder = 1, absEnabled = false } = {}) {
  const kBT = 1.380649e-23 * HW.tempK;
  const enTia = HW.enTiaNvRtHz * 1e-9;
  const enCtrl = HW.enCtrlNvRtHz * 1e-9;
  const enRecSq = 4 * kBT * HW.rRecOhm;
  const in0 = HW.inOpPaRtHz * 1e-12;
  const fTia = 1 / (2 * Math.PI * rfOhm * cfF);
  const cTot = cdlF + HW.cParF;

  let sumSq = 0;
  const fMin = 1.0, fMax = 5e5, N = 2000;
  for (let i = 0; i < N; i++) {
    const f1 = fMin * Math.pow(fMax / fMin, i / N);
    const f2 = fMin * Math.pow(fMax / fMin, (i + 1) / N);
    const f = Math.sqrt(f1 * f2);
    const df = f2 - f1;
    const w = 2 * Math.PI * f;

    const siR = (4 * kBT / rfOhm) + (absEnabled ? (4 * kBT / HW.rAbsOhm) : 0);
    const svTia = enTia * enTia * (1 + HW.fcTiaHz / f);
    const svCtrl = enCtrl * enCtrl * (1 + HW.fcCtrlHz / f) + enRecSq / Math.pow(1 + Math.pow(f / 23400, 2), 2);
    const siV = svTia * (1 / (rfOhm * rfOhm) + Math.pow(w * (cTot + cfF), 2)) + svCtrl * Math.pow(w * cdlF, 2);

    const hTiaSq = 1 / (1 + Math.pow(f / fTia, 2));
    const hLpfSq = bwHz > 0 ? 1 / (1 + Math.pow(f / bwHz, 2 * lpfOrder)) : 1;
    sumSq += (siR + in0 * in0 + siV) * hTiaSq * hLpfSq * df;
  }
  const qNoiseA = (HW.lsbV / Math.sqrt(12)) / rfOhm / Math.sqrt(HW.oversample);
  return Math.sqrt(sumSq + qNoiseA * qNoiseA);
}

// Analytical TIA loop-gain unity frequency and phase margin (with 1 nF + 29 pF parasitics)
function computePhaseMarginDeg(rfOhm, cfF, cInTotF = HW.cdlF + HW.cParF) {
  const a0 = 1e5, fp = HW.gbwHz / a0;
  let prevMag = 1e9;
  for (let i = 0; i <= 3000; i++) {
    const f = Math.pow(10, 2 + (i / 3000) * 6);
    const w = 2 * Math.PI * f;
    const magA = a0 / Math.hypot(1, f / fp);
    const phA = -Math.atan(f / fp);
    const magNum = Math.hypot(1, w * rfOhm * cfF);
    const phNum = Math.atan(w * rfOhm * cfF);
    const magDen = Math.hypot(1, w * rfOhm * (cfF + cInTotF));
    const phDen = Math.atan(w * rfOhm * (cfF + cInTotF));
    const magT = magA * magNum / magDen;
    const phT = phA + phNum - phDen;
    if (prevMag >= 1 && magT < 1) {
      return { fuHz: f, pmDeg: 180 + (phT * 180 / Math.PI) };
    }
    prevMag = magT;
  }
  return { fuHz: 0, pmDeg: 90 };
}

// Pure-analyte Faradaic basis functions (Amperes) at E_cell (V), sweep direction (+1 / -1),
// Langmuir adsorption (v^1) for DA/5-HT, Randles-Sevcik diffusion (sqrt(v)) for AA,
// plus optional Ag/AgCl reference potential drift (refDriftMv)
function analyteCurrentA(eCell, dir, { daNm = 0, shtNm = 0, aaUm = 0, dPh = 0 }, scanRate = 400, refDriftMv = 0) {
  const eEff = eCell - refDriftMv * 1e-3;
  const scaleAds = scanRate / 400.0;            // Langmuir adsorption: i_p ~ v^1
  const scaleDiff = Math.sqrt(scanRate / 400.0); // Diffusion-controlled: i_p ~ sqrt(v)
  const daUm = daNm / 1000.0;
  const shtUm = shtNm / 1000.0;
  // Langmuir surface coverage factor (linear at low C, saturates >4 uM)
  const daLangmuir = daUm / (1 + 0.25 * daUm);
  const shtLangmuir = shtUm / (1 + 0.35 * shtUm);

  let iDa = 0, iSht = 0, iAa = 0, iPh = 0;
  if (dir > 0) {
    iDa  = 13.0 * daLangmuir * scaleAds * Math.exp(-Math.pow((eEff - 0.60) / 0.15, 2));
    iSht = 18.0 * shtLangmuir * scaleAds * Math.exp(-Math.pow((eEff - 0.54) / 0.095, 2));
    iAa  = 0.014 * aaUm * scaleDiff / (1 + Math.exp(-(eEff - 0.34) / 0.09));
    iPh  = 28.0 * dPh * scaleDiff * (Math.exp(-Math.pow((eEff - 0.32) / 0.22, 2)) - 0.55 * Math.exp(-Math.pow((eEff - 0.85) / 0.25, 2)));
  } else {
    iDa  = -8.06 * daLangmuir * scaleAds * Math.exp(-Math.pow((eEff + 0.20) / 0.17, 2));
    iSht = -7.20 * shtLangmuir * scaleAds * Math.exp(-Math.pow((eEff - 0.05) / 0.11, 2));
    iAa  = 0.002 * aaUm * scaleDiff * Math.exp(-Math.pow((eEff - 0.25) / 0.20, 2));
    iPh  = -22.0 * dPh * scaleDiff * Math.exp(-Math.pow((eEff - 0.18) / 0.24, 2));
  }
  return (iDa + iSht + iAa + iPh) * 1e-9;
}

// Zero-phase forward-backward 1st-order digital IIR LPF (no peak potential lag)
function applyDigitalLpf(arr, fcHz, fsHz = 100000) {
  const n = arr.length;
  const rc = 1 / (2 * Math.PI * fcHz);
  const dt = 1 / fsHz;
  const alpha = dt / (rc + dt);
  const fwd = new Float64Array(n);
  fwd[0] = arr[0];
  for (let i = 1; i < n; i++) fwd[i] = fwd[i - 1] + alpha * (arr[i] - fwd[i - 1]);
  const out = new Float64Array(n);
  out[n - 1] = fwd[n - 1];
  for (let i = n - 2; i >= 0; i--) out[i] = out[i + 1] + alpha * (fwd[i] - out[i + 1]);
  return out;
}

// =========================================================================
// 1. Bit-Exact Single-Sweep Hardware Simulator (850 output ticks @ 400 kSPS)
// =========================================================================
function simulateSweep({
  gainIdx = 2,
  absEnabled = false,
  analytes = { daNm: 250, shtNm: 0, aaUm: 0, dPh: 0 },
  noiseOn = true,
  refDriftMv = 0,
  lpfFcHz = 1500
}) {
  const gain = HW.gains[gainIdx];
  const halfTicks = 425;
  const totalTicks = 850;
  const subDt = HW.tickS / HW.oversample; // 2.5 us (400 kSPS ADS8860 rate)

  const tauCell = HW.rSolOhm * HW.cdlF;
  const tauTia = gain.rf * gain.cf;

  // Canonical physical RMS noise at 5 kHz analog BW and 1.5 kHz digital LPF
  const noise5kA = computeInputNoiseArms(gain.rf, gain.cf, HW.cdlF, { bwHz: 5000, lpfOrder: 1, absEnabled });
  const noise1p5kA = computeInputNoiseArms(gain.rf, gain.cf, HW.cdlF, { bwHz: lpfFcHz, lpfOrder: 1, absEnabled });

  // Inject sample noise calibrated so the 100 kSPS output exhibits the exact 5 kHz analog RMS floor
  const sigmaTickA = noiseOn ? noise5kA : 0;

  let vCdlSig = -0.400, vCdlBg = -0.400;
  let vTiaSig = HW.vVgnd, vTiaBg = HW.vVgnd;
  let iAbsFiltered = 0;
  let saturatedSamples = 0;
  let minVAdc = 99, maxVAdc = -99;

  const eAxis = new Float64Array(totalTicks);
  const iTotalNa = new Float64Array(totalTicks);
  const iSubNa = new Float64Array(totalTicks);

  for (let tick = 0; tick < totalTicks; tick++) {
    const isAnodic = tick < halfTicks;
    const dir = isAnodic ? 1 : -1;
    const dacCodeA = isAnodic
      ? HW.codeHold - tick * HW.stepLsb400
      : HW.codePeak + (tick - halfTicks) * HW.stepLsb400;

    const vCmd = dacCodeA * HW.lsbV;
    const eTarget = HW.vVgnd - vCmd;
    eAxis[tick] = eTarget;

    const iAbsCmd = absEnabled ? (isAnodic ? 395e-9 : -395e-9) : 0;

    let adcCodeSumSig = 0;
    let adcCodeSumBg = 0;
    let iAbsActual = 0;

    for (let s = 0; s < HW.oversample; s++) {
      iAbsFiltered += (subDt / tauCell) * (iAbsCmd - iAbsFiltered);
      const dacCodeB = Math.max(0, Math.min(65535, Math.round((HW.vVgnd + iAbsFiltered * HW.rAbsOhm) / HW.lsbV)));
      iAbsActual = (dacCodeB * HW.lsbV - HW.vVgnd) / HW.rAbsOhm;

      const vNextS = (vCdlSig + (subDt / tauCell) * eTarget) / (1 + subDt / tauCell);
      const iCapS = HW.cdlF * ((vNextS - vCdlSig) / subDt) + vNextS / HW.rShuntOhm;
      vCdlSig = vNextS;

      const iFar = analyteCurrentA(vCdlSig, dir, analytes, 400, refDriftMv);
      const vTargetS = HW.vVgnd + (iCapS + iFar - iAbsActual) * gain.rf;
      vTiaSig += (subDt / tauTia) * (vTargetS - vTiaSig);

      const vNextB = (vCdlBg + (subDt / tauCell) * eTarget) / (1 + subDt / tauCell);
      const iCapB = HW.cdlF * ((vNextB - vCdlBg) / subDt) + vNextB / HW.rShuntOhm;
      vCdlBg = vNextB;
      const vTargetB = HW.vVgnd + (iCapB - iAbsActual) * gain.rf;
      vTiaBg += (subDt / tauTia) * (vTargetB - vTiaBg);

      const vClampedS = Math.max(0.0, Math.min(HW.vRef - HW.lsbV, vTiaSig));
      const vClampedB = Math.max(0.0, Math.min(HW.vRef - HW.lsbV, vTiaBg));
      if (vTiaSig <= 0.005 || vTiaSig >= HW.vRef - 0.005) saturatedSamples++;
      if (vTiaSig < minVAdc) minVAdc = vTiaSig;
      if (vTiaSig > maxVAdc) maxVAdc = vTiaSig;

      adcCodeSumSig += Math.round(vClampedS / HW.lsbV);
      adcCodeSumBg  += Math.round(vClampedB / HW.lsbV);
    }

    const vMeasSig = (adcCodeSumSig / HW.oversample) * HW.lsbV;
    const vMeasBg  = (adcCodeSumBg  / HW.oversample) * HW.lsbV;
    const iNoiseTick = (sigmaTickA > 0 && saturatedSamples === 0) ? randn() * sigmaTickA : 0;
    const iSig = (vMeasSig - HW.vVgnd) / gain.rf + iAbsActual + iNoiseTick;
    const iBg  = (vMeasBg  - HW.vVgnd) / gain.rf + iAbsActual;

    iTotalNa[tick] = iSig * 1e9;
    iSubNa[tick]   = (iSig - iBg) * 1e9;
  }

  // Post-ADC 1.5 kHz digital LPF trace
  const iSubLpfNa = applyDigitalLpf(iSubNa, lpfFcHz, 1 / HW.tickS);

  let peakBgNa = 0, peakSubOxNa = -999, peakSubLpfOxNa = -999;
  let noiseSqRaw = 0, noiseSqLpf = 0, nNoise = 0;
  for (let i = 0; i < totalTicks; i++) {
    if (Math.abs(iTotalNa[i]) > peakBgNa) peakBgNa = Math.abs(iTotalNa[i]);
    if (i < halfTicks && iSubNa[i] > peakSubOxNa) peakSubOxNa = iSubNa[i];
    if (i < halfTicks && iSubLpfNa[i] > peakSubLpfOxNa) peakSubLpfOxNa = iSubLpfNa[i];
    if (i > 25 && i < 95 && analytes.shtNm === 0 && analytes.aaUm === 0 && analytes.dPh === 0 && refDriftMv === 0) {
      const idealNa = analyteCurrentA(eAxis[i], 1, analytes, 400, 0) * 1e9;
      noiseSqRaw += Math.pow(iSubNa[i] - idealNa, 2);
      noiseSqLpf += Math.pow(iSubLpfNa[i] - idealNa, 2);
      nNoise++;
    }
  }
  const simRmsRawPa = nNoise > 0 ? Math.sqrt(noiseSqRaw / nNoise) * 1000 : 0;
  const simRmsLpfPa = nNoise > 0 ? Math.sqrt(noiseSqLpf / nNoise) * 1000 : 0;

  return {
    gainName: gain.name,
    absEnabled,
    saturatedSamples,
    minVAdc,
    maxVAdc,
    peakBgNa,
    peakSubOxNa,
    peakSubLpfOxNa,
    rmsNoise5kPa: noise5kA * 1e12,
    rmsNoise1p5kPa: noise1p5kA * 1e12,
    simRmsRawPa,
    simRmsLpfPa,
    eAxis,
    iTotalNa,
    iSubNa,
    iSubLpfNa
  };
}

// =========================================================================
// 2. 4-Analyte Chemometric Deconvolution + Keithley Residual Q-Statistic
//    + Ag/AgCl +40 mV Reference Drift Stress Test
// =========================================================================
function invert4x4(M) {
  const A = M.map((row, r) => [...row, r === 0 ? 1 : 0, r === 1 ? 1 : 0, r === 2 ? 1 : 0, r === 3 ? 1 : 0]);
  for (let col = 0; col < 4; col++) {
    let pivot = col;
    for (let r = col + 1; r < 4; r++) {
      if (Math.abs(A[r][col]) > Math.abs(A[pivot][col])) pivot = r;
    }
    [A[col], A[pivot]] = [A[pivot], A[col]];
    const div = A[col][col];
    for (let j = 0; j < 8; j++) A[col][j] /= div;
    for (let r = 0; r < 4; r++) {
      if (r !== col) {
        const factor = A[r][col];
        for (let j = 0; j < 8; j++) A[r][j] -= factor * A[col][j];
      }
    }
  }
  return A.map(row => row.slice(4, 8));
}

function runChemometricBenchmark() {
  // Pure unit-response templates on GAIN 3 + ABS (noise-free calibration standards)
  // Scaled in linear regime (250 nM DA / 120 nM 5-HT / 100 uM AA / 0.1 pH) so Langmuir matches in vivo
  const calDaNm = 250, calShtNm = 120, calAaUm = 100, calPh = 0.1;
  const bDa  = simulateSweep({ gainIdx: 3, absEnabled: true, analytes: { daNm: calDaNm, shtNm: 0, aaUm: 0, dPh: 0 }, noiseOn: false }).iSubNa;
  const bSht = simulateSweep({ gainIdx: 3, absEnabled: true, analytes: { daNm: 0, shtNm: calShtNm, aaUm: 0, dPh: 0 }, noiseOn: false }).iSubNa;
  const bAa  = simulateSweep({ gainIdx: 3, absEnabled: true, analytes: { daNm: 0, shtNm: 0, aaUm: calAaUm, dPh: 0 }, noiseOn: false }).iSubNa;
  const bPh  = simulateSweep({ gainIdx: 3, absEnabled: true, analytes: { daNm: 0, shtNm: 0, aaUm: 0, dPh: calPh }, noiseOn: false }).iSubNa;

  const K = [bDa, bSht, bAa, bPh]; // 4 x 850
  const N = 850;
  const KtK = Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 4 }, (__, c) => {
      let s = 0;
      for (let n = 0; n < N; n++) s += K[r][n] * K[c][n];
      return s;
    })
  );
  const invKtK = invert4x4(KtK);

  // Jackson-Mudholkar / Keithley 95% confidence residual threshold Q_alpha (dof = 850 - 4 = 846)
  // Calibrated from blank-scan noise floor on GAIN 3 + ABS (sigma_cal ~ 28.7 pA_rms @ 5 kHz + ADC quantization)
  const blankCal = simulateSweep({ gainIdx: 3, absEnabled: true, analytes: { daNm: 0, shtNm: 0, aaUm: 0, dPh: 0 }, noiseOn: true });
  let blankSq = 0;
  for (let n = 0; n < N; n++) blankSq += blankCal.iSubNa[n] * blankCal.iSubNa[n];
  const sigmaCalNa = Math.sqrt(blankSq / N);
  const dof = N - 4;
  const z95 = 1.64485;
  const chi2_95 = dof * Math.pow(1 - 2 / (9 * dof) + z95 * Math.sqrt(2 / (9 * dof)), 3);
  const qAlphaNa2 = sigmaCalNa * sigmaCalNa * chi2_95;

  function decodeAndCheckQ(yTrace) {
    const Kty = K.map(basis => {
      let s = 0;
      for (let n = 0; n < N; n++) s += basis[n] * yTrace[n];
      return s;
    });
    const w = invKtK.map(row => row.reduce((acc, v, j) => acc + v * Kty[j], 0));
    let qStat = 0;
    for (let n = 0; n < N; n++) {
      const yHat = w[0] * K[0][n] + w[1] * K[1][n] + w[2] * K[2][n] + w[3] * K[3][n];
      const r = yTrace[n] - yHat;
      qStat += r * r;
    }
    const idxOx = 250; // +0.60 V
    const naiveDaNm = (yTrace[idxOx] / bDa[idxOx]) * calDaNm;
    return {
      naiveDaNm,
      est: {
        daNm: w[0] * calDaNm,
        shtNm: w[1] * calShtNm,
        aaUm: w[2] * calAaUm,
        dPh: w[3] * calPh
      },
      qStatNa2: qStat,
      qAlphaNa2,
      qRatio: qStat / qAlphaNa2,
      valid: qStat <= qAlphaNa2,
      status: qStat <= qAlphaNa2 ? 'CALIBRATION VALID' : 'CALIBRATION INVALID'
    };
  }

  const truth = { daNm: 250, shtNm: 120, aaUm: 200, dPh: 0.08 };

  // Case A: Matched in vivo mixture (0 mV Ag/AgCl drift)
  const mixClean = simulateSweep({ gainIdx: 3, absEnabled: true, analytes: truth, noiseOn: true, refDriftMv: 0 });
  const resClean = decodeAndCheckQ(mixClean.iSubNa);

  // Case B: Ag/AgCl +40 mV Reference Drift Stress Test
  const mixDrift = simulateSweep({ gainIdx: 3, absEnabled: true, analytes: truth, noiseOn: true, refDriftMv: 40.0 });
  const resDrift = decodeAndCheckQ(mixDrift.iSubNa);

  return {
    truth,
    sigmaCalPa: sigmaCalNa * 1000,
    qAlphaNa2,
    clean: {
      ...resClean,
      naiveErrPct: ((resClean.naiveDaNm - truth.daNm) / truth.daNm) * 100,
      pcrDaErrPct: ((resClean.est.daNm - truth.daNm) / truth.daNm) * 100
    },
    drift40mV: {
      refDriftMv: 40.0,
      ...resDrift,
      pcrDaErrPct: ((resDrift.est.daNm - truth.daNm) / truth.daNm) * 100
    }
  };
}

// =========================================================================
// 3. 30-Second (300-Scan @ 10 Hz) 2-State Vesicle-Depletion + DAT Closed-Loop
//    DBS Race: Open-Loop vs. PI vs. Constrained MPC (with 100 ms Blanking Lag
//    & Cogan PtIr Charge-Injection Bounds)
// =========================================================================
function freqEfficiency(freqHz) {
  if (freqHz <= 0) return 0;
  return (freqHz / 100.0) * Math.exp(-Math.pow((freqHz - 115) / 95, 2) + 0.05);
}

// 2-state biophysical step: extracellular [DA] (nM) + readily-releasable vesicle pool R in [0.05, 1]
function stepDbsPlant(daNm, vesPool, stimFreqHz, pulseWidthMs, disturbanceNmPerS, dt) {
  const vMaxNmPerS = 420.0;
  const kmNm = 180.0;
  const basalDepletedNm = 35.0;
  const tauRecS = 5.0;     // Vesicle replenishment time constant (s)
  const kDep = 0.22;       // Activity-dependent vesicle depletion rate (s^-1)

  const eff = freqEfficiency(stimFreqHz);
  const drive = eff * Math.sqrt(Math.max(0, pulseWidthMs));
  const evokedReleaseNmPerS = 340.0 * vesPool * drive;

  const basalInflux = (vMaxNmPerS * basalDepletedNm) / (kmNm + basalDepletedNm);
  const uptake = (vMaxNmPerS * daNm) / (kmNm + daNm);

  const nextDa = Math.max(5.0, daNm + dt * (basalInflux + evokedReleaseNmPerS - uptake + disturbanceNmPerS));
  const dR = (1.0 - vesPool) / tauRecS - kDep * drive * vesPool;
  const nextPool = Math.max(0.05, Math.min(1.0, vesPool + dt * dR));
  return { daNm: nextDa, vesPool: nextPool };
}

function runDbsControllerRace() {
  const dtScan = 0.100;       // 10 Hz FSCV scan interval
  const totalScans = 300;     // 30.0 s
  const setpointNm = 140.0;   // Healthy tonic striatal target
  const basalDepletedNm = 35.0;

  // Electrode geometry & Cogan PtIr safety limit (A = 0.002 cm^2, I_stim = 250 uA)
  const areaCm2 = 0.002;
  const iStimUa = 250.0;
  const coganLimitUcCm2 = 150.0; // PtIr Cogan reversible charge injection limit
  const maxPwSafeMs = (coganLimitUcCm2 * areaCm2) / (iStimUa * 1e-3); // 1.20 ms

  // Pre-generate identical sensor noise trace for fair 3-way comparison
  const sensorNoise = Array.from({ length: totalScans }, () => randn() * 2.8);

  function runMode(mode) {
    let daTrue = basalDepletedNm;
    let vesPool = 1.0;
    let daDelayedMeas = basalDepletedNm; // 1-scan (100 ms) FSCV + blanking transport lag
    let daFiltered = basalDepletedNm;
    let integralErr = 0;
    let estPool = 1.0; // Internal vesicle-pool observer for MPC
    let estDist = 0.0; // Offset-free MPC disturbance observer (nM/s)
    let predDaPrev = basalDepletedNm;
    let prevFreq = 0, prevPw = 0;

    let chargeMetric = 0;
    let maxChargeDensityUcCm2 = 0;
    let maxShannonK = -99;
    let sqErrSum = 0, nActive = 0;
    let settlingTimeS = null;
    let peakOvershootNm = 0;
    let minVesPool = 1.0;
    const timeline = [];

    for (let k = 0; k < totalScans; k++) {
      const timeS = Number((k * dtScan).toFixed(1));
      const clEnabled = timeS >= 4.0;
      const disturbance = (timeS >= 18.0 && timeS < 21.0) ? -95.0 : 0.0;

      // 1. Delayed measurement from previous scan (100 ms FSCV + blanking dead-time)
      daFiltered = 0.45 * daDelayedMeas + 0.55 * daFiltered;
      if (mode === 'MPC' && clEnabled) {
        const innov = (daDelayedMeas - predDaPrev) / dtScan;
        estDist = Math.max(-150, Math.min(80, 0.35 * innov + 0.65 * estDist));
      }

      // 2. Controller policy
      let freqHz = 0, pwMs = 0;
      if (clEnabled) {
        if (mode === 'OPEN_LOOP') {
          freqHz = 130.0;
          pwMs = 1.00;
        } else if (mode === 'PI') {
          const err = setpointNm - daFiltered;
          integralErr = Math.max(-140, Math.min(300, integralErr + err * dtScan));
          const u = Math.max(0, 0.85 * err + 0.70 * integralErr);
          if (u > 4.0) {
            freqHz = Math.min(150, Math.max(20, 25 + u * 0.90));
            pwMs = Math.min(maxPwSafeMs, Math.max(0.15, 0.18 + u * 0.0075));
          }
        } else if (mode === 'MPC') {
          // Offset-Free Constrained Receding-Horizon MPC (H_p = 8 steps = 0.8 s)
          // Compensates 100 ms blanking lag, vesicle depletion, and metabolic disturbances
          const horizon = 8;
          let bestCost = Infinity;
          let bestF = 0, bestP = 0;
          // Fine 25-level control grid obeying Cogan PtIr PW <= 1.20 ms
          for (let i = 0; i <= 24; i++) {
            const frac = i / 24;
            const cf = frac === 0 ? 0 : 20 + frac * 125;
            const cp = frac === 0 ? 0 : 0.15 + frac * (maxPwSafeMs - 0.15);
            // Predict 1-step ahead from delayed state using previous applied action
            const st0 = stepDbsPlant(daDelayedMeas, estPool, prevFreq, prevPw, estDist, dtScan);
            let pDa = st0.daNm;
            let pR = st0.vesPool;
            let cost = 0;
            for (let h = 0; h < horizon; h++) {
              const st = stepDbsPlant(pDa, pR, cf, cp, estDist, dtScan);
              pDa = st.daNm;
              pR = st.vesPool;
              const e = setpointNm - pDa;
              const overshootPen = pDa > setpointNm ? 1.8 * e * e : e * e;
              const chargePen = 0.0005 * (cf * cp) * (cf * cp);
              const poolPen = 5.0 * Math.pow(1.0 - pR, 2);
              const slewPen = h === 0 ? 0.003 * Math.pow(cf - prevFreq, 2) : 0;
              cost += overshootPen + chargePen + poolPen + slewPen;
            }
            if (cost < bestCost) {
              bestCost = cost;
              bestF = cf;
              bestP = cp;
            }
          }
          freqHz = bestF;
          pwMs = bestP;
        }
      }

      // Enforce Cogan PtIr charge-injection ceiling
      pwMs = Math.min(pwMs, maxPwSafeMs);
      if (pwMs > 0) {
        const qUc = iStimUa * 1e-3 * pwMs; // uC/phase
        const dUcCm2 = qUc / areaCm2;
        const kShannon = Math.log10(dUcCm2 * qUc);
        if (dUcCm2 > maxChargeDensityUcCm2) maxChargeDensityUcCm2 = dUcCm2;
        if (kShannon > maxShannonK) maxShannonK = kShannon;
      }

      // 3. Step true 2-state plant and MPC vesicle/disturbance observer
      const obsNext = stepDbsPlant(daDelayedMeas, estPool, freqHz, pwMs, estDist, dtScan);
      predDaPrev = obsNext.daNm;
      estPool = obsNext.vesPool;
      const next = stepDbsPlant(daTrue, vesPool, freqHz, pwMs, disturbance, dtScan);
      daTrue = next.daNm;
      vesPool = next.vesPool;
      prevFreq = freqHz;
      prevPw = pwMs;

      // Capture next scan's measurement (available at k+1 -> 100 ms lag)
      daDelayedMeas = Math.max(0, daTrue + sensorNoise[k]);

      if (clEnabled) {
        chargeMetric += freqHz * pwMs * dtScan;
        if (timeS >= 6.5) {
          sqErrSum += Math.pow(daTrue - setpointNm, 2);
          nActive++;
        }
        if (daTrue - setpointNm > peakOvershootNm) peakOvershootNm = daTrue - setpointNm;
        if (vesPool < minVesPool) minVesPool = vesPool;
        if (settlingTimeS === null && Math.abs(daTrue - setpointNm) <= 0.05 * setpointNm) {
          settlingTimeS = Number((timeS - 4.0).toFixed(1));
        }
      }

      timeline.push({
        t: timeS,
        daTrueNm: Number(daTrue.toFixed(1)),
        vesPool: Number(vesPool.toFixed(3)),
        freqHz: Number(freqHz.toFixed(1)),
        pwMs: Number(pwMs.toFixed(2))
      });
    }

    const rmseNm = Math.sqrt(sqErrSum / Math.max(1, nActive));
    return {
      mode,
      settlingTimeS,
      rmseNm: Number(rmseNm.toFixed(2)),
      peakOvershootNm: Number(peakOvershootNm.toFixed(1)),
      minVesPool: Number(minVesPool.toFixed(3)),
      chargeMetric: Number(chargeMetric.toFixed(1)),
      maxChargeDensityUcCm2: Number(maxChargeDensityUcCm2.toFixed(1)),
      maxShannonK: Number(maxShannonK.toFixed(2)),
      coganSafe: maxChargeDensityUcCm2 <= coganLimitUcCm2 + 1e-6,
      timeline
    };
  }

  const openLoop = runMode('OPEN_LOOP');
  const pi = runMode('PI');
  const mpc = runMode('MPC');

  pi.energySavedPct = Number(((1 - pi.chargeMetric / openLoop.chargeMetric) * 100).toFixed(1));
  mpc.energySavedPct = Number(((1 - mpc.chargeMetric / openLoop.chargeMetric) * 100).toFixed(1));
  openLoop.energySavedPct = 0.0;

  return { setpointNm, coganLimitUcCm2, openLoop, pi, mpc };
}

// =========================================================================
// Execute Full Verification Suite, Assert All Checks & Save JSON Artifact
// =========================================================================
resetSeed(0x20261126);

const canonicalGainTable = HW.gains.map((g, idx) => {
  const abs = idx === 3;
  const f3dbKhz = 1 / (2 * Math.PI * g.rf * g.cf) / 1e3;
  const { pmDeg } = computePhaseMarginDeg(g.rf, g.cf);
  const n5kPa = computeInputNoiseArms(g.rf, g.cf, HW.cdlF, { bwHz: 5000, lpfOrder: 1, absEnabled: abs }) * 1e12;
  const n1p5kPa = computeInputNoiseArms(g.rf, g.cf, HW.cdlF, { bwHz: 1500, lpfOrder: 1, absEnabled: abs }) * 1e12;
  return {
    gain: `GAIN ${idx}${abs ? ' + ABS' : ''}`,
    rfOhm: g.rf,
    cfPf: Number((g.cf * 1e12).toFixed(1)),
    f3dbKhz: Number(f3dbKhz.toFixed(2)),
    pmDeg: Number(pmDeg.toFixed(1)),
    spanNa: Number(((HW.vVgnd / g.rf) * 1e9).toFixed(1)),
    lsbPa: Number(((HW.lsbV / g.rf) * 1e12).toFixed(2)),
    noise5kAnalogPa: Number(n5kPa.toFixed(1)),
    noise1p5kLpfPa: Number(n1p5kPa.toFixed(1))
  };
});

const swGain2NoAbs = simulateSweep({ gainIdx: 2, absEnabled: false, analytes: { daNm: 250, shtNm: 0, aaUm: 0, dPh: 0 }, noiseOn: true });
const swGain3NoAbs = simulateSweep({ gainIdx: 3, absEnabled: false, analytes: { daNm: 250, shtNm: 0, aaUm: 0, dPh: 0 }, noiseOn: true });
const swGain3Abs   = simulateSweep({ gainIdx: 3, absEnabled: true,  analytes: { daNm: 250, shtNm: 0, aaUm: 0, dPh: 0 }, noiseOn: true });

const chemo = runChemometricBenchmark();
const dbsRace = runDbsControllerRace();

console.log('=========================================================================');
console.log(' TRACK 3 DIGITAL TWIN — RECONCILED BENCHTOP, Q-STAT DRIFT & 2-STATE MPC');
console.log('=========================================================================\n');

console.log('[0] Canonical NeuroStat-USB v1.0 Gain & Noise Table (LMP7721 + 1 nF CFME)');
canonicalGainTable.forEach(r => {
  console.log(
    `  • ${r.gain.padEnd(12)} | R_F=${(r.rfOhm >= 1e6 ? (r.rfOhm/1e6).toFixed(2)+' MΩ' : (r.rfOhm/1e3).toFixed(0)+' kΩ').padEnd(8)} || ` +
    `C_F=${String(r.cfPf).padStart(5)} pF | f3dB=${r.f3dbKhz.toFixed(2).padStart(5)} kHz | PM=${r.pmDeg.toFixed(1)}° | ` +
    `5kHz=${r.noise5kAnalogPa.toFixed(1).padStart(5)} pA_rms | 1.5kHz LPF=${r.noise1p5kLpfPa.toFixed(1).padStart(4)} pA_rms`
  );
});

console.log('\n[1] Ratiometric 16-Bit Signal Chain & DAC-B Analog Background Subtraction');
[swGain2NoAbs, swGain3NoAbs, swGain3Abs].forEach(r => {
  const status = r.saturatedSamples > 0 ? `CLIPPED (${r.saturatedSamples} subsamples)` : 'LINEAR (0 clips)';
  console.log(
    `  • ${r.gainName.padEnd(16)} | ABS=${r.absEnabled ? 'ON ' : 'OFF'} | V_TIA=[${r.minVAdc.toFixed(2)}V, ${r.maxVAdc.toFixed(2)}V] -> ${status} | ` +
    `Peak Ox=${r.peakSubLpfOxNa.toFixed(2)} nA | 5kHz=${r.rmsNoise5kPa.toFixed(1)} pA | 1.5kHz=${r.rmsNoise1p5kPa.toFixed(1)} pA`
  );
});

console.log('\n[2] 4-Analyte PCR + Keithley Q-Statistic & Ag/AgCl +40 mV Drift Stress Test');
console.log(`  • Calibration Threshold Q_alpha (95%, dof=846): ${chemo.qAlphaNa2.toFixed(4)} nA^2 (sigma_cal=${chemo.sigmaCalPa.toFixed(1)} pA)`);
console.log(`  • [Clean 0 mV]  Naive (+0.60 V): ${chemo.clean.naiveDaNm.toFixed(1)} nM (Err=${chemo.clean.naiveErrPct >= 0 ? '+' : ''}${chemo.clean.naiveErrPct.toFixed(1)}%)`);
console.log(`  • [Clean 0 mV]  PCR (850 pt)   : ${chemo.clean.est.daNm.toFixed(1)} nM DA (Err=${chemo.clean.pcrDaErrPct >= 0 ? '+' : ''}${chemo.clean.pcrDaErrPct.toFixed(2)}%) | Q=${chemo.clean.qStatNa2.toFixed(4)} (${chemo.clean.qRatio.toFixed(2)}x Q_a) -> ${chemo.clean.status}`);
console.log(`  • [Drift +40mV] PCR (850 pt)   : ${chemo.drift40mV.est.daNm.toFixed(1)} nM DA (Err=${chemo.drift40mV.pcrDaErrPct >= 0 ? '+' : ''}${chemo.drift40mV.pcrDaErrPct.toFixed(1)}%) | Q=${chemo.drift40mV.qStatNa2.toFixed(4)} (${chemo.drift40mV.qRatio.toFixed(1)}x Q_a) -> ${chemo.drift40mV.status}`);

console.log('\n[3] 30-Second 2-State Vesicle-Depletion + DAT Closed-Loop DBS Race (100 ms Lag)');
[dbsRace.openLoop, dbsRace.pi, dbsRace.mpc].forEach(c => {
  console.log(
    `  • ${c.mode.padEnd(10)} | RMSE=${c.rmseNm.toFixed(2).padStart(5)} nM | Overshoot=+${c.peakOvershootNm.toFixed(1).padStart(4)} nM | ` +
    `Min VesPool=${(c.minVesPool * 100).toFixed(1).padStart(4)}% | ChargeSaved=${c.energySavedPct.toFixed(1).padStart(4)}% | ` +
    `Max D=${c.maxChargeDensityUcCm2.toFixed(1)} uC/cm2 (k=${c.maxShannonK.toFixed(2)}, ${c.coganSafe ? 'COGAN SAFE' : 'EXCEEDS'})`
  );
});

// Self-verifying assertions
const checks = [
  ['GAIN 2 ABS OFF linear', swGain2NoAbs.saturatedSamples === 0],
  ['GAIN 3 ABS OFF clips', swGain3NoAbs.saturatedSamples > 1000],
  ['GAIN 3 ABS ON linear', swGain3Abs.saturatedSamples === 0],
  ['GAIN 2 5kHz analog noise ~38.6 pA_rms', Math.abs(canonicalGainTable[2].noise5kAnalogPa - 38.6) < 2.0],
  ['GAIN 3 1.5kHz digital LPF noise ~11.2 pA_rms', Math.abs(canonicalGainTable[3].noise1p5kLpfPa - 11.2) < 1.5],
  ['All 4 GAIN phase margins > 75 deg', canonicalGainTable.every(r => r.pmDeg > 75)],
  ['Clean mix passes Keithley Q <= Q_alpha', chemo.clean.valid === true],
  ['Clean mix PCR DA error < 3%', Math.abs(chemo.clean.pcrDaErrPct) < 3.0],
  ['+40 mV Ag/AgCl drift trips CALIBRATION INVALID', chemo.drift40mV.valid === false && chemo.drift40mV.status === 'CALIBRATION INVALID'],
  ['MPC beats Open-Loop & PI in RMSE', dbsRace.mpc.rmseNm < dbsRace.pi.rmseNm && dbsRace.mpc.rmseNm < dbsRace.openLoop.rmseNm],
  ['MPC & PI Cogan PtIr safe (<= 150 uC/cm2)', dbsRace.mpc.coganSafe && dbsRace.pi.coganSafe]
];

const failed = checks.filter(([, ok]) => !ok);
if (failed.length > 0) {
  console.error('\nFAILED VERIFICATION CHECKS:');
  failed.forEach(([label]) => console.error(`  ✗ ${label}`));
  process.exit(1);
}
console.log(`\nALL ${checks.length}/${checks.length} VERIFICATION CHECKS PASSED ✓`);

const outPath = path.join(__dirname, 'sim_results.json');
fs.writeFileSync(outPath, JSON.stringify({
  canonicalGainTable,
  hardwareComparison: [
    { mode: 'GAIN 2 (4.02 MΩ, ABS OFF)', minV: Number(swGain2NoAbs.minVAdc.toFixed(3)), maxV: Number(swGain2NoAbs.maxVAdc.toFixed(3)), clipped: swGain2NoAbs.saturatedSamples, noise5kPa: Number(swGain2NoAbs.rmsNoise5kPa.toFixed(1)), noise1p5kPa: Number(swGain2NoAbs.rmsNoise1p5kPa.toFixed(1)) },
    { mode: 'GAIN 3 (10.0 MΩ, ABS OFF)', minV: Number(swGain3NoAbs.minVAdc.toFixed(3)), maxV: Number(swGain3NoAbs.maxVAdc.toFixed(3)), clipped: swGain3NoAbs.saturatedSamples, noise5kPa: Number(swGain3NoAbs.rmsNoise5kPa.toFixed(1)), noise1p5kPa: Number(swGain3NoAbs.rmsNoise1p5kPa.toFixed(1)) },
    { mode: 'GAIN 3 (10.0 MΩ, ABS ON)',  minV: Number(swGain3Abs.minVAdc.toFixed(3)),   maxV: Number(swGain3Abs.maxVAdc.toFixed(3)),   clipped: swGain3Abs.saturatedSamples,   noise5kPa: Number(swGain3Abs.rmsNoise5kPa.toFixed(1)),   noise1p5kPa: Number(swGain3Abs.rmsNoise1p5kPa.toFixed(1)) }
  ],
  chemometrics: {
    truth: chemo.truth,
    qAlphaNa2: Number(chemo.qAlphaNa2.toFixed(5)),
    clean: {
      naiveDaNm: Number(chemo.clean.naiveDaNm.toFixed(2)),
      pcrDaNm: Number(chemo.clean.est.daNm.toFixed(2)),
      qStatNa2: Number(chemo.clean.qStatNa2.toFixed(5)),
      status: chemo.clean.status
    },
    drift40mV: {
      refDriftMv: 40.0,
      pcrDaNm: Number(chemo.drift40mV.est.daNm.toFixed(2)),
      qStatNa2: Number(chemo.drift40mV.qStatNa2.toFixed(5)),
      qRatio: Number(chemo.drift40mV.qRatio.toFixed(2)),
      status: chemo.drift40mV.status
    }
  },
  closedLoopDbsRace: {
    setpointNm: dbsRace.setpointNm,
    coganLimitUcCm2: dbsRace.coganLimitUcCm2,
    openLoop: { rmseNm: dbsRace.openLoop.rmseNm, peakOvershootNm: dbsRace.openLoop.peakOvershootNm, minVesPool: dbsRace.openLoop.minVesPool, energySavedPct: dbsRace.openLoop.energySavedPct, maxChargeDensityUcCm2: dbsRace.openLoop.maxChargeDensityUcCm2 },
    pi: { rmseNm: dbsRace.pi.rmseNm, peakOvershootNm: dbsRace.pi.peakOvershootNm, minVesPool: dbsRace.pi.minVesPool, energySavedPct: dbsRace.pi.energySavedPct, maxChargeDensityUcCm2: dbsRace.pi.maxChargeDensityUcCm2 },
    mpc: { rmseNm: dbsRace.mpc.rmseNm, peakOvershootNm: dbsRace.mpc.peakOvershootNm, minVesPool: dbsRace.mpc.minVesPool, energySavedPct: dbsRace.mpc.energySavedPct, maxChargeDensityUcCm2: dbsRace.mpc.maxChargeDensityUcCm2 }
  }
}, null, 2));
console.log(`Saved full verification telemetry -> ${outPath}`);
