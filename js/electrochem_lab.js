// =========================================================================
// Electrochemistry & Module 2/3 Physics Engine (js/electrochem_lab.js)
// Strictly monochrome Slate + single Deep Muted Teal (#0f766e / #2dd4bf)
// Bilingual TH/EN via t(th, en), i18nRefreshHooks, and themeRefreshHooks
// =========================================================================

// -------------------------------------------------------------------------
// Safe Fallbacks (allows standalone unit testing in Node.js without DOM)
// -------------------------------------------------------------------------
function _elT(th, en) {
  return typeof t === 'function' ? t(th, en) : en;
}

function _elChartColors() {
  if (typeof getChartThemeColors === 'function') {
    return getChartThemeColors();
  }
  return {
    grid: '#e2e8f0',
    tick: '#475569',
    title: '#64748b',
    legend: '#334155',
    tooltipBg: '#ffffff',
    tooltipTitle: '#0f172a',
    tooltipBody: '#334155',
    tooltipBorder: '#cbd5e1',
    inkTrace: '#1e293b',
    inkFill: 'rgba(30, 41, 59, 0.07)',
    mutedTrace: '#94a3b8',
    tealTrace: '#0f766e',
    tealFill: 'rgba(15, 118, 110, 0.10)'
  };
}

function _elApplyTheme(chart, c) {
  if (!chart) return;
  if (chart.options.plugins && chart.options.plugins.legend && chart.options.plugins.legend.labels) {
    chart.options.plugins.legend.labels.color = c.legend;
  }
  if (chart.options.plugins && chart.options.plugins.tooltip) {
    chart.options.plugins.tooltip.backgroundColor = c.tooltipBg;
    chart.options.plugins.tooltip.titleColor = c.tooltipTitle;
    chart.options.plugins.tooltip.bodyColor = c.tooltipBody;
    chart.options.plugins.tooltip.borderColor = c.tooltipBorder;
  }
  ['x', 'y'].forEach(axis => {
    const sc = chart.options.scales && chart.options.scales[axis];
    if (!sc) return;
    if (sc.ticks) sc.ticks.color = c.tick;
    if (sc.grid) sc.grid.color = c.grid;
    if (sc.title) sc.title.color = c.title;
  });
  chart.update();
}

function _elRegisterI18n(fn) {
  if (typeof i18nRefreshHooks !== 'undefined' && Array.isArray(i18nRefreshHooks)) {
    i18nRefreshHooks.push(fn);
  }
}

function _elRegisterTheme(fn) {
  if (typeof themeRefreshHooks !== 'undefined' && Array.isArray(themeRefreshHooks)) {
    themeRefreshHooks.push(fn);
  }
}

// =========================================================================
// Paradigm 05 Bilingual Data Objects: Electrochemical Aptamer-Based (E-AB) SWV
// =========================================================================
const EAB_PARADIGM_TH = {
  id: 'eab-swv',
  code: 'PARADIGM 05 · Electrochemical Aptamer-Based (E-AB) SWV',
  name: 'E-AB Sensor (Redox-Tagged Aptamer SWV)',
  analytes: 'DA, 5-HT, NE, Cortisol, Vancomycin, Non-Electroactive Small Molecules',
  resolution: '1–5 s (Dual-Frequency SWV) · Ø 25–75 µm Au/Carbon',
  lod: '100 pM – 10 nM (ในเลือดและ CSF ที่ความเข้มข้นไอออนสูง)',
  mechanism: 'ตรึงสาย DNA Aptamer ที่ติดฉลากรีดอกซ์ Methylene Blue (MB) บนผิวขั้วไฟฟ้า เมื่อจับสารเป้าหมาย สาย Aptamer จะพับตัวเปลี่ยนระยะห่างและอัตราการถ่ายโอนอิเล็กตรอน (k_ET) ซึ่งวัดด้วย Square-Wave Voltammetry สองความถี่ (KDM) จึงไม่ถูกจำกัดด้วยความยาวดีบาย λ_D ≈ 0.7 nm',
  limitation: 'เกิดการเสื่อมสลายของชั้นประกอบตัวเอง (SAM) และเอนไซม์ Nuclease ย่อยสลายสาย DNA ในช่วงหลายวันถึงสัปดาห์ (ต้องใช้ L-DNA หรือไฮโดรเจลป้องกัน)',
  clinical: 'เทคโนโลยีแนวหน้าปี 2024–2026 ที่ทำงานได้จริงในเลือดเต็มส่วนและเนื้อเยื่อสมองแบบไร้ไวรัส รองรับการตรวจวัดยาและสารสื่อประสาทที่ไม่เกิดรีดอกซ์โดยตรง'
};

const EAB_PARADIGM_EN = {
  id: 'eab-swv',
  code: 'PARADIGM 05 · Electrochemical Aptamer-Based (E-AB) SWV',
  name: 'E-AB Sensor (Redox-Tagged Aptamer SWV)',
  analytes: 'DA, 5-HT, NE, Cortisol, Vancomycin, Non-Electroactive Small Molecules',
  resolution: '1–5 s (Dual-Frequency SWV) · Ø 25–75 µm Au/Carbon',
  lod: '100 pM – 10 nM (in undiluted whole blood & CSF)',
  mechanism: 'Immobilizes methylene-blue (MB) redox-tagged DNA aptamers on Au/carbon microelectrodes. Target binding induces conformational folding that modulates electron-transfer kinetics (k_ET), interrogated via dual-frequency Kinetic Differential Measurement (KDM) SWV—completely bypassing the λ_D ≈ 0.7 nm Debye screening limit.',
  limitation: 'Self-assembled monolayer (SAM) desorption and endogenous nuclease cleavage limit multi-week longevity without L-DNA or protective zwitterionic hydrogels.',
  clinical: 'Major 2024–2026 frontier paradigm operating reagent-free in undiluted blood and brain tissue with zero viral gene delivery.'
};

// =========================================================================
// 1. Coupled Adsorption + Butler-Volmer + iR_u Ohmic Drop + Diffusion FSCV Engine
// =========================================================================
function _buildWaveformSchedule(waveform, scanRate, eHold, steps) {
  const v = Math.max(50, Number(scanRate) || 400);
  const holdClamped = Math.max(-0.6, Math.min(0.25, Number(eHold)));
  const segs = [];

  if (waveform === 'da_ext') {
    const eMin = Math.min(-0.1, holdClamped);
    segs.push({ e0: eMin, e1: 1.4, rate: v });
    segs.push({ e0: 1.4, e1: eMin, rate: v });
  } else if (waveform === 'ht_jackson') {
    // Jackson 5-HT N-shaped waveform: +0.2 -> +1.0 -> -0.1 -> +0.2 V
    const eStart = 0.2;
    segs.push({ e0: eStart, e1: 1.0, rate: v });
    segs.push({ e0: 1.0, e1: -0.1, rate: v });
    segs.push({ e0: -0.1, e1: eStart, rate: v });
  } else if (waveform === 'steered') {
    // Steered FSCV: slows dV/dt around DA oxidation window (+0.45..+0.78 V) to suppress I_BG
    const eMin = Math.min(-0.1, holdClamped);
    segs.push({ e0: eMin, e1: 0.45, rate: v });
    segs.push({ e0: 0.45, e1: 0.78, rate: v * 0.28 });
    segs.push({ e0: 0.78, e1: 1.3, rate: v });
    segs.push({ e0: 1.3, e1: eMin, rate: v });
  } else {
    // Standard DA Triangle: eHold (-0.4 V) -> +1.3 V -> eHold
    const eMin = Math.min(-0.1, holdClamped);
    segs.push({ e0: eMin, e1: 1.3, rate: v });
    segs.push({ e0: 1.3, e1: eMin, rate: v });
  }

  let totalTime = 0;
  const segTimes = segs.map(s => {
    const dt = Math.abs(s.e1 - s.e0) / s.rate;
    const t0 = totalTime;
    totalTime += dt;
    return { ...s, t0, t1: totalTime, dt, slope: (s.e1 >= s.e0 ? 1 : -1) * s.rate };
  });

  function evalAt(tSec) {
    const tc = Math.max(0, Math.min(totalTime, tSec));
    for (let i = 0; i < segTimes.length; i++) {
      const s = segTimes[i];
      if (tc <= s.t1 || i === segTimes.length - 1) {
        const local = Math.max(0, Math.min(s.dt, tc - s.t0));
        const eApp = s.e0 + s.slope * local;
        return { eApp, dEdt: s.slope };
      }
    }
    const last = segTimes[segTimes.length - 1];
    return { eApp: last.e1, dEdt: last.slope };
  }

  return { totalTime, evalAt, segTimes, steps };
}

function computeFscvWaveformsV2(params = {}) {
  const scanRate = Math.max(50, Math.min(2000, Number(params.scanRate ?? 400)));
  const cdl = Math.max(0.1, Math.min(10, Number(params.cdl ?? 1.0))); // nF
  const conc = Math.max(0, Number(params.conc ?? 1000)); // nM
  const k0 = Math.max(0.0005, Math.min(0.2, Number(params.k0 ?? 0.035))); // cm/s
  const ruKohm = Math.max(1, Math.min(500, Number(params.ruKohm ?? 50))); // kOhm
  const waveform = params.waveform || 'da_std';
  const defaultHold = waveform === 'ht_jackson' ? 0.2 : -0.4;
  const eHold = params.eHold !== undefined && params.eHold !== null ? Number(params.eHold) : defaultHold;
  const fRep = Math.max(1, Math.min(120, Number(params.fRep ?? 10))); // Hz

  const steps = 160;
  const subSteps = 6;
  const sched = _buildWaveformSchedule(waveform, scanRate, eHold, steps);
  const dtOut = sched.totalTime / steps;
  const dtSub = dtOut / subSteps;

  // Electrochemistry constants (37 C physiological brain tissue)
  const is5HT = waveform === 'ht_jackson';
  const isExt = waveform === 'da_ext';
  const fRT = 37.45; // F / (R * T) at 310 K [V^-1]
  const alphaOx = is5HT ? 0.36 : 0.34; // Effective RDS transfer coefficient
  const alphaRed = is5HT ? 0.33 : 0.32;
  const eFormal = is5HT ? 0.36 : 0.21;

  // Holding-time & holding-potential Langmuir pre-adsorption (Bath & Wightman 2000)
  const tHold = Math.max(0.0005, (1.0 / fRep) - sched.totalTime);
  const concUm = conc / 1000.0;
  const kdUm = is5HT ? 1.8 : 2.8;
  const holdRef = is5HT ? 0.2 : -0.4;
  // More negative holding potential attracts protonated catecholamine/indolamine cations
  const holdAffinity = Math.max(0.30, Math.min(1.85, Math.exp(-1.45 * (eHold - holdRef))));
  const kLang = (1.0 / kdUm) * holdAffinity;
  const thetaEq = (concUm * kLang) / (1.0 + concUm * kLang);
  const tauAds = is5HT ? 0.025 : 0.032; // s, explains bare CFME roll-off at 60-90 Hz
  const holdFrac = 1.0 - Math.exp(-tHold / tauAds);
  const extActivation = isExt ? 1.22 : 1.0;
  const siteCleanliness = Math.pow(Math.min(1.15, k0 / 0.035), 0.48);

  // Initial surface coverages at start of sweep
  let thetaDA = thetaEq * holdFrac * siteCleanliness * extActivation;
  let thetaDOQ = 0.0;

  // Surface rate constants: K_DOQ << K_DA => rapid DOQ desorption mid-sweep
  const ksRef = is5HT ? 145.0 : 58.0; // s^-1 at k0 = 0.035 cm/s
  const ks = ksRef * (k0 / 0.035);
  const kDesDOQ = is5HT ? 130.0 : 95.0; // s^-1 (~10x weaker DOQ affinity than DA)
  const kDesDA = 9.0; // s^-1

  // Calibrated surface charge capacity Q_max (nC) so 1 uM DA @ 400 V/s clean CFME gives ~13-14 nA peak
  const qMaxAdsNc = (is5HT ? 0.014 : 0.021) * (cdl / 1.0);

  // Diffusion layer state (semi-infinite Cottrell depletion + Butler-Volmer flux)
  let cSurfRed = concUm; // uM
  let cSurfOx = 0.0;     // uM
  const tauDiff = 0.0014; // s, effective cylindrical microelectrode diffusion relaxation
  const iDiffScale = (is5HT ? 0.45 : 0.48) * Math.sqrt(scanRate / 400.0) * (cdl / 1.0);

  // Capacitive RC background state (tau_RC = R_u * C_dl)
  const tauRc = Math.max(1.5e-5, (ruKohm * 1e3) * (cdl * 1e-9)); // seconds
  let iCap = 0.0; // nA
  let iFarPrev = 0.0; // nA

  const sweepLabels = [];
  const bgSeries = [];
  const totalSeries = [];
  const cvLoopPoints = [];

  let peakOx = -Infinity;
  let peakRed = Infinity;
  let epa = eFormal + 0.39;
  let epc = eFormal - 0.41;
  let peakAdsMag = 0;
  let peakDiffMag = 0;
  let maxIrDropMv = 0;

  for (let i = 0; i <= steps; i++) {
    const tOut = i * dtOut;

    if (i > 0) {
      for (let s = 0; s < subSteps; s++) {
        const tCur = (i - 1) * dtOut + (s + 0.5) * dtSub;
        const { eApp, dEdt } = sched.evalAt(tCur);

        // Potential-dependent pseudocapacitance of carbon surface oxides
        const cdlEff = cdl * (1.0 + 0.14 * Math.max(-0.5, eApp + 0.4));
        const iCapTarget = cdlEff * dEdt; // nF * V/s = nA
        // Exact exponential Euler update for RC background current
        const rcDecay = Math.exp(-dtSub / tauRc);
        iCap = iCapTarget + (iCap - iCapTarget) * rcDecay;

        // Uncompensated tissue resistance iR_u ohmic drop: 1 nA * 1 kOhm = 1e-6 V = 0.001 mV
        const iTotPrev = iCap + iFarPrev;
        const irDropV = iTotPrev * ruKohm * 1e-6;
        const irDropMvCur = Math.abs(irDropV) * 1000.0;
        if (irDropMvCur > maxIrDropMv) maxIrDropMv = irDropMvCur;

        const eEff = eApp - irDropV;
        const eta = eEff - eFormal;

        // Butler-Volmer surface kinetics (clamped exponents for numerical safety)
        const expOx = Math.exp(Math.max(-20, Math.min(18, alphaOx * fRT * eta)));
        const expRed = Math.exp(Math.max(-20, Math.min(18, -alphaRed * fRT * eta)));
        const kOx = ks * expOx;
        const kRed = ks * expRed;

        // Semi-implicit analytical update of coupled (thetaDA, thetaDOQ) ODEs
        // d(thetaDA)/dt  = -(kOx + kDesDA)*thetaDA + kRed*thetaDOQ + kDesDA*thetaEq*siteCleanliness
        // d(thetaDOQ)/dt =  kOx*thetaDA - (kRed + kDesDOQ)*thetaDOQ
        const a11 = 1.0 + dtSub * (kOx + kDesDA);
        const a12 = -dtSub * kRed;
        const a21 = -dtSub * kOx;
        const a22 = 1.0 + dtSub * (kRed + kDesDOQ);
        const det = a11 * a22 - a12 * a21;
        const b1 = thetaDA + dtSub * kDesDA * thetaEq * siteCleanliness * 0.25;
        const b2 = thetaDOQ;

        const nextDA = Math.max(0, (a22 * b1 - a12 * b2) / det);
        const nextDOQ = Math.max(0, (-a21 * b1 + a11 * b2) / det);

        const netSurfRate = (kOx * nextDA - kRed * nextDOQ); // s^-1
        const iAds = qMaxAdsNc * netSurfRate; // nC * s^-1 = nA

        thetaDA = nextDA;
        thetaDOQ = nextDOQ;

        // Coupled solution diffusion (Butler-Volmer flux + Cottrell depletion tail)
        const kDiffOx = 0.65 * kOx;
        const kDiffRed = 0.55 * kRed;
        const flux = (kDiffOx * cSurfRed - kDiffRed * cSurfOx) / (1.0 + dtSub * (kDiffOx + kDiffRed));
        const dC = flux * dtSub;
        cSurfRed = Math.max(0, cSurfRed - dC + ((concUm - cSurfRed) / tauDiff) * dtSub);
        cSurfOx = Math.max(0, cSurfOx + dC - (cSurfOx / (tauDiff * 1.4)) * dtSub);

        const iDiff = iDiffScale * (flux / Math.max(120.0, 280.0 * (scanRate / 400.0)));
        iFarPrev = iAds + iDiff;

        if (iAds > peakAdsMag) peakAdsMag = iAds;
        if (iDiff > peakDiffMag) peakDiffMag = iDiff;
      }
    }

    const { eApp } = sched.evalAt(tOut);
    const iFarOut = i === 0 ? 0.0 : iFarPrev;
    const iCapOut = iCap;

    if (iFarOut > peakOx) {
      peakOx = iFarOut;
      epa = eApp;
    }
    if (iFarOut < peakRed) {
      peakRed = iFarOut;
      epc = eApp;
    }

    sweepLabels.push(eApp.toFixed(2) + ' V');
    bgSeries.push(Number(iCapOut.toFixed(2)));
    totalSeries.push(Number((iCapOut + iFarOut).toFixed(2)));
    cvLoopPoints.push({
      x: Number(eApp.toFixed(3)),
      y: Number(iFarOut.toFixed(3))
    });
  }

  if (!isFinite(peakOx) || peakOx < 0) peakOx = 0;
  if (!isFinite(peakRed) || peakRed > 0) peakRed = 0;

  const adsFraction = (peakAdsMag + peakDiffMag) > 1e-6
    ? peakAdsMag / (peakAdsMag + peakDiffMag)
    : 0.72;
  const alphaExp = 0.5 + 0.5 * adsFraction;
  const ibgNominal = cdl * scanRate;
  const deltaEpMv = Math.abs(epa - epc) * 1000.0;

  return {
    sweepLabels,
    bgSeries,
    totalSeries,
    cvLoopPoints,
    peakOx: Number(peakOx.toFixed(3)),
    peakRed: Number(peakRed.toFixed(3)),
    ibgNominal: Number(ibgNominal.toFixed(2)),
    deltaEpMv: Number(deltaEpMv.toFixed(1)),
    epa: Number(epa.toFixed(3)),
    epc: Number(epc.toFixed(3)),
    adsFraction: Number(adsFraction.toFixed(3)),
    alphaExp: Number(alphaExp.toFixed(3)),
    irDropMv: Number(maxIrDropMv.toFixed(1))
  };
}

// =========================================================================
// 2. Multi-Analyte Interferent & Live PCR Deconvolution Lab
// =========================================================================
function _solve3x3(A, b) {
  // Gaussian elimination with partial pivoting for 3x3 normal equations
  const M = [
    [A[0][0], A[0][1], A[0][2], b[0]],
    [A[1][0], A[1][1], A[1][2], b[1]],
    [A[2][0], A[2][1], A[2][2], b[2]]
  ];
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    const tmp = M[col];
    M[col] = M[pivot];
    M[pivot] = tmp;
    const diag = M[col][col];
    if (Math.abs(diag) < 1e-12) return [0, 0, 0];
    for (let r = col + 1; r < 3; r++) {
      const factor = M[r][col] / diag;
      for (let c = col; c < 4; c++) M[r][c] -= factor * M[col][c];
    }
  }
  const x = [0, 0, 0];
  for (let r = 2; r >= 0; r--) {
    let sum = M[r][3];
    for (let c = r + 1; c < 3; c++) sum -= M[r][c] * x[c];
    x[r] = sum / M[r][r];
  }
  return x;
}

function _buildPcrBasisGrid() {
  const N = 120;
  const potentials = [];
  const dirs = [];
  for (let i = 0; i <= N; i++) {
    const frac = i / N;
    if (frac <= 0.5) {
      potentials.push(-0.4 + (frac / 0.5) * 1.7);
      dirs.push(1);
    } else {
      potentials.push(1.3 - ((frac - 0.5) / 0.5) * 1.7);
      dirs.push(-1);
    }
  }

  // Asymmetric skewed peak helper (Butler-Volmer rise + Cottrell tail)
  function asymPeak(E, ep, sigRise, sigTail, dir) {
    const d = (E - ep) * dir;
    const sig = d < 0 ? sigRise : sigTail;
    return Math.exp(-Math.pow(d / sig, 2));
  }

  // Unit basis vectors evaluated at potential E_shifted = E - driftV
  function evalBasis(driftV) {
    const da = [];
    const ph = [];
    const ht = [];
    const aa = [];

    for (let i = 0; i <= N; i++) {
      const E = potentials[i] - driftV;
      const dir = dirs[i];

      // DA unit basis: 1000 nM (1 uM) -> ~13.0 nA ox @ +0.60 V, ~-8.2 nA red @ -0.20 V
      const vDa = dir === 1
        ? 13.0 * asymPeak(E, 0.60, 0.13, 0.21, 1)
        : -8.2 * asymPeak(E, -0.20, 0.15, 0.23, -1);

      // Delta-pH unit basis (+0.1 pH unit -> classic C-shaped biphasic surface oxide CV)
      const vPh = dir === 1
        ? (-5.4 * Math.exp(-Math.pow((E - 0.22) / 0.22, 2)) + 3.2 * Math.exp(-Math.pow((E - 0.85) / 0.28, 2)))
        : (4.8 * Math.exp(-Math.pow((E - (-0.05)) / 0.24, 2)) - 2.6 * Math.exp(-Math.pow((E - 0.62) / 0.26, 2)));

      // 5-HT unit basis: 1000 nM (1 uM) -> sharper ox @ +0.68 V, red @ -0.02 V
      const vHt = dir === 1
        ? (16.5 * asymPeak(E, 0.68, 0.10, 0.17, 1) + 2.4 * Math.exp(-Math.pow((E - 1.05) / 0.16, 2)))
        : (-9.8 * asymPeak(E, -0.02, 0.12, 0.18, -1));

      // Ascorbic Acid (AA) unit basis: 100 uM -> broad irreversible anodic wave @ +0.44 V
      const vAa = dir === 1
        ? 2.2 * asymPeak(E, 0.44, 0.24, 0.36, 1)
        : 0.25 * Math.exp(-Math.pow((E - 0.50) / 0.32, 2));

      da.push(vDa);
      ph.push(vPh);
      ht.push(vHt);
      aa.push(vAa);
    }
    return { da, ph, ht, aa };
  }

  return { N, potentials, dirs, evalBasis };
}

function initPcrDeconvLab(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const grid = _buildPcrBasisGrid();
  const refBasis = grid.evalBasis(0); // Unshifted training set: [DA, dpH, 5-HT]

  // Precompute normal matrix G = A^T A for 3-component PCR training basis (DA, dpH, 5-HT)
  const Acols = [refBasis.da, refBasis.ph, refBasis.ht];
  const G = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0]
  ];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let i = 0; i <= grid.N; i++) s += Acols[r][i] * Acols[c][i];
      G[r][c] = s;
    }
  }

  // Index nearest +0.60 V on anodic sweep for naive peak-height comparison
  let idxOxDa = 0;
  let bestDist = Infinity;
  for (let i = 0; i <= grid.N / 2; i++) {
    const d = Math.abs(grid.potentials[i] - 0.60);
    if (d < bestDist) {
      bestDist = d;
      idxOxDa = i;
    }
  }
  const daSensitivityAtOx = refBasis.da[idxOxDa]; // nA per uM

  // State
  const state = {
    da: 500,     // nM
    dph: 0.08,   // pH units
    ht: 100,     // nM
    aa: 120,     // uM
    drift: 0     // mV
  };

  let pcrChart = null;
  let resChart = null;

  function buildShell() {
    container.innerHTML = `
      <div class="clinical-card p-5 sm:p-6 space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div class="space-y-1">
            <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#f8fafc] border border-slate-200 text-[#0f766e] text-[11px] font-medium" data-pcr-el="badge"></div>
            <h3 class="text-base sm:text-lg font-medium text-[#0f172a]" data-pcr-el="title"></h3>
            <p class="text-xs text-[#64748b] max-w-3xl" data-pcr-el="subtitle"></p>
          </div>
          <div class="flex flex-wrap items-center gap-1.5" data-pcr-el="presets"></div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <!-- Controls Column -->
          <div class="lg:col-span-4 space-y-3.5 bg-[#f8fafc] border border-slate-200 rounded-xl p-4">
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <label class="text-[#334155] font-medium" data-pcr-el="lbl-da"></label>
                <span class="font-mono-tech text-[#0f766e] font-medium" id="${containerId}-val-da">500 nM</span>
              </div>
              <input id="${containerId}-sl-da" type="range" min="0" max="2000" step="25" value="500" class="w-full" />
            </div>

            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <label class="text-[#334155] font-medium" data-pcr-el="lbl-ph"></label>
                <span class="font-mono-tech text-[#0f172a] font-medium" id="${containerId}-val-ph">+0.08</span>
              </div>
              <input id="${containerId}-sl-ph" type="range" min="-0.20" max="0.20" step="0.01" value="0.08" class="w-full" />
            </div>

            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <label class="text-[#334155] font-medium" data-pcr-el="lbl-ht"></label>
                <span class="font-mono-tech text-[#0f172a] font-medium" id="${containerId}-val-ht">100 nM</span>
              </div>
              <input id="${containerId}-sl-ht" type="range" min="0" max="500" step="10" value="100" class="w-full" />
            </div>

            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <label class="text-[#334155] font-medium" data-pcr-el="lbl-aa"></label>
                <span class="font-mono-tech text-[#0f172a] font-medium" id="${containerId}-val-aa">120 µM</span>
              </div>
              <input id="${containerId}-sl-aa" type="range" min="0" max="400" step="10" value="120" class="w-full" />
            </div>

            <div class="space-y-1 pt-2 border-t border-slate-200">
              <div class="flex justify-between text-xs">
                <label class="text-[#334155] font-medium" data-pcr-el="lbl-drift"></label>
                <span class="font-mono-tech text-[#0f766e] font-medium" id="${containerId}-val-drift">0 mV</span>
              </div>
              <input id="${containerId}-sl-drift" type="range" min="-150" max="150" step="5" value="0" class="w-full" />
            </div>

            <!-- Live Keithley Q vs Q_alpha Badge -->
            <div class="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-medium text-[#475569]" data-pcr-el="q-title"></span>
                <span id="${containerId}-q-badge" class="px-2 py-0.5 rounded font-mono-tech text-[11px] font-medium"></span>
              </div>
              <div class="grid grid-cols-2 gap-2 text-xs font-mono-tech">
                <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-2">
                  <div class="text-[10px] text-[#64748b]">Q (Residual)</div>
                  <div id="${containerId}-q-val" class="text-sm font-medium text-[#0f172a]">0.0 nA²</div>
                </div>
                <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-2">
                  <div class="text-[10px] text-[#64748b]">Q_α (95% Limit)</div>
                  <div id="${containerId}-qa-val" class="text-sm font-medium text-[#0f766e]">18.5 nA²</div>
                </div>
              </div>
              <p id="${containerId}-q-note" class="text-[11px] text-[#64748b] leading-relaxed"></p>
            </div>
          </div>

          <!-- Charts & Metrics Column -->
          <div class="lg:col-span-8 space-y-4">
            <!-- Comparison KPIs -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
                <div class="text-[11px] text-[#64748b]" data-pcr-el="kpi-true"></div>
                <div id="${containerId}-kpi-true" class="text-lg font-mono-tech font-medium text-[#0f172a] mt-0.5">500 nM</div>
                <div class="text-[11px] text-[#64748b] font-mono-tech" id="${containerId}-kpi-sub-true"></div>
              </div>
              <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
                <div class="text-[11px] text-[#64748b]" data-pcr-el="kpi-pcr"></div>
                <div id="${containerId}-kpi-pcr" class="text-lg font-mono-tech font-medium text-[#0f766e] mt-0.5">—</div>
                <div class="text-[11px] font-mono-tech text-[#475569]" id="${containerId}-kpi-pcr-err"></div>
              </div>
              <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
                <div class="text-[11px] text-[#64748b]" data-pcr-el="kpi-naive"></div>
                <div id="${containerId}-kpi-naive" class="text-lg font-mono-tech font-medium text-[#0f172a] mt-0.5">—</div>
                <div class="text-[11px] font-mono-tech text-[#64748b]" id="${containerId}-kpi-naive-err"></div>
              </div>
            </div>

            <!-- Main Composite vs Basis Chart -->
            <div class="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-medium text-[#0f172a]" data-pcr-el="chart1-title"></div>
                <span class="formula-pill text-[11px]" id="${containerId}-sdbr-pill"></span>
              </div>
              <div class="chart-box">
                <canvas id="${containerId}-cv-chart"></canvas>
              </div>
            </div>

            <!-- Residual Vector Chart -->
            <div class="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div class="text-xs font-medium text-[#0f172a]" data-pcr-el="chart2-title"></div>
              <div class="chart-box-sm">
                <canvas id="${containerId}-res-chart"></canvas>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  buildShell();

  const c = _elChartColors();
  const cvCtx = document.getElementById(`${containerId}-cv-chart`).getContext('2d');
  pcrChart = new Chart(cvCtx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Composite CV',
          data: [],
          showLine: true,
          borderColor: c.inkTrace,
          backgroundColor: 'transparent',
          borderWidth: 2.3,
          pointRadius: 0,
          tension: 0.2
        },
        {
          label: 'PCR Fit',
          data: [],
          showLine: true,
          borderColor: c.tealTrace,
          backgroundColor: 'transparent',
          borderDash: [6, 4],
          borderWidth: 2.0,
          pointRadius: 0,
          tension: 0.2
        },
        {
          label: 'DA Component',
          data: [],
          showLine: true,
          borderColor: c.tealTrace,
          backgroundColor: c.tealFill,
          borderWidth: 1.2,
          pointRadius: 0,
          fill: false,
          tension: 0.2
        },
        {
          label: 'Interferents (ΔpH + 5-HT + AA)',
          data: [],
          showLine: true,
          borderColor: c.mutedTrace,
          borderDash: [2, 3],
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { labels: { font: { size: 11 }, boxWidth: 14, color: c.legend } },
        tooltip: {
          backgroundColor: c.tooltipBg,
          titleColor: c.tooltipTitle,
          bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder,
          borderWidth: 1,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(2)} nA @ ${ctx.parsed.x.toFixed(2)} V`
          }
        }
      },
      scales: {
        x: {
          type: 'linear',
          min: -0.45,
          max: 1.35,
          ticks: { font: { size: 10 }, color: c.tick },
          grid: { color: c.grid },
          title: { display: true, text: 'Potential E (V vs. Ag/AgCl)', font: { size: 10 }, color: c.title }
        },
        y: {
          ticks: { font: { size: 10 }, color: c.tick },
          grid: { color: c.grid },
          title: { display: true, text: 'Current ΔI (nA)', font: { size: 10 }, color: c.title }
        }
      }
    }
  });

  const resCtx = document.getElementById(`${containerId}-res-chart`).getContext('2d');
  resChart = new Chart(resCtx, {
    type: 'line',
    data: {
      labels: grid.potentials.map(v => v.toFixed(2) + ' V'),
      datasets: [
        {
          label: 'Residual e = V_meas - V_PCR',
          data: [],
          borderColor: c.inkTrace,
          backgroundColor: c.inkFill,
          borderWidth: 1.8,
          pointRadius: 0,
          fill: true,
          tension: 0.2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { labels: { font: { size: 11 }, boxWidth: 12, color: c.legend } },
        tooltip: {
          backgroundColor: c.tooltipBg,
          titleColor: c.tooltipTitle,
          bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder,
          borderWidth: 1
        }
      },
      scales: {
        x: {
          ticks: { maxTicksLimit: 8, font: { size: 10 }, color: c.tick },
          grid: { color: c.grid }
        },
        y: {
          ticks: { font: { size: 10 }, color: c.tick },
          grid: { color: c.grid },
          title: { display: true, text: 'Residual (nA)', font: { size: 10 }, color: c.title }
        }
      }
    }
  });

  const presets = [
    { id: 'pure', th: 'DA บริสุทธิ์', en: 'Pure DA', da: 600, dph: 0.0, ht: 0, aa: 0, drift: 0 },
    { id: 'striatum', th: 'สารผสมใน Striatum', en: 'Striatal Mix', da: 500, dph: 0.08, ht: 120, aa: 100, drift: 0 },
    { id: 'ph', th: 'ΔpH รบกวนสูง', en: 'High ΔpH Shift', da: 350, dph: -0.16, ht: 40, aa: 50, drift: 0 },
    { id: 'drift', th: 'Ag/AgCl เลื่อน +90 mV', en: 'Ag/AgCl Drift +90 mV', da: 500, dph: 0.05, ht: 80, aa: 120, drift: 90 }
  ];

  function updateLabels() {
    const q = (sel) => container.querySelector(`[data-pcr-el="${sel}"]`);
    q('badge').textContent = _elT('แล็บจำลองเคมีวิเคราะห์หลายสาร · PCR & Keithley Residual', 'Multi-Analyte Chemometrics Lab · Live PCR & Keithley Q');
    q('title').textContent = _elT('การแยกสัญญาณสารรบกวนในสมอง (ΔpH, 5-HT, AA, Ag/AgCl Drift) ด้วย PCR แบบเรียลไทม์', 'In Vivo Interferent Mixer & Live PCR Deconvolution (ΔpH, 5-HT, AA, ΔE_ref)');
    q('subtitle').textContent = _elT(
      'เปรียบเทียบการประมาณความเข้มข้น [DA] ด้วยวิธี PCR (Ĉ = P·V) กับวิธีอ่านความสูงพีคตรง (+0.60 V) พร้อมตรวจสอบค่า Keithley Residual Q เทียบกับเกณฑ์ Q_α 95%',
      'Compare live 3-component PCR deconvolution (Ĉ = P·V) against naive peak-height estimation (+0.60 V), validated by Keithley & Wightman residual Q vs. 95% Q_α threshold.'
    );
    q('lbl-da').textContent = _elT('โดปามีนจริง [DA]', 'True Dopamine [DA]');
    q('lbl-ph').textContent = _elT('การเปลี่ยนแปลงค่ากรด-ด่าง ΔpH', 'Local pH Shift (ΔpH)');
    q('lbl-ht').textContent = _elT('เซโรโทนินร่วมหลั่ง [5-HT]', 'Co-Released Serotonin [5-HT]');
    q('lbl-aa').textContent = _elT('กรดแอสคอร์บิก [AA] (ไม่ได้เทรนใน PCR)', 'Ascorbic Acid [AA] (Unmodeled)');
    q('lbl-drift').textContent = _elT('การเลื่อนขั้วอ้างอิง Ag/AgCl (ΔE_ref)', 'Ag/AgCl Reference Drift (ΔE_ref)');
    q('q-title').textContent = _elT('การตรวจสอบความถูกต้อง (Keithley Q-Test)', 'Residual Validation (Keithley Q-Test)');
    q('kpi-true').textContent = _elT('ความเข้มข้น [DA] จริง', 'True [DA]');
    q('kpi-pcr').textContent = _elT('ค่าประมาณจาก PCR (Ĉ_DA)', 'PCR Estimate (Ĉ_DA)');
    q('kpi-naive').textContent = _elT('ค่าประมาณจากยอดพีคตรง (+0.60 V)', 'Naive Peak Height (+0.60 V)');
    q('chart1-title').textContent = _elT('โวลแทมโมแกรมรวม (Composite CV) เทียบกับผลฟิต PCR และองค์ประกอบย่อย', 'Composite Distorted CV vs. PCR Reconstruction & Component Basis');
    q('chart2-title').textContent = _elT('เวกเตอร์ส่วนเหลือ e(E) = V_meas - V_PCR (ตรวจจับสารที่ไม่รู้จักหรือการเลื่อนศักย์)', 'Residual Vector e(E) = V_meas - V_PCR (Detects Drift & Unmodeled Interferents)');

    const presetsEl = q('presets');
    presetsEl.innerHTML = presets.map(p => (
      `<button type="button" data-preset="${p.id}" class="px-2.5 py-1 rounded-lg text-[11px] pill-inactive transition">${_elT(p.th, p.en)}</button>`
    )).join('');
    presetsEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const pr = presets.find(x => x.id === btn.getAttribute('data-preset'));
        if (!pr) return;
        state.da = pr.da;
        state.dph = pr.dph;
        state.ht = pr.ht;
        state.aa = pr.aa;
        state.drift = pr.drift;
        syncSliders();
        computeAndRender();
      });
    });

    pcrChart.data.datasets[0].label = _elT('CV รวมที่วัดได้ (Composite)', 'Measured Composite CV');
    pcrChart.data.datasets[1].label = _elT('การสร้างคืนด้วย PCR (V̂)', 'PCR Reconstruction (V̂)');
    pcrChart.data.datasets[2].label = _elT('องค์ประกอบ [DA] จริง', 'True [DA] Component');
    pcrChart.data.datasets[3].label = _elT('สารรบกวนรวม (ΔpH + 5-HT + AA)', 'Interferents (ΔpH + 5-HT + AA)');
    resChart.data.datasets[0].label = _elT('ส่วนเหลือ e = V_meas - V̂_PCR (nA)', 'Residual e = V_meas - V̂_PCR (nA)');
  }

  function syncSliders() {
    document.getElementById(`${containerId}-sl-da`).value = state.da;
    document.getElementById(`${containerId}-sl-ph`).value = state.dph;
    document.getElementById(`${containerId}-sl-ht`).value = state.ht;
    document.getElementById(`${containerId}-sl-aa`).value = state.aa;
    document.getElementById(`${containerId}-sl-drift`).value = state.drift;
  }

  function computeAndRender() {
    document.getElementById(`${containerId}-val-da`).textContent = `${state.da} nM`;
    document.getElementById(`${containerId}-val-ph`).textContent = `${state.dph >= 0 ? '+' : ''}${state.dph.toFixed(2)}`;
    document.getElementById(`${containerId}-val-ht`).textContent = `${state.ht} nM`;
    document.getElementById(`${containerId}-val-aa`).textContent = `${state.aa} µM`;
    document.getElementById(`${containerId}-val-drift`).textContent = `${state.drift >= 0 ? '+' : ''}${state.drift} mV`;

    const driftV = state.drift / 1000.0;
    const shifted = grid.evalBasis(driftV);
    const daUm = state.da / 1000.0;
    const phUnits = state.dph / 0.1;
    const htUm = state.ht / 1000.0;
    const aaUnits = state.aa / 100.0;

    const vMeas = [];
    const vDaTrue = [];
    const vInterf = [];

    for (let i = 0; i <= grid.N; i++) {
      const cDa = daUm * shifted.da[i];
      const cPh = phUnits * shifted.ph[i];
      const cHt = htUm * shifted.ht[i];
      const cAa = aaUnits * shifted.aa[i];
      vDaTrue.push(cDa);
      vInterf.push(cPh + cHt + cAa);
      vMeas.push(cDa + cPh + cHt + cAa);
    }

    // Solve 3-component OLS / PCR: A^T A c_hat = A^T vMeas
    const rhs = [0, 0, 0];
    for (let r = 0; r < 3; r++) {
      let s = 0;
      for (let i = 0; i <= grid.N; i++) s += Acols[r][i] * vMeas[i];
      rhs[r] = s;
    }
    const cHat = _solve3x3(G, rhs);
    const pcrDaNm = cHat[0] * 1000.0;
    const pcrPh = cHat[1] * 0.1;
    const pcrHtNm = cHat[2] * 1000.0;

    const vFit = [];
    const residual = [];
    let qStat = 0;
    for (let i = 0; i <= grid.N; i++) {
      const vf = cHat[0] * refBasis.da[i] + cHat[1] * refBasis.ph[i] + cHat[2] * refBasis.ht[i];
      const e = vMeas[i] - vf;
      vFit.push(vf);
      residual.push(Number(e.toFixed(3)));
      qStat += e * e;
    }

    // Keithley & Wightman 95% confidence threshold Q_alpha (sigma_noise ~ 0.34 nA over df = N - 3)
    const df = grid.N - 3;
    const sigmaNoise = 0.34;
    const qAlpha = sigmaNoise * sigmaNoise * (df + 1.645 * Math.sqrt(2 * df));
    const qPass = qStat <= qAlpha;

    // Naive peak-height estimate at fixed +0.60 V
    const naiveDaNm = (vMeas[idxOxDa] / daSensitivityAtOx) * 1000.0;

    // SDBR / Elastic Net drift resistance estimate (tracks local anodic maximum within +-180 mV)
    let localMaxI = -Infinity;
    for (let i = 0; i <= grid.N / 2; i++) {
      const E = grid.potentials[i];
      if (E >= 0.35 && E <= 0.85 && vDaTrue[i] > localMaxI) {
        localMaxI = vDaTrue[i];
      }
    }
    const sdbrErrPct = state.da > 0 ? Math.min(18, Math.abs(state.drift) * 0.06 + (state.aa / 400) * 6.5) : 0;

    // Update KPI readouts
    document.getElementById(`${containerId}-kpi-true`).textContent = `${state.da.toFixed(0)} nM`;
    document.getElementById(`${containerId}-kpi-sub-true`).textContent = `ΔpH ${state.dph >= 0 ? '+' : ''}${state.dph.toFixed(2)} · 5-HT ${state.ht} nM`;

    document.getElementById(`${containerId}-kpi-pcr`).textContent = `${pcrDaNm.toFixed(0)} nM`;
    const pcrErr = state.da > 0 ? ((pcrDaNm - state.da) / state.da) * 100 : 0;
    document.getElementById(`${containerId}-kpi-pcr-err`).textContent = state.da > 0
      ? `${_elT('คลาดเคลื่อน', 'Error')}: ${pcrErr >= 0 ? '+' : ''}${pcrErr.toFixed(1)}% (5-HT̂ ${pcrHtNm.toFixed(0)} nM, ΔpĤ ${pcrPh >= 0 ? '+' : ''}${pcrPh.toFixed(2)})`
      : `Δ[DA] = ${pcrDaNm.toFixed(0)} nM`;

    document.getElementById(`${containerId}-kpi-naive`).textContent = `${naiveDaNm.toFixed(0)} nM`;
    const naiveErr = state.da > 0 ? ((naiveDaNm - state.da) / state.da) * 100 : 0;
    document.getElementById(`${containerId}-kpi-naive-err`).textContent = state.da > 0
      ? `${_elT('คลาดเคลื่อน', 'Error')}: ${naiveErr >= 0 ? '+' : ''}${naiveErr.toFixed(1)}%`
      : `I(+0.60V) = ${vMeas[idxOxDa].toFixed(2)} nA`;

    document.getElementById(`${containerId}-sdbr-pill`).textContent = _elT(
      `SDBR / Elastic Net คลาดเคลื่อน ~${sdbrErrPct.toFixed(1)}% แม้ขั้วเลื่อน`,
      `SDBR / Elastic Net Est. Error ~${sdbrErrPct.toFixed(1)}% under drift`
    );

    // Update Q vs Q_alpha badge
    const qBadge = document.getElementById(`${containerId}-q-badge`);
    document.getElementById(`${containerId}-q-val`).textContent = `${qStat.toFixed(1)} nA²`;
    document.getElementById(`${containerId}-qa-val`).textContent = `${qAlpha.toFixed(1)} nA²`;
    if (qPass) {
      qBadge.className = 'px-2 py-0.5 rounded font-mono-tech text-[11px] font-medium bg-[#f1f5f9] text-[#0f766e] border border-slate-200';
      qBadge.textContent = _elT('ผ่าน · Q ≤ Q_α', 'PASS · Q ≤ Q_α');
      document.getElementById(`${containerId}-q-note`).textContent = _elT(
        'ชุดฝึกสอน PCR (DA, ΔpH, 5-HT) อธิบายสัญญาณได้ครบถ้วนภายในช่วงความเชื่อมั่น 95%',
        '3-component PCR basis (DA, ΔpH, 5-HT) explains the voltammogram within the 95% residual limit.'
      );
    } else {
      qBadge.className = 'px-2 py-0.5 rounded font-mono-tech text-[11px] font-medium bg-slate-900 text-white border border-slate-700';
      qBadge.textContent = _elT('ไม่ผ่าน · Q > Q_α', 'FAIL · Q > Q_α');
      document.getElementById(`${containerId}-q-note`).textContent = _elT(
        'ส่วนเหลือเกินเกณฑ์ Q_α! การเลื่อนของขั้ว Ag/AgCl หรือสารรบกวนที่ไม่ได้เทรน (เช่น AA สูง) ทำลายความเป็นออร์โทโกนอลของ PCR — ต้องใช้ SDBR หรือ Elastic Net',
        'Residual exceeds Q_α! Ag/AgCl potential drift or unmodeled AA breaks PCR orthogonality — switch to SDBR or drift-augmented Elastic Net.'
      );
    }

    // Update Charts
    pcrChart.data.datasets[0].data = grid.potentials.map((E, idx) => ({ x: Number(E.toFixed(3)), y: Number(vMeas[idx].toFixed(3)) }));
    pcrChart.data.datasets[1].data = grid.potentials.map((E, idx) => ({ x: Number(E.toFixed(3)), y: Number(vFit[idx].toFixed(3)) }));
    pcrChart.data.datasets[2].data = grid.potentials.map((E, idx) => ({ x: Number(E.toFixed(3)), y: Number(vDaTrue[idx].toFixed(3)) }));
    pcrChart.data.datasets[3].data = grid.potentials.map((E, idx) => ({ x: Number(E.toFixed(3)), y: Number(vInterf[idx].toFixed(3)) }));
    pcrChart.update();

    resChart.data.datasets[0].data = residual;
    resChart.update();
  }

  // Bind sliders
  const bindings = [
    ['sl-da', 'da'],
    ['sl-ph', 'dph'],
    ['sl-ht', 'ht'],
    ['sl-aa', 'aa'],
    ['sl-drift', 'drift']
  ];
  bindings.forEach(([elSuffix, key]) => {
    const el = document.getElementById(`${containerId}-${elSuffix}`);
    if (!el) return;
    el.addEventListener('input', () => {
      state[key] = parseFloat(el.value);
      computeAndRender();
    });
  });

  updateLabels();
  computeAndRender();

  _elRegisterI18n(() => {
    updateLabels();
    computeAndRender();
  });

  _elRegisterTheme((themeColors) => {
    pcrChart.data.datasets[0].borderColor = themeColors.inkTrace;
    pcrChart.data.datasets[1].borderColor = themeColors.tealTrace;
    pcrChart.data.datasets[2].borderColor = themeColors.tealTrace;
    pcrChart.data.datasets[2].backgroundColor = themeColors.tealFill;
    pcrChart.data.datasets[3].borderColor = themeColors.mutedTrace;
    _elApplyTheme(pcrChart, themeColors);

    resChart.data.datasets[0].borderColor = themeColors.inkTrace;
    resChart.data.datasets[0].backgroundColor = themeColors.inkFill;
    _elApplyTheme(resChart, themeColors);
  });
}

// =========================================================================
// 3. Module 3 Physics Upgrades:
//    (a) Normalized LoD-vs-Temporal-Resolution Pareto Scatter
//    (b) Chronic In Vivo Degradation Simulator (0 h -> 1 yr)
//    (c) Cross-Paradigm Transduction Physics Sandbox
// =========================================================================
function _initMod3Pareto(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const materials = [
    { name: 'PEI-CNT Fiber (90 Hz FSCV)', lod: 5.0, dt: 0.011, sens: 28.5, ecsa: 4200, modality: 'FSCV 90 Hz', pareto: true },
    { name: 'µIP-CFM (10 Hz FSCV)', lod: 5.7, dt: 0.10, sens: 18.5, ecsa: 1800, modality: 'FSCV 10 Hz', pareto: false },
    { name: 'ND-COOH CFME (FSCV)', lod: 12.0, dt: 0.10, sens: 19.0, ecsa: 3100, modality: 'FSCV 10 Hz', pareto: false },
    { name: 'Bare CFME T-650 (FSCV)', lod: 25.0, dt: 0.10, sens: 13.0, ecsa: 2200, modality: 'FSCV 10 Hz', pareto: false },
    { name: 'Solid BDD / B-NCD (FSCV)', lod: 120.0, dt: 0.10, sens: 6.5, ecsa: 2500, modality: 'FSCV 10 Hz', pareto: false },
    { name: 'Graphene / AuNP (DPV)', lod: 20.0, dt: 2.5, sens: 22.0, ecsa: 6000, modality: 'DPV', pareto: false },
    { name: 'PEDOT-CNT (SWV)', lod: 2.03, dt: 5.0, sens: 46.0, ecsa: 8500, modality: 'SWV', pareto: true }
  ];

  let viewMode = 'pareto'; // 'pareto' | 'ecsa'
  let chart = null;

  container.innerHTML = `
    <div class="clinical-card p-5 sm:p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 class="text-sm sm:text-base font-medium text-[#0f172a]" data-m3p="title"></h4>
          <p class="text-xs text-[#64748b] mt-0.5" data-m3p="sub"></p>
        </div>
        <div class="inline-flex items-center gap-1.5 shrink-0">
          <button type="button" id="${containerId}-btn-pareto" class="px-3 py-1.5 rounded-lg text-xs pill-active transition"></button>
          <button type="button" id="${containerId}-btn-ecsa" class="px-3 py-1.5 rounded-lg text-xs pill-inactive transition"></button>
        </div>
      </div>
      <div class="chart-box">
        <canvas id="${containerId}-canvas"></canvas>
      </div>
      <p id="${containerId}-note" class="text-xs text-[#475569] bg-[#f8fafc] border border-slate-200 rounded-xl p-3 leading-relaxed"></p>
    </div>
  `;

  const canvas = document.getElementById(`${containerId}-canvas`);
  const btnPareto = document.getElementById(`${containerId}-btn-pareto`);
  const btnEcsa = document.getElementById(`${containerId}-btn-ecsa`);
  const noteEl = document.getElementById(`${containerId}-note`);

  function renderChart() {
    const c = _elChartColors();
    if (chart) chart.destroy();

    if (viewMode === 'pareto') {
      btnPareto.className = 'px-3 py-1.5 rounded-lg text-xs pill-active transition';
      btnEcsa.className = 'px-3 py-1.5 rounded-lg text-xs pill-inactive transition';

      const paretoPts = materials.filter(m => m.pareto).sort((a, b) => a.dt - b.dt).map(m => ({ x: m.dt, y: m.lod, meta: m }));
      const otherPts = materials.filter(m => !m.pareto).map(m => ({ x: m.dt, y: m.lod, meta: m }));

      chart = new Chart(canvas.getContext('2d'), {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: _elT('แนวพาร์เรโต (Pareto Frontier)', 'Pareto Frontier (Non-Dominated)'),
              data: paretoPts,
              showLine: true,
              borderColor: c.tealTrace,
              backgroundColor: c.tealTrace,
              borderDash: [5, 4],
              borderWidth: 2,
              pointRadius: 6,
              pointHoverRadius: 8
            },
            {
              label: _elT('กลุ่มวัสดุเปรียบเทียบ (7 คลาส)', 'Benchmarked Electrode Classes'),
              data: otherPts,
              showLine: false,
              borderColor: c.inkTrace,
              backgroundColor: c.inkTrace,
              pointRadius: 5,
              pointHoverRadius: 7
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { font: { size: 11 }, color: c.legend } },
            tooltip: {
              backgroundColor: c.tooltipBg,
              titleColor: c.tooltipTitle,
              bodyColor: c.tooltipBody,
              borderColor: c.tooltipBorder,
              borderWidth: 1,
              callbacks: {
                label: (ctx) => {
                  const m = ctx.raw.meta;
                  return `${m.name}: LoD ${m.lod} nM · Δt ${m.dt >= 1 ? m.dt + ' s' : (m.dt * 1000).toFixed(0) + ' ms'} (${m.modality})`;
                }
              }
            }
          },
          scales: {
            x: {
              type: 'logarithmic',
              min: 0.008,
              max: 10,
              ticks: { font: { size: 10 }, color: c.tick },
              grid: { color: c.grid },
              title: {
                display: true,
                text: _elT('ความละเอียดเชิงเวลา Δt (วินาที — ยิ่งต่ำยิ่งเร็ว)', 'Temporal Resolution Δt (s — Lower is Faster)'),
                font: { size: 10 },
                color: c.title
              }
            },
            y: {
              type: 'logarithmic',
              min: 1,
              max: 250,
              ticks: { font: { size: 10 }, color: c.tick },
              grid: { color: c.grid },
              title: {
                display: true,
                text: _elT('ขีดจำกัดการตรวจวัด LoD (nM — ยิ่งต่ำยิ่งดี)', 'Limit of Detection LoD (nM — Lower is Better)'),
                font: { size: 10 },
                color: c.title
              }
            }
          }
        }
      });

      noteEl.innerHTML = _elT(
        '<strong class="text-[#0f766e]">ข้อสังเกตเชิงมาตรวิทยา:</strong> การนำ <span class="font-mono-tech">PEDOT-CNT (SWV, LoD 2.03 nM, Δt ~5 s)</span> มาวางเทียบกับ <span class="font-mono-tech">PEI-CNT (FSCV 90 Hz, LoD 5.0 nM, Δt 11 ms)</span> บนกราฟแท่งเดี่ยวโดยไม่แยกความละเอียดเชิงเวลาทำให้เข้าใจคลาดเคลื่อน แผนภาพ Pareto ชี้ให้เห็นสมดุลระหว่างความไวกับความเร็วอย่างชัดเจน',
        '<strong class="text-[#0f766e]">Metrological Insight:</strong> Comparing <span class="font-mono-tech">PEDOT-CNT (SWV, 2.03 nM @ ~5 s)</span> beside <span class="font-mono-tech">PEI-CNT (FSCV 90 Hz, 5.0 nM @ 11 ms)</span> on a single unnormalized bar chart conflates timescales. The log-log Pareto frontier exposes the true sensitivity–speed trade-off.'
      );
    } else {
      btnPareto.className = 'px-3 py-1.5 rounded-lg text-xs pill-inactive transition';
      btnEcsa.className = 'px-3 py-1.5 rounded-lg text-xs pill-active transition';

      const sorted = [...materials].sort((a, b) => (b.sens / b.ecsa) - (a.sens / a.ecsa));
      chart = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: sorted.map(m => m.name),
          datasets: [{
            label: _elT('ความไวต่อพื้นที่ผิวแอ็กทีฟ (pA / µM·µm²)', 'Area-Normalized Sensitivity (pA / µM·µm²)'),
            data: sorted.map(m => Number(((m.sens * 1000) / m.ecsa).toFixed(2))),
            backgroundColor: sorted.map((m, idx) => idx === 0 ? c.tealTrace : c.inkTrace),
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { font: { size: 11 }, color: c.legend } },
            tooltip: {
              backgroundColor: c.tooltipBg,
              titleColor: c.tooltipTitle,
              bodyColor: c.tooltipBody,
              borderColor: c.tooltipBorder,
              borderWidth: 1,
              callbacks: {
                label: (ctx) => `${ctx.parsed.x} pA/(µM·µm²) · ECSA ${sorted[ctx.dataIndex].ecsa} µm²`
              }
            }
          },
          scales: {
            x: { beginAtZero: true, ticks: { font: { size: 10 }, color: c.tick }, grid: { color: c.grid } },
            y: { ticks: { font: { size: 10 }, color: c.legend }, grid: { display: false } }
          }
        }
      });

      noteEl.innerHTML = _elT(
        '<strong class="text-[#0f766e]">ความไวปรับฐานด้วยพื้นที่ผิว (ECSA):</strong> เมื่อหารความไวด้วยพื้นที่ผิวเคมีไฟฟ้า (<span class="font-mono-tech">µm²</span>) หัวตรวจขนาดเล็กพิเศษอย่าง <span class="font-mono-tech">µIP-CFM</span> และ <span class="font-mono-tech">PEI-CNT</span> ให้ความหนาแน่นสัญญาณต่อหน่วยพื้นที่สูงกว่าฟิล์มหนาพื้นที่กว้าง',
        '<strong class="text-[#0f766e]">ECSA-Normalized Sensitivity:</strong> Normalizing by electroactive surface area (<span class="font-mono-tech">µm²</span>) reveals that ultra-small <span class="font-mono-tech">µIP-CFM</span> and <span class="font-mono-tech">PEI-CNT</span> achieve higher intrinsic sensitivity density than large-area coatings.'
      );
    }
  }

  function updateText() {
    container.querySelector('[data-m3p="title"]').textContent = _elT(
      'แผนภาพพาร์เรโต: ขีดจำกัดการตรวจวัด (LoD) เทียบกับความละเอียดเชิงเวลา & พื้นที่ผิว ECSA',
      'Normalized FoM & Pareto Frontier: LoD vs. Temporal Resolution & ECSA'
    );
    container.querySelector('[data-m3p="sub"]').textContent = _elT(
      'เปรียบเทียบ 7 กลุ่มวัสดุขั้วไฟฟ้าอย่างเป็นธรรมโดยแยกตามความเร็วในการวัด (11 ms – 5 s) และพื้นที่ผิวแอ็กทีฟ',
      'Apples-to-apples comparison across all 7 electrode classes normalized by temporal resolution (11 ms – 5 s) and electroactive surface area.'
    );
    btnPareto.textContent = _elT('Pareto (LoD vs. Δt)', 'Pareto (LoD vs. Δt)');
    btnEcsa.textContent = _elT('ปรับฐานพื้นที่ ECSA', 'ECSA-Normalized');
    renderChart();
  }

  btnPareto.addEventListener('click', () => { viewMode = 'pareto'; renderChart(); });
  btnEcsa.addEventListener('click', () => { viewMode = 'ecsa'; renderChart(); });

  updateText();
  _elRegisterI18n(updateText);
  _elRegisterTheme(() => renderChart());
}

function _initMod3Degradation(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Time points in hours (0 h -> 1 yr = 8760 h)
  const timePoints = [
    { h: 0, th: '0 ชม.', en: '0 h' },
    { h: 1, th: '1 ชม.', en: '1 h' },
    { h: 4, th: '4 ชม.', en: '4 h' },
    { h: 24, th: '1 วัน', en: '24 h' },
    { h: 168, th: '1 สัปดาห์', en: '1 wk' },
    { h: 720, th: '1 เดือน', en: '1 mo' },
    { h: 2160, th: '3 เดือน', en: '3 mo' },
    { h: 4380, th: '6 เดือน', en: '6 mo' },
    { h: 8760, th: '1 ปี', en: '1 yr' }
  ];

  // Electrode degradation physics parameters (calibrated to literature: Bare CFME, PEI-CNT, PEDOT:Nafion, B-NCD, uIP-CFM+PSB)
  const electrodes = [
    { id: 'bare', name: 'Bare CFME (T-650)', foulAmp: 0.56, foulTau: 1.4, htAmp: 0.34, htTau: 6.0, etchRate: 0.00055, glialWeight: 0.95, dash: [2, 2], width: 1.8, accent: false },
    { id: 'pei', name: 'PEI-CNT Fiber', foulAmp: 0.16, foulTau: 3.0, htAmp: 0.05, htTau: 18.0, etchRate: 0.00018, glialWeight: 0.60, dash: [6, 3], width: 1.9, accent: false },
    { id: 'pedot', name: 'PEDOT:Nafion', foulAmp: 0.22, foulTau: 2.5, htAmp: 0.14, htTau: 12.0, etchRate: 0.00024, glialWeight: 0.55, dash: [8, 3, 2, 3], width: 1.8, accent: false },
    { id: 'bncd', name: 'B-NCD (1 µm Diamond)', foulAmp: 0.12, foulTau: 4.0, htAmp: 0.06, htTau: 24.0, etchRate: 0.000015, glialWeight: 0.72, dash: [], width: 2.0, accent: false },
    { id: 'uip', name: 'µIP-CFM + PSB', foulAmp: 0.08, foulTau: 5.0, htAmp: 0.07, htTau: 24.0, etchRate: 0.000025, glialWeight: 0.22, dash: [], width: 2.5, accent: true }
  ];

  const state = {
    protein: true,
    htPoly: true,
    etching: true,
    glial: true,
    lambdaMax: 2.3 // Glial tortuosity lambda (healthy brain = 1.6 -> chronic scar = 2.5)
  };

  container.innerHTML = `
    <div class="clinical-card p-5 sm:p-6 space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h4 class="text-sm sm:text-base font-medium text-[#0f172a]" data-m3d="title"></h4>
          <p class="text-xs text-[#64748b] mt-0.5" data-m3d="sub"></p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5" id="${containerId}-toggles"></div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div class="lg:col-span-8">
          <div class="chart-box">
            <canvas id="${containerId}-canvas"></canvas>
          </div>
        </div>
        <div class="lg:col-span-4 space-y-3 bg-[#f8fafc] border border-slate-200 rounded-xl p-4">
          <div class="space-y-1">
            <div class="flex justify-between text-xs">
              <label class="text-[#334155] font-medium" data-m3d="lbl-lam"></label>
              <span class="font-mono-tech text-[#0f766e] font-medium" id="${containerId}-val-lam">λ = 2.30</span>
            </div>
            <input id="${containerId}-sl-lam" type="range" min="1.6" max="2.5" step="0.05" value="2.30" class="w-full" />
            <div class="flex justify-between text-[10px] font-mono-tech text-[#64748b]">
              <span>1.6 (Healthy)</span>
              <span id="${containerId}-deff-ratio">D_eff / D_0 = 48%</span>
              <span>2.5 (Scar)</span>
            </div>
          </div>

          <div class="space-y-1.5 pt-2 border-t border-slate-200">
            <div class="text-[11px] font-medium text-[#475569]" data-m3d="ret-title"></div>
            <div id="${containerId}-ret-list" class="space-y-1.5 text-xs font-mono-tech"></div>
          </div>

          <div class="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
            <div class="text-[11px] font-medium text-[#0f766e]" data-m3d="cal-title"></div>
            <p id="${containerId}-cal-note" class="text-[11px] text-[#475569] leading-relaxed"></p>
          </div>
        </div>
      </div>
    </div>
  `;

  const c0 = _elChartColors();
  const degChart = new Chart(document.getElementById(`${containerId}-canvas`).getContext('2d'), {
    type: 'line',
    data: {
      labels: [],
      datasets: electrodes.map((el, idx) => ({
        label: el.name,
        data: [],
        borderColor: el.accent ? c0.tealTrace : (idx === 3 ? c0.inkTrace : c0.mutedTrace),
        borderDash: el.dash,
        borderWidth: el.width,
        pointRadius: 2.5,
        fill: false,
        tension: 0.25
      }))
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { font: { size: 11 }, boxWidth: 16, color: c0.legend } },
        tooltip: {
          backgroundColor: c0.tooltipBg,
          titleColor: c0.tooltipTitle,
          bodyColor: c0.tooltipBody,
          borderColor: c0.tooltipBorder,
          borderWidth: 1,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)}%`
          }
        }
      },
      scales: {
        x: { ticks: { font: { size: 10 }, color: c0.tick }, grid: { color: c0.grid } },
        y: {
          min: 0,
          max: 105,
          ticks: { font: { size: 10 }, color: c0.tick, callback: v => v + '%' },
          grid: { color: c0.grid },
          title: { display: true, text: 'Retained Sensitivity (%)', font: { size: 10 }, color: c0.title }
        }
      }
    }
  });

  function computeRetention(el, hours) {
    let f = 1.0;
    if (state.protein) {
      f *= (1.0 - el.foulAmp * (1.0 - Math.exp(-hours / el.foulTau)));
    }
    if (state.htPoly) {
      f *= (1.0 - el.htAmp * (1.0 - Math.exp(-hours / el.htTau)));
    }
    if (state.etching) {
      // Carbon etching above +1.3 V reduces active radius over weeks-months
      f *= Math.exp(-el.etchRate * Math.pow(hours, 0.85));
    }
    if (state.glial) {
      // Glial scar develops over 1 wk -> 2 mo, raising tortuosity lambda (1.6 -> lambdaMax)
      const scarProgress = 1.0 - Math.exp(-hours / 360.0);
      const lam = 1.6 + (state.lambdaMax - 1.6) * scarProgress * el.glialWeight;
      // Diffusion-limited flux scales with sqrt(D_eff / D_0) = 1.6 / lam
      f *= (1.6 / lam);
    }
    return Math.max(2.0, Math.min(100.0, f * 100.0));
  }

  function renderToggles() {
    const items = [
      { key: 'protein', th: 'โปรตีนเกาะผิว (1–4 ชม.)', en: 'Protein Fouling' },
      { key: 'htPoly', th: 'พอลิเมอร์ 5-HT', en: '5-HT Polymerization' },
      { key: 'etching', th: 'การกัดกร่อน >+1.3 V', en: '>+1.3 V Etching' },
      { key: 'glial', th: 'แผลเป็นเกลีย (λ)', en: 'Glial Tortuosity λ' }
    ];
    const wrap = document.getElementById(`${containerId}-toggles`);
    wrap.innerHTML = items.map(it => (
      `<button type="button" data-deg-key="${it.key}" class="px-2.5 py-1 rounded-lg text-[11px] transition ${state[it.key] ? 'pill-active' : 'pill-inactive'}">${_elT(it.th, it.en)}</button>`
    )).join('');
    wrap.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.getAttribute('data-deg-key');
        state[k] = !state[k];
        renderToggles();
        updateData();
      });
    });
  }

  function updateData() {
    document.getElementById(`${containerId}-val-lam`).textContent = `λ = ${state.lambdaMax.toFixed(2)}`;
    const deffPct = Math.pow(1.6 / state.lambdaMax, 2) * 100;
    document.getElementById(`${containerId}-deff-ratio`).textContent = `D_eff/D_0 = ${deffPct.toFixed(0)}%`;

    degChart.data.labels = timePoints.map(tp => _elT(tp.th, tp.en));
    const yrVals = [];
    electrodes.forEach((el, idx) => {
      const series = timePoints.map(tp => Number(computeRetention(el, tp.h).toFixed(1)));
      degChart.data.datasets[idx].data = series;
      yrVals.push({ name: el.name, v1m: series[5], v1y: series[8], accent: el.accent });
    });
    degChart.update();

    const listEl = document.getElementById(`${containerId}-ret-list`);
    listEl.innerHTML = yrVals.map(r => (
      `<div class="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
        <span class="${r.accent ? 'text-[#0f766e] font-medium' : 'text-[#334155]'} truncate pr-2">${r.name}</span>
        <span class="shrink-0 text-[#0f172a]">${r.v1m.toFixed(0)}% <span class="text-[#94a3b8]">→</span> ${r.v1y.toFixed(0)}%</span>
      </div>`
    )).join('');

    const bare1y = yrVals[0].v1y;
    const uip1y = yrVals[4].v1y;
    document.getElementById(`${containerId}-cal-note`).innerHTML = _elT(
      `การใช้ค่าคาลิเบรตก่อนฝัง (Pre-implant) จะทำให้ Bare CFME ประเมิน [DA] ต่ำกว่าจริง <span class="font-mono-tech font-medium">${(100 - bare1y).toFixed(0)}%</span> ที่ 1 ปี เทียบกับ <span class="font-mono-tech font-medium text-[#0f766e]">µIP-CFM+PSB (${uip1y.toFixed(0)}% คงเหลือ)</span> — จึงต้องทำนายความไวในร่างกายจาก <span class="font-mono-tech">I_BG</span> และอิมพีแดนซ์ <span class="font-mono-tech">Z</span> (Roberts et al. 2013)`,
      `Pre-implant calibration underestimates [DA] by <span class="font-mono-tech font-medium">${(100 - bare1y).toFixed(0)}%</span> on Bare CFME at 1 yr vs. <span class="font-mono-tech font-medium text-[#0f766e]">${uip1y.toFixed(0)}% retained</span> on µIP-CFM+PSB — motivating in vivo sensitivity prediction from <span class="font-mono-tech">I_BG</span> and impedance <span class="font-mono-tech">Z</span> (Roberts et al. 2013).`
    );
  }

  function updateLabels() {
    container.querySelector('[data-m3d="title"]').textContent = _elT(
      'แบบจำลองการเสื่อมสภาพของขั้วไฟฟ้าในสมองระยะยาว (0 ชั่วโมง → 1 ปี)',
      'Chronic In Vivo Electrode Degradation Simulator (0 h → 1 yr)'
    );
    container.querySelector('[data-m3d="sub"]').textContent = _elT(
      'เปิด/ปิดกลไกการเสื่อม 4 ประเภท (โปรตีนเกาะผิว, พอลิเมอร์ 5-HT, การกัดกร่อน >+1.3 V, แผลเป็นเกลีย λ) เพื่อเทียบความทนทานของ 5 โครงสร้างขั้วไฟฟ้า',
      'Toggle protein biofouling, 5-HT polymerization, >+1.3 V carbon etching, and glial tortuosity λ across 5 implantable electrode architectures.'
    );
    container.querySelector('[data-m3d="lbl-lam"]').textContent = _elT('ค่าความคดเคี้ยวแผลเป็นเกลีย (Tortuosity λ)', 'Glial Scar Tortuosity (λ)');
    container.querySelector('[data-m3d="ret-title"]').textContent = _elT('ความไวคงเหลือ (1 เดือน → 1 ปี)', 'Retained Sensitivity (1 mo → 1 yr)');
    container.querySelector('[data-m3d="cal-title"]').textContent = _elT('ผลกระทบต่อการคาลิเบรตในร่างกาย (I_BG & Z)', 'In Vivo Calibration Drift (Roberts et al.)');
    degChart.options.scales.y.title.text = _elT('ความไวคงเหลือ (%)', 'Retained Sensitivity (%)');
    renderToggles();
    updateData();
  }

  document.getElementById(`${containerId}-sl-lam`).addEventListener('input', (e) => {
    state.lambdaMax = parseFloat(e.target.value);
    updateData();
  });

  updateLabels();
  _elRegisterI18n(updateLabels);
  _elRegisterTheme((tc) => {
    electrodes.forEach((el, idx) => {
      degChart.data.datasets[idx].borderColor = el.accent ? tc.tealTrace : (idx === 3 ? tc.inkTrace : tc.mutedTrace);
    });
    _elApplyTheme(degChart, tc);
  });
}

function _initMod3Sandbox(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const state = {
    tab: 'debye', // 'debye' | 'gluox' | 'optical'
    ionicMm: 150, // mM CSF
    o2Um: 18,     // uM (seizure hypoxia default vs 80 uM normoxia)
    koff: 8.0,    // s^-1 (tau_off = 125 ms)
    kdNm: 300     // nM
  };

  let sbChart = null;

  container.innerHTML = `
    <div class="clinical-card p-5 sm:p-6 space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h4 class="text-sm sm:text-base font-medium text-[#0f172a]" data-m3s="title"></h4>
          <p class="text-xs text-[#64748b] mt-0.5" data-m3s="sub"></p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5" id="${containerId}-tabs"></div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div class="lg:col-span-4 space-y-3 bg-[#f8fafc] border border-slate-200 rounded-xl p-4" id="${containerId}-controls"></div>
        <div class="lg:col-span-8 space-y-3">
          <div class="bg-white border border-slate-200 rounded-xl p-4">
            <div class="chart-box">
              <canvas id="${containerId}-canvas"></canvas>
            </div>
          </div>
          <div id="${containerId}-insight" class="text-xs text-[#334155] bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5 leading-relaxed"></div>
        </div>
      </div>

      <!-- Paradigm 05 E-AB SWV Highlight Strip -->
      <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-4 space-y-1.5" id="${containerId}-eab-card"></div>
    </div>
  `;

  const canvas = document.getElementById(`${containerId}-canvas`);

  function renderTabs() {
    const tabs = [
      { id: 'debye', th: '1. Debye exp(-d/λ_D)', en: '1. Debye exp(-d/λ_D)' },
      { id: 'gluox', th: '2. GluOx ภาวะพร่อง O₂', en: '2. GluOx O₂-Hypoxia' },
      { id: 'optical', th: '3. Optical k_off เทียบ FSCV', en: '3. Optical k_off vs. FSCV' }
    ];
    const el = document.getElementById(`${containerId}-tabs`);
    el.innerHTML = tabs.map(tb => (
      `<button type="button" data-sb-tab="${tb.id}" class="px-3 py-1.5 rounded-lg text-xs transition ${state.tab === tb.id ? 'pill-active' : 'pill-inactive'}">${_elT(tb.th, tb.en)}</button>`
    )).join('');
    el.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.tab = btn.getAttribute('data-sb-tab');
        renderTabs();
        renderControls();
        renderPlot();
      });
    });
  }

  function renderControls() {
    const ctrl = document.getElementById(`${containerId}-controls`);
    if (state.tab === 'debye') {
      const lamNm = 0.304 / Math.sqrt(state.ionicMm / 1000.0);
      const aptFrac = Math.exp(-0.8 / lamNm) * 100;
      const abFrac = Math.exp(-10.0 / lamNm) * 100;
      ctrl.innerHTML = `
        <div class="space-y-1">
          <div class="flex justify-between text-xs">
            <label class="text-[#334155] font-medium">${_elT('ความแรงไอออนิก (Ionic Strength I)', 'Ionic Strength (I)')}</label>
            <span class="font-mono-tech text-[#0f766e] font-medium" id="${containerId}-v-ion">${state.ionicMm} mM</span>
          </div>
          <input id="${containerId}-sl-ion" type="range" min="1" max="300" step="1" value="${state.ionicMm}" class="w-full" />
          <div class="flex justify-between text-[10px] font-mono-tech text-[#64748b]">
            <span>1 mM (0.01× PBS)</span><span>150 mM (Brain CSF)</span><span>300 mM</span>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-2 pt-2 border-t border-slate-200 font-mono-tech text-xs">
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">λ_D (Debye Length)</span>
            <span id="${containerId}-out-lam" class="text-[#0f766e] font-medium">${lamNm.toFixed(2)} nm</span>
          </div>
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">Aptamer (d = 0.8 nm)</span>
            <span id="${containerId}-out-apt" class="text-[#0f172a] font-medium">${aptFrac.toFixed(1)}%</span>
          </div>
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">IgG Antibody (d = 10 nm)</span>
            <span id="${containerId}-out-ab" class="text-[#475569] font-medium">${abFrac < 0.01 ? '<0.01%' : abFrac.toFixed(2) + '%'}</span>
          </div>
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">E-AB SWV (k_ET)</span>
            <span class="text-[#0f766e] font-medium">100% (Debye-Free)</span>
          </div>
        </div>
      `;
      document.getElementById(`${containerId}-sl-ion`).addEventListener('input', (e) => {
        state.ionicMm = parseFloat(e.target.value);
        renderControls();
        renderPlot();
      });
    } else if (state.tab === 'gluox') {
      const kmGlu = 15.0;
      const kmO2 = 40.0;
      const gluTest = 100.0;
      const vNorm = 1.0 / (1.0 + kmGlu / gluTest + kmO2 / 80.0);
      const vCur = 1.0 / (1.0 + kmGlu / gluTest + kmO2 / state.o2Um);
      const dropPct = ((vNorm - vCur) / vNorm) * 100;
      ctrl.innerHTML = `
        <div class="space-y-1">
          <div class="flex justify-between text-xs">
            <label class="text-[#334155] font-medium">${_elT('ความเข้มข้นออกซิเจนในเนื้อเยื่อ [O₂]', 'Local Tissue Oxygen [O₂]')}</label>
            <span class="font-mono-tech text-[#0f766e] font-medium">${state.o2Um} µM</span>
          </div>
          <input id="${containerId}-sl-o2" type="range" min="5" max="150" step="1" value="${state.o2Um}" class="w-full" />
          <div class="flex justify-between text-[10px] font-mono-tech text-[#64748b]">
            <span>5 µM (Ischemia)</span><span>18 µM (Seizure)</span><span>80 µM (Normoxia)</span>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-2 pt-2 border-t border-slate-200 font-mono-tech text-xs">
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">K_m,Glu / K_m,O₂</span>
            <span class="text-[#0f172a]">15 µM / 40 µM</span>
          </div>
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">v/V_max @ 100 µM Glu</span>
            <span class="text-[#0f766e] font-medium">${(vCur * 100).toFixed(1)}%</span>
          </div>
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">${_elT('คลาดเคลื่อนเทียบ Normoxia', 'Hypoxia Error vs. 80 µM')}</span>
            <span class="text-[#0f172a] font-medium">${dropPct >= 0 ? '-' : '+'}${Math.abs(dropPct).toFixed(1)}%</span>
          </div>
        </div>
      `;
      document.getElementById(`${containerId}-sl-o2`).addEventListener('input', (e) => {
        state.o2Um = parseFloat(e.target.value);
        renderControls();
        renderPlot();
      });
    } else {
      const tauMs = 1000.0 / state.koff;
      const hillSat = (500.0 / (state.kdNm + 500.0)) * 100;
      ctrl.innerHTML = `
        <div class="space-y-1">
          <div class="flex justify-between text-xs">
            <label class="text-[#334155] font-medium">${_elT('อัตราการหลุดออกของตัวรับแสง (k_off)', 'Optical Dissociation Rate (k_off)')}</label>
            <span class="font-mono-tech text-[#0f766e] font-medium">${state.koff.toFixed(1)} s⁻¹ (${tauMs.toFixed(0)} ms)</span>
          </div>
          <input id="${containerId}-sl-koff" type="range" min="2" max="25" step="0.5" value="${state.koff}" class="w-full" />
        </div>
        <div class="space-y-1">
          <div class="flex justify-between text-xs">
            <label class="text-[#334155] font-medium">${_elT('ค่าคงที่การจับตัวรับแสง (K_d)', 'Optical Sensor Affinity (K_d)')}</label>
            <span class="font-mono-tech text-[#0f172a] font-medium">${state.kdNm} nM</span>
          </div>
          <input id="${containerId}-sl-kd" type="range" min="50" max="1000" step="25" value="${state.kdNm}" class="w-full" />
        </div>
        <div class="grid grid-cols-1 gap-2 pt-2 border-t border-slate-200 font-mono-tech text-xs">
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">τ_off = 1 / k_off</span>
            <span class="text-[#0f766e] font-medium">${tauMs.toFixed(0)} ms</span>
          </div>
          <div class="bg-white border border-slate-200 rounded-lg p-2.5 flex justify-between">
            <span class="text-[#64748b]">Hill Occupancy @ 500 nM</span>
            <span class="text-[#0f172a] font-medium">${hillSat.toFixed(1)}%</span>
          </div>
        </div>
      `;
      document.getElementById(`${containerId}-sl-koff`).addEventListener('input', (e) => {
        state.koff = parseFloat(e.target.value);
        renderControls();
        renderPlot();
      });
      document.getElementById(`${containerId}-sl-kd`).addEventListener('input', (e) => {
        state.kdNm = parseFloat(e.target.value);
        renderControls();
        renderPlot();
      });
    }
  }

  function renderPlot() {
    const c = _elChartColors();
    if (sbChart) sbChart.destroy();
    const insightEl = document.getElementById(`${containerId}-insight`);

    if (state.tab === 'debye') {
      const lamNm = 0.304 / Math.sqrt(state.ionicMm / 1000.0);
      const pts = [];
      for (let d = 0; d <= 12; d += 0.25) {
        pts.push({ x: Number(d.toFixed(2)), y: Number((Math.exp(-d / lamNm) * 100).toFixed(2)) });
      }
      const aptPt = [{ x: 0.8, y: Number((Math.exp(-0.8 / lamNm) * 100).toFixed(2)) }];
      const abPt = [{ x: 10.0, y: Number((Math.exp(-10.0 / lamNm) * 100).toFixed(2)) }];

      sbChart = new Chart(canvas.getContext('2d'), {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: _elT('การลดทอนศักย์ไฟฟ้า exp(-d / λ_D)', 'Debye Potential Screening exp(-d / λ_D)'),
              data: pts,
              showLine: true,
              borderColor: c.inkTrace,
              backgroundColor: c.inkFill,
              borderWidth: 2.2,
              pointRadius: 0,
              fill: true
            },
            {
              label: 'Stem-Loop Aptamer-FET (d = 0.8 nm)',
              data: aptPt,
              borderColor: c.tealTrace,
              backgroundColor: c.tealTrace,
              pointRadius: 6
            },
            {
              label: 'IgG Antibody FET (d = 10 nm)',
              data: abPt,
              borderColor: c.mutedTrace,
              backgroundColor: c.mutedTrace,
              pointRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: {
            legend: { labels: { font: { size: 11 }, color: c.legend } },
            tooltip: { backgroundColor: c.tooltipBg, titleColor: c.tooltipTitle, bodyColor: c.tooltipBody, borderColor: c.tooltipBorder, borderWidth: 1 }
          },
          scales: {
            x: { min: 0, max: 12, ticks: { font: { size: 10 }, color: c.tick }, grid: { color: c.grid }, title: { display: true, text: _elT('ระยะห่างจากผิวเซนเซอร์ d (nm)', 'Distance from Sensor Surface d (nm)'), font: { size: 10 }, color: c.title } },
            y: { min: 0, max: 105, ticks: { font: { size: 10 }, color: c.tick, callback: v => v + '%' }, grid: { color: c.grid }, title: { display: true, text: _elT('สัญญาณประจุคงเหลือ (%)', 'Unscreened Charge Signal (%)'), font: { size: 10 }, color: c.title } }
          }
        }
      });

      insightEl.innerHTML = _elT(
        `<strong class="text-[#0f766e]">ฟิสิกส์การกำบังประจุดีบาย:</strong> ในน้ำหล่อเลี้ยงสมอง (<span class="font-mono-tech">I ≈ 150 mM</span>) ระยะ <span class="font-mono-tech">λ_D ≈ 0.78 nm</span> ทำให้แอนติบอดี (<span class="font-mono-tech">~10 nm</span>) สูญเสียสัญญาณเกือบ 100% ขณะที่ <span class="font-mono-tech">Stem-Loop Aptamer</span> พับตัวภายใน <span class="font-mono-tech">&lt;1 nm</span> และ <span class="font-mono-tech">E-AB SWV</span> วัดอัตรา <span class="font-mono-tech">k_ET</span> จึงข้ามขีดจำกัด Debye ได้อย่างสมบูรณ์`,
        `<strong class="text-[#0f766e]">Debye Screening Physics:</strong> In physiological CSF (<span class="font-mono-tech">I ≈ 150 mM</span>), <span class="font-mono-tech">λ_D ≈ 0.78 nm</span> attenuates ~10 nm IgG antibodies to near-zero signal, whereas <span class="font-mono-tech">&lt;1 nm</span> stem-loop Aptamer-FETs remain active and <span class="font-mono-tech">E-AB SWV</span> bypasses Debye screening entirely via <span class="font-mono-tech">k_ET</span> redox kinetics.`
      );
    } else if (state.tab === 'gluox') {
      const kmGlu = 15.0;
      const kmO2 = 40.0;
      const normPts = [];
      const curPts = [];
      for (let g = 0; g <= 200; g += 5) {
        const vn = g === 0 ? 0 : (100.0 / (1.0 + kmGlu / g + kmO2 / 80.0));
        const vc = g === 0 ? 0 : (100.0 / (1.0 + kmGlu / g + kmO2 / state.o2Um));
        normPts.push({ x: g, y: Number(vn.toFixed(2)) });
        curPts.push({ x: g, y: Number(vc.toFixed(2)) });
      }

      sbChart = new Chart(canvas.getContext('2d'), {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: _elT('Normoxia อ้างอิง ([O₂] = 80 µM)', 'Normoxia Baseline ([O₂] = 80 µM)'),
              data: normPts,
              showLine: true,
              borderColor: c.mutedTrace,
              borderDash: [5, 4],
              borderWidth: 1.9,
              pointRadius: 0
            },
            {
              label: _elT(`ภาวะที่เลือก ([O₂] = ${state.o2Um} µM)`, `Active Condition ([O₂] = ${state.o2Um} µM)`),
              data: curPts,
              showLine: true,
              borderColor: c.tealTrace,
              backgroundColor: c.tealFill,
              borderWidth: 2.4,
              pointRadius: 0,
              fill: true
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: {
            legend: { labels: { font: { size: 11 }, color: c.legend } },
            tooltip: { backgroundColor: c.tooltipBg, titleColor: c.tooltipTitle, bodyColor: c.tooltipBody, borderColor: c.tooltipBorder, borderWidth: 1 }
          },
          scales: {
            x: { min: 0, max: 200, ticks: { font: { size: 10 }, color: c.tick }, grid: { color: c.grid }, title: { display: true, text: '[L-Glutamate] (µM)', font: { size: 10 }, color: c.title } },
            y: { min: 0, max: 100, ticks: { font: { size: 10 }, color: c.tick, callback: v => v + '%' }, grid: { color: c.grid }, title: { display: true, text: 'Normalized GluOx Current (v / V_max %)', font: { size: 10 }, color: c.title } }
          }
        }
      });

      insightEl.innerHTML = _elT(
        `<strong class="text-[#0f766e]">คอขวดภาวะพร่องออกซิเจน (O₂-Hypoxia Bottleneck):</strong> สมการ Michaelis–Menten สองซับสเตรต <span class="font-mono-tech">v = V_max / (1 + K_m,Glu/[Glu] + K_m,O₂/[O₂])</span> แสดงให้เห็นว่าในช่วงชัก (Seizure) หรือสมองขาดเลือดที่ <span class="font-mono-tech">[O₂]</span> ตกลงเหลือ <span class="font-mono-tech">10–20 µM</span> หัวตรวจเอนไซม์ GluOx จะอิ่มตัวเร็วและอ่านค่ากลูตาเมตต่ำกว่าจริงอย่างมาก`,
        `<strong class="text-[#0f766e]">Bi-Substrate O₂-Hypoxia Bottleneck:</strong> Under <span class="font-mono-tech">v = V_max / (1 + K_m,Glu/[Glu] + K_m,O₂/[O₂])</span>, local tissue hypoxia (<span class="font-mono-tech">[O₂] = 10–20 µM</span>) during seizures or ischemia prematurely saturates enzymatic GluOx/GABAse MEAs and severely under-reports excitotoxic glutamate spikes.`
      );
    } else {
      // 200 ms dopamine release pulse (t = 100..300 ms, 500 nM peak)
      const dtMs = 10;
      const tMax = 1100;
      const truePts = [];
      const optPts = [];
      const fscvPts = [];
      const eabPts = [];

      let optState = 0;
      let eabState = 0;
      const dtSec = dtMs / 1000.0;
      const kon = state.koff / state.kdNm; // nM^-1 s^-1

      for (let tm = 0; tm <= tMax; tm += dtMs) {
        const cTrue = (tm >= 100 && tm <= 300) ? 500.0 : (tm > 300 ? 500.0 * Math.exp(-(tm - 300) / 45.0) : 0.0);
        // Optical GEFI first-order binding/unbinding ODE: dB/dt = kon*C*(1-B) - koff*B
        const dB = (kon * cTrue * (1.0 - optState) - state.koff * optState) * dtSec;
        optState = Math.max(0, Math.min(1, optState + dB));
        const optNorm = optState / (500.0 / (state.kdNm + 500.0)); // Normalized to steady-state 500 nM

        // E-AB SWV (~0.8 s effective kinetics)
        eabState += ((cTrue / 500.0) - eabState) * (dtSec / 0.45);

        truePts.push({ x: tm, y: Number((cTrue / 500.0).toFixed(3)) });
        optPts.push({ x: tm, y: Number(optNorm.toFixed(3)) });
        eabPts.push({ x: tm, y: Number(eabState.toFixed(3)) });

        if (tm % 100 === 0) {
          // FSCV 10 Hz discrete sampling (slight adsorption lag ~25 ms)
          const fscvVal = Math.min(1.0, (cTrue / 500.0) * 0.94);
          fscvPts.push({ x: tm, y: Number(fscvVal.toFixed(3)) });
        }
      }

      sbChart = new Chart(canvas.getContext('2d'), {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: _elT('พัลส์หลั่ง [DA] จริง (200 ms, 500 nM)', 'True [DA] Release Pulse (200 ms)'),
              data: truePts,
              showLine: true,
              borderColor: c.inkTrace,
              borderDash: [4, 3],
              borderWidth: 1.8,
              pointRadius: 0
            },
            {
              label: `Optical GEFI (k_off=${state.koff} s⁻¹, K_d=${state.kdNm} nM)`,
              data: optPts,
              showLine: true,
              borderColor: c.tealTrace,
              backgroundColor: c.tealFill,
              borderWidth: 2.3,
              pointRadius: 0,
              fill: true
            },
            {
              label: 'FSCV (10 Hz / 100 ms samples)',
              data: fscvPts,
              showLine: true,
              borderColor: c.inkTrace,
              backgroundColor: c.inkTrace,
              borderWidth: 1.4,
              pointRadius: 4
            },
            {
              label: 'E-AB SWV / Aptamer (~1 s)',
              data: eabPts,
              showLine: true,
              borderColor: c.mutedTrace,
              borderDash: [2, 2],
              borderWidth: 1.7,
              pointRadius: 0
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: {
            legend: { labels: { font: { size: 11 }, color: c.legend } },
            tooltip: { backgroundColor: c.tooltipBg, titleColor: c.tooltipTitle, bodyColor: c.tooltipBody, borderColor: c.tooltipBorder, borderWidth: 1 }
          },
          scales: {
            x: { min: 0, max: 1100, ticks: { font: { size: 10 }, color: c.tick }, grid: { color: c.grid }, title: { display: true, text: _elT('เวลา (ms)', 'Time (ms)'), font: { size: 10 }, color: c.title } },
            y: { min: 0, max: 1.15, ticks: { font: { size: 10 }, color: c.tick }, grid: { color: c.grid }, title: { display: true, text: _elT('การตอบสนองปรับฐาน (Normalized)', 'Normalized Sensor Response'), font: { size: 10 }, color: c.title } }
          }
        }
      });

      insightEl.innerHTML = _elT(
        `<strong class="text-[#0f766e]">การกรองเชิงเวลาข้ามกระบวนทัศน์:</strong> ตัวรับแสง <span class="font-mono-tech">GRAB_DA / dLight1</span> ทำหน้าที่เสมือนวงจรกรองความถี่ต่ำผ่าน (<span class="font-mono-tech">τ_off = ${(1000 / state.koff).toFixed(0)} ms</span>) ยืดหางสัญญาณพัลส์ 200 ms ขณะที่ <span class="font-mono-tech">FSCV (10 Hz)</span> สุ่มจุดทุก 100 ms และ <span class="font-mono-tech">E-AB SWV</span> เหมาะกับระดับวินาที`,
        `<strong class="text-[#0f766e]">Cross-Paradigm Temporal Filtering:</strong> Genetically encoded optical indicators (<span class="font-mono-tech">GRAB_DA / dLight1</span>) act as a low-pass filter (<span class="font-mono-tech">τ_off = ${(1000 / state.koff).toFixed(0)} ms</span>) broadening 200 ms transients, whereas <span class="font-mono-tech">10 Hz FSCV</span> discretely samples every 100 ms and <span class="font-mono-tech">E-AB SWV</span> tracks second-scale dynamics.`
      );
    }
  }

  function renderEabCard() {
    const p = _elT(EAB_PARADIGM_TH, EAB_PARADIGM_EN);
    document.getElementById(`${containerId}-eab-card`).innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-[11px] font-mono-tech font-medium text-[#0f766e]">${p.code}</span>
        <span class="formula-pill text-[11px]">LoD: ${p.lod}</span>
      </div>
      <div class="text-sm font-medium text-[#0f172a]">${p.name}</div>
      <p class="text-xs text-[#334155] leading-relaxed">${p.mechanism}</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px] text-[#475569]">
        <div><strong class="text-[#0f172a]">${_elT('ข้อจำกัด:', 'Limitation:')}</strong> ${p.limitation}</div>
        <div><strong class="text-[#0f766e]">${_elT('การประยุกต์คลินิก:', 'Translation:')}</strong> ${p.clinical}</div>
      </div>
    `;
  }

  function updateAll() {
    container.querySelector('[data-m3s="title"]').textContent = _elT(
      'แซนด์บ็อกซ์ฟิสิกส์การแปลงสัญญาณข้ามกระบวนทัศน์ (Debye, GluOx O₂-Hypoxia, Optical k_off & E-AB SWV)',
      'Cross-Paradigm Transduction Physics Sandbox (Debye, GluOx O₂-Hypoxia, Optical k_off & E-AB SWV)'
    );
    container.querySelector('[data-m3s="sub"]').textContent = _elT(
      'สำรวจสมการฟิสิกส์เชิงปริมาณของเซนเซอร์ 5 กระบวนทัศน์ ได้แก่ Voltammetry, Optical GEFI, Aptamer-FET, Enzymatic MEA และ E-AB SWV',
      'Quantitative transduction physics across all 5 neurochemical sensing paradigms: Voltammetry, Optical GEFI, Aptamer-FET, Enzymatic MEA, and 2024–2026 E-AB SWV.'
    );
    renderTabs();
    renderControls();
    renderPlot();
    renderEabCard();
  }

  updateAll();
  _elRegisterI18n(updateAll);
  _elRegisterTheme(() => renderPlot());
}

function initMod3PhysicsUpgrades(paretoContainerId, degContainerId, sandboxContainerId) {
  if (paretoContainerId) _initMod3Pareto(paretoContainerId);
  if (degContainerId) _initMod3Degradation(degContainerId);
  if (sandboxContainerId) _initMod3Sandbox(sandboxContainerId);
}

// -------------------------------------------------------------------------
// Global Exports (Browser window)
// -------------------------------------------------------------------------
if (typeof window !== 'undefined') {
  window.computeFscvWaveformsV2 = computeFscvWaveformsV2;
  window.initPcrDeconvLab = initPcrDeconvLab;
  window.initMod3PhysicsUpgrades = initMod3PhysicsUpgrades;
  window.EAB_PARADIGM_TH = EAB_PARADIGM_TH;
  window.EAB_PARADIGM_EN = EAB_PARADIGM_EN;
}
