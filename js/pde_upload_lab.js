// =========================================================================
// 1D Cylindrical Radial FSCV PDE Solver & Real-Data Uploader (js/pde_upload_lab.js)
// Strictly monochrome Slate + single Deep Muted Teal (#0f766e / #2dd4bf)
// Zero colorful emojis · 100% TH/EN bilingual via t(th, en)
// =========================================================================

// -------------------------------------------------------------------------
// Safe Fallbacks (allows standalone unit testing in Node.js without DOM)
// -------------------------------------------------------------------------
function _puT(th, en) {
  return typeof t === 'function' ? t(th, en) : en;
}

function _puChartColors() {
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

function _puApplyTheme(chart, c) {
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

function _puRegisterI18n(fn) {
  if (typeof i18nRefreshHooks !== 'undefined' && Array.isArray(i18nRefreshHooks)) {
    i18nRefreshHooks.push(fn);
  }
}

function _puRegisterTheme(fn) {
  if (typeof themeRefreshHooks !== 'undefined' && Array.isArray(themeRefreshHooks)) {
    themeRefreshHooks.push(fn);
  }
}

// -------------------------------------------------------------------------
// 1. 1D Cylindrical Radial FSCV PDE Solver (Thomas Tridiagonal Backward Euler)
//    dC/dt = D * (d^2C/dr^2 + (1/r) * dC/dr) on stretched r in [3.5, 80] um
//    Coupled with Langmuir surface adsorption/desorption + Butler-Volmer + iR_u
// -------------------------------------------------------------------------
function _puBuildWaveformSchedule(waveform, scanRate, eHold) {
  const v = Math.max(50, Number(scanRate) || 400);
  const holdClamped = Math.max(-0.6, Math.min(0.25, Number(eHold)));
  const segs = [];

  if (waveform === 'da_ext') {
    const eMin = Math.min(-0.1, holdClamped);
    segs.push({ e0: eMin, e1: 1.4, rate: v });
    segs.push({ e0: 1.4, e1: eMin, rate: v });
  } else if (waveform === 'ht_jackson') {
    const eStart = 0.2;
    segs.push({ e0: eStart, e1: 1.0, rate: v });
    segs.push({ e0: 1.0, e1: -0.1, rate: v });
    segs.push({ e0: -0.1, e1: eStart, rate: v });
  } else if (waveform === 'steered') {
    const eMin = Math.min(-0.1, holdClamped);
    segs.push({ e0: eMin, e1: 0.45, rate: v });
    segs.push({ e0: 0.45, e1: 0.78, rate: v * 0.28 });
    segs.push({ e0: 0.78, e1: 1.3, rate: v });
    segs.push({ e0: 1.3, e1: eMin, rate: v });
  } else {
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
        return { eApp: s.e0 + s.slope * local, dEdt: s.slope };
      }
    }
    const last = segTimes[segTimes.length - 1];
    return { eApp: last.e1, dEdt: last.slope };
  }

  return { totalTime, evalAt, segTimes };
}

// Precomputed stretched radial grid r in [3.5 um, 80.0 um] (M = 48 nodes)
const _PU_RADIAL_GRID = (function buildStretchedRadialGrid() {
  const M = 48;
  const r0 = 3.5;    // um (7 um diameter CFME)
  const rMax = 80.0; // um (far-field bulk boundary)
  const beta = 3.6;  // exponential clustering near electrode surface
  const expBetaMinus1 = Math.exp(beta) - 1.0;

  const r = new Float64Array(M);
  const distUm = new Float64Array(M);
  for (let j = 0; j < M; j++) {
    const xi = j / (M - 1);
    const frac = (Math.exp(beta * xi) - 1.0) / expBetaMinus1;
    r[j] = r0 + (rMax - r0) * frac;
    distUm[j] = r[j] - r0;
  }

  // Finite-volume cylindrical diffusion operators (per unit D = 1 um^2/s)
  // dC_j/dt = D * (alpha_j * C_{j-1} - (alpha_j + gamma_j) * C_j + gamma_j * C_{j+1})
  const alpha = new Float64Array(M);
  const gamma = new Float64Array(M);
  const rHalf0 = 0.5 * (r[0] + r[1]);
  const v0 = 0.5 * (rHalf0 * rHalf0 - r0 * r0); // surface half-cell area / (2*pi)
  const surfAreaFactor = r0 / v0;               // 1/um, converts surface flux J to dC_0/dt

  gamma[0] = rHalf0 / (v0 * (r[1] - r[0]));

  for (let j = 1; j < M - 1; j++) {
    const rMinus = 0.5 * (r[j - 1] + r[j]);
    const rPlus = 0.5 * (r[j] + r[j + 1]);
    const vj = 0.5 * (rPlus * rPlus - rMinus * rMinus);
    alpha[j] = rMinus / (vj * (r[j] - r[j - 1]));
    gamma[j] = rPlus / (vj * (r[j + 1] - r[j]));
  }

  return { M, r0, rMax, r, distUm, alpha, gamma, surfAreaFactor };
})();

// O(M) Thomas tridiagonal solver (in-place workspace arrays to avoid GC churn)
function _puThomasSolve(M, lower, diag, upper, rhs, cPrime, dPrime, out) {
  let inv = 1.0 / diag[0];
  cPrime[0] = upper[0] * inv;
  dPrime[0] = rhs[0] * inv;

  for (let i = 1; i < M; i++) {
    const denom = diag[i] - lower[i] * cPrime[i - 1];
    inv = 1.0 / denom;
    cPrime[i] = i < M - 1 ? upper[i] * inv : 0.0;
    dPrime[i] = (rhs[i] - lower[i] * dPrime[i - 1]) * inv;
  }

  out[M - 1] = dPrime[M - 1];
  for (let i = M - 2; i >= 0; i--) {
    out[i] = dPrime[i] - cPrime[i] * out[i + 1];
  }
}

function solveRadialFscvPde(params = {}) {
  const tStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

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
  const subSteps = 3; // Backward Euler is unconditionally L-stable; 480 implicit steps per sweep
  const sched = _puBuildWaveformSchedule(waveform, scanRate, eHold);
  const dtOut = sched.totalTime / steps;
  const dtSub = dtOut / subSteps;

  // Electrochemistry & cylindrical transport constants (37 C brain tissue)
  const is5HT = waveform === 'ht_jackson';
  const isExt = waveform === 'da_ext';
  const fRT = 37.45; // F / (R * T) at 310 K [V^-1]
  const alphaOx = is5HT ? 0.36 : 0.34;
  const alphaRed = is5HT ? 0.33 : 0.32;
  const eFormal = is5HT ? 0.36 : 0.21;
  const D_um2s = is5HT ? 540.0 : 600.0; // 5.4e-6 (5-HT) / 6.0e-6 (DA) cm^2/s in um^2/s

  // Holding-time & holding-potential Langmuir pre-adsorption (Bath & Wightman 2000)
  const tHold = Math.max(0.0005, (1.0 / fRep) - sched.totalTime);
  const concUm = conc / 1000.0;
  const kdUm = is5HT ? 1.8 : 2.8;
  const holdRef = is5HT ? 0.2 : -0.4;
  const holdAffinity = Math.max(0.30, Math.min(1.85, Math.exp(-1.45 * (eHold - holdRef))));
  const kLang = (1.0 / kdUm) * holdAffinity;
  const thetaEq = (concUm * kLang) / (1.0 + concUm * kLang);
  const tauAds = is5HT ? 0.025 : 0.032; // s
  const holdFrac = 1.0 - Math.exp(-tHold / tauAds);
  const extActivation = isExt ? 1.22 : 1.0;
  const siteCleanliness = Math.pow(Math.min(1.15, k0 / 0.035), 0.48);

  // Initial surface coverages at start of sweep
  let thetaDA = thetaEq * holdFrac * siteCleanliness * extActivation;
  let thetaDOQ = 0.0;

  // Surface rate constants
  const ksRef = is5HT ? 145.0 : 58.0; // s^-1 at k0 = 0.035 cm/s
  const ks = ksRef * (k0 / 0.035);
  const kDesDOQ = is5HT ? 130.0 : 95.0; // s^-1
  const kDesDA = 9.0; // s^-1
  const qMaxAdsNc = (is5HT ? 0.014 : 0.021) * (cdl / 1.0); // nC

  // Physical cylindrical CFME area conversion:
  // A_geom = 2 * pi * 3.5 um * 100 um = 2.199e-5 cm^2, roughness factor ~2.6x for etched T-650 CFME
  // I_diff [nA] = n * F * A_eff * J_BV [uM * um/s] * 1e-4
  const nF = 2.0 * 96485.33;
  const aEffCm2 = 2.199e-5 * 2.65 * (cdl / 1.0);
  const fluxToNa = nF * aEffCm2 * 1e-4; // nA per (uM * um/s)

  // Heterogeneous rate constant k0 [cm/s] -> [um/s]
  const k0UmS = k0 * 1e4;

  // Radial PDE state arrays (in uM)
  const { M, distUm, alpha, gamma, surfAreaFactor } = _PU_RADIAL_GRID;
  const cRed = new Float64Array(M);
  const cOx = new Float64Array(M);
  const cRedNext = new Float64Array(M);
  const cOxNext = new Float64Array(M);

  // Pre-allocate Thomas tridiagonal workspaces
  const lower = new Float64Array(M);
  const diag = new Float64Array(M);
  const upper = new Float64Array(M);
  const rhs = new Float64Array(M);
  const cPrime = new Float64Array(M);
  const dPrime = new Float64Array(M);

  // Initialize holding equilibrium radial profile:
  // At high fRep (short tHold), rapid surface re-adsorption produces a slight near-surface dip
  const holdDip = Math.min(0.18, 0.22 * Math.exp(-tHold / 0.015) * (concUm > 0 ? 1 : 0));
  const concProfileHold = new Array(M);
  for (let j = 0; j < M; j++) {
    const recovery = 1.0 - holdDip * Math.exp(-distUm[j] / 2.6);
    cRed[j] = concUm * recovery;
    cOx[j] = 0.0;
    concProfileHold[j] = Number((cRed[j] * 1000.0).toFixed(2)); // nM
  }

  // Precompute constant interior tridiagonal coefficients for Backward Euler
  const dtD = dtSub * D_um2s;
  const baseLower = new Float64Array(M);
  const baseDiag = new Float64Array(M);
  const baseUpper = new Float64Array(M);
  baseLower[0] = 0.0;
  baseDiag[0] = 1.0 + dtD * gamma[0];
  baseUpper[0] = -dtD * gamma[0];
  for (let j = 1; j < M - 1; j++) {
    baseLower[j] = -dtD * alpha[j];
    baseDiag[j] = 1.0 + dtD * (alpha[j] + gamma[j]);
    baseUpper[j] = -dtD * gamma[j];
  }
  // Outer Dirichlet boundary r = 80 um: C_R = concUm, C_O = 0
  baseLower[M - 1] = 0.0;
  baseDiag[M - 1] = 1.0;
  baseUpper[M - 1] = 0.0;

  // Capacitive RC background state (tau_RC = R_u * C_dl)
  const tauRc = Math.max(1.5e-5, (ruKohm * 1e3) * (cdl * 1e-9));
  let iCap = 0.0;
  let iFarPrev = 0.0;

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

  let concProfilePeak = concProfileHold.slice();
  let capturedPeakProfile = false;

  for (let i = 0; i <= steps; i++) {
    const tOut = i * dtOut;

    if (i > 0) {
      for (let s = 0; s < subSteps; s++) {
        const tCur = (i - 1) * dtOut + (s + 0.5) * dtSub;
        const { eApp, dEdt } = sched.evalAt(tCur);

        // Potential-dependent pseudocapacitance of carbon surface oxides
        const cdlEff = cdl * (1.0 + 0.14 * Math.max(-0.5, eApp + 0.4));
        const iCapTarget = cdlEff * dEdt;
        const rcDecay = Math.exp(-dtSub / tauRc);
        iCap = iCapTarget + (iCap - iCapTarget) * rcDecay;

        // Uncompensated tissue resistance iR_u ohmic drop
        const iTotPrev = iCap + iFarPrev;
        const irDropV = iTotPrev * ruKohm * 1e-6;
        const irDropMvCur = Math.abs(irDropV) * 1000.0;
        if (irDropMvCur > maxIrDropMv) maxIrDropMv = irDropMvCur;

        const eEff = eApp - irDropV;
        const eta = eEff - eFormal;

        // Butler-Volmer kinetics (clamped exponents for numerical safety)
        const expOx = Math.exp(Math.max(-20, Math.min(18, alphaOx * fRT * eta)));
        const expRed = Math.exp(Math.max(-20, Math.min(18, -alphaRed * fRT * eta)));
        const kOxSurf = ks * expOx;
        const kRedSurf = ks * expRed;

        // 1) Coupled Langmuir surface coverage ODE (implicit 2x2)
        const a11 = 1.0 + dtSub * (kOxSurf + kDesDA);
        const a12 = -dtSub * kRedSurf;
        const a21 = -dtSub * kOxSurf;
        const a22 = 1.0 + dtSub * (kRedSurf + kDesDOQ);
        const det = a11 * a22 - a12 * a21;
        const localThetaEq = (cRed[0] * kLang) / (1.0 + cRed[0] * kLang);
        const b1 = thetaDA + dtSub * kDesDA * localThetaEq * siteCleanliness * 0.25;
        const b2 = thetaDOQ;

        const nextDA = Math.max(0, (a22 * b1 - a12 * b2) / det);
        const nextDOQ = Math.max(0, (-a21 * b1 + a11 * b2) / det);
        const iAds = qMaxAdsNc * (kOxSurf * nextDA - kRedSurf * nextDOQ);
        thetaDA = nextDA;
        thetaDOQ = nextDOQ;

        // 2) 1D Cylindrical Radial PDE Backward-Euler Thomas solve for C_R(r, t)
        const kHetOx = Math.min(2e6, k0UmS * expOx);
        const kHetRed = Math.min(2e6, k0UmS * expRed);
        const dtSurf = dtSub * surfAreaFactor;

        lower.set(baseLower);
        diag.set(baseDiag);
        upper.set(baseUpper);
        diag[0] = baseDiag[0] + dtSurf * kHetOx;

        rhs[0] = cRed[0] + dtSurf * kHetRed * cOx[0];
        for (let j = 1; j < M - 1; j++) rhs[j] = cRed[j];
        rhs[M - 1] = concUm;

        _puThomasSolve(M, lower, diag, upper, rhs, cPrime, dPrime, cRedNext);
        for (let j = 0; j < M; j++) cRed[j] = cRedNext[j] > 0 ? cRedNext[j] : 0;

        // 3) 1D Cylindrical Radial PDE Backward-Euler Thomas solve for C_O(r, t)
        diag[0] = baseDiag[0] + dtSurf * kHetRed;
        rhs[0] = cOx[0] + dtSurf * kHetOx * cRed[0];
        for (let j = 1; j < M - 1; j++) rhs[j] = cOx[j];
        rhs[M - 1] = 0.0;

        _puThomasSolve(M, lower, diag, upper, rhs, cPrime, dPrime, cOxNext);
        for (let j = 0; j < M; j++) cOx[j] = cOxNext[j] > 0 ? cOxNext[j] : 0;

        // Net heterogeneous diffusive flux at r = r0 = 3.5 um
        const jFlux = kHetOx * cRed[0] - kHetRed * cOx[0]; // uM * um / s
        const iDiff = fluxToNa * jFlux;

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
      capturedPeakProfile = true;
      for (let j = 0; j < M; j++) {
        concProfilePeak[j] = Number((cRed[j] * 1000.0).toFixed(2));
      }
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

  // Compute radial depletion layer thickness delta (90% bulk recovery distance from r0 = 3.5 um)
  let depletionLayerUm = 0.0;
  if (capturedPeakProfile && conc > 1e-6) {
    const target90 = 0.90 * conc;
    if (concProfilePeak[0] < target90) {
      for (let j = 1; j < M; j++) {
        if (concProfilePeak[j] >= target90) {
          const c0 = concProfilePeak[j - 1];
          const c1 = concProfilePeak[j];
          const frac = (c1 - c0) > 1e-9 ? (target90 - c0) / (c1 - c0) : 0.0;
          depletionLayerUm = distUm[j - 1] + frac * (distUm[j] - distUm[j - 1]);
          break;
        }
      }
    }
  }

  const adsFraction = (peakAdsMag + peakDiffMag) > 1e-6
    ? peakAdsMag / (peakAdsMag + peakDiffMag)
    : 0.72;
  const alphaExp = 0.5 + 0.5 * adsFraction;
  const ibgNominal = cdl * scanRate;
  const deltaEpMv = Math.abs(epa - epc) * 1000.0;

  const radialGridUm = new Array(M);
  for (let j = 0; j < M; j++) radialGridUm[j] = Number(distUm[j].toFixed(3));

  const tEnd = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const solverMs = Math.max(0.01, tEnd - tStart);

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
    irDropMv: Number(maxIrDropMv.toFixed(1)),
    radialGridUm,
    concProfilePeak,
    concProfileHold,
    depletionLayerUm: Number(depletionLayerUm.toFixed(2)),
    solverMs: Number(solverMs.toFixed(2))
  };
}

// -------------------------------------------------------------------------
// 2. 1D Radial Depletion Profile Widget (initPdeProfileWidget + updatePdeProfileWidget)
// -------------------------------------------------------------------------
let _puActivePdeUpdater = null;

function initPdeProfileWidget(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let zoomMaxUm = 20; // Default zoomed view [0..20 um] to clearly resolve depletion layer
  let lastResult = solveRadialFscvPde();
  let pdeChart = null;

  container.innerHTML = `
    <div class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3.5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
        <div class="space-y-0.5">
          <div class="text-[11px] font-mono-tech text-[#0f766e] uppercase tracking-wide" data-pde-el="tag"></div>
          <h4 class="text-sm font-medium text-[#0f172a]" data-pde-el="title"></h4>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" data-pde-zoom="20" class="px-2.5 py-1 rounded-lg text-[11px] font-mono-tech pill-active transition">0–20 µm</button>
          <button type="button" data-pde-zoom="76.5" class="px-2.5 py-1 rounded-lg text-[11px] font-mono-tech pill-inactive transition">0–76.5 µm</button>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-2.5">
        <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-2.5">
          <div class="text-[10px] text-[#64748b]" data-pde-el="k-delta"></div>
          <div id="${containerId}-delta" class="text-sm font-mono-tech font-medium text-[#0f766e] mt-0.5">—</div>
        </div>
        <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-2.5">
          <div class="text-[10px] text-[#64748b]" data-pde-el="k-csurf"></div>
          <div id="${containerId}-csurf" class="text-sm font-mono-tech font-medium text-[#0f172a] mt-0.5">—</div>
        </div>
        <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-2.5">
          <div class="text-[10px] text-[#64748b]" data-pde-el="k-ms"></div>
          <div id="${containerId}-ms" class="text-sm font-mono-tech font-medium text-[#0f172a] mt-0.5">—</div>
        </div>
      </div>

      <div class="chart-box-sm" style="min-height: 210px;">
        <canvas id="${containerId}-canvas"></canvas>
      </div>

      <p class="text-[11px] text-[#64748b] leading-relaxed" data-pde-el="caption"></p>
    </div>
  `;

  const c = _puChartColors();
  const canvas = document.getElementById(`${containerId}-canvas`);
  pdeChart = new Chart(canvas.getContext('2d'), {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Holding Equilibrium C(r, t_hold)',
          data: [],
          showLine: true,
          borderColor: c.mutedTrace,
          backgroundColor: 'transparent',
          borderDash: [5, 4],
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.2
        },
        {
          label: 'Anodic Peak C(r, E_pa)',
          data: [],
          showLine: true,
          borderColor: c.tealTrace,
          backgroundColor: c.tealFill,
          borderWidth: 2.3,
          pointRadius: 0,
          fill: true,
          tension: 0.2
        }
      ]
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      plugins: {
        legend: { labels: { font: { size: 11 }, boxWidth: 12, color: c.legend } },
        tooltip: {
          backgroundColor: c.tooltipBg,
          titleColor: c.tooltipTitle,
          bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder,
          borderWidth: 1,
          padding: 9,
          callbacks: {
            title: (items) => _puT(
              `ระยะจากผิวขั้วไฟฟ้า (r − r₀): ${items[0].parsed.x.toFixed(2)} µm`,
              `Distance from CFME (r − r₀): ${items[0].parsed.x.toFixed(2)} µm`
            ),
            label: (item) => `${item.dataset.label}: ${item.parsed.y.toFixed(1)} nM`
          }
        }
      },
      scales: {
        x: {
          type: 'linear',
          min: 0,
          max: zoomMaxUm,
          ticks: { font: { size: 10 }, color: c.tick },
          grid: { color: c.grid },
          title: { display: true, text: '', font: { size: 10 }, color: c.title }
        },
        y: {
          min: 0,
          ticks: { font: { size: 10 }, color: c.tick },
          grid: { color: c.grid },
          title: { display: true, text: '', font: { size: 10 }, color: c.title }
        }
      }
    }
  });

  function renderTextAndChart(res) {
    if (!res || !Array.isArray(res.radialGridUm)) return;
    lastResult = res;

    container.querySelector('[data-pde-el="tag"]').textContent = _puT(
      '1D Cylindrical Radial PDE · Backward-Euler Thomas Solver (r ∈ [3.5, 80] µm)',
      '1D Cylindrical Radial PDE · Backward-Euler Thomas Solver (r ∈ [3.5, 80] µm)'
    );
    container.querySelector('[data-pde-el="title"]').textContent = _puT(
      'โปรไฟล์การลดลงของความเข้มข้นตามแนวรัศมี C(r) รอบขั้วไฟฟ้า CFME 7 µm',
      '1D Radial Depletion Profile C(r) vs. Distance from 7 µm CFME (r − r₀)'
    );
    container.querySelector('[data-pde-el="k-delta"]').textContent = _puT(
      'ชั้นพร่องการแพร่ δ (90% Bulk)',
      'Depletion Layer δ (90% Bulk)'
    );
    container.querySelector('[data-pde-el="k-csurf"]').textContent = _puT(
      'ความเข้มข้นผิว C(r₀) ที่ยอดแอโนด',
      'Surface C(r₀) at Anodic Peak'
    );
    container.querySelector('[data-pde-el="k-ms"]').textContent = _puT(
      'เวลาคำนวณ PDE (Thomas)',
      'PDE Solve Time (Thomas)'
    );
    container.querySelector('[data-pde-el="caption"]').textContent = _puT(
      'แก้สมการการแพร่ทรงกระบอก ∂C/∂t = D(∂²C/∂r² + (1/r)∂C/∂r) ร่วมกับจลนศาสตร์ Butler-Volmer, แรงดันตก iR_u และการดูดซับแบบ Langmuir ที่ผิว r₀ = 3.5 µm',
      'Solves cylindrical radial diffusion ∂C/∂t = D(∂²C/∂r² + (1/r)∂C/∂r) coupled with Butler-Volmer kinetics, iR_u drop, and Langmuir surface adsorption at r₀ = 3.5 µm.'
    );

    const bulkConc = res.concProfileHold[res.concProfileHold.length - 1] || 0;
    const cSurfPeak = res.concProfilePeak[0] || 0;
    const pctBulk = bulkConc > 1e-6 ? Math.round((cSurfPeak / bulkConc) * 100) : 0;

    document.getElementById(`${containerId}-delta`).textContent = `${res.depletionLayerUm.toFixed(2)} µm`;
    document.getElementById(`${containerId}-csurf`).textContent = `${cSurfPeak.toFixed(0)} nM (${pctBulk}%)`;
    document.getElementById(`${containerId}-ms`).textContent = `${res.solverMs.toFixed(2)} ms`;

    const holdPts = [];
    const peakPts = [];
    for (let j = 0; j < res.radialGridUm.length; j++) {
      const x = res.radialGridUm[j];
      holdPts.push({ x, y: res.concProfileHold[j] });
      peakPts.push({ x, y: res.concProfilePeak[j] });
    }

    const epaStr = `${res.epa >= 0 ? '+' : ''}${res.epa.toFixed(2)} V`;
    pdeChart.data.datasets[0].label = _puT('สมดุลช่วงถือศักย์ C(r, t_hold)', 'Holding Equilibrium C(r, t_hold)');
    pdeChart.data.datasets[1].label = _puT(`ยอดออกซิเดชัน C(r) ที่ ${epaStr}`, `Anodic Peak C(r) at ${epaStr}`);
    pdeChart.data.datasets[0].data = holdPts;
    pdeChart.data.datasets[1].data = peakPts;
    pdeChart.options.scales.x.max = zoomMaxUm;
    pdeChart.options.scales.x.title.text = _puT('ระยะทางจากผิว CFME 7 µm, r − r₀ (µm)', 'Distance from 7 µm CFME Surface, r − r₀ (µm)');
    pdeChart.options.scales.y.title.text = _puT('ความเข้มข้นสารลดรูป C(r) (nM)', 'Reduced Analyte Concentration C(r) (nM)');
    pdeChart.update();
  }

  container.querySelectorAll('[data-pde-zoom]').forEach(btn => {
    btn.addEventListener('click', () => {
      zoomMaxUm = Number(btn.getAttribute('data-pde-zoom'));
      container.querySelectorAll('[data-pde-zoom]').forEach(b => {
        b.className = b === btn
          ? 'px-2.5 py-1 rounded-lg text-[11px] font-mono-tech pill-active transition'
          : 'px-2.5 py-1 rounded-lg text-[11px] font-mono-tech pill-inactive transition';
      });
      renderTextAndChart(lastResult);
    });
  });

  _puActivePdeUpdater = renderTextAndChart;
  renderTextAndChart(lastResult);

  _puRegisterI18n(() => renderTextAndChart(lastResult));
  _puRegisterTheme((themeCols) => {
    pdeChart.data.datasets[0].borderColor = themeCols.mutedTrace;
    pdeChart.data.datasets[1].borderColor = themeCols.tealTrace;
    pdeChart.data.datasets[1].backgroundColor = themeCols.tealFill;
    _puApplyTheme(pdeChart, themeCols);
  });
}

function updatePdeProfileWidget(pdeResult) {
  if (typeof _puActivePdeUpdater === 'function' && pdeResult) {
    _puActivePdeUpdater(pdeResult);
  }
}

// -------------------------------------------------------------------------
// 3. Real Experimental CSV/JSON FSCV Sweep Analyzer (Module 8)
// -------------------------------------------------------------------------
const _PU_Q_ALPHA_95 = 0.8035; // nA^2 (Keithley 95% residual threshold, 850-pt normalized)

function _puSolve4x4(M, b) {
  const A = M.map((row, i) => [row[0], row[1], row[2], row[3], b[i]]);
  for (let i = 0; i < 4; i++) {
    let maxRow = i;
    for (let r = i + 1; r < 4; r++) {
      if (Math.abs(A[r][i]) > Math.abs(A[maxRow][i])) maxRow = r;
    }
    const tmp = A[i]; A[i] = A[maxRow]; A[maxRow] = tmp;
    const piv = Math.abs(A[i][i]) < 1e-12 ? 1e-12 : A[i][i];
    for (let c = i; c <= 4; c++) A[i][c] /= piv;
    for (let r = 0; r < 4; r++) {
      if (r === i) continue;
      const f = A[r][i];
      for (let c = i; c <= 4; c++) A[r][c] -= f * A[i][c];
    }
  }
  return [A[0][4], A[1][4], A[2][4], A[3][4]];
}

// 4-Analyte FSCV Basis Vector at potential E and scan direction (+1 anodic, -1 cathodic)
// Matches Module 8 canonical basis: 1 uM DA, 1 uM 5-HT, 100 uM AA, 0.10 pH at 400 V/s
function _puEval4AnalyteBasis(eEff, isAnodic) {
  const da = isAnodic
    ? 13.0 * Math.exp(-Math.pow((eEff - 0.60) / 0.155, 2))
    : -0.62 * 13.0 * Math.exp(-Math.pow((eEff - (-0.20)) / 0.175, 2));
  const ht = isAnodic
    ? 18.5 * Math.exp(-Math.pow((eEff - 0.56) / 0.115, 2))
    : -0.42 * 18.5 * Math.exp(-Math.pow((eEff - 0.00) / 0.120, 2));
  const aa = isAnodic
    ? 4.5 * (1.0 / (1.0 + Math.exp(-(eEff - 0.34) / 0.09)))
    : 0.0;
  const ph = isAnodic
    ? (-2.2 * Math.exp(-Math.pow((eEff - 0.15) / 0.18, 2)) + 1.8 * Math.exp(-Math.pow((eEff - 0.85) / 0.22, 2)))
    : (1.9 * Math.exp(-Math.pow((eEff - (-0.10)) / 0.20, 2)));
  return [da, ht, aa, ph];
}

// Deterministic pseudo-random generator for reproducible sample wet-lab sweeps
function _puSeededNormal(seedObj) {
  seedObj.s = (seedObj.s * 1664525 + 1013904223) >>> 0;
  const u1 = Math.max(1e-7, seedObj.s / 4294967296);
  seedObj.s = (seedObj.s * 1664525 + 1013904223) >>> 0;
  const u2 = seedObj.s / 4294967296;
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

function _puGenerateSampleSweep(presetKey) {
  const N = 170;
  const half = N / 2;
  const potentials = [];
  const iBg = [];
  const iTotal = [];
  const seed = { s: presetKey === 'drifted_mix' ? 987654321 : 123456789 };

  const isMix = presetKey === 'drifted_mix';
  const daNm = 250;
  const htNm = isMix ? 120 : 0;
  const aaUm = isMix ? 200 : 0;
  const dPh = isMix ? 0.08 : 0;
  const driftV = isMix ? 0.045 : 0.0; // +45 mV Ag/AgCl drift triggers Q > Q_alpha
  const noiseNa = isMix ? 0.028 : 0.014; // ~14-28 pA_rms

  for (let k = 0; k < N; k++) {
    const anodic = k <= half;
    const e = anodic
      ? (-0.40 + (k / half) * 1.70)
      : (1.30 - ((k - half) / half) * 1.70);
    const eEff = e + driftV;

    const rcTurn = anodic
      ? (1.0 - Math.exp(-(e + 0.40) / 0.065))
      : -(1.0 - Math.exp(-(1.30 - e) / 0.065));
    const bg = 400.0 * rcTurn * (1.0 + 0.10 * (e + 0.40)) + (e / 120.0) * 1000.0;

    // Subtle Ag/AgCl drift oxide tilt when drifted
    const driftTilt = isMix
      ? (anodic ? 1 : -1) * 0.85 * Math.exp(-Math.pow((e - 0.35) / 0.28, 2))
      : 0.0;

    const b = _puEval4AnalyteBasis(eEff, anodic);
    const redox = (daNm / 1000.0) * b[0]
      + (htNm / 1000.0) * b[1]
      + (aaUm / 100.0) * b[2]
      + (dPh / 0.10) * b[3];

    const n = _puSeededNormal(seed) * noiseNa;

    potentials.push(Number(e.toFixed(4)));
    iBg.push(Number(bg.toFixed(3)));
    iTotal.push(Number((bg + driftTilt + redox + n).toFixed(3)));
  }

  return {
    name: isMix ? 'sample_drifted_200uM_AA_mix.csv' : 'sample_clean_250nM_DA.csv',
    presetKey,
    potentials,
    i_total: iTotal,
    i_bg: iBg
  };
}

function _puParseSweepFile(text, fileName) {
  const trimmed = (text || '').trim();
  if (!trimmed) throw new Error('Empty file');

  // JSON format: { potentials, i_total, i_bg? }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const obj = JSON.parse(trimmed);
    const potentials = obj.potentials || obj.potential_V || obj.E;
    const iTotal = obj.i_total || obj.i_total_nA || obj.iTotal;
    const iBg = obj.i_bg || obj.i_bg_nA || obj.iBg || null;
    if (!Array.isArray(potentials) || !Array.isArray(iTotal) || potentials.length < 20 || potentials.length !== iTotal.length) {
      throw new Error('JSON must contain equal-length arrays "potentials" and "i_total" (min 20 points).');
    }
    return {
      name: fileName || 'uploaded_sweep.json',
      potentials: potentials.map(Number),
      i_total: iTotal.map(Number),
      i_bg: Array.isArray(iBg) && iBg.length === potentials.length ? iBg.map(Number) : null
    };
  }

  // CSV format: potential_V, i_total_nA[, i_bg_nA] (or index, potential_V, i_total_nA, i_bg_nA)
  const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0 && !l.startsWith('#'));
  if (lines.length < 20) throw new Error('CSV must contain at least 20 data rows.');

  let startRow = 0;
  let colPot = 0;
  let colTot = 1;
  let colBg = 2;

  const firstCols = lines[0].split(/[,\t;]+/).map(s => s.trim().toLowerCase());
  const hasHeader = isNaN(Number(firstCols[0])) || isNaN(Number(firstCols[1]));
  if (hasHeader) {
    startRow = 1;
    const idxPot = firstCols.findIndex(h => h.includes('pot') || h === 'e' || h === 'v' || h.includes('volt'));
    const idxTot = firstCols.findIndex(h => h.includes('total') || h === 'i' || h === 'i_na' || h === 'current');
    const idxBg = firstCols.findIndex(h => h.includes('bg') || h.includes('base'));
    if (idxPot >= 0) colPot = idxPot;
    if (idxTot >= 0) colTot = idxTot;
    else colTot = colPot + 1;
    colBg = idxBg >= 0 ? idxBg : -1;
  } else if (firstCols.length >= 4 && Math.abs(Number(firstCols[0])) < 1e-6 && Number(firstCols[1]) <= 0.5) {
    // Handle headerless index, potential_V, i_total_nA, i_bg_nA
    colPot = 1; colTot = 2; colBg = 3;
  }

  const potentials = [];
  const iTotal = [];
  const iBg = [];
  let hasAllBg = colBg >= 0;

  for (let r = startRow; r < lines.length; r++) {
    const parts = lines[r].split(/[,\t;]+/).map(s => s.trim());
    const p = Number(parts[colPot]);
    const it = Number(parts[colTot]);
    if (!Number.isFinite(p) || !Number.isFinite(it)) continue;
    potentials.push(p);
    iTotal.push(it);
    if (hasAllBg) {
      const bgVal = parts[colBg] !== undefined && parts[colBg] !== '' ? Number(parts[colBg]) : NaN;
      if (Number.isFinite(bgVal)) iBg.push(bgVal);
      else hasAllBg = false;
    }
  }

  if (potentials.length < 20) throw new Error('Could not parse >= 20 valid numeric rows from CSV.');

  return {
    name: fileName || 'uploaded_sweep.csv',
    potentials,
    i_total: iTotal,
    i_bg: hasAllBg && iBg.length === potentials.length ? iBg : null
  };
}

// Automatic capacitive RC envelope subtraction when i_bg is absent
function _puAutoSubtractCapacitiveBg(potentials, iTotal, isAnodicArr, apexIdx) {
  const N = potentials.length;
  const bgEst = new Array(N).fill(0);

  // Fit 3-parameter RC + linear envelope per branch: b0*(1 - exp(-dE/0.065)) + b1*E*(1 - exp(-dE/0.065)) + b2*E
  // Anchor on edge points outside the Faradaic oxidation/reduction peaks
  function fitBranch(indices, anodic) {
    const eStart = anodic ? potentials[indices[0]] : potentials[apexIdx];
    const anchorIdx = indices.filter(k => {
      const e = potentials[k];
      return anodic ? (e < 0.05 || e > 1.05) : (e > 0.35);
    });
    const useIdx = anchorIdx.length >= 6 ? anchorIdx : indices;

    // 3x3 normal equations
    const G = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const rhs = [0, 0, 0];

    function feat(e) {
      const dE = Math.max(0, anodic ? (e - eStart) : (eStart - e));
      const rc = (anodic ? 1 : -1) * (1.0 - Math.exp(-dE / 0.065));
      return [rc, rc * (e + 0.40), e];
    }

    for (let m = 0; m < useIdx.length; m++) {
      const k = useIdx[m];
      const f = feat(potentials[k]);
      const y = iTotal[k];
      for (let r = 0; r < 3; r++) {
        rhs[r] += f[r] * y;
        for (let c = 0; c < 3; c++) G[r][c] += f[r] * f[c];
      }
    }
    for (let r = 0; r < 3; r++) G[r][r] += 1e-6;

    // Solve 3x3 via Gaussian elimination
    const M = [
      [G[0][0], G[0][1], G[0][2], rhs[0]],
      [G[1][0], G[1][1], G[1][2], rhs[1]],
      [G[2][0], G[2][1], G[2][2], rhs[2]]
    ];
    for (let i = 0; i < 3; i++) {
      let piv = i;
      for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r;
      const tmp = M[i]; M[i] = M[piv]; M[piv] = tmp;
      const d = Math.abs(M[i][i]) < 1e-12 ? 1e-12 : M[i][i];
      for (let c = i; c <= 3; c++) M[i][c] /= d;
      for (let r = 0; r < 3; r++) {
        if (r === i) continue;
        const fac = M[r][i];
        for (let c = i; c <= 3; c++) M[r][c] -= fac * M[i][c];
      }
    }
    const w = [M[0][3], M[1][3], M[2][3]];

    for (let m = 0; m < indices.length; m++) {
      const k = indices[m];
      const f = feat(potentials[k]);
      bgEst[k] = w[0] * f[0] + w[1] * f[1] + w[2] * f[2];
    }
  }

  const anIdx = [];
  const catIdx = [];
  for (let k = 0; k < N; k++) {
    if (isAnodicArr[k]) anIdx.push(k);
    else catIdx.push(k);
  }
  if (anIdx.length >= 4) fitBranch(anIdx, true);
  if (catIdx.length >= 4) fitBranch(catIdx, false);

  return bgEst;
}

function _puAnalyzeSweep(sweep) {
  const N = sweep.potentials.length;
  const potentials = sweep.potentials;
  const iTotal = sweep.i_total;

  // Detect anodic vs cathodic branch from peak potential apex
  let apexIdx = 0;
  let maxPot = -Infinity;
  for (let k = 0; k < N; k++) {
    if (potentials[k] > maxPot) {
      maxPot = potentials[k];
      apexIdx = k;
    }
  }
  const isAnodicArr = new Array(N);
  for (let k = 0; k < N; k++) isAnodicArr[k] = k <= apexIdx;

  // Baseline subtraction
  const autoSubtracted = !Array.isArray(sweep.i_bg);
  const iBg = autoSubtracted
    ? _puAutoSubtractCapacitiveBg(potentials, iTotal, isAnodicArr, apexIdx)
    : sweep.i_bg;

  const deltaI = new Array(N);
  for (let k = 0; k < N; k++) deltaI[k] = iTotal[k] - iBg[k];

  // Build 4-analyte OLS/PCR design matrix at uploaded potentials
  const cols = [[], [], [], []];
  for (let k = 0; k < N; k++) {
    const b = _puEval4AnalyteBasis(potentials[k], isAnodicArr[k]);
    for (let j = 0; j < 4; j++) cols[j].push(b[j]);
  }

  const AtA = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  const AtY = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < N; k++) AtY[i] += cols[i][k] * deltaI[k];
    for (let j = 0; j < 4; j++) {
      let s = 0;
      for (let k = 0; k < N; k++) s += cols[i][k] * cols[j][k];
      AtA[i][j] = s + (i === j ? 1e-6 : 0);
    }
  }

  const cHat = _puSolve4x4(AtA, AtY);
  const daNm = Math.max(0, cHat[0] * 1000.0);
  const htNm = Math.max(0, cHat[1] * 1000.0);
  const aaUm = Math.max(0, cHat[2] * 100.0);
  const dPh = cHat[3] * 0.10;

  // Reconstructed CV & Keithley Q residual (normalized to 850-pt equivalent)
  const fitI = new Array(N);
  const resI = new Array(N);
  let qSum = 0;
  for (let k = 0; k < N; k++) {
    const f = cHat[0] * cols[0][k] + cHat[1] * cols[1][k] + cHat[2] * cols[2][k] + cHat[3] * cols[3][k];
    const r = deltaI[k] - f;
    fitI[k] = f;
    resI[k] = r;
    qSum += r * r;
  }
  const qStat = qSum * (850.0 / N);
  const qPass = qStat <= _PU_Q_ALPHA_95;

  // Naive peak height at +0.60 V on anodic sweep (13.0 nA per 1000 nM DA)
  let bestOxIdx = 0;
  let bestDist = Infinity;
  for (let k = 0; k <= apexIdx; k++) {
    const d = Math.abs(potentials[k] - 0.60);
    if (d < bestDist) {
      bestDist = d;
      bestOxIdx = k;
    }
  }
  const naivePeakNa = deltaI[bestOxIdx];
  const naiveDaNm = Math.max(0, (naivePeakNa / 13.0) * 1000.0);
  const naiveErrPct = daNm > 1.0 ? ((naiveDaNm - daNm) / daNm) * 100.0 : 0.0;

  return {
    name: sweep.name,
    nPts: N,
    autoSubtracted,
    potentials,
    deltaI,
    fitI,
    resI,
    daNm,
    htNm,
    aaUm,
    dPh,
    naiveDaNm,
    naiveErrPct,
    qStat,
    qAlpha: _PU_Q_ALPHA_95,
    qPass,
    potMin: Math.min(...potentials),
    potMax: Math.max(...potentials)
  };
}

function initRealDataUploader(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let currentSweep = _puGenerateSampleSweep('clean_da');
  let currentAnalysis = _puAnalyzeSweep(currentSweep);
  let uploadChart = null;
  let errorMsg = '';

  container.innerHTML = `
    <div class="clinical-card p-5 sm:p-6 space-y-5">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div class="space-y-1">
          <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#f8fafc] border border-slate-200 text-[#0f766e] text-[11px] font-medium" data-up-el="badge"></div>
          <h3 class="text-base sm:text-lg font-medium text-[#0f172a]" data-up-el="title"></h3>
          <p class="text-xs text-[#64748b] max-w-3xl" data-up-el="subtitle"></p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" id="${containerId}-sample-clean" class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium pill-active transition" data-up-el="btn-clean"></button>
          <button type="button" id="${containerId}-sample-mix" class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium pill-inactive transition" data-up-el="btn-mix"></button>
          <button type="button" id="${containerId}-download-csv" class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-300 bg-white text-[#0f172a] hover:bg-[#f8fafc] transition" data-up-el="btn-dl"></button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- Left: Dropzone + Deconvolution Readouts -->
        <div class="lg:col-span-5 space-y-3.5">
          <div id="${containerId}-dropzone" class="rounded-xl border-2 border-dashed border-slate-300 bg-[#f8fafc] hover:border-[#0f766e] p-4 text-center cursor-pointer transition space-y-1.5">
            <input id="${containerId}-file-input" type="file" accept=".csv,.json,.txt" class="hidden" />
            <div class="text-xs font-medium text-[#0f172a]" data-up-el="drop-title"></div>
            <div class="text-[11px] font-mono-tech text-[#64748b]" data-up-el="drop-fmt"></div>
            <div id="${containerId}-file-meta" class="text-[11px] font-mono-tech text-[#0f766e] pt-1"></div>
            <div id="${containerId}-file-err" class="text-[11px] font-mono-tech text-[#0f172a] hidden"></div>
          </div>

          <!-- 4-Analyte OLS/PCR Concentration Grid -->
          <div class="grid grid-cols-2 gap-2.5">
            <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3">
              <div class="text-[10px] text-[#64748b]" data-up-el="k-da"></div>
              <div id="${containerId}-da" class="text-base font-mono-tech font-medium text-[#0f766e] mt-0.5">—</div>
            </div>
            <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3">
              <div class="text-[10px] text-[#64748b]" data-up-el="k-ht"></div>
              <div id="${containerId}-ht" class="text-base font-mono-tech font-medium text-[#0f172a] mt-0.5">—</div>
            </div>
            <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3">
              <div class="text-[10px] text-[#64748b]" data-up-el="k-aa"></div>
              <div id="${containerId}-aa" class="text-base font-mono-tech font-medium text-[#0f172a] mt-0.5">—</div>
            </div>
            <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3">
              <div class="text-[10px] text-[#64748b]" data-up-el="k-ph"></div>
              <div id="${containerId}-ph" class="text-base font-mono-tech font-medium text-[#0f172a] mt-0.5">—</div>
            </div>
          </div>

          <!-- Naive vs PCR Comparison & Keithley Q Badge -->
          <div class="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <span class="text-[11px] text-[#475569] font-medium" data-up-el="naive-lbl"></span>
              <span id="${containerId}-naive" class="text-xs font-mono-tech font-medium text-[#0f172a]">—</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] text-[#475569] font-medium" data-up-el="q-lbl"></span>
              <span id="${containerId}-q-badge" class="px-2 py-0.5 rounded font-mono-tech text-[11px] font-medium">—</span>
            </div>
            <div class="flex items-center justify-between text-[11px] font-mono-tech text-[#64748b]">
              <span id="${containerId}-q-nums">Q = — / Q_α = 0.80 nA²</span>
              <span id="${containerId}-bg-mode">—</span>
            </div>
          </div>
        </div>

        <!-- Right: Synchronized Chart.js Overlay Plot -->
        <div class="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-medium text-[#0f172a]" data-up-el="chart-title"></div>
            <span class="formula-pill text-[11px]" id="${containerId}-sweep-pill">—</span>
          </div>
          <div class="chart-box" style="min-height: 290px;">
            <canvas id="${containerId}-chart"></canvas>
          </div>
          <p class="text-[11px] text-[#64748b] leading-relaxed" data-up-el="chart-note"></p>
        </div>
      </div>
    </div>
  `;

  const c = _puChartColors();
  const ctx = document.getElementById(`${containerId}-chart`).getContext('2d');
  uploadChart = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Uploaded ΔI CV',
          data: [],
          showLine: true,
          borderColor: c.inkTrace,
          backgroundColor: 'transparent',
          borderWidth: 2.3,
          pointRadius: 0,
          tension: 0.2
        },
        {
          label: 'PCR Reconstructed Fit',
          data: [],
          showLine: true,
          borderColor: c.tealTrace,
          backgroundColor: 'transparent',
          borderDash: [6, 4],
          borderWidth: 2.1,
          pointRadius: 0,
          tension: 0.2
        },
        {
          label: 'Residual (ΔI − Fit)',
          data: [],
          showLine: true,
          borderColor: c.mutedTrace,
          backgroundColor: c.inkFill,
          borderWidth: 1.4,
          pointRadius: 0,
          fill: true,
          tension: 0.2
        }
      ]
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      plugins: {
        legend: { labels: { font: { size: 11 }, boxWidth: 12, color: c.legend } },
        tooltip: {
          backgroundColor: c.tooltipBg,
          titleColor: c.tooltipTitle,
          bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder,
          borderWidth: 1,
          padding: 9,
          callbacks: {
            title: (items) => _puT(
              `ศักย์ไฟฟ้า: ${items[0].parsed.x.toFixed(3)} V`,
              `Potential: ${items[0].parsed.x.toFixed(3)} V`
            ),
            label: (item) => `${item.dataset.label}: ${item.parsed.y.toFixed(2)} nA`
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
          title: { display: true, text: '', font: { size: 10 }, color: c.title }
        },
        y: {
          ticks: { font: { size: 10 }, color: c.tick },
          grid: { color: c.grid },
          title: { display: true, text: '', font: { size: 10 }, color: c.title }
        }
      }
    }
  });

  function renderAll() {
    const a = currentAnalysis;
    container.querySelector('[data-up-el="badge"]').textContent = _puT(
      'Module 8 · Real Experimental FSCV Sweep Analyzer',
      'Module 8 · Real Experimental FSCV Sweep Analyzer'
    );
    container.querySelector('[data-up-el="title"]').textContent = _puT(
      'อัปโหลดและวิเคราะห์ข้อมูลสวีป FSCV จากห้องปฏิบัติการจริง (CSV / JSON + 4-Analyte PCR)',
      'Drag-and-Drop Real Wet-Lab CSV/JSON FSCV Sweep Analyzer (4-Analyte PCR & Keithley Q)'
    );
    container.querySelector('[data-up-el="subtitle"]').textContent = _puT(
      'รองรับไฟล์ CSV (potential_V, i_total_nA[, i_bg_nA]) หรือ JSON พร้อมหักพื้นหลังตัวเก็บประจุอัตโนมัติ แยกองค์ประกอบ 4 สารเคมี และตรวจสอบความผิดพลาดด้วยค่า Keithley Residual Q',
      'Drop wet-lab CSV (potential_V, i_total_nA[, i_bg_nA]) or JSON sweeps for automatic capacitive baseline subtraction, 4-analyte OLS/PCR deconvolution, and Keithley Q residual validation.'
    );
    container.querySelector('[data-up-el="btn-clean"]').textContent = _puT(
      'ตัวอย่าง: Clean 250 nM DA',
      'Sample: Clean 250 nM DA'
    );
    container.querySelector('[data-up-el="btn-mix"]').textContent = _puT(
      'ตัวอย่าง: Drifted +200 µM AA Mix',
      'Sample: Drifted +200 µM AA Mix'
    );
    container.querySelector('[data-up-el="btn-dl"]').textContent = _puT(
      'ดาวน์โหลด CSV ตัวอย่าง',
      'Download Sample CSV'
    );
    container.querySelector('[data-up-el="drop-title"]').textContent = _puT(
      'ลากไฟล์ CSV / JSON มาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์จากเครื่อง',
      'Drag & drop a CSV or JSON FSCV sweep here, or click to browse'
    );
    container.querySelector('[data-up-el="drop-fmt"]').textContent =
      'CSV: potential_V, i_total_nA[, i_bg_nA]  |  JSON: { potentials, i_total, i_bg? }';

    container.querySelector('[data-up-el="k-da"]').textContent = _puT('PCR [DA] (โดพามีน)', 'PCR [DA] (Dopamine)');
    container.querySelector('[data-up-el="k-ht"]').textContent = _puT('PCR [5-HT] (เซโรโทนิน)', 'PCR [5-HT] (Serotonin)');
    container.querySelector('[data-up-el="k-aa"]').textContent = _puT('PCR [AA] (วิตามินซี)', 'PCR [AA] (Ascorbic Acid)');
    container.querySelector('[data-up-el="k-ph"]').textContent = _puT('PCR ΔpH (การเปลี่ยนกรด-ด่าง)', 'PCR ΔpH (pH Shift)');
    container.querySelector('[data-up-el="naive-lbl"]').textContent = _puT(
      'เทียบยอดเดี่ยว +0.60 V (Naive Peak)',
      'vs. Naive +0.60 V Peak Height'
    );
    container.querySelector('[data-up-el="q-lbl"]').textContent = _puT(
      'การตรวจสอบ Keithley Residual (Q vs Q_α)',
      'Keithley Residual Validation (Q vs Q_α)'
    );
    container.querySelector('[data-up-el="chart-title"]').textContent = _puT(
      'กราฟเปรียบเทียบ CV ที่อัปโหลด vs. ผลจำลอง PCR และค่าความคลาดเคลื่อนคงเหลือ',
      'Overlay Plot: Uploaded ΔI CV vs. 4-Analyte PCR Fit & Residual Vector'
    );
    container.querySelector('[data-up-el="chart-note"]').textContent = _puT(
      'หากค่าความคลาดเคลื่อน Q > Q_α (0.80 nA²) แสดงว่ามีสารรบกวนที่ไม่อยู่ในชุดฝึกหรือการเลื่อนศักย์ของขั้วอ้างอิง Ag/AgCl จนต้องสอบเทียบใหม่',
      'When residual Q exceeds Q_α (0.80 nA²), unmodeled interferents or Ag/AgCl reference drift are present and the PCR calibration set must be refreshed.'
    );

    // Populate metrics
    const errEl = document.getElementById(`${containerId}-file-err`);
    if (errorMsg) {
      errEl.textContent = errorMsg;
      errEl.classList.remove('hidden');
    } else {
      errEl.classList.add('hidden');
    }

    document.getElementById(`${containerId}-file-meta`).textContent =
      `${a.name} · ${a.nPts} pts · [${a.potMin.toFixed(2)} V, ${a.potMax.toFixed(2)} V]`;

    document.getElementById(`${containerId}-da`).textContent = `${Math.round(a.daNm)} nM`;
    document.getElementById(`${containerId}-ht`).textContent = `${Math.round(a.htNm)} nM`;
    document.getElementById(`${containerId}-aa`).textContent = `${Math.round(a.aaUm)} µM`;
    document.getElementById(`${containerId}-ph`).textContent = `${a.dPh >= 0 ? '+' : ''}${a.dPh.toFixed(2)}`;

    const errSign = a.naiveErrPct >= 0 ? '+' : '';
    document.getElementById(`${containerId}-naive`).textContent =
      `${Math.round(a.naiveDaNm)} nM (${errSign}${Math.round(a.naiveErrPct)}% err)`;

    const qBadge = document.getElementById(`${containerId}-q-badge`);
    if (a.qPass) {
      qBadge.textContent = _puT('ผ่าน VALID (Q ≤ Q_α)', 'PASS · VALID (Q ≤ Q_α)');
      qBadge.className = 'px-2 py-0.5 rounded font-mono-tech text-[11px] font-medium bg-[#f0fdfa] text-[#0f766e] border border-[#99f6e4]';
    } else {
      qBadge.textContent = _puT('เตือน INVALID / DRIFT', 'FAIL · DRIFT / UNMODELED');
      qBadge.className = 'px-2 py-0.5 rounded font-mono-tech text-[11px] font-medium bg-[#f1f5f9] text-[#0f172a] border border-slate-400';
    }

    document.getElementById(`${containerId}-q-nums`).textContent =
      `Q = ${a.qStat.toFixed(2)} nA² / Q_α = ${a.qAlpha.toFixed(2)} nA²`;
    document.getElementById(`${containerId}-bg-mode`).textContent = a.autoSubtracted
      ? _puT('หักพื้นหลัง: Auto-Capacitive Fit', 'Baseline: Auto-Capacitive Fit')
      : _puT('หักพื้นหลัง: ใช้ i_bg จากไฟล์', 'Baseline: Provided i_bg');

    document.getElementById(`${containerId}-sweep-pill`).textContent =
      `N = ${a.nPts} · Q = ${a.qStat.toFixed(2)} nA²`;

    // Update Chart.js overlay
    const ptsUploaded = [];
    const ptsFit = [];
    const ptsRes = [];
    for (let k = 0; k < a.nPts; k++) {
      const x = a.potentials[k];
      ptsUploaded.push({ x, y: Number(a.deltaI[k].toFixed(3)) });
      ptsFit.push({ x, y: Number(a.fitI[k].toFixed(3)) });
      ptsRes.push({ x, y: Number(a.resI[k].toFixed(3)) });
    }

    uploadChart.data.datasets[0].label = _puT('CV ที่อัปโหลด (ΔI_sub)', 'Uploaded CV (ΔI_sub)');
    uploadChart.data.datasets[1].label = _puT('ผลจำลอง 4-Analyte PCR Fit', 'PCR Reconstructed Fit');
    uploadChart.data.datasets[2].label = _puT('ความคลาดเคลื่อนคงเหลือ (Residual)', 'Residual (ΔI − Fit)');
    uploadChart.data.datasets[0].data = ptsUploaded;
    uploadChart.data.datasets[1].data = ptsFit;
    uploadChart.data.datasets[2].data = ptsRes;
    uploadChart.options.scales.x.min = Number((a.potMin - 0.05).toFixed(2));
    uploadChart.options.scales.x.max = Number((a.potMax + 0.05).toFixed(2));
    uploadChart.options.scales.x.title.text = _puT('ศักย์ไฟฟ้าเทียบกับ Ag/AgCl (V)', 'Potential vs. Ag/AgCl (V)');
    uploadChart.options.scales.y.title.text = _puT('กระแสสุทธิ ΔI (nA)', 'Subtracted Current ΔI (nA)');
    uploadChart.update();
  }

  function loadSample(key) {
    errorMsg = '';
    currentSweep = _puGenerateSampleSweep(key);
    currentAnalysis = _puAnalyzeSweep(currentSweep);
    const btnClean = document.getElementById(`${containerId}-sample-clean`);
    const btnMix = document.getElementById(`${containerId}-sample-mix`);
    btnClean.className = key === 'clean_da'
      ? 'px-2.5 py-1.5 rounded-lg text-[11px] font-medium pill-active transition'
      : 'px-2.5 py-1.5 rounded-lg text-[11px] font-medium pill-inactive transition';
    btnMix.className = key === 'drifted_mix'
      ? 'px-2.5 py-1.5 rounded-lg text-[11px] font-medium pill-active transition'
      : 'px-2.5 py-1.5 rounded-lg text-[11px] font-medium pill-inactive transition';
    renderAll();
  }

  function handleFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        errorMsg = '';
        currentSweep = _puParseSweepFile(String(ev.target.result || ''), file.name);
        currentAnalysis = _puAnalyzeSweep(currentSweep);
        renderAll();
      } catch (err) {
        errorMsg = _puT(`อ่านไฟล์ไม่สำเร็จ: ${err.message}`, `Parse error: ${err.message}`);
        renderAll();
      }
    };
    reader.readAsText(file);
  }

  // Event bindings
  const dropzone = document.getElementById(`${containerId}-dropzone`);
  const fileInput = document.getElementById(`${containerId}-file-input`);

  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
    fileInput.value = '';
  });
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('border-[#0f766e]', 'bg-white');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('border-[#0f766e]', 'bg-white');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('border-[#0f766e]', 'bg-white');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  document.getElementById(`${containerId}-sample-clean`).addEventListener('click', () => loadSample('clean_da'));
  document.getElementById(`${containerId}-sample-mix`).addEventListener('click', () => loadSample('drifted_mix'));

  document.getElementById(`${containerId}-download-csv`).addEventListener('click', () => {
    const rows = ['potential_V,i_total_nA,i_bg_nA'];
    for (let k = 0; k < currentSweep.potentials.length; k++) {
      const bgVal = Array.isArray(currentSweep.i_bg) ? currentSweep.i_bg[k] : 0;
      rows.push(`${currentSweep.potentials[k].toFixed(4)},${currentSweep.i_total[k].toFixed(3)},${bgVal.toFixed(3)}`);
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentSweep.name.endsWith('.csv') ? currentSweep.name : 'sample_fscv_sweep.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  renderAll();
  _puRegisterI18n(renderAll);
  _puRegisterTheme((themeCols) => {
    uploadChart.data.datasets[0].borderColor = themeCols.inkTrace;
    uploadChart.data.datasets[1].borderColor = themeCols.tealTrace;
    uploadChart.data.datasets[2].borderColor = themeCols.mutedTrace;
    uploadChart.data.datasets[2].backgroundColor = themeCols.inkFill;
    _puApplyTheme(uploadChart, themeCols);
  });
}

// -------------------------------------------------------------------------
// Global Exports (Browser window & Node.js testability)
// -------------------------------------------------------------------------
if (typeof window !== 'undefined') {
  window.solveRadialFscvPde = solveRadialFscvPde;
  window.initPdeProfileWidget = initPdeProfileWidget;
  window.updatePdeProfileWidget = updatePdeProfileWidget;
  window.initRealDataUploader = initRealDataUploader;
}
