// =========================================================================
// CMOS AFE Input-Referred Noise PSD Lab & Closed-Loop DBS / Safety Lab
// Self-contained vanilla JS module (Monochrome Slate + Deep Muted Teal)
// Exposes:
//   - initCmosPsdLab(containerId)
//   - initClosedLoopDbsLab(raceContainerId, safetyContainerId)
// =========================================================================

(function (global) {
  'use strict';

  // Safe helpers in case called standalone or before i18n.js
  function _t(th, en) {
    if (typeof global.t === 'function') return global.t(th, en);
    return en;
  }

  function _colors() {
    if (typeof global.getChartThemeColors === 'function') {
      return global.getChartThemeColors();
    }
    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    return {
      grid: isDark ? '#1e293b' : '#e2e8f0',
      tick: isDark ? '#94a3b8' : '#475569',
      title: isDark ? '#94a3b8' : '#64748b',
      legend: isDark ? '#cbd5e1' : '#334155',
      tooltipBg: isDark ? '#0f172a' : '#ffffff',
      tooltipTitle: isDark ? '#f1f5f9' : '#0f172a',
      tooltipBody: isDark ? '#cbd5e1' : '#334155',
      tooltipBorder: isDark ? '#334155' : '#cbd5e1',
      inkTrace: isDark ? '#e2e8f0' : '#1e293b',
      inkFill: isDark ? 'rgba(226, 232, 240, 0.08)' : 'rgba(30, 41, 59, 0.07)',
      mutedTrace: isDark ? '#64748b' : '#94a3b8',
      tealTrace: isDark ? '#2dd4bf' : '#0f766e',
      tealFill: isDark ? 'rgba(45, 212, 191, 0.12)' : 'rgba(15, 118, 110, 0.10)'
    };
  }

  function _registerI18nHook(fn) {
    if (typeof global.i18nRefreshHooks !== 'undefined' && Array.isArray(global.i18nRefreshHooks)) {
      global.i18nRefreshHooks.push(fn);
    }
  }

  function _registerThemeHook(fn) {
    if (typeof global.themeRefreshHooks !== 'undefined' && Array.isArray(global.themeRefreshHooks)) {
      global.themeRefreshHooks.push(fn);
    }
  }

  function _applyLogChartTheme(chart, c) {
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
    ['x', 'y', 'y1'].forEach(axis => {
      const sc = chart.options.scales && chart.options.scales[axis];
      if (!sc) return;
      if (sc.ticks) sc.ticks.color = c.tick;
      if (sc.grid) sc.grid.color = c.grid;
      if (sc.title) sc.title.color = c.title;
    });
  }

  function _formatLogFreq(val) {
    const num = Number(val);
    if (num === 1 || num === 10 || num === 100) return `${num} Hz`;
    if (num === 1000) return '1 kHz';
    if (num === 10000) return '10 kHz';
    if (num === 50000) return '50 kHz';
    return '';
  }

  function _formatPow10(val) {
    const num = Number(val);
    if (num <= 0) return '';
    const exp = Math.log10(num);
    if (Math.abs(exp - Math.round(exp)) < 1e-6) {
      const r = Math.round(exp);
      if (r >= -2 && r <= 3) {
        return Number(num.toPrecision(1)).toString();
      }
      return `1e${r}`;
    }
    return '';
  }

  // =========================================================================
  // PART 1: CMOS AFE Input-Referred Current Noise PSD & Dynamic Range Lab
  // =========================================================================
  function initCmosPsdLab(containerId) {
    const root = document.getElementById(containerId);
    if (!root) return null;

    const Q_E = 1.602176634e-19; // C
    const K_B = 1.380649e-23;    // J/K
    const T_BODY = 310.15;       // 37 C in Kelvin
    const FOUR_KT = 4.0 * K_B * T_BODY;

    const state = {
      topology: 'hall_ids', // 'hall_ids' | 'rtia' | 'ctia' | 'compare_all'
      bwHz: 5000,           // 500 - 10000 Hz
      fcHz: 400,            // 10 - 2000 Hz
      chopping: true,       // Chopping / CDS enabled
      osr: 64               // 16 - 256
    };

    // Read synced Module 4 sliders if present in DOM
    function getModule4Params() {
      const sCdl = document.getElementById('calc-slider-cdl');
      const sIbias = document.getElementById('calc-slider-ibias');
      const sVnop = document.getElementById('calc-slider-vnop');
      return {
        cdlNf: sCdl ? Number(sCdl.value) : 1.0,
        ibiasNa: sIbias ? Number(sIbias.value) : 200.0,
        vnopNv: sVnop ? Number(sVnop.value) : 40.0
      };
    }

    // Log-spaced frequency grid from 1 Hz to 50 kHz (140 points)
    const FREQ_GRID = [];
    const F_MIN = 1.0;
    const F_MAX = 50000.0;
    const N_PTS = 140;
    for (let i = 0; i < N_PTS; i++) {
      FREQ_GRID.push(F_MIN * Math.pow(F_MAX / F_MIN, i / (N_PTS - 1)));
    }

    // Compute PSD components (A^2/Hz) and integrated metrics for one topology
    function computeTopologyNoise(topoKey, params) {
      const cdlF = Math.max(0.05, params.cdlNf) * 1e-9;
      const ibiasA = Math.max(20, params.ibiasNa) * 1e-9;
      const vnopV = Math.max(5, params.vnopNv) * 1e-9;
      const bw = state.bwHz;
      const fc = state.fcHz;
      const chopOn = state.chopping;
      const osr = state.osr;

      // Chopping / CDS suppresses low-frequency 1/f power by ~15 dB amplitude (~30 dB power)
      // while adding ~5% residual white charge-injection / switching floor
      const chop1fPowerFactor = chopOn ? 0.032 : 1.0;
      const chopWhitePenalty = chopOn ? 1.05 : 1.0;

      let sWhiteBase = 0;   // A^2/Hz
      let s1fCoeff = 0;     // multiplied by (fc / f)
      let vopEff = vnopV;   // V/sqrt(Hz)
      let cdlCouplingGain = 1.0;
      let iFsPpNa = 290.0;  // Full-scale peak-to-peak current (nA)
      let pNomUw = 3.74;    // Nominal power at BW=5 kHz, OSR=64 (uW)
      let adcOrder = 2;     // 2nd-order / extended-counting I-DS vs SAR
      let adcBits = 1;
      let fChopHz = Math.max(2.0 * bw, 10000);
      let cInSwitchedPf = 0.25;

      if (topoKey === 'hall_ids') {
        // Hall et al. (2022) Class-AB CMR + Regulated Current Conveyor + I-Delta-Sigma ADC
        // Calibrated so open-input white shot+mirror noise @ 200 nA, 5 kHz = 26.5 pA_rms
        const gammaCmr = 2.19;
        sWhiteBase = 2.0 * Q_E * ibiasA * gammaCmr * chopWhitePenalty;
        s1fCoeff = sWhiteBase * 1.15 * chop1fPowerFactor;
        // Effective voltage-noise coupling scaled to match 28.9 pA_rms @ 1 nF, 40 nV/rtHz, 5 kHz
        vopEff = vnopV * 0.563;
        cdlCouplingGain = 1.0;
        iFsPpNa = 290.0;
        pNomUw = 3.74;
        adcOrder = 2;
        adcBits = 1;
        cInSwitchedPf = 0.25;
      } else if (topoKey === 'rtia') {
        // Resistive TIA (e.g., 128-Ch R-TIA, R_F = 4.5 MOhm for 400 nA_pp span on 1.8 V CMOS)
        const rfOhm = 4.5e6;
        const sThermRf = FOUR_KT / rfOhm; // 3.80e-27 A^2/Hz
        const sShotInput = 2.0 * Q_E * (0.45 * ibiasA);
        sWhiteBase = (sThermRf + sShotInput) * chopWhitePenalty;
        // High-value poly/pseudo-resistor adds elevated 1/f noise
        s1fCoeff = sWhiteBase * 2.4 * chop1fPowerFactor;
        vopEff = vnopV * 0.92;
        cdlCouplingGain = 1.0;
        iFsPpNa = 400.0;
        pNomUw = 14.5;
        adcOrder = 0; // 10-bit SAR + OSR averaging
        adcBits = 10;
        cInSwitchedPf = 0.15;
      } else {
        // Capacitive TIA (C-TIA with periodic reset & CDS, C_int = 1.0 pF)
        const cIntF = 1.0e-12;
        const fReset = 2.0 * bw;
        // Folded kT/C reset noise power spread across BW, mitigated ~4x by CDS
        const ktcChargeSq = 2.0 * K_B * T_BODY * cIntF;
        const sKtcFolded = (ktcChargeSq * fReset * fReset / bw) * (chopOn ? 0.22 : 1.0);
        const sShotInput = 2.0 * Q_E * (0.35 * ibiasA);
        sWhiteBase = (sKtcFolded + sShotInput) * chopWhitePenalty;
        s1fCoeff = (2.0 * Q_E * ibiasA * 1.6) * chop1fPowerFactor;
        vopEff = vnopV * 0.68;
        cdlCouplingGain = 1.0;
        iFsPpNa = 350.0;
        pNomUw = 8.8;
        adcOrder = 0; // 10-bit SAR + OSR
        adcBits = 10;
        cInSwitchedPf = 1.0;
      }

      // Compute PSD arrays in pA/sqrt(Hz) for plotting
      const whitePts = [];
      const flickerPts = [];
      const cdlPts = [];
      const totalPts = [];

      // Numerical trapezoidal integration from 1 Hz to BW
      let intWhite = 0;
      let int1f = 0;
      let intCdl = 0;
      let intTotal = 0;

      // Dense integration grid [1 Hz .. bw] for high numerical accuracy
      const N_INT = 240;
      let prevF = F_MIN;
      let prevSw = 0, prevS1f = 0, prevScdl = 0, prevStot = 0;

      function evalAt(f) {
        const lpfMagSq = 1.0 / (1.0 + Math.pow(f / (1.35 * bw), 4)); // 2nd-order anti-aliasing / decimation roll-off
        const sw = sWhiteBase * lpfMagSq;
        const s1f = s1fCoeff * (fc / f) * lpfMagSq;
        const svOp = (vopEff * vopEff) * (1.0 + (fc / f) * chop1fPowerFactor);
        const omegaC = 2.0 * Math.PI * f * cdlF * cdlCouplingGain;
        const scdl = svOp * omegaC * omegaC * lpfMagSq;
        const stot = sw + s1f + scdl;
        return { sw, s1f, scdl, stot };
      }

      for (let i = 0; i < N_PTS; i++) {
        const f = FREQ_GRID[i];
        const { sw, s1f, scdl, stot } = evalAt(f);
        whitePts.push({ x: f, y: Math.max(1e-3, Math.sqrt(sw) * 1e12) });
        flickerPts.push({ x: f, y: Math.max(1e-3, Math.sqrt(s1f) * 1e12) });
        cdlPts.push({ x: f, y: Math.max(1e-3, Math.sqrt(scdl) * 1e12) });
        totalPts.push({ x: f, y: Math.max(1e-3, Math.sqrt(stot) * 1e12) });
      }

      for (let i = 0; i <= N_INT; i++) {
        const f = F_MIN * Math.pow(bw / F_MIN, i / N_INT);
        const { sw, s1f, scdl, stot } = evalAt(f);
        if (i > 0) {
          const df = f - prevF;
          intWhite += 0.5 * (prevSw + sw) * df;
          int1f += 0.5 * (prevS1f + s1f) * df;
          intCdl += 0.5 * (prevScdl + scdl) * df;
          intTotal += 0.5 * (prevStot + stot) * df;
        }
        prevF = f;
        prevSw = sw;
        prevS1f = s1f;
        prevScdl = scdl;
        prevStot = stot;
      }

      const iWhitePa = Math.sqrt(intWhite) * 1e12;
      const i1fPa = Math.sqrt(int1f) * 1e12;
      const iCdlPa = Math.sqrt(intCdl) * 1e12;
      const iAfePa = Math.sqrt(intTotal) * 1e12;

      // ADC Quantization Noise & OSR
      let sqnrDb;
      if (adcOrder === 2) {
        // 2nd-order / extended-counting Incremental Delta-Sigma
        sqnrDb = 6.02 * adcBits + 1.76 - 12.9 + 50.0 * Math.log10(osr);
      } else {
        // 10-bit SAR + oversampling averaging (+3 dB per doubling of OSR)
        sqnrDb = 6.02 * adcBits + 1.76 + 10.0 * Math.log10(osr);
      }

      const iFsRmsPa = (iFsPpNa * 1e3) / (2.0 * Math.SQRT2); // nA_pp -> pA_rms sine full scale
      const iQuantPa = iFsRmsPa / Math.pow(10.0, sqnrDb / 20.0);
      const iTotalPa = Math.sqrt(iAfePa * iAfePa + iQuantPa * iQuantPa);

      const sndrDb = 20.0 * Math.log10(iFsRmsPa / Math.max(1e-6, iTotalPa));
      const enob = Math.max(1.0, (sndrDb - 1.76) / 6.02);

      // Power scales with BW and OSR
      const powerUw = pNomUw * (0.55 + 0.45 * (bw / 5000.0) * Math.pow(osr / 64.0, 0.75));
      const fomSchreierDb = sndrDb + 10.0 * Math.log10(bw / (powerUw * 1e-6));

      // Switched-cap input impedance under chopping: R_in = 1 / (2 * f_chop * C_in)
      const rInMohm = chopOn ? (1.0 / (2.0 * fChopHz * (cInSwitchedPf * 1e-12))) / 1e6 : Infinity;

      return {
        topoKey,
        whitePts,
        flickerPts,
        cdlPts,
        totalPts,
        iWhitePa,
        i1fPa,
        iCdlPa,
        iQuantPa,
        iAfePa,
        iTotalPa,
        sndrDb,
        enob,
        fomSchreierDb,
        powerUw,
        rInMohm,
        fChopHz,
        iFsPpNa
      };
    }

    // Build Lab UI skeleton
    root.innerHTML = `
      <div class="clinical-card p-5 sm:p-6 space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <span id="cmos-psd-tag" class="text-xs font-mono-tech font-medium text-[#0f766e]"></span>
            <h3 id="cmos-psd-title" class="text-base sm:text-lg font-bold text-[#0f172a] mt-0.5"></h3>
            <p id="cmos-psd-sub" class="text-xs text-[#64748b] mt-0.5"></p>
          </div>
          <div id="cmos-psd-sync-badge" class="formula-pill self-start text-[11px] shrink-0"></div>
        </div>

        <!-- Topology Selector Pills -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div id="cmos-psd-topo-tabs" class="flex flex-wrap gap-1.5">
            <button type="button" data-topo="hall_ids" class="cmos-psd-topo-btn px-3 py-1.5 rounded-lg text-xs pill-active transition">Hall I-ΔΣ CMR</button>
            <button type="button" data-topo="rtia" class="cmos-psd-topo-btn px-3 py-1.5 rounded-lg text-xs pill-inactive transition">Resistive TIA</button>
            <button type="button" data-topo="ctia" class="cmos-psd-topo-btn px-3 py-1.5 rounded-lg text-xs pill-inactive transition">Capacitive TIA</button>
            <button type="button" data-topo="compare_all" class="cmos-psd-topo-btn px-3 py-1.5 rounded-lg text-xs pill-inactive transition">Compare All 3</button>
          </div>

          <button id="cmos-psd-chop-btn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-active transition"></button>
        </div>

        <!-- Sliders Row: BW, f_c, OSR -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#f8fafc] border border-slate-200 rounded-xl p-4">
          <div>
            <div class="flex justify-between text-xs font-medium mb-1">
              <span id="cmos-psd-lbl-bw" class="text-[#334155]"></span>
              <span id="cmos-psd-val-bw" class="font-mono-tech font-bold text-[#0f172a]">5.0 kHz</span>
            </div>
            <input id="cmos-psd-bw" type="range" min="500" max="10000" step="250" value="5000" class="w-full" />
            <div class="flex justify-between font-mono-tech text-[10px] text-[#64748b] mt-0.5">
              <span>500 Hz</span><span>5 kHz</span><span>10 kHz</span>
            </div>
          </div>

          <div>
            <div class="flex justify-between text-xs font-medium mb-1">
              <span id="cmos-psd-lbl-fc" class="text-[#334155]"></span>
              <span id="cmos-psd-val-fc" class="font-mono-tech font-bold text-[#0f172a]">400 Hz</span>
            </div>
            <input id="cmos-psd-fc" type="range" min="10" max="2000" step="10" value="400" class="w-full" />
            <div class="flex justify-between font-mono-tech text-[10px] text-[#64748b] mt-0.5">
              <span>10 Hz</span><span>400 Hz</span><span>2 kHz</span>
            </div>
          </div>

          <div>
            <div class="flex justify-between text-xs font-medium mb-1">
              <span id="cmos-psd-lbl-osr" class="text-[#334155]"></span>
              <span id="cmos-psd-val-osr" class="font-mono-tech font-bold text-[#0f172a]">OSR = 64</span>
            </div>
            <input id="cmos-psd-osr" type="range" min="16" max="256" step="16" value="64" class="w-full" />
            <div class="flex justify-between font-mono-tech text-[10px] text-[#64748b] mt-0.5">
              <span>16</span><span>64</span><span>256</span>
            </div>
          </div>
        </div>

        <!-- Log-Log PSD Chart -->
        <div class="chart-box">
          <canvas id="cmos-psd-canvas"></canvas>
        </div>

        <!-- KPI Readout Cards -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
            <div id="cmos-psd-k1-lbl" class="text-[11px] text-[#64748b]"></div>
            <div id="cmos-psd-out-inrms" class="font-mono-tech text-lg font-bold text-[#0f766e] mt-0.5">--</div>
            <div id="cmos-psd-out-breakdown" class="font-mono-tech text-[10px] text-[#64748b] mt-0.5">--</div>
          </div>
          <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
            <div id="cmos-psd-k2-lbl" class="text-[11px] text-[#64748b]"></div>
            <div id="cmos-psd-out-enob" class="font-mono-tech text-lg font-bold text-[#0f172a] mt-0.5">--</div>
            <div id="cmos-psd-out-quant" class="font-mono-tech text-[10px] text-[#64748b] mt-0.5">--</div>
          </div>
          <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
            <div id="cmos-psd-k3-lbl" class="text-[11px] text-[#64748b]"></div>
            <div id="cmos-psd-out-sndr" class="font-mono-tech text-lg font-bold text-[#0f172a] mt-0.5">--</div>
            <div id="cmos-psd-out-fs" class="font-mono-tech text-[10px] text-[#64748b] mt-0.5">--</div>
          </div>
          <div class="bg-[#f1f5f9] border border-slate-200 rounded-xl p-3.5">
            <div id="cmos-psd-k4-lbl" class="text-[11px] text-[#475569]"></div>
            <div id="cmos-psd-out-fom" class="font-mono-tech text-lg font-bold text-[#0f766e] mt-0.5">--</div>
            <div id="cmos-psd-out-pwr" class="font-mono-tech text-[10px] text-[#475569] mt-0.5">--</div>
          </div>
        </div>

        <!-- Engineering Trade-off Note (Chopping Zin & Compare Table) -->
        <div id="cmos-psd-note" class="text-xs text-[#334155] bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5 leading-relaxed"></div>
      </div>
    `;

    const c0 = _colors();
    const canvasEl = root.querySelector('#cmos-psd-canvas');
    let psdChart = null;
    if (typeof global.Chart !== 'undefined' && canvasEl) {
      psdChart = new global.Chart(canvasEl.getContext('2d'), {
        type: 'line',
        data: { datasets: [] },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 180 },
          interaction: { mode: 'nearest', axis: 'x', intersect: false },
          plugins: {
            legend: {
              labels: { font: { size: 11 }, boxWidth: 14, color: c0.legend }
            },
            tooltip: {
              backgroundColor: c0.tooltipBg,
              titleColor: c0.tooltipTitle,
              bodyColor: c0.tooltipBody,
              borderColor: c0.tooltipBorder,
              borderWidth: 1,
              padding: 10,
              callbacks: {
                title: (items) => {
                  if (!items || !items.length) return '';
                  const f = items[0].parsed.x;
                  return f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(1)} Hz`;
                },
                label: (item) => `${item.dataset.label}: ${item.parsed.y.toFixed(3)} pA/√Hz`
              }
            }
          },
          scales: {
            x: {
              type: 'logarithmic',
              min: 1,
              max: 50000,
              ticks: {
                color: c0.tick,
                font: { size: 10 },
                callback: _formatLogFreq
              },
              grid: { color: c0.grid },
              title: { display: true, text: '', font: { size: 10 }, color: c0.title }
            },
            y: {
              type: 'logarithmic',
              min: 0.01,
              max: 100,
              ticks: {
                color: c0.tick,
                font: { size: 10 },
                callback: _formatPow10
              },
              grid: { color: c0.grid },
              title: { display: true, text: '', font: { size: 10 }, color: c0.title }
            }
          }
        }
      });
    }

    const bwSlider = root.querySelector('#cmos-psd-bw');
    const fcSlider = root.querySelector('#cmos-psd-fc');
    const osrSlider = root.querySelector('#cmos-psd-osr');
    const chopBtn = root.querySelector('#cmos-psd-chop-btn');
    const topoBtns = root.querySelectorAll('.cmos-psd-topo-btn');

    function renderPsd() {
      const c = _colors();
      const params = getModule4Params();

      // Update bilingual static labels
      root.querySelector('#cmos-psd-tag').textContent = _t(
        'CMOS AFE Noise PSD & Dynamic Range Lab (1 Hz – 50 kHz)',
        'CMOS AFE Noise PSD & Dynamic Range Lab (1 Hz – 50 kHz)'
      );
      root.querySelector('#cmos-psd-title').textContent = _t(
        'วิเคราะห์ความหนาแน่นสเปกตรัมสัญญาณรบกวนขาเข้า (Input-Referred Current Noise PSD)',
        'Input-Referred Current Noise PSD & Schreier FoM Analyzer'
      );
      root.querySelector('#cmos-psd-sub').textContent = _t(
        'จำลองสัญญาณรบกวน White, 1/f Flicker, การพีคผ่าน C_dl (f²), การลดทอนด้วย Chopping/CDS และผลของ ADC OSR ต่อ ENOB และ Schreier FoM',
        'Models White, 1/f Flicker, C_dl-coupled f² peaking, Chopping/CDS suppression, and ADC OSR quantization impact on ENOB & Schreier FoM.'
      );
      root.querySelector('#cmos-psd-sync-badge').textContent =
        `C_dl ${params.cdlNf.toFixed(1)} nF · I_bias ${params.ibiasNa.toFixed(0)} nA · v_n,op ${params.vnopNv.toFixed(0)} nV/√Hz`;

      root.querySelector('#cmos-psd-lbl-bw').innerHTML = _t(
        'แบนด์วิดท์สัญญาณ (<span class="font-mono-tech">BW</span>)',
        'Signal Bandwidth (<span class="font-mono-tech">BW</span>)'
      );
      root.querySelector('#cmos-psd-lbl-fc').innerHTML = _t(
        'ความถี่มุม 1/f (<span class="font-mono-tech">f<sub>c</sub></span>)',
        '1/f Flicker Corner (<span class="font-mono-tech">f<sub>c</sub></span>)'
      );
      root.querySelector('#cmos-psd-lbl-osr').innerHTML = _t(
        'อัตราการสุ่มเกิน (<span class="font-mono-tech">ADC OSR</span>)',
        'ADC Oversampling Ratio (<span class="font-mono-tech">OSR</span>)'
      );

      root.querySelector('#cmos-psd-val-bw').textContent =
        state.bwHz >= 1000 ? `${(state.bwHz / 1000).toFixed(2)} kHz` : `${state.bwHz} Hz`;
      root.querySelector('#cmos-psd-val-fc').textContent =
        state.fcHz >= 1000 ? `${(state.fcHz / 1000).toFixed(2)} kHz` : `${state.fcHz} Hz`;
      root.querySelector('#cmos-psd-val-osr').textContent = `OSR = ${state.osr}`;

      chopBtn.textContent = state.chopping
        ? _t('Chopping / CDS: เปิด (ON)', 'Chopping / CDS: ON')
        : _t('Chopping / CDS: ปิด (OFF)', 'Chopping / CDS: OFF');
      chopBtn.className = state.chopping
        ? 'px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-active transition'
        : 'px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-inactive transition';

      topoBtns.forEach(btn => {
        const key = btn.getAttribute('data-topo');
        const active = key === state.topology;
        btn.className = active
          ? 'cmos-psd-topo-btn px-3 py-1.5 rounded-lg text-xs pill-active transition'
          : 'cmos-psd-topo-btn px-3 py-1.5 rounded-lg text-xs pill-inactive transition';
        if (key === 'compare_all') {
          btn.textContent = _t('เปรียบเทียบทั้ง 3 โทโพโลยี', 'Compare All 3');
        }
      });

      // Compute primary or all 3 topologies
      const resHall = computeTopologyNoise('hall_ids', params);
      const resRtia = computeTopologyNoise('rtia', params);
      const resCtia = computeTopologyNoise('ctia', params);
      const activeRes = state.topology === 'rtia'
        ? resRtia
        : (state.topology === 'ctia' ? resCtia : resHall);

      // Update KPI cards
      root.querySelector('#cmos-psd-k1-lbl').innerHTML = _t(
        'สัญญาณรบกวนรวม (<span class="font-mono-tech">Total i<sub>n,rms</sub></span>)',
        'Total Input Noise (<span class="font-mono-tech">i<sub>n,rms</sub></span>)'
      );
      root.querySelector('#cmos-psd-out-inrms').innerHTML = `${activeRes.iTotalPa.toFixed(1)} pA<sub>rms</sub>`;
      root.querySelector('#cmos-psd-out-breakdown').textContent =
        `W ${activeRes.iWhitePa.toFixed(1)} · 1/f ${activeRes.i1fPa.toFixed(1)} · Cdl ${activeRes.iCdlPa.toFixed(1)} pA`;

      root.querySelector('#cmos-psd-k2-lbl').textContent = _t('ความละเอียดบิตใช้งานจริง (ENOB)', 'Effective Resolution (ENOB)');
      root.querySelector('#cmos-psd-out-enob').textContent = `${activeRes.enob.toFixed(2)} bits`;
      root.querySelector('#cmos-psd-out-quant').textContent = `ADC i_q: ${activeRes.iQuantPa.toFixed(1)} pA_rms`;

      root.querySelector('#cmos-psd-k3-lbl').textContent = _t('อัตราส่วนสัญญาณต่อรบกวน (SNDR)', 'Dynamic Range / SNDR');
      root.querySelector('#cmos-psd-out-sndr').textContent = `${activeRes.sndrDb.toFixed(1)} dB`;
      root.querySelector('#cmos-psd-out-fs').textContent = `FS: ${activeRes.iFsPpNa.toFixed(0)} nA_pp @ OSR ${state.osr}`;

      root.querySelector('#cmos-psd-k4-lbl').textContent = _t('ดัชนีประสิทธิภาพ Schreier FoM', 'Schreier FoM (FoM_S)');
      root.querySelector('#cmos-psd-out-fom').textContent = `${activeRes.fomSchreierDb.toFixed(1)} dB`;
      root.querySelector('#cmos-psd-out-pwr').textContent = `P_avg: ${activeRes.powerUw.toFixed(2)} µW · BW ${(state.bwHz / 1000).toFixed(2)} kHz`;

      // Engineering trade-off note
      const noteEl = root.querySelector('#cmos-psd-note');
      if (state.topology === 'compare_all') {
        noteEl.innerHTML = _t(
          `<span class="font-semibold text-[#0f172a]">สรุปเปรียบเทียบ 3 โทโพโลยี (ที่ BW = ${(state.bwHz / 1000).toFixed(2)} kHz, OSR = ${state.osr}):</span> ` +
          `<span class="font-mono-tech text-[#0f766e]">Hall I-ΔΣ</span> ${resHall.iTotalPa.toFixed(1)} pA<sub>rms</sub> (${resHall.sndrDb.toFixed(1)} dB, FoM ${resHall.fomSchreierDb.toFixed(1)} dB) · ` +
          `<span class="font-mono-tech text-[#0f172a]">R-TIA</span> ${resRtia.iTotalPa.toFixed(1)} pA<sub>rms</sub> (${resRtia.sndrDb.toFixed(1)} dB, FoM ${resRtia.fomSchreierDb.toFixed(1)} dB) · ` +
          `<span class="font-mono-tech text-[#475569]">C-TIA</span> ${resCtia.iTotalPa.toFixed(1)} pA<sub>rms</sub> (${resCtia.sndrDb.toFixed(1)} dB, FoM ${resCtia.fomSchreierDb.toFixed(1)} dB)`,
          `<span class="font-semibold text-[#0f172a]">3-Topology Summary (BW = ${(state.bwHz / 1000).toFixed(2)} kHz, OSR = ${state.osr}):</span> ` +
          `<span class="font-mono-tech text-[#0f766e]">Hall I-ΔΣ</span> ${resHall.iTotalPa.toFixed(1)} pA<sub>rms</sub> (${resHall.sndrDb.toFixed(1)} dB, FoM ${resHall.fomSchreierDb.toFixed(1)} dB) · ` +
          `<span class="font-mono-tech text-[#0f172a]">R-TIA</span> ${resRtia.iTotalPa.toFixed(1)} pA<sub>rms</sub> (${resRtia.sndrDb.toFixed(1)} dB, FoM ${resRtia.fomSchreierDb.toFixed(1)} dB) · ` +
          `<span class="font-mono-tech text-[#475569]">C-TIA</span> ${resCtia.iTotalPa.toFixed(1)} pA<sub>rms</sub> (${resCtia.sndrDb.toFixed(1)} dB, FoM ${resCtia.fomSchreierDb.toFixed(1)} dB)`
        );
      } else {
        const zinStr = state.chopping
          ? `R_in = 1/(2·f_chop·C_in) ≈ ${activeRes.rInMohm.toFixed(0)} MΩ @ ${(activeRes.fChopHz / 1000).toFixed(0)} kHz`
          : _t('ปิด Chopping: สัญญาณรบกวน 1/f เด่นชัดต่ำกว่า f_c (จำกัดการวัด Tonic/M-CSWV)', 'Chopping OFF: 1/f flicker dominates below f_c (limits tonic/M-CSWV sensing)');
        noteEl.innerHTML = _t(
          `<span class="font-semibold text-[#0f172a]">ผลกระทบของการออกแบบวงจร:</span> ${zinStr} · ความถี่สูงถูกจำกัดด้วยเทอม <span class="font-mono-tech">v<sub>n,op</sub>·2πfC<sub>dl</sub></span> (+20 dB/dec) ซึ่งควบคุมได้ด้วยการลด <span class="font-mono-tech">BW</span> หรือ <span class="font-mono-tech">C<sub>dl</sub></span>`,
          `<span class="font-semibold text-[#0f172a]">AFE Design Trade-off:</span> ${zinStr} · High-frequency PSD is dominated by <span class="font-mono-tech">v<sub>n,op</sub>·2πfC<sub>dl</sub></span> (+20 dB/dec peaking), bounded by AFE <span class="font-mono-tech">BW</span> and electrode <span class="font-mono-tech">C<sub>dl</sub></span>.`
        );
      }

      // Update Chart.js datasets
      if (psdChart) {
        const bwMarker = [
          { x: state.bwHz, y: 0.01 },
          { x: state.bwHz, y: 100 }
        ];

        if (state.topology === 'compare_all') {
          psdChart.data.datasets = [
            {
              label: 'Hall I-ΔΣ CMR (Total)',
              data: resHall.totalPts,
              borderColor: c.tealTrace,
              backgroundColor: c.tealFill,
              borderWidth: 2.4,
              pointRadius: 0,
              fill: false,
              tension: 0.15
            },
            {
              label: 'Resistive TIA (Total)',
              data: resRtia.totalPts,
              borderColor: c.inkTrace,
              borderDash: [6, 3],
              borderWidth: 1.9,
              pointRadius: 0,
              fill: false,
              tension: 0.15
            },
            {
              label: 'Capacitive TIA (Total)',
              data: resCtia.totalPts,
              borderColor: c.mutedTrace,
              borderDash: [2, 3],
              borderWidth: 1.9,
              pointRadius: 0,
              fill: false,
              tension: 0.15
            },
            {
              label: `BW Cutoff (${(state.bwHz / 1000).toFixed(2)} kHz)`,
              data: bwMarker,
              borderColor: c.mutedTrace,
              borderDash: [4, 4],
              borderWidth: 1.2,
              pointRadius: 0,
              fill: false
            }
          ];
        } else {
          psdChart.data.datasets = [
            {
              label: _t('PSD รวม (Total S_i)', 'Total Noise PSD (S_i)'),
              data: activeRes.totalPts,
              borderColor: c.tealTrace,
              backgroundColor: c.tealFill,
              borderWidth: 2.4,
              pointRadius: 0,
              fill: true,
              tension: 0.15
            },
            {
              label: _t('White / Shot / kT-C', 'White / Shot / kT-C'),
              data: activeRes.whitePts,
              borderColor: c.inkTrace,
              borderDash: [6, 4],
              borderWidth: 1.5,
              pointRadius: 0,
              fill: false,
              tension: 0.15
            },
            {
              label: _t('1/f Flicker', '1/f Flicker'),
              data: activeRes.flickerPts,
              borderColor: c.mutedTrace,
              borderDash: [2, 3],
              borderWidth: 1.5,
              pointRadius: 0,
              fill: false,
              tension: 0.15
            },
            {
              label: _t('C_dl Peaking (v_n·2πfC_dl)', 'C_dl Peaking (v_n·2πfC_dl)'),
              data: activeRes.cdlPts,
              borderColor: c.inkTrace,
              borderDash: [10, 3, 2, 3],
              borderWidth: 1.6,
              pointRadius: 0,
              fill: false,
              tension: 0.15
            },
            {
              label: `BW (${(state.bwHz / 1000).toFixed(2)} kHz)`,
              data: bwMarker,
              borderColor: c.mutedTrace,
              borderDash: [4, 4],
              borderWidth: 1.1,
              pointRadius: 0,
              fill: false
            }
          ];
        }

        psdChart.options.scales.x.title.text = _t('ความถี่ f (Hz, สเกลลอการิทึม)', 'Frequency f (Hz, Log Scale)');
        psdChart.options.scales.y.title.text = _t('ความหนาแน่นสเปกตรัมกระแสรบกวน S_i(f) (pA/√Hz)', 'Input-Referred Noise PSD S_i(f) (pA/√Hz)');
        _applyLogChartTheme(psdChart, c);
        psdChart.update();
      }
    }

    // Event bindings
    bwSlider.addEventListener('input', () => {
      state.bwHz = Number(bwSlider.value);
      renderPsd();
    });
    fcSlider.addEventListener('input', () => {
      state.fcHz = Number(fcSlider.value);
      renderPsd();
    });
    osrSlider.addEventListener('input', () => {
      state.osr = Number(osrSlider.value);
      renderPsd();
    });
    chopBtn.addEventListener('click', () => {
      state.chopping = !state.chopping;
      renderPsd();
    });
    topoBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        state.topology = btn.getAttribute('data-topo');
        renderPsd();
      });
    });

    // Sync with existing Module 4 sliders if present
    ['calc-slider-cdl', 'calc-slider-ibias', 'calc-slider-vnop'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', renderPsd);
    });

    renderPsd();
    _registerI18nHook(renderPsd);
    _registerThemeHook(() => renderPsd());

    return { refresh: renderPsd, state };
  }

  // =========================================================================
  // PART 2: Closed-Loop DBS ODE Race & Shannon + Cogan Safety Envelope Lab
  // =========================================================================
  function initClosedLoopDbsLab(raceContainerId, safetyContainerId) {
    const raceRoot = raceContainerId ? document.getElementById(raceContainerId) : null;
    const safetyRoot = safetyContainerId ? document.getElementById(safetyContainerId) : null;

    // -----------------------------------------------------------------------
    // 2A: Live 30 s Closed-Loop DBS ODE Race (Open-Loop vs. PI vs. MPC)
    // -----------------------------------------------------------------------
    let raceApi = null;
    if (raceRoot) {
      const raceState = {
        disturbance: 'pd_depletion', // 'pd_depletion' | 'cocaine_dat' | 'metabolic_stress'
        setpointNm: 140,
        animTimer: null
      };

      // Deterministic PRNG (LCG) for reproducible 2.4 nM FSCV chemometric noise across controllers
      function makeNoiseSeries(n, seed) {
        let s = seed >>> 0;
        const out = new Array(n);
        for (let i = 0; i < n; i++) {
          s = (1664525 * s + 1013904223) >>> 0;
          const u1 = Math.max(1e-6, s / 4294967296);
          s = (1664525 * s + 1013904223) >>> 0;
          const u2 = s / 4294967296;
          const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
          out[i] = z * 2.4;
        }
        return out;
      }

      // 2-state striatal ODE step:
      //   State 1: D [nM] extracellular dopamine
      //   State 2: R [0.15..1.0] releasable vesicle pool
      //   u in [0..1] normalized DBS stimulation drive (1.0 = 130 Hz, 0.5 ms, 150 uA nominal)
      function stepPlant(D, R, u, tS, disturbance, dt) {
        let vMax = 420.0;        // nM/s
        let km = 180.0;          // nM
        let tauRec = 2.8;        // s vesicle replenishment time constant
        let basalRate = 68.0;    // nM/s depleted Parkinsonian basal influx (~35 nM steady state)
        let extraFlux = 0.0;

        if (disturbance === 'pd_depletion') {
          if (tS >= 16.0 && tS < 20.5) extraFlux = -85.0; // sudden inhibitory dip
        } else if (disturbance === 'cocaine_dat') {
          if (tS >= 11.0 && tS < 24.0) {
            vMax = 168.0; // 60% DAT blockade
            km = 396.0;   // 2.2x apparent Km increase
          }
        } else if (disturbance === 'metabolic_stress') {
          if (tS >= 10.0 && tS < 22.0) {
            tauRec = 5.8;      // slower ATP-dependent vesicle refilling
            basalRate = 38.0;  // 44% basal synthesis drop
          }
        }

        // Release scales with releasable pool R and saturating stimulation drive u
        const uEff = Math.max(0, Math.min(1.45, u));
        const evoked = 295.0 * R * uEff;
        const uptake = (vMax * D) / (km + D);

        const dD = basalRate + evoked - uptake + extraFlux;
        const dR = (1.0 - R) / tauRec - 0.34 * uEff * R;

        const nextD = Math.max(5.0, Math.min(520.0, D + dt * dD));
        const nextR = Math.max(0.15, Math.min(1.0, R + dt * dR));
        return { D: nextD, R: nextR };
      }

      // Run 30 s simulation for one controller ('open' | 'pi' | 'mpc')
      function simulateController(mode, disturbance, setpointNm, noiseArr) {
        const dtScan = 0.1;  // 10 Hz FSCV + blanking loop tick (100 ms lag)
        const subSteps = 5;  // 20 ms internal ODE integration
        const dtSub = dtScan / subSteps;
        const totalSteps = 301; // 0.0 .. 30.0 s

        let D = 35.0; // Parkinsonian depleted baseline
        let R = 0.95; // Vesicle pool starts near full
        let delayedD = D; // 100 ms (1-scan) FSCV + blanking lag buffer
        let filteredD = D;
        let integralErr = 0.0;
        let prevU = 0.0;

        // Internal MPC observer states
        let rHat = R;

        const tArr = [];
        const daArr = [];
        const uArr = [];
        const rArr = [];

        let sqErrSum = 0;
        let sqErrCount = 0;
        let maxDa = 0;
        let chargeSum = 0;
        let minR = 1.0;

        for (let k = 0; k < totalSteps; k++) {
          const tS = Number((k * dtScan).toFixed(1));
          tArr.push(tS);
          daArr.push(Number(D.toFixed(1)));
          rArr.push(Number((R * 100).toFixed(1)));

          // 100 ms lagged + noisy FSCV measurement
          const measD = Math.max(2.0, delayedD + noiseArr[k]);
          filteredD = 0.55 * measD + 0.45 * filteredD;

          let u = 0.0;
          const active = tS >= 3.0;

          if (active) {
            if (mode === 'open') {
              // Continuous Open-Loop DBS (130 Hz, 0.5 ms, 150 uA -> u = 1.0)
              u = 1.0;
            } else if (mode === 'pi') {
              // Fixed PI controller (unaware of 100 ms lag, DAT nonlinearity, or vesicle depletion)
              const err = setpointNm - filteredD;
              integralErr = Math.max(-140, Math.min(240, integralErr + err * dtScan));
              u = Math.max(0.0, Math.min(1.35, 0.0145 * err + 0.0085 * integralErr));
            } else {
              // Constrained Receding-Horizon MPC (N = 6 steps = 0.6 s horizon)
              // Estimates current disturbance residual & optimizes u with slew & vesicle constraints
              const horizon = 6;
              const vMaxNom = 420.0;
              const kmNom = 180.0;
              const uMin = Math.max(0.0, prevU - 0.35);
              const uMax = Math.min(1.25, prevU + 0.35);

              // Adaptive disturbance offset estimator (integral of 1-step prediction error)
              const predUptake = (vMaxNom * filteredD) / (kmNom + filteredD);
              const predEvoked = 295.0 * rHat * prevU;
              const targetErr = setpointNm - filteredD;
              // Estimate net unmodeled flux from recent derivative
              const prevDaVal = k > 0 ? daArr[k - 1] : D;
              const obsSlope = (filteredD - prevDaVal) / dtScan;
              const nomSlope = 68.0 + predEvoked - predUptake;
              const distEst = Math.max(-130, Math.min(180, 0.65 * (obsSlope - nomSlope)));

              let bestU = prevU;
              let bestCost = Infinity;
              const nGrid = 17;
              for (let g = 0; g < nGrid; g++) {
                const candU = uMin + (uMax - uMin) * (g / (nGrid - 1));
                let pD = filteredD;
                let pR = rHat;
                let cost = 0;
                for (let h = 0; h < horizon; h++) {
                  const up = (vMaxNom * pD) / (kmNom + pD);
                  const ev = 295.0 * pR * candU;
                  pD = Math.max(5.0, pD + dtScan * (68.0 + ev - up + distEst));
                  pR = Math.max(0.15, Math.min(1.0, pR + dtScan * ((1.0 - pR) / 2.8 - 0.34 * candU * pR)));
                  const e = pD - setpointNm;
                  // Penalize overshoot slightly more than undershoot + energy + vesicle depletion
                  const overshootPen = e > 0 ? 1.55 : 1.0;
                  cost += overshootPen * e * e + 280.0 * candU * candU + 420.0 * (1.0 - pR) * (1.0 - pR);
                }
                cost += 520.0 * (candU - prevU) * (candU - prevU);
                if (cost < bestCost) {
                  bestCost = cost;
                  bestU = candU;
                }
              }
              // Gentle integral trim to eliminate steady-state offset
              integralErr = Math.max(-60, Math.min(60, integralErr + targetErr * dtScan * 0.4));
              u = Math.max(0.0, Math.min(1.25, bestU + 0.0022 * integralErr));
              // Update MPC vesicle observer
              rHat = Math.max(0.15, Math.min(1.0, rHat + dtScan * ((1.0 - rHat) / 2.8 - 0.34 * u * rHat)));
            }
          }

          uArr.push(Number((u * 100).toFixed(1)));
          prevU = u;

          // Record performance after controller turn-on (t >= 5.0 s for RMSE/overshoot)
          if (tS >= 5.0) {
            const err = D - setpointNm;
            sqErrSum += err * err;
            sqErrCount++;
            if (D > maxDa) maxDa = D;
          }
          if (active) {
            chargeSum += u * dtScan; // Normalized charge units (1.0 = 1 s of 130 Hz open-loop)
          }
          if (R < minR) minR = R;

          // Update 100 ms lag buffer BEFORE advancing plant to next 100 ms tick
          delayedD = D;

          // Advance true 2-state plant
          for (let s = 0; s < subSteps; s++) {
            const next = stepPlant(D, R, u, tS + s * dtSub, disturbance, dtSub);
            D = next.D;
            R = next.R;
          }
        }

        const rmseNm = Math.sqrt(sqErrSum / Math.max(1, sqErrCount));
        const overshootPct = Math.max(0, ((maxDa - setpointNm) / setpointNm) * 100.0);
        const dutyPct = (chargeSum / 27.0) * 100.0; // relative to 27 s active open-loop

        return {
          mode,
          tArr,
          daArr,
          uArr,
          rArr,
          rmseNm,
          overshootPct,
          chargeSum,
          dutyPct,
          minRPct: minR * 100.0
        };
      }

      raceRoot.innerHTML = `
        <div class="clinical-card p-5 sm:p-6 space-y-5">
          <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <span id="dbs-race-tag" class="text-xs font-mono-tech font-medium text-[#0f766e]"></span>
              <h3 id="dbs-race-title" class="text-base sm:text-lg font-bold text-[#0f172a] mt-0.5"></h3>
              <p id="dbs-race-sub" class="text-xs text-[#64748b] mt-0.5"></p>
            </div>
            <button id="dbs-race-replay" type="button" class="px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-active transition self-start shrink-0"></button>
          </div>

          <!-- Disturbance Selector & Setpoint Slider -->
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#f8fafc] border border-slate-200 rounded-xl p-4">
            <div class="space-y-1.5">
              <div id="dbs-race-dist-lbl" class="text-[11px] font-medium text-[#64748b]"></div>
              <div id="dbs-race-dist-tabs" class="flex flex-wrap gap-1.5">
                <button type="button" data-dist="pd_depletion" class="dbs-race-dist-btn px-3 py-1.5 rounded-lg text-xs pill-active transition"></button>
                <button type="button" data-dist="cocaine_dat" class="dbs-race-dist-btn px-3 py-1.5 rounded-lg text-xs pill-inactive transition"></button>
                <button type="button" data-dist="metabolic_stress" class="dbs-race-dist-btn px-3 py-1.5 rounded-lg text-xs pill-inactive transition"></button>
              </div>
            </div>

            <div class="w-full lg:w-64">
              <div class="flex justify-between text-xs font-medium mb-1">
                <span id="dbs-race-sp-lbl" class="text-[#334155]"></span>
                <span id="dbs-race-sp-val" class="font-mono-tech font-bold text-[#0f172a]">140 nM</span>
              </div>
              <input id="dbs-race-setpoint" type="range" min="80" max="220" step="10" value="140" class="w-full" />
              <div class="flex justify-between font-mono-tech text-[10px] text-[#64748b] mt-0.5">
                <span>80 nM</span><span>140 nM</span><span>220 nM</span>
              </div>
            </div>
          </div>

          <!-- Striatal [DA](t) Chart -->
          <div class="chart-box">
            <canvas id="dbs-race-canvas"></canvas>
          </div>

          <!-- Controller Comparison Metrics Table -->
          <div class="overflow-x-auto custom-scrollbar rounded-xl border border-slate-200">
            <table class="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr class="bg-[#f1f5f9] text-[#0f172a] text-xs border-b border-slate-200">
                  <th id="dbs-race-th1" class="py-2.5 px-3.5 font-semibold"></th>
                  <th id="dbs-race-th2" class="py-2.5 px-3.5 font-semibold"></th>
                  <th id="dbs-race-th3" class="py-2.5 px-3.5 font-semibold"></th>
                  <th id="dbs-race-th4" class="py-2.5 px-3.5 font-semibold"></th>
                  <th id="dbs-race-th5" class="py-2.5 px-3.5 font-semibold"></th>
                </tr>
              </thead>
              <tbody id="dbs-race-metrics" class="divide-y divide-slate-200 text-xs text-[#334155] bg-white"></tbody>
            </table>
          </div>

          <div id="dbs-race-note" class="text-xs text-[#334155] bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5 leading-relaxed"></div>
        </div>
      `;

      const c0 = _colors();
      const raceCanvas = raceRoot.querySelector('#dbs-race-canvas');
      let raceChart = null;
      if (typeof global.Chart !== 'undefined' && raceCanvas) {
        raceChart = new global.Chart(raceCanvas.getContext('2d'), {
          type: 'line',
          data: { labels: [], datasets: [] },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 150 },
            interaction: { mode: 'index', intersect: false },
            plugins: {
              legend: {
                labels: { font: { size: 11 }, boxWidth: 14, color: c0.legend }
              },
              tooltip: {
                backgroundColor: c0.tooltipBg,
                titleColor: c0.tooltipTitle,
                bodyColor: c0.tooltipBody,
                borderColor: c0.tooltipBorder,
                borderWidth: 1,
                padding: 10,
                callbacks: {
                  title: (items) => items.length ? `t = ${items[0].label} s` : '',
                  label: (item) => `${item.dataset.label}: ${Number(item.parsed.y).toFixed(1)} nM`
                }
              }
            },
            scales: {
              x: {
                ticks: { maxTicksLimit: 11, font: { size: 10 }, color: c0.tick },
                grid: { color: c0.grid },
                title: { display: true, text: '', font: { size: 10 }, color: c0.title }
              },
              y: {
                min: 0,
                suggestedMax: 260,
                ticks: { font: { size: 10 }, color: c0.tick },
                grid: { color: c0.grid },
                title: { display: true, text: '', font: { size: 10 }, color: c0.title }
              }
            }
          }
        });
      }

      const distBtns = raceRoot.querySelectorAll('.dbs-race-dist-btn');
      const spSlider = raceRoot.querySelector('#dbs-race-setpoint');
      const replayBtn = raceRoot.querySelector('#dbs-race-replay');

      function stopReplay() {
        if (raceState.animTimer) {
          clearInterval(raceState.animTimer);
          raceState.animTimer = null;
        }
      }

      function renderRace(animate) {
        stopReplay();
        const c = _colors();
        const noiseArr = makeNoiseSeries(301, 4219);
        const resOpen = simulateController('open', raceState.disturbance, raceState.setpointNm, noiseArr);
        const resPi = simulateController('pi', raceState.disturbance, raceState.setpointNm, noiseArr);
        const resMpc = simulateController('mpc', raceState.disturbance, raceState.setpointNm, noiseArr);

        // Static bilingual labels
        raceRoot.querySelector('#dbs-race-tag').textContent = '30 s Closed-Loop DBS ODE Race · 2-State Vesicle Pool + DAT Kinetics + 100 ms Lag';
        raceRoot.querySelector('#dbs-race-title').textContent = _t(
          'การจำลองพลวัตวงปิด DBS 30 วินาที: Open-Loop vs. PI vs. Constrained MPC',
          'Live 30 s Closed-Loop DBS ODE Race: Open-Loop vs. PI vs. Constrained MPC'
        );
        raceRoot.querySelector('#dbs-race-sub').textContent = _t(
          'เปรียบเทียบตัวควบคุม 3 แบบภายใต้ถุงเก็บสารสื่อประสาท (Vesicle Pool R), จลนพลศาสตร์การดูดกลับ DAT (Michaelis-Menten) และความหน่วงลูป FSCV/Blanking 100 ms',
          'Compares 3 controllers under 2-state releasable vesicle pool R(t), Michaelis-Menten DAT uptake (V_max/K_m), and 100 ms FSCV/blanking loop lag.'
        );
        replayBtn.textContent = _t('เล่นซ้ำแบบเรียลไทม์ (30 s)', 'Replay Live 30 s');
        raceRoot.querySelector('#dbs-race-dist-lbl').textContent = _t('เลือกสถานการณ์รบกวนทางสรีรวิทยา (Disturbance Scenario):', 'Select Physiological Disturbance:');
        raceRoot.querySelector('#dbs-race-sp-lbl').innerHTML = _t('ค่าเป้าหมาย <span class="font-mono-tech">[DA]<sub>ref</sub></span>', 'Target <span class="font-mono-tech">[DA]<sub>ref</sub></span>');
        raceRoot.querySelector('#dbs-race-sp-val').textContent = `${raceState.setpointNm} nM`;

        const distLabels = {
          pd_depletion: _t('พาร์กินสัน (PD Depletion)', 'Parkinsonian Depletion'),
          cocaine_dat: _t('โคเคนยับยั้ง DAT (Cocaine Block)', 'Cocaine DAT Block'),
          metabolic_stress: _t('ภาวะเครียดเมแทบอลิซึม (Metabolic Stress)', 'Metabolic Stress')
        };
        distBtns.forEach(btn => {
          const k = btn.getAttribute('data-dist');
          btn.textContent = distLabels[k];
          btn.className = k === raceState.disturbance
            ? 'dbs-race-dist-btn px-3 py-1.5 rounded-lg text-xs pill-active transition'
            : 'dbs-race-dist-btn px-3 py-1.5 rounded-lg text-xs pill-inactive transition';
        });

        raceRoot.querySelector('#dbs-race-th1').textContent = _t('ตัวควบคุม (Controller)', 'Controller');
        raceRoot.querySelector('#dbs-race-th2').textContent = _t('ความคลาดเคลื่อน RMSE', 'Tracking RMSE');
        raceRoot.querySelector('#dbs-race-th3').textContent = _t('การพุ่งเกินเป้า (Overshoot)', 'Peak Overshoot');
        raceRoot.querySelector('#dbs-race-th4').textContent = _t('ดิวตี้กระตุ้น / ประหยัดพลังงาน', 'Stim Duty / Energy Saved');
        raceRoot.querySelector('#dbs-race-th5').textContent = _t('ถุงเวสิเคิลต่ำสุด (Min R)', 'Min Vesicle Pool R');

        const rows = [
          {
            name: _t('Open-Loop DBS (130 Hz คงที่)', 'Open-Loop DBS (130 Hz Fixed)'),
            res: resOpen,
            savedPct: 0.0,
            highlight: false
          },
          {
            name: _t('Fixed PI Controller (100 ms Lag)', 'Fixed PI Controller (100 ms Lag)'),
            res: resPi,
            savedPct: (1.0 - resPi.chargeSum / Math.max(1e-6, resOpen.chargeSum)) * 100.0,
            highlight: false
          },
          {
            name: _t('Constrained MPC (Vesicle-Aware)', 'Constrained MPC (Vesicle-Aware)'),
            res: resMpc,
            savedPct: (1.0 - resMpc.chargeSum / Math.max(1e-6, resOpen.chargeSum)) * 100.0,
            highlight: true
          }
        ];

        raceRoot.querySelector('#dbs-race-metrics').innerHTML = rows.map(r => `
          <tr class="${r.highlight ? 'bg-[#f8fafc]' : ''}">
            <td class="py-2.5 px-3.5 font-medium ${r.highlight ? 'text-[#0f766e]' : 'text-[#0f172a]'}">${r.name}</td>
            <td class="py-2.5 px-3.5 font-mono-tech">${r.res.rmseNm.toFixed(1)} nM</td>
            <td class="py-2.5 px-3.5 font-mono-tech">${r.res.overshootPct.toFixed(1)}%</td>
            <td class="py-2.5 px-3.5 font-mono-tech ${r.highlight ? 'text-[#0f766e] font-semibold' : ''}">
              ${r.res.dutyPct.toFixed(0)}% · ${r.savedPct >= 0 ? `-${r.savedPct.toFixed(1)}%` : `+${Math.abs(r.savedPct).toFixed(1)}%`}
            </td>
            <td class="py-2.5 px-3.5 font-mono-tech">${r.res.minRPct.toFixed(0)}%</td>
          </tr>
        `).join('');

        const distNotes = {
          pd_depletion: _t(
            '<span class="font-semibold text-[#0f172a]">สถานการณ์พาร์กินสัน:</span> เริ่มจากระดับโดปามีนต่ำ (35 nM) เปิดวงปิดที่ t = 3 s และเกิดภาวะตกฮวบ (-85 nM/s) ช่วง t = 16–20.5 s ตัวควบคุม MPC ชดเชยได้เร็วโดยไม่แกว่งและถนอมถุงเวสิเคิล',
            '<span class="font-semibold text-[#0f172a]">Parkinsonian Depletion:</span> Starts depleted (35 nM), loop closes at t = 3 s, with an inhibitory dip (-85 nM/s) at t = 16–20.5 s. Constrained MPC rejects the dip smoothly with minimal overshoot.'
          ),
          cocaine_dat: _t(
            '<span class="font-semibold text-[#0f172a]">สถานการณ์โคเคนยับยั้ง DAT:</span> ช่วง t = 11–24 s ค่า V_max ลดลง 60% และ K_m เพิ่มขึ้น 2.2 เท่า ทำให้ Open-Loop DBS กระตุ้นจนโดปามีนพุ่งสูงเกินขีดจำกัด ขณะที่ MPC ลดดิวตี้ลงทันที',
            '<span class="font-semibold text-[#0f172a]">Cocaine DAT Block:</span> At t = 11–24 s, V_max drops 60% and K_m rises 2.2×. Open-Loop DBS causes severe hyperdopaminergic overshoot, whereas Constrained MPC throttles drive immediately.'
          ),
          metabolic_stress: _t(
            '<span class="font-semibold text-[#0f172a]">สถานการณ์ภาวะเครียดเมแทบอลิซึม:</span> ช่วง t = 10–22 s การเติมถุงเวสิเคิลช้าลง 2 เท่า (τ_rec = 5.8 s) และการสร้างพื้นฐานลดลง 44% ตัวควบคุม MPC จำกัดอัตราการกระตุ้นเพื่อป้องกันเวสิเคิลหมดคลัง',
            '<span class="font-semibold text-[#0f172a]">Metabolic Stress:</span> At t = 10–22 s, vesicle refilling slows 2× (τ_rec = 5.8 s) and basal synthesis drops 44%. MPC moderates stimulation slew to preserve the releasable vesicle pool.'
          )
        };
        raceRoot.querySelector('#dbs-race-note').innerHTML = distNotes[raceState.disturbance];

        if (raceChart) {
          const targetLine = resOpen.tArr.map(() => raceState.setpointNm);

          function setSlice(len) {
            raceChart.data.labels = resOpen.tArr.slice(0, len);
            raceChart.data.datasets = [
              {
                label: _t('Constrained MPC (วงปิด)', 'Constrained MPC'),
                data: resMpc.daArr.slice(0, len),
                borderColor: c.tealTrace,
                backgroundColor: c.tealFill,
                borderWidth: 2.5,
                pointRadius: 0,
                fill: false,
                tension: 0.2
              },
              {
                label: _t('Fixed PI (100 ms Lag)', 'Fixed PI (100 ms Lag)'),
                data: resPi.daArr.slice(0, len),
                borderColor: c.inkTrace,
                borderWidth: 1.8,
                pointRadius: 0,
                fill: false,
                tension: 0.2
              },
              {
                label: _t('Open-Loop (130 Hz)', 'Open-Loop (130 Hz)'),
                data: resOpen.daArr.slice(0, len),
                borderColor: c.mutedTrace,
                borderDash: [6, 4],
                borderWidth: 1.7,
                pointRadius: 0,
                fill: false,
                tension: 0.2
              },
              {
                label: _t(`เป้าหมาย (${raceState.setpointNm} nM)`, `Target (${raceState.setpointNm} nM)`),
                data: targetLine.slice(0, len),
                borderColor: c.mutedTrace,
                borderDash: [2, 3],
                borderWidth: 1.2,
                pointRadius: 0,
                fill: false
              }
            ];
            raceChart.options.scales.x.title.text = _t('เวลา (วินาที)', 'Time (s)');
            raceChart.options.scales.y.title.text = _t('ความเข้มข้นโดปามีนใน Striatum [DA](t) (nM)', 'Striatal Dopamine [DA](t) (nM)');
            _applyLogChartTheme(raceChart, c);
            raceChart.update('none');
          }

          if (animate) {
            let idx = 10;
            setSlice(idx);
            raceState.animTimer = setInterval(() => {
              idx += 8;
              if (idx >= resOpen.tArr.length) {
                setSlice(resOpen.tArr.length);
                stopReplay();
              } else {
                setSlice(idx);
              }
            }, 35);
          } else {
            setSlice(resOpen.tArr.length);
          }
        }
      }

      distBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          raceState.disturbance = btn.getAttribute('data-dist');
          renderRace(false);
        });
      });
      spSlider.addEventListener('input', () => {
        raceState.setpointNm = Number(spSlider.value);
        renderRace(false);
      });
      replayBtn.addEventListener('click', () => renderRace(true));

      renderRace(false);
      _registerI18nHook(() => renderRace(false));
      _registerThemeHook(() => renderRace(false));
      raceApi = { refresh: () => renderRace(false), state: raceState };
    }

    // -----------------------------------------------------------------------
    // 2B: 2D Log-Log Shannon (k=1.85) + Cogan Q_inj Safety Envelope Plot
    //     Synchronized live with #dbs-freq-slider, #dbs-pw-slider,
    //     #dbs-curr-slider, #dbs-area-select, and .dbs-preset-btn
    // -----------------------------------------------------------------------
    let safetyApi = null;
    if (safetyRoot) {
      const MATERIALS = {
        ptir: {
          id: 'ptir',
          name: 'PtIr',
          qInjUcCm2: 100,
          cSpecUfCm2: 180,     // Specific interface capacitance (uF/cm^2)
          rScaleOhmCm: 2.2,    // Effective electrolyte + access impedance scale
          waterWindow: '-0.6 to +0.8 V'
        },
        tin: {
          id: 'tin',
          name: 'TiN',
          qInjUcCm2: 500,
          cSpecUfCm2: 650,
          rScaleOhmCm: 1.8,
          waterWindow: '-0.9 to +0.9 V'
        },
        sirof: {
          id: 'sirof',
          name: 'SIROF / IrOx',
          qInjUcCm2: 1500,
          cSpecUfCm2: 1800,
          rScaleOhmCm: 1.4,
          waterWindow: '-0.6 to +0.8 V'
        },
        pedot: {
          id: 'pedot',
          name: 'PEDOT:PSS',
          qInjUcCm2: 2500,
          cSpecUfCm2: 2800,
          rScaleOhmCm: 1.1,
          waterWindow: '-0.9 to +0.6 V'
        }
      };

      const safetyState = {
        material: 'ptir',
        vCompV: 5.0
      };

      function readDbsSliders() {
        const fEl = document.getElementById('dbs-freq-slider');
        const pwEl = document.getElementById('dbs-pw-slider');
        const currEl = document.getElementById('dbs-curr-slider');
        const areaEl = document.getElementById('dbs-area-select');
        return {
          freqHz: fEl ? Number(fEl.value) : 100,
          pwMs: pwEl ? Number(pwEl.value) : 0.50,
          currUa: currEl ? Number(currEl.value) : 150,
          areaCm2: areaEl ? Number(areaEl.value) : 0.002
        };
      }

      safetyRoot.innerHTML = `
        <div class="clinical-card p-5 sm:p-6 space-y-5">
          <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <span id="dbs-safety-tag" class="text-xs font-mono-tech font-medium text-[#0f766e]"></span>
              <h3 id="dbs-safety-title" class="text-base sm:text-lg font-bold text-[#0f172a] mt-0.5"></h3>
              <p id="dbs-safety-sub" class="text-xs text-[#64748b] mt-0.5"></p>
            </div>
            <div id="dbs-safety-sync-badge" class="formula-pill self-start text-[11px] shrink-0"></div>
          </div>

          <!-- Material Selector & Compliance Voltage Slider -->
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#f8fafc] border border-slate-200 rounded-xl p-4">
            <div class="space-y-1.5">
              <div id="dbs-safety-mat-lbl" class="text-[11px] font-medium text-[#64748b]"></div>
              <div id="dbs-safety-mat-tabs" class="flex flex-wrap gap-1.5">
                <button type="button" data-mat="ptir" class="dbs-safety-mat-btn px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-active transition">PtIr (100 µC/cm²)</button>
                <button type="button" data-mat="tin" class="dbs-safety-mat-btn px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-inactive transition">TiN (500 µC/cm²)</button>
                <button type="button" data-mat="sirof" class="dbs-safety-mat-btn px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-inactive transition">SIROF/IrOx (1500)</button>
                <button type="button" data-mat="pedot" class="dbs-safety-mat-btn px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-inactive transition">PEDOT:PSS (2500)</button>
              </div>
            </div>

            <div class="w-full lg:w-60">
              <div class="flex justify-between text-xs font-medium mb-1">
                <span id="dbs-safety-vcomp-lbl" class="text-[#334155]"></span>
                <span id="dbs-safety-vcomp-val" class="font-mono-tech font-bold text-[#0f172a]">5.0 V</span>
              </div>
              <input id="dbs-safety-vcomp" type="range" min="3.0" max="12.0" step="0.5" value="5.0" class="w-full" />
              <div class="flex justify-between font-mono-tech text-[10px] text-[#64748b] mt-0.5">
                <span>3.0 V</span><span>5.0 V</span><span>12.0 V</span>
              </div>
            </div>
          </div>

          <!-- 2D Log-Log Shannon + Cogan Plot -->
          <div class="chart-box">
            <canvas id="dbs-safety-canvas"></canvas>
          </div>

          <!-- 4-Gate Safety Readout Cards -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
              <div id="dbs-safety-k1-lbl" class="text-[11px] text-[#64748b]"></div>
              <div id="dbs-safety-out-shannon" class="font-mono-tech text-base font-bold mt-0.5">--</div>
              <div id="dbs-safety-out-qd" class="font-mono-tech text-[10px] text-[#64748b] mt-0.5">--</div>
            </div>
            <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
              <div id="dbs-safety-k2-lbl" class="text-[11px] text-[#64748b]"></div>
              <div id="dbs-safety-out-cogan" class="font-mono-tech text-base font-bold mt-0.5">--</div>
              <div id="dbs-safety-out-cogan-sub" class="font-mono-tech text-[10px] text-[#64748b] mt-0.5">--</div>
            </div>
            <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5">
              <div id="dbs-safety-k3-lbl" class="text-[11px] text-[#64748b]"></div>
              <div id="dbs-safety-out-vreq" class="font-mono-tech text-base font-bold mt-0.5">--</div>
              <div id="dbs-safety-out-vhead" class="font-mono-tech text-[10px] text-[#64748b] mt-0.5">--</div>
            </div>
            <div class="bg-[#f1f5f9] border border-slate-200 rounded-xl p-3.5">
              <div id="dbs-safety-k4-lbl" class="text-[11px] text-[#475569]"></div>
              <div id="dbs-safety-verdict" class="font-mono-tech text-sm font-bold mt-1">--</div>
              <div id="dbs-safety-verdict-sub" class="font-mono-tech text-[10px] text-[#475569] mt-0.5">--</div>
            </div>
          </div>
        </div>
      `;

      const c0 = _colors();
      const safetyCanvas = safetyRoot.querySelector('#dbs-safety-canvas');
      let safetyChart = null;
      if (typeof global.Chart !== 'undefined' && safetyCanvas) {
        safetyChart = new global.Chart(safetyCanvas.getContext('2d'), {
          type: 'scatter',
          data: { datasets: [] },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 150 },
            plugins: {
              legend: {
                labels: { font: { size: 11 }, boxWidth: 14, color: c0.legend }
              },
              tooltip: {
                backgroundColor: c0.tooltipBg,
                titleColor: c0.tooltipTitle,
                bodyColor: c0.tooltipBody,
                borderColor: c0.tooltipBorder,
                borderWidth: 1,
                padding: 10,
                callbacks: {
                  label: (item) => `${item.dataset.label}: Q = ${item.parsed.x.toFixed(3)} µC, D = ${item.parsed.y.toFixed(1)} µC/cm²`
                }
              }
            },
            scales: {
              x: {
                type: 'logarithmic',
                min: 0.001,
                max: 10,
                ticks: { color: c0.tick, font: { size: 10 }, callback: _formatPow10 },
                grid: { color: c0.grid },
                title: { display: true, text: '', font: { size: 10 }, color: c0.title }
              },
              y: {
                type: 'logarithmic',
                min: 1,
                max: 10000,
                ticks: { color: c0.tick, font: { size: 10 }, callback: _formatPow10 },
                grid: { color: c0.grid },
                title: { display: true, text: '', font: { size: 10 }, color: c0.title }
              }
            }
          }
        });
      }

      const matBtns = safetyRoot.querySelectorAll('.dbs-safety-mat-btn');
      const vcompSlider = safetyRoot.querySelector('#dbs-safety-vcomp');

      function renderSafety() {
        const c = _colors();
        const p = readDbsSliders();
        const mat = MATERIALS[safetyState.material];

        // Charge per phase Q [uC] and charge density D [uC/cm^2]
        const qUc = Math.max(1e-4, p.currUa * p.pwMs * 1e-3);
        const dUcCm2 = qUc / p.areaCm2;
        const kShannon = Math.log10(dUcCm2) + Math.log10(qUc);

        // Compliance voltage estimation:
        // Access resistance R_access ~ rho / (4 * r_eff), r_eff = sqrt(A / pi)
        const rEffCm = Math.sqrt(p.areaCm2 / Math.PI);
        const rAccessOhm = (mat.rScaleOhmCm * 350.0) / (4.0 * rEffCm);
        const vAccessV = (p.currUa * 1e-6) * rAccessOhm;
        const vPolV = dUcCm2 / mat.cSpecUfCm2; // (uC/cm^2) / (uF/cm^2) = Volts
        const vReqV = vAccessV + vPolV;
        const vHeadroomV = safetyState.vCompV - vReqV;

        const shannonOk = kShannon < 1.85;
        const coganOk = dUcCm2 <= mat.qInjUcCm2;
        const vcompOk = vReqV <= safetyState.vCompV;
        const allSafe = shannonOk && coganOk && vcompOk;

        // Labels
        safetyRoot.querySelector('#dbs-safety-tag').textContent = '2D Log-Log Shannon (k = 1.85) + Cogan Q_inj + Compliance Voltage Envelope';
        safetyRoot.querySelector('#dbs-safety-title').textContent = _t(
          'แผนภาพขอบเขตความปลอดภัยไฟฟ้าเคมี: Shannon (k = 1.85), Cogan Q_inj และแรงดัน V_comp',
          '2D Shannon (k = 1.85) + Cogan Q_inj Charge-Injection & Compliance Safety Envelope'
        );
        safetyRoot.querySelector('#dbs-safety-sub').textContent = _t(
          'เชื่อมโยงแบบเรียลไทม์กับตัวเลื่อน Frequency, Pulse Width, I_stim และพื้นที่ขั้วกระตุ้นด้านบน เพื่อตรวจสอบขีดจำกัดความเสียหายเนื้อเยื่อและหน้าต่างน้ำ (Water Window)',
          'Synchronized live with the Frequency, Pulse Width, I_stim, and Contact Area controls above to enforce dual tissue (Shannon) and electrochemical (Cogan Q_inj) bounds.'
        );
        safetyRoot.querySelector('#dbs-safety-sync-badge').textContent =
          `${p.freqHz} Hz · ${p.pwMs.toFixed(2)} ms · ${p.currUa} µA · A = ${p.areaCm2} cm²`;

        safetyRoot.querySelector('#dbs-safety-mat-lbl').textContent = _t(
          'เลือกวัสดุเคลือบขั้วกระตุ้น (Electrode Material & Cogan Q_inj):',
          'Electrode Material Selector (Cogan Q_inj Limit):'
        );
        safetyRoot.querySelector('#dbs-safety-vcomp-lbl').innerHTML = _t(
          'แรงดันจ่ายสูงสุด (<span class="font-mono-tech">V<sub>comp</sub></span>)',
          'Compliance Rail (<span class="font-mono-tech">V<sub>comp</sub></span>)'
        );
        safetyRoot.querySelector('#dbs-safety-vcomp-val').textContent = `${safetyState.vCompV.toFixed(1)} V`;

        matBtns.forEach(btn => {
          const k = btn.getAttribute('data-mat');
          btn.className = k === safetyState.material
            ? 'dbs-safety-mat-btn px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-active transition'
            : 'dbs-safety-mat-btn px-3 py-1.5 rounded-lg text-xs font-mono-tech pill-inactive transition';
        });

        // Readouts
        safetyRoot.querySelector('#dbs-safety-k1-lbl').textContent = _t('เกณฑ์เนื้อเยื่อ Shannon (k < 1.85)', 'Shannon Tissue Gate (k < 1.85)');
        const shEl = safetyRoot.querySelector('#dbs-safety-out-shannon');
        shEl.textContent = `k = ${kShannon.toFixed(2)} · ${shannonOk ? 'PASS' : 'EXCEEDS'}`;
        shEl.className = `font-mono-tech text-base font-bold mt-0.5 ${shannonOk ? 'text-[#0f766e]' : 'text-[#0f172a]'}`;
        safetyRoot.querySelector('#dbs-safety-out-qd').textContent = `Q = ${qUc.toFixed(3)} µC · D = ${dUcCm2.toFixed(1)} µC/cm²`;

        safetyRoot.querySelector('#dbs-safety-k2-lbl').textContent = _t(`เกณฑ์ Cogan Q_inj (${mat.name})`, `Cogan Q_inj Gate (${mat.name})`);
        const cgEl = safetyRoot.querySelector('#dbs-safety-out-cogan');
        const coganPct = (dUcCm2 / mat.qInjUcCm2) * 100.0;
        cgEl.textContent = `${coganPct.toFixed(0)}% · ${coganOk ? 'PASS' : 'OVER Q_inj'}`;
        cgEl.className = `font-mono-tech text-base font-bold mt-0.5 ${coganOk ? 'text-[#0f766e]' : 'text-[#0f172a]'}`;
        safetyRoot.querySelector('#dbs-safety-out-cogan-sub').textContent =
          `Limit ${mat.qInjUcCm2} µC/cm² (${mat.waterWindow})`;

        safetyRoot.querySelector('#dbs-safety-k3-lbl').textContent = _t('แรงดันใช้งาน vs. V_comp', 'Required V_req vs. V_comp');
        const vrEl = safetyRoot.querySelector('#dbs-safety-out-vreq');
        vrEl.textContent = `${vReqV.toFixed(2)} V · ${vcompOk ? 'PASS' : 'CLIPPING'}`;
        vrEl.className = `font-mono-tech text-base font-bold mt-0.5 ${vcompOk ? 'text-[#0f766e]' : 'text-[#0f172a]'}`;
        safetyRoot.querySelector('#dbs-safety-out-vhead').textContent =
          `Headroom: ${vHeadroomV >= 0 ? '+' : ''}${vHeadroomV.toFixed(2)} V (R_acc ${(rAccessOhm / 1000).toFixed(1)} kΩ)`;

        safetyRoot.querySelector('#dbs-safety-k4-lbl').textContent = _t('สรุปความปลอดภัย 3 ด่าน', '3-Gate Safety Verdict');
        const vEl = safetyRoot.querySelector('#dbs-safety-verdict');
        const vSub = safetyRoot.querySelector('#dbs-safety-verdict-sub');
        if (allSafe) {
          vEl.textContent = _t('ผ่านทุกเกณฑ์ (ALL 3 SAFE)', 'ALL 3 GATES SAFE');
          vEl.className = 'font-mono-tech text-sm font-bold text-[#0f766e] mt-1';
          vSub.textContent = _t('ปลอดภัยทั้งเนื้อเยื่อและหน้าต่างน้ำ', 'Within tissue, water-window & rail bounds');
        } else {
          const fails = [];
          if (!shannonOk) fails.push('Shannon');
          if (!coganOk) fails.push('Cogan Q_inj');
          if (!vcompOk) fails.push('V_comp');
          vEl.textContent = _t(`เกินพิกัด: ${fails.join(' + ')}`, `VIOLATION: ${fails.join(' + ')}`);
          vEl.className = 'font-mono-tech text-sm font-bold text-[#0f172a] mt-1';
          vSub.textContent = _t('ลด I_stim / t_pw หรือเปลี่ยนวัสดุขั้ว', 'Reduce I_stim/t_pw or upgrade coating');
        }

        // Build 2D log-log datasets
        if (safetyChart) {
          // Shannon k = 1.85 boundary: D = 10^1.85 / Q = 70.7946 / Q
          const shannonPts = [];
          for (let i = 0; i <= 40; i++) {
            const q = 0.001 * Math.pow(10000, i / 40); // 0.001 .. 10 uC
            const d = 70.7946 / q;
            if (d >= 1 && d <= 10000) shannonPts.push({ x: q, y: d });
          }

          // Cogan Q_inj horizontal line for selected material
          const coganPts = [
            { x: 0.001, y: mat.qInjUcCm2 },
            { x: 10, y: mat.qInjUcCm2 }
          ];

          // Constant Electrode Area Iso-line: D = Q / A
          const isoPts = [];
          for (let i = 0; i <= 30; i++) {
            const q = 0.001 * Math.pow(10000, i / 30);
            const d = q / p.areaCm2;
            if (d >= 1 && d <= 10000) isoPts.push({ x: q, y: d });
          }

          // Clamp operating point inside log plot bounds for visibility
          const qPlot = Math.max(0.001, Math.min(10, qUc));
          const dPlot = Math.max(1, Math.min(10000, dUcCm2));

          safetyChart.data.datasets = [
            {
              label: _t('จุดทำงานปัจจุบัน (Operating Point)', 'Current Operating Point'),
              data: [{ x: qPlot, y: dPlot }],
              borderColor: allSafe ? c.tealTrace : c.inkTrace,
              backgroundColor: allSafe ? c.tealTrace : c.inkTrace,
              pointRadius: 7,
              pointHoverRadius: 9,
              pointStyle: allSafe ? 'circle' : 'rectRot',
              showLine: false
            },
            {
              label: `Cogan Q_inj (${mat.name}: ${mat.qInjUcCm2} µC/cm²)`,
              data: coganPts,
              borderColor: c.tealTrace,
              backgroundColor: c.tealFill,
              borderWidth: 2.2,
              pointRadius: 0,
              showLine: true,
              fill: false
            },
            {
              label: 'Shannon Tissue Limit (k = 1.85)',
              data: shannonPts,
              borderColor: c.inkTrace,
              borderDash: [6, 4],
              borderWidth: 2.0,
              pointRadius: 0,
              showLine: true,
              fill: false
            },
            {
              label: _t(`เส้นพื้นที่ขั้วคงที่ (A = ${p.areaCm2} cm²)`, `Constant Area Iso-Line (A = ${p.areaCm2} cm²)`),
              data: isoPts,
              borderColor: c.mutedTrace,
              borderDash: [2, 3],
              borderWidth: 1.4,
              pointRadius: 0,
              showLine: true,
              fill: false
            }
          ];

          safetyChart.options.scales.x.title.text = _t('ประจุต่อเฟส Q (µC/phase, สเกลลอการิทึม)', 'Charge per Phase Q (µC/phase, Log Scale)');
          safetyChart.options.scales.y.title.text = _t('ความหนาแน่นประจุ D (µC/cm², สเกลลอการิทึม)', 'Charge Density D (µC/cm², Log Scale)');
          _applyLogChartTheme(safetyChart, c);
          safetyChart.update();
        }
      }

      matBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          safetyState.material = btn.getAttribute('data-mat');
          renderSafety();
        });
      });
      vcompSlider.addEventListener('input', () => {
        safetyState.vCompV = Number(vcompSlider.value);
        renderSafety();
      });

      // Live synchronization with existing Module 5 DBS controls
      ['dbs-freq-slider', 'dbs-pw-slider', 'dbs-curr-slider'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', renderSafety);
      });
      const areaEl = document.getElementById('dbs-area-select');
      if (areaEl) areaEl.addEventListener('change', renderSafety);

      // Also sync when 1-click preset buttons in Module 5 are clicked
      document.querySelectorAll('.dbs-preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          setTimeout(renderSafety, 0);
        });
      });

      renderSafety();
      _registerI18nHook(renderSafety);
      _registerThemeHook(() => renderSafety());
      safetyApi = { refresh: renderSafety, state: safetyState };
    }

    return { race: raceApi, safety: safetyApi };
  }

  // Export globally
  global.initCmosPsdLab = initCmosPsdLab;
  global.initClosedLoopDbsLab = initClosedLoopDbsLab;
})(typeof window !== 'undefined' ? window : globalThis);
