// =========================================================================
// Main Application Logic: Modules 1–7, Chart.js, Scroll-Spy & UX Controls
// =========================================================================

function renderAllKatex() {
  if (!window.katex) return;
  document.querySelectorAll('.katex-eq[data-tex]').forEach(el => {
    const tex = el.getAttribute('data-tex');
    if (!tex) return;
    window.katex.render(tex, el, {
      displayMode: el.getAttribute('data-display') === 'true',
      throwOnError: false
    });
  });
}

function applyChartTheme(chart, c) {
  if (!chart) return;
  if (chart.options.plugins?.legend?.labels) {
    chart.options.plugins.legend.labels.color = c.legend;
  }
  if (chart.options.plugins?.tooltip) {
    chart.options.plugins.tooltip.backgroundColor = c.tooltipBg;
    chart.options.plugins.tooltip.titleColor = c.tooltipTitle;
    chart.options.plugins.tooltip.bodyColor = c.tooltipBody;
    chart.options.plugins.tooltip.borderColor = c.tooltipBorder;
  }
  ['x', 'y'].forEach(axis => {
    const sc = chart.options.scales?.[axis];
    if (!sc) return;
    if (sc.ticks) sc.ticks.color = c.tick;
    if (sc.grid) sc.grid.color = c.grid;
    if (sc.title) sc.title.color = c.title;
  });
  chart.update();
}

// =========================================================================
// Module 1: 4-Pillar Translational Bottleneck Explorer
// =========================================================================
function initBottlenecksModule() {
  const tabsEl = document.getElementById('bottleneck-tabs');
  const detailEl = document.getElementById('bottleneck-detail');
  let selectedId = bottlenecksThai[0].id;

  function render() {
    const list = currentLang === 'en' ? bottlenecksEn : bottlenecksThai;
    tabsEl.innerHTML = list.map(item => {
      const isActive = item.id === selectedId;
      return `<button data-id="${item.id}" class="text-left p-4 rounded-xl border transition ${
        isActive
          ? 'card-tab-active text-[#0f172a]'
          : 'card-tab-inactive text-[#334155]'
      }">
        <div class="text-xs font-medium ${isActive ? 'text-[#0f766e]' : 'text-[#64748b]'}">${item.pillar}</div>
        <div class="text-sm font-medium mt-1 leading-snug text-[#0f172a]">${item.title}</div>
      </button>`;
    }).join('');

    const activeItem = list.find(b => b.id === selectedId);
    detailEl.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-3 border-b border-slate-200">
          <h4 class="text-base font-medium text-[#0f172a]">${activeItem.title}</h4>
          <span class="formula-pill self-start">${activeItem.subtitle}</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div class="bg-white border border-slate-200 rounded-xl p-5">
            <div class="inline-block px-2.5 py-0.5 rounded bg-[#f1f5f9] text-[#0f172a] text-xs font-medium mb-2.5">${t('กลไกข้อจำกัดทางวิศวกรรม', 'Engineering Bottleneck Mechanism')}</div>
            <p class="read-card-text text-[#334155]">${activeItem.problem}</p>
          </div>
          <div class="bg-white border border-slate-200 rounded-xl p-5">
            <div class="inline-block px-2.5 py-0.5 rounded bg-[#f1f5f9] text-[#0f766e] text-xs font-medium mb-2.5">${t('แนวทางแก้ไขและนวัตกรรม', 'Proven Solutions & Innovations')}</div>
            <p class="read-card-text text-[#334155]">${activeItem.solution}</p>
          </div>
        </div>
      </div>
    `;

    tabsEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedId = btn.getAttribute('data-id');
        render();
      });
    });
  }
  render();
  i18nRefreshHooks.push(render);
}

// =========================================================================
// Module 2: FSCV Physics Simulator & 7 Electrochemical Modalities
// =========================================================================
let fscvRawChart = null;
let fscvSubChart = null;

function computeFscvWaveforms(scanRate, cdl, conc, k0 = 0.035) {
  const steps = 140;
  const sweepLabels = [];
  const bgSeries = [];
  const totalSeries = [];
  const cvLoopPoints = [];

  // Mixed Langmuir Adsorption (∝ v^1) + Randles-Sevcik Diffusion (∝ v^0.5) [Bath & Wightman, Anal. Chem. 2000]
  const cleanliness = Math.pow(Math.min(1.15, k0 / 0.035), 0.55);
  const langmuirNorm = (conc / (2800.0 + conc)) / (1000.0 / 3800.0);
  const iAdsRaw = 9.8 * langmuirNorm * (scanRate / 400.0) * cleanliness;
  const iDiffRaw = 3.7 * (conc / 1000.0) * Math.sqrt(scanRate / 400.0);

  // Quasi-reversible Butler-Volmer / Nicholson dimensionless parameter ψ = k^0 / sqrt(π D n F v / RT)
  const psi = Math.max(1e-4, k0) / (0.03755 * Math.sqrt(scanRate));
  const deltaEpV = 0.0295 + 0.118 * Math.log(1.0 + 24.0 / psi);
  const eFormal = 0.21;
  const epa = eFormal + 0.50 * deltaEpV;
  const epc = eFormal - 0.50 * deltaEpV;

  // Kinetic peak broadening & amplitude attenuation under biofouling (low k^0)
  const widenFactor = 1.0 + 0.55 * Math.max(0, deltaEpV - 0.767);
  const sigmaOx = 0.145 * widenFactor;
  const sigmaRed = 0.165 * widenFactor;

  const peakOx = (iAdsRaw + iDiffRaw) / Math.pow(widenFactor, 0.75);
  const peakRed = -(0.62 / Math.pow(widenFactor, 0.25)) * peakOx;
  const adsFraction = (iAdsRaw + iDiffRaw) > 0 ? iAdsRaw / (iAdsRaw + iDiffRaw) : 0.5;
  const alphaExp = 0.5 + 0.5 * adsFraction;
  const ibgNominal = cdl * scanRate;

  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    let potential, direction;
    if (frac <= 0.5) {
      potential = -0.4 + (frac / 0.5) * 1.7;
      direction = 1;
    } else {
      potential = 1.3 - ((frac - 0.5) / 0.5) * 1.7;
      direction = -1;
    }

    sweepLabels.push(potential.toFixed(2) + ' V');

    let iFaradaic = 0;
    if (direction === 1) {
      iFaradaic = peakOx * Math.exp(-Math.pow((potential - epa) / sigmaOx, 2));
    } else {
      iFaradaic = peakRed * Math.exp(-Math.pow((potential - epc) / sigmaRed, 2));
    }

    const rcTurn = direction === 1
      ? (1 - Math.exp(-(potential - (-0.4)) / 0.07))
      : -(1 - Math.exp(-(1.3 - potential) / 0.07));
    const iCap = ibgNominal * rcTurn * (1 + 0.12 * (potential + 0.4));

    bgSeries.push(Number(iCap.toFixed(2)));
    totalSeries.push(Number((iCap + iFaradaic).toFixed(2)));
    cvLoopPoints.push({
      x: Number(potential.toFixed(3)),
      y: Number(iFaradaic.toFixed(3))
    });
  }

  return {
    sweepLabels,
    bgSeries,
    totalSeries,
    cvLoopPoints,
    peakOx,
    ibgNominal,
    deltaEpMv: deltaEpV * 1000.0,
    epa,
    epc,
    adsFraction,
    alphaExp
  };
}

function initFscvSimulatorModule() {
  const sliderRate = document.getElementById('input-scan-rate');
  const sliderCdl = document.getElementById('input-cdl');
  const sliderConc = document.getElementById('input-conc');
  const sliderK0 = document.getElementById('input-k0');
  const selWaveform = document.getElementById('input-waveform');
  const sliderRu = document.getElementById('input-ru');
  const sliderEhold = document.getElementById('input-ehold');
  const sliderFrep = document.getElementById('input-frep');
  const solverBadge = document.getElementById('fscv-solver-badge');
  const solverBtns = document.querySelectorAll('#fscv-solver-mode .fscv-solver-btn');
  let solverMode = 'v2';
  const c = getChartThemeColors();

  const WF_META = {
    da_std:     { eHold: -0.40, excursionV: 3.40, xMin: -0.45, xMax: 1.35, label: '-0.4 V → +1.3 V → -0.4 V' },
    da_ext:     { eHold: -0.40, excursionV: 3.70, xMin: -0.45, xMax: 1.50, label: '-0.4 V → +1.45 V → -0.4 V' },
    ht_jackson: { eHold:  0.20, excursionV: 2.20, xMin: -0.15, xMax: 1.05, label: '+0.2 V → +1.0 V → -0.1 V → +0.2 V' },
    steered:    { eHold: -0.60, excursionV: 3.80, xMin: -0.65, xMax: 1.35, label: '-0.6 V → +1.3 V → -0.6 V' }
  };

  const ctxRaw = document.getElementById('fscvRawChart').getContext('2d');
  fscvRawChart = new Chart(ctxRaw, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: '',
          data: [],
          borderColor: c.inkTrace,
          backgroundColor: c.inkFill,
          borderWidth: 2.2,
          pointRadius: 0,
          fill: true,
          tension: 0.25
        },
        {
          label: '',
          data: [],
          borderColor: c.mutedTrace,
          borderDash: [5, 4],
          borderWidth: 1.8,
          pointRadius: 0,
          fill: false,
          tension: 0.25
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { font: { size: 11 }, boxWidth: 12, color: c.legend } },
        tooltip: {
          backgroundColor: c.tooltipBg,
          titleColor: c.tooltipTitle,
          bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          boxPadding: 4,
          usePointStyle: true,
          callbacks: {
            title: (items) => t(`ศักย์ไฟฟ้ากวาด: ${items[0].label}`, `Sweep Potential: ${items[0].label}`),
            label: (item) => `${item.dataset.label}: ${item.parsed.y} nA`
          }
        }
      },
      scales: {
        x: {
          ticks: { maxTicksLimit: 7, font: { size: 10 }, color: c.tick },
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

  const ctxSub = document.getElementById('fscvSubChart').getContext('2d');
  fscvSubChart = new Chart(ctxSub, {
    type: 'scatter',
    data: {
      datasets: [{
        label: '',
        data: [],
        borderColor: c.tealTrace,
        backgroundColor: c.tealFill,
        borderWidth: 2.5,
        showLine: true,
        pointRadius: 0,
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { font: { size: 11 }, boxWidth: 12, color: c.legend } },
        tooltip: {
          backgroundColor: c.tooltipBg,
          titleColor: c.tooltipTitle,
          bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          boxPadding: 4,
          usePointStyle: true,
          callbacks: {
            label: (ctx) => t(
              `ศักย์ไฟฟ้า: ${ctx.parsed.x.toFixed(2)} V | กระแสสุทธิ: ${ctx.parsed.y.toFixed(2)} nA`,
              `Potential: ${ctx.parsed.x.toFixed(2)} V | Net Current: ${ctx.parsed.y.toFixed(2)} nA`
            )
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

  function updateSimulator() {
    const rate = Number(sliderRate.value);
    const cdl = Number(sliderCdl.value);
    const conc = Number(sliderConc.value);
    const k0 = sliderK0 ? Number(sliderK0.value) : 0.035;
    const waveform = selWaveform ? selWaveform.value : 'da_std';
    const ruKohm = sliderRu ? Number(sliderRu.value) : 50;
    const eHold = sliderEhold ? Number(sliderEhold.value) : (WF_META[waveform]?.eHold ?? -0.40);
    const fRep = sliderFrep ? Number(sliderFrep.value) : 10;
    const wfInfo = WF_META[waveform] || WF_META.da_std;

    document.getElementById('label-scan-rate').textContent = `${rate} V/s`;
    document.getElementById('label-cdl').textContent = `${cdl.toFixed(1)} nF`;
    document.getElementById('label-conc').textContent = `${conc} nM`;
    if (sliderK0) document.getElementById('label-k0').textContent = `${k0.toFixed(3)} cm/s`;
    if (sliderRu) document.getElementById('label-ru').textContent = `${ruKohm} kΩ`;
    if (sliderEhold) document.getElementById('label-ehold').textContent = `${eHold >= 0 ? '+' : ''}${eHold.toFixed(2)} V`;
    if (sliderFrep) document.getElementById('label-frep').textContent = `${fRep} Hz`;

    const simParams = { scanRate: rate, cdl, conc, k0, ruKohm, eHold, fRep, waveform };
    const usePde = solverMode === 'pde' && typeof window.solveRadialFscvPde === 'function';
    const res = usePde
      ? window.solveRadialFscvPde(simParams)
      : (typeof window.computeFscvWaveformsV2 === 'function'
        ? window.computeFscvWaveformsV2(simParams)
        : computeFscvWaveforms(rate, cdl, conc, k0));

    if (usePde && typeof window.updatePdeProfileWidget === 'function') {
      window.updatePdeProfileWidget(res);
    }
    if (solverBadge) {
      solverBadge.textContent = usePde
        ? `1D Radial PDE (${Number(res.solverMs || 0).toFixed(1)} ms)`
        : 'Surface ODE (V2)';
    }

    const sbr = res.ibgNominal > 0 ? (res.peakOx / res.ibgNominal) * 100 : 0;
    const activeSweepMs = (wfInfo.excursionV / rate) * 1000;
    const periodMs = 1000.0 / Math.max(1, fRep);
    const dutyCyclePct = Math.min(100, (activeSweepMs / periodMs) * 100);

    document.getElementById('metric-sweep-time').textContent = `${activeSweepMs.toFixed(2)} ms`;
    document.getElementById('metric-duty-cycle').textContent = `${dutyCyclePct.toFixed(1)}%`;
    document.getElementById('metric-ibg').textContent = `${res.ibgNominal.toFixed(1)} nA`;
    document.getElementById('metric-ip').textContent = `${res.peakOx.toFixed(2)} nA`;
    document.getElementById('metric-sbr').textContent = `${sbr.toFixed(2)}%`;

    const irDropEl = document.getElementById('metric-ir-drop');
    if (irDropEl) {
      const irMv = Number.isFinite(res.irDropMv) ? res.irDropMv : (res.ibgNominal * 1e-9 * ruKohm * 1e3 * 1e3);
      irDropEl.textContent = `${irMv.toFixed(1)} mV`;
    }

    const depEl = document.getElementById('metric-dep');
    if (depEl) {
      depEl.textContent = `${Math.round(res.deltaEpMv)} mV (${res.epa >= 0 ? '+' : ''}${res.epa.toFixed(2)}/${res.epc >= 0 ? '+' : ''}${res.epc.toFixed(2)}V)`;
    }
    const alphaEl = document.getElementById('metric-alpha');
    if (alphaEl) {
      alphaEl.textContent = `α=${res.alphaExp.toFixed(2)} (${Math.round(res.adsFraction * 100)}% Ads)`;
    }

    fscvRawChart.data.labels = res.sweepLabels;
    fscvRawChart.data.datasets[0].data = res.totalSeries;
    fscvRawChart.data.datasets[0].label = t('กระแสรวม (I_total = I_BG + I_redox)', 'Total Current (I_total = I_BG + I_redox)');
    fscvRawChart.data.datasets[1].data = res.bgSeries;
    fscvRawChart.data.datasets[1].label = t('กระแสพื้นหลัง (I_BG = C_dl · v)', 'Background Current (I_BG = C_dl · v)');
    fscvRawChart.options.scales.x.title.text = t(`ศักย์ไฟฟ้าตลอดคาบการกวาด (${wfInfo.label})`, `Sweep Potential (${wfInfo.label})`);
    fscvRawChart.options.scales.y.title.text = t('กระแสไฟฟ้า (nA)', 'Current (nA)');
    fscvRawChart.update();

    fscvSubChart.data.datasets[0].data = res.cvLoopPoints;
    fscvSubChart.data.datasets[0].label = usePde
      ? t('CV หลังหักพื้นหลัง (1D Radial PDE + Langmuir + iR_u)', 'Background-Subtracted CV (1D Radial PDE + Langmuir + iR_u)')
      : t('CV หลังหักพื้นหลัง (Surface ODE + BV + iR_u)', 'Background-Subtracted CV (Surface ODE + BV + iR_u)');
    fscvSubChart.options.scales.x.min = wfInfo.xMin;
    fscvSubChart.options.scales.x.max = wfInfo.xMax;
    fscvSubChart.options.scales.x.title.text = t('ศักย์ไฟฟ้าเทียบกับ Ag/AgCl (V)', 'Potential vs. Ag/AgCl (V)');
    fscvSubChart.options.scales.y.title.text = t('กระแสฟาราเดอิกสุทธิ I_redox (nA)', 'Net Faradaic Current I_redox (nA)');
    fscvSubChart.update();
  }

  sliderRate.addEventListener('input', updateSimulator);
  sliderCdl.addEventListener('input', updateSimulator);
  sliderConc.addEventListener('input', updateSimulator);
  if (sliderK0) sliderK0.addEventListener('input', updateSimulator);
  if (sliderRu) sliderRu.addEventListener('input', updateSimulator);
  if (sliderEhold) sliderEhold.addEventListener('input', updateSimulator);
  if (sliderFrep) sliderFrep.addEventListener('input', updateSimulator);
  if (selWaveform) {
    selWaveform.addEventListener('change', () => {
      const wf = WF_META[selWaveform.value];
      if (wf && sliderEhold) sliderEhold.value = wf.eHold.toFixed(2);
      updateSimulator();
    });
  }

  solverBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      solverMode = btn.getAttribute('data-solver') === 'pde' ? 'pde' : 'v2';
      solverBtns.forEach(b => {
        b.className = b === btn
          ? 'fscv-solver-btn px-2.5 py-1.5 rounded-lg text-[11px] font-medium pill-active transition'
          : 'fscv-solver-btn px-2.5 py-1.5 rounded-lg text-[11px] pill-inactive transition';
      });
      updateSimulator();
    });
  });

  const fscvPresetBtns = document.querySelectorAll('.fscv-preset-btn');
  fscvPresetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      sliderRate.value = btn.getAttribute('data-rate');
      sliderCdl.value = btn.getAttribute('data-cdl');
      sliderConc.value = btn.getAttribute('data-conc');
      if (sliderK0 && btn.hasAttribute('data-k0')) {
        sliderK0.value = btn.getAttribute('data-k0');
      }
      if (selWaveform && btn.hasAttribute('data-wf')) {
        const wfKey = btn.getAttribute('data-wf');
        selWaveform.value = wfKey;
        if (sliderEhold && WF_META[wfKey]) {
          sliderEhold.value = WF_META[wfKey].eHold.toFixed(2);
        }
      }
      fscvPresetBtns.forEach(b => {
        b.className = b === btn
          ? 'fscv-preset-btn px-2.5 py-1 rounded-lg text-[11px] font-medium pill-active transition'
          : 'fscv-preset-btn px-2.5 py-1 rounded-lg text-[11px] pill-inactive transition';
      });
      updateSimulator();
    });
  });

  updateSimulator();
  i18nRefreshHooks.push(updateSimulator);
  themeRefreshHooks.push(tc => {
    fscvRawChart.data.datasets[0].borderColor = tc.inkTrace;
    fscvRawChart.data.datasets[0].backgroundColor = tc.inkFill;
    fscvRawChart.data.datasets[1].borderColor = tc.mutedTrace;
    fscvSubChart.data.datasets[0].borderColor = tc.tealTrace;
    fscvSubChart.data.datasets[0].backgroundColor = tc.tealFill;
    applyChartTheme(fscvRawChart, tc);
    applyChartTheme(fscvSubChart, tc);
  });
}

function initModalitiesTable() {
  const tbody = document.getElementById('modality-table-body');
  const buttons = document.querySelectorAll('.mod-btn');
  let currentFilter = 'all';

  function renderTable() {
    const source = currentLang === 'en' ? modalitiesEn : modalitiesThai;
    const list = currentFilter === 'all'
      ? source
      : source.filter(m => m.mode === currentFilter);

    tbody.innerHTML = list.map(m => {
      const badgeClass = m.mode === 'Phasic + Tonic'
        ? 'bg-[#f8fafc] text-[#0f766e] border-slate-300'
        : 'bg-[#f1f5f9] text-[#334155] border-slate-200';
      return `<tr class="hover:bg-slate-50 transition">
        <td class="py-3.5 px-4 font-medium text-[#0f172a]">${m.name}</td>
        <td class="py-3.5 px-4 whitespace-nowrap"><span class="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeClass}">${m.mode}</span></td>
        <td class="py-3.5 px-4 text-[#334155]">${m.waveform}</td>
        <td class="py-3.5 px-4 font-mono-tech text-[#0f766e] font-medium">${m.resolution}</td>
        <td class="py-3.5 px-4 text-[#334155]">${m.selectivity}</td>
        <td class="py-3.5 px-4 text-[#64748b]">${m.limitation}</td>
      </tr>`;
    }).join('');
  }

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.getAttribute('data-filter');
      buttons.forEach(b => {
        b.className = b === btn
          ? 'mod-btn px-3 py-1.5 rounded-lg text-xs font-medium pill-active transition'
          : 'mod-btn px-3 py-1.5 rounded-lg text-xs font-normal bg-[#f1f5f9] text-[#334155] hover:bg-[#f1f5f9] border border-slate-200 transition';
      });
      renderTable();
    });
  });
  renderTable();
  i18nRefreshHooks.push(renderTable);
}

// =========================================================================
// Module 3: Electrode Materials Benchmark & 7-Class Inspector
// =========================================================================
function initMaterialsModule() {
  const ctx = document.getElementById('materialBenchmarkChart').getContext('2d');
  const btnLod = document.getElementById('btn-toggle-lod');
  const btnSens = document.getElementById('btn-toggle-sens');
  const captionEl = document.getElementById('material-benchmark-caption');
  const c = getChartThemeColors();
  let matMode = 'lod';

  const lodData = {
    labels: [
      'PEDOT-CNT (SWV)',
      'PEI-CNT Fiber',
      'µIP-CFM Probe',
      'CNT Yarn (CNTYM)',
      'GR-FeTSPc (DPV)',
      'AuNP (CA)',
      'W/BDD (DPV)',
      'Solid BDD (FSCV)'
    ],
    values: [2.03, 5.0, 5.7, 13.0, 20.0, 50.0, 50.0, 200.0],
    color: '#0f766e'
  };

  const sensData = {
    values: [46.0, 14.2, 13.0, 1.7],
    color: '#475569'
  };

  const matChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: lodData.labels,
      datasets: [{
        label: '',
        data: lodData.values,
        backgroundColor: lodData.color,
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
          padding: 10,
          boxPadding: 4,
          usePointStyle: true,
          callbacks: {
            label: (item) => `${item.parsed.x} ${matMode === 'lod' ? 'nM' : 'nA/µM'}`
          }
        }
      },
      scales: {
        x: { beginAtZero: true, ticks: { font: { size: 10 }, color: c.tick }, grid: { color: c.grid } },
        y: { ticks: { font: { size: 10 }, color: c.legend }, grid: { display: false } }
      }
    }
  });

  function renderMaterialBenchmark() {
    if (matMode === 'lod') {
      btnLod.className = 'px-3 py-1.5 rounded-lg text-xs font-medium pill-active transition';
      btnSens.className = 'px-3 py-1.5 rounded-lg text-xs font-normal pill-inactive transition';
      matChart.data.labels = lodData.labels;
      matChart.data.datasets[0].label = t('ขีดจำกัดการตรวจวัดต่ำสุด LoD (nM — ยิ่งต่ำยิ่งดี)', 'Limit of Detection LoD (nM — Lower is Better)');
      matChart.data.datasets[0].data = lodData.values;
      matChart.data.datasets[0].backgroundColor = lodData.color;
      captionEl.innerHTML = t(
        `<span class="text-[#0f766e] font-medium">ข้อค้นพบสำคัญ:</span> การเคลือบ <span class="formula-pill">PEDOT-CNT</span> ร่วมกับ SWV ให้ค่า <span class="font-mono-tech font-medium">LoD = 2.03 nM</span> รองลงมาคือ <span class="formula-pill">PEI-CNT (5 nM)</span> และหัวตรวจ <span class="formula-pill">µIP-CFM (5.7 nM)</span>`,
        `<span class="text-[#0f766e] font-medium">Key Finding:</span> <span class="formula-pill">PEDOT-CNT</span> with SWV achieves <span class="font-mono-tech font-medium">LoD = 2.03 nM</span>, followed by <span class="formula-pill">PEI-CNT (5 nM)</span> and <span class="formula-pill">µIP-CFM (5.7 nM)</span>.`
      );
    } else {
      btnSens.className = 'px-3 py-1.5 rounded-lg text-xs font-medium pill-active transition';
      btnLod.className = 'px-3 py-1.5 rounded-lg text-xs font-normal pill-inactive transition';
      matChart.data.labels = [
        'PEDOT:Nafion',
        'Tyrosinase/CeO₂/TiO₂',
        t('Bare CFME (มาตรฐาน)', 'Bare CFME (Standard)'),
        t('Bare CFME (ภาวะพาร์กินสัน)', 'Bare CFME (Parkinsonian)')
      ];
      matChart.data.datasets[0].label = t('ความไวในการตรวจวัด Sensitivity (nA/µM — ยิ่งสูงยิ่งดี)', 'Sensitivity (nA/µM — Higher is Better)');
      matChart.data.datasets[0].data = sensData.values;
      matChart.data.datasets[0].backgroundColor = sensData.color;
      captionEl.innerHTML = t(
        `<span class="text-[#0f172a] font-medium">การเพิ่มความไวสัญญาณ:</span> การเคลือบ <span class="formula-pill">PEDOT:Nafion</span> เพิ่มความไวเป็น <span class="font-mono-tech font-medium">46 nA/µM</span> เทียบกับ <span class="font-mono-tech">13 nA/µM</span> ของ Bare CFME ส่วนเอนไซม์ <span class="formula-pill">Tyrosinase/CeO₂/TiO₂</span> เพิ่มความไวจาก <span class="font-mono-tech">1.7</span> เป็น <span class="font-mono-tech">14.2 nA/µM</span>`,
        `<span class="text-[#0f172a] font-medium">Sensitivity Boost:</span> <span class="formula-pill">PEDOT:Nafion</span> increases sensitivity to <span class="font-mono-tech font-medium">46 nA/µM</span> vs. <span class="font-mono-tech">13 nA/µM</span> for Bare CFME, while <span class="formula-pill">Tyrosinase/CeO₂/TiO₂</span> lifts Parkinsonian sensitivity from <span class="font-mono-tech">1.7</span> to <span class="font-mono-tech">14.2 nA/µM</span>.`
      );
    }
    matChart.update();
  }

  btnLod.addEventListener('click', () => { matMode = 'lod'; renderMaterialBenchmark(); });
  btnSens.addEventListener('click', () => { matMode = 'sens'; renderMaterialBenchmark(); });

  const gridEl = document.getElementById('material-cards-grid');
  const boxEl = document.getElementById('material-inspector-box');
  let activeMatId = materialsCardsData[0].id;

  function renderCards() {
    const list = currentLang === 'en' ? materialsCardsDataEn : materialsCardsData;
    gridEl.innerHTML = list.map(m => {
      const active = m.id === activeMatId;
      return `<button data-id="${m.id}" class="text-left p-3.5 rounded-xl border transition ${
        active
          ? 'card-tab-active text-[#0f172a]'
          : 'card-tab-inactive text-[#334155]'
      }">
        <div class="text-[11px] font-normal ${active ? 'text-[#0f766e]' : 'text-[#64748b]'}">${m.tag}</div>
        <div class="text-sm font-medium mt-0.5 text-[#0f172a]">${m.name}</div>
      </button>`;
    }).join('');

    const item = list.find(m => m.id === activeMatId);
    boxEl.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 read-card-text">
        <div class="space-y-2">
          <div class="text-base font-medium text-[#0f172a]">${item.name}</div>
          <p class="text-[#334155]"><strong class="text-[#0f766e]">${t('ขีดจำกัดการตรวจวัด (LoD):', 'Limit of Detection (LoD):')}</strong> <span class="font-mono-tech">${item.lod}</span></p>
          <p class="text-[#334155]"><strong class="text-[#0f172a]">${t('ความไว (Sensitivity):', 'Sensitivity:')}</strong> ${item.sensitivity}</p>
        </div>
        <div class="space-y-2">
          <p class="text-[#334155]"><strong class="text-[#0f172a]">${t('ความจำเพาะเจาะจง (Selectivity):', 'Selectivity:')}</strong> ${item.selectivity}</p>
          <p class="text-[#334155]"><strong class="text-[#0f172a]">${t('เสถียรภาพและข้อพิจารณา:', 'Stability & Considerations:')}</strong> ${item.stability}</p>
        </div>
      </div>
    `;

    gridEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMatId = btn.getAttribute('data-id');
        renderCards();
      });
    });
  }

  renderMaterialBenchmark();
  renderCards();
  i18nRefreshHooks.push(() => {
    renderMaterialBenchmark();
    renderCards();
  });
  themeRefreshHooks.push(tc => applyChartTheme(matChart, tc));
}

// =========================================================================
// Module 4: CMOS Potentiostat, Noise Calculator & Topology Selector
// =========================================================================
function initCmosModule() {
  const ctxScatter = document.getElementById('cmosTradeoffChart').getContext('2d');
  const colors = ['#0f766e', '#1e293b', '#334155', '#475569', '#64748b', '#94a3b8'];
  const c = getChartThemeColors();

  const cmosScatterChart = new Chart(ctxScatter, {
    type: 'bubble',
    data: {
      datasets: cmosArchitecturesThai.map((arch, i) => ({
        label: arch.name,
        data: [{ x: arch.xArea, y: arch.yNoise, r: arch.rBubble }],
        backgroundColor: colors[i] + 'bf',
        borderColor: colors[i],
        borderWidth: 1.5
      }))
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 10 }, boxWidth: 10, color: c.legend } },
        tooltip: {
          backgroundColor: c.tooltipBg,
          titleColor: c.tooltipTitle,
          bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          boxPadding: 4,
          usePointStyle: true,
          callbacks: {
            label: (ctx) => t(
              `${ctx.dataset.label}: พื้นที่ ${ctx.raw.x} mm² | สัญญาณรบกวน ${ctx.raw.y} pArms`,
              `${ctx.dataset.label}: Area ${ctx.raw.x} mm² | Noise ${ctx.raw.y} pArms`
            )
          }
        }
      },
      scales: {
        x: {
          type: 'logarithmic',
          title: { display: true, text: '', font: { size: 10 }, color: c.title },
          ticks: {
            font: { size: 10 },
            color: c.tick,
            callback: (val) => {
              const exp = Math.log10(val);
              if (Number.isInteger(exp)) {
                const supMap = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵' };
                const sup = String(exp).split('').map(ch => supMap[ch] || ch).join('');
                return `10${sup}`;
              }
              return null;
            }
          },
          grid: { color: c.grid }
        },
        y: {
          type: 'logarithmic',
          title: { display: true, text: '', font: { size: 10 }, color: c.title },
          ticks: { font: { size: 10 }, color: c.tick },
          grid: { color: c.grid }
        }
      }
    }
  });

  const sCdl = document.getElementById('calc-slider-cdl');
  const sIbias = document.getElementById('calc-slider-ibias');
  const sVnop = document.getElementById('calc-slider-vnop');

  const ctxBreakdown = document.getElementById('noiseBreakdownChart').getContext('2d');
  const breakdownChart = new Chart(ctxBreakdown, {
    type: 'bar',
    data: {
      labels: [''],
      datasets: [
        {
          label: 'Shot Noise 2q(I_CMR + I_CC)',
          data: [26.5],
          backgroundColor: c.tealTrace,
          borderRadius: 4
        },
        {
          label: 'C_dl-Coupled Opamp Noise (v_n,op)',
          data: [28.9],
          backgroundColor: c.inkTrace,
          borderRadius: 4
        }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 10 }, boxWidth: 10, color: c.legend } },
        tooltip: {
          backgroundColor: c.tooltipBg,
          titleColor: c.tooltipTitle,
          bodyColor: c.tooltipBody,
          borderColor: c.tooltipBorder,
          borderWidth: 1,
          padding: 10,
          boxPadding: 4,
          usePointStyle: true,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.x.toFixed(1)} pArms`
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          max: 160,
          title: { display: true, text: '', font: { size: 10 }, color: c.title },
          ticks: { font: { size: 10 }, color: c.tick },
          grid: { color: c.grid }
        },
        y: {
          stacked: true,
          ticks: { font: { size: 10 }, color: c.legend },
          grid: { display: false }
        }
      }
    }
  });

  function updateNoiseCalculator() {
    const cdl = Number(sCdl.value);
    const ibias = Number(sIbias.value);
    const vnop = Number(sVnop.value);

    document.getElementById('calc-label-cdl').textContent = `${cdl.toFixed(1)} nF`;
    document.getElementById('calc-label-ibias').textContent = `${ibias} nA`;
    document.getElementById('calc-label-vnop').textContent = `${vnop} nV/√Hz`;

    const shotNoise = 26.5 * Math.sqrt(ibias / 200.0);
    const capNoise = 28.9 * (cdl / 1.0) * (vnop / 40.0);
    const totalNoise = Math.sqrt(shotNoise * shotNoise + capNoise * capNoise);
    const drDb = 83.0 - 20.0 * Math.log10(totalNoise / 39.21);

    document.getElementById('calc-out-shot').textContent = `${shotNoise.toFixed(1)} pA`;
    document.getElementById('calc-out-cap').textContent = `${capNoise.toFixed(1)} pA`;
    document.getElementById('calc-out-total').innerHTML = `${totalNoise.toFixed(1)} pA<sub>rms</sub>`;
    document.getElementById('calc-out-dr').textContent = `${drDb.toFixed(1)} dB`;

    breakdownChart.data.labels = [t('องค์ประกอบสัญญาณรบกวน (pArms)', 'Noise Components (pArms)')];
    breakdownChart.options.scales.x.title.text = t('ขนาดองค์ประกอบสัญญาณรบกวน (pArms)', 'Noise Component Magnitude (pArms)');
    breakdownChart.data.datasets[0].data = [Number(shotNoise.toFixed(2))];
    breakdownChart.data.datasets[1].data = [Number(capNoise.toFixed(2))];
    breakdownChart.update();

    cmosScatterChart.options.scales.x.title.text = t(
      'พื้นที่ซิลิคอนต่อช่องสัญญาณ / ชิป (mm², สเกลลอการิทึม)',
      'Silicon Area per Channel / Die (mm², Log Scale)'
    );
    cmosScatterChart.options.scales.y.title.text = t(
      'สัญญาณรบกวนขาเข้า Input-Referred Noise (pArms, สเกลลอการิทึม)',
      'Input-Referred Noise (pArms, Log Scale)'
    );
    cmosScatterChart.update();
  }

  sCdl.addEventListener('input', updateNoiseCalculator);
  sIbias.addEventListener('input', updateNoiseCalculator);
  sVnop.addEventListener('input', updateNoiseCalculator);
  updateNoiseCalculator();

  const topoTabs = document.getElementById('topology-tabs');
  const topoDetail = document.getElementById('topology-detail');
  let activeTopo = topologiesThai[0].id;

  function renderTopology() {
    const list = currentLang === 'en' ? topologiesEn : topologiesThai;
    topoTabs.innerHTML = list.map(tItem => {
      const active = tItem.id === activeTopo;
      return `<button data-id="${tItem.id}" class="text-left p-3.5 rounded-xl border transition ${
        active
          ? 'card-tab-active text-[#0f172a]'
          : 'card-tab-inactive text-[#334155]'
      }">
        <div class="text-sm font-medium text-[#0f172a]">${tItem.name}</div>
        <div class="text-xs mt-0.5 ${active ? 'text-[#0f172a]' : 'text-[#64748b]'}">${tItem.badge}</div>
      </button>`;
    }).join('');

    const item = list.find(tItem => tItem.id === activeTopo);
    topoDetail.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 read-card-text">
        <div class="bg-white border border-slate-200 rounded-xl p-4">
          <div class="font-medium text-[#0f766e] mb-1.5">${t('จุดเด่นทางสถาปัตยกรรม', 'Architectural Strengths')}</div>
          <p>${item.pros}</p>
        </div>
        <div class="bg-white border border-slate-200 rounded-xl p-4">
          <div class="font-medium text-[#0f172a] mb-1.5">${t('ข้อจำกัดและความท้าทาย', 'Limitations & Challenges')}</div>
          <p>${item.cons}</p>
        </div>
      </div>
    `;

    topoTabs.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTopo = btn.getAttribute('data-id');
        renderTopology();
      });
    });
  }
  renderTopology();

  const tbody = document.getElementById('cmos-table-body');
  function renderCmosTable() {
    const list = currentLang === 'en' ? cmosArchitecturesEn : cmosArchitecturesThai;
    tbody.innerHTML = list.map(ch => `
      <tr class="hover:bg-slate-50 transition">
        <td class="py-3.5 px-4 font-medium text-[#0f172a]">${ch.name}</td>
        <td class="py-3.5 px-4 font-mono-tech text-[#0f172a]">${ch.process}</td>
        <td class="py-3.5 px-4 text-[#334155]">${ch.topology}</td>
        <td class="py-3.5 px-4 font-mono-tech text-[#0f766e]">${ch.noise}</td>
        <td class="py-3.5 px-4 text-[#334155]">${ch.dr}</td>
        <td class="py-3.5 px-4 font-mono-tech text-[#0f172a]">${ch.powerArea}</td>
      </tr>
    `).join('');
  }
  renderCmosTable();

  i18nRefreshHooks.push(() => {
    updateNoiseCalculator();
    renderTopology();
    renderCmosTable();
  });
  themeRefreshHooks.push(tc => {
    breakdownChart.data.datasets[0].backgroundColor = tc.tealTrace;
    breakdownChart.data.datasets[1].backgroundColor = tc.inkTrace;
    applyChartTheme(cmosScatterChart, tc);
    applyChartTheme(breakdownChart, tc);
  });
}

// =========================================================================
// Module 5: Clinical Applications, Closed-Loop DBS & Research Report Copy
// =========================================================================
function initClinicalAndDbsModule() {
  const clinBtns = document.querySelectorAll('.clin-btn');
  const clinPanel = document.getElementById('clinical-domain-panel');
  let activeDomain = 'chemometrics';

  function renderClinicalDomain() {
    const d = (currentLang === 'en' ? clinicalDomainsEn : clinicalDomainsThai)[activeDomain];
    clinPanel.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <h3 class="text-base sm:text-lg font-medium text-[#0f172a]">${d.title}</h3>
          <span class="formula-pill self-start">${d.badge}</span>
        </div>
        <p class="read-body text-[#334155]">${d.summary}</p>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          ${d.points.map(pt => `
            <div class="bg-white border border-slate-200 rounded-xl p-5 read-card-text text-[#334155]">
              ${pt}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  clinBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activeDomain = btn.getAttribute('data-domain');
      clinBtns.forEach(b => {
        b.className = b === btn
          ? 'clin-btn px-3.5 py-2 rounded-xl text-xs font-medium pill-active transition'
          : 'clin-btn px-3.5 py-2 rounded-xl text-xs font-normal bg-[#f1f5f9] text-[#334155] hover:bg-[#f1f5f9] border border-slate-200 transition';
      });
      renderClinicalDomain();
    });
  });
  renderClinicalDomain();

  const stepsContainer = document.getElementById('dbs-pipeline-steps');
  const stepDetailEl = document.getElementById('dbs-step-detail');
  let activeStepIdx = 0;

  function renderDbsSteps() {
    const list = currentLang === 'en' ? dbsPipelineDataEn : dbsPipelineData;
    stepsContainer.innerHTML = list.map((s, idx) => {
      const active = idx === activeStepIdx;
      return `<button data-idx="${idx}" class="text-left p-4 rounded-xl border transition flex flex-col justify-between ${
        active
          ? 'card-tab-active text-[#0f172a]'
          : 'card-tab-inactive text-[#334155]'
      }">
        <div class="font-mono-tech text-xs ${active ? 'text-[#0f172a]' : 'text-[#64748b]'}">${s.step}</div>
        <div class="text-sm font-medium mt-1 text-[#0f172a]">${s.title}</div>
      </button>`;
    }).join('');

    const st = list[activeStepIdx];
    stepDetailEl.innerHTML = `
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div class="text-base font-medium text-[#0f172a]">${st.step}: ${st.title}</div>
        <span class="formula-pill-indigo self-start">${st.spec}</span>
      </div>
      <p class="read-body text-[#334155] mt-3">${st.detail}</p>
    `;

    stepsContainer.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeStepIdx = Number(btn.getAttribute('data-idx'));
        renderDbsSteps();
      });
    });
  }
  renderDbsSteps();

  const freqSlider = document.getElementById('dbs-freq-slider');
  const pwSlider = document.getElementById('dbs-pw-slider');
  const currSlider = document.getElementById('dbs-curr-slider');
  const areaSelect = document.getElementById('dbs-area-select');

  function updateDbsExplorer() {
    const freq = Number(freqSlider.value);
    const pw = Number(pwSlider.value);
    const currUa = currSlider ? Number(currSlider.value) : 150;
    const areaCm2 = areaSelect ? Number(areaSelect.value) : 0.002;

    document.getElementById('dbs-freq-label').textContent = `${freq} Hz`;
    document.getElementById('dbs-pw-label').textContent = `${pw.toFixed(2)} ms`;
    if (currSlider) {
      document.getElementById('dbs-curr-label').textContent = `${currUa} µA`;
    }

    const freqFactor = Math.exp(-Math.pow((freq - 100) / 65, 2));
    const pwFactor = Math.min(1.28, 0.35 + 0.65 * Math.sqrt(pw / 0.50));
    const currFactor = Math.min(1.30, 0.40 + 0.60 * Math.sqrt(currUa / 150.0));
    const evokedDa = Math.round(235 * freqFactor * pwFactor * currFactor);
    const tonicRestore = Math.min(99.5, Math.max(40.0, 96.8 * freqFactor * Math.min(1.03, pwFactor * currFactor))).toFixed(1);

    // Shannon (1992) Charge Safety Model: Q [µC/phase] = I[µA] * pw[ms] * 1e-3; D [µC/cm²] = Q / A[cm²]; k = log10(D) + log10(Q)
    const qUc = currUa * pw * 1e-3;
    const qNc = qUc * 1000.0;
    const dUcCm2 = qUc / areaCm2;
    const kVal = Math.log10(Math.max(1e-9, dUcCm2)) + Math.log10(Math.max(1e-9, qUc));

    document.getElementById('dbs-out-da').textContent = `${evokedDa} nM`;
    document.getElementById('dbs-out-tonic').textContent = `${tonicRestore}%`;
    document.getElementById('dbs-out-charge').textContent = `${qNc.toFixed(0)} nC · ${dUcCm2.toFixed(1)} µC/cm²`;

    const shannonEl = document.getElementById('dbs-out-shannon');
    if (shannonEl) {
      const isSafe = kVal < 1.85;
      shannonEl.textContent = isSafe
        ? `k = ${kVal.toFixed(2)} · ${t('ปลอดภัย (SAFE)', 'SAFE (<1.85)')}`
        : `k = ${kVal.toFixed(2)} · ${t('เกินพิกัด (>1.85)', 'EXCEEDS 1.85')}`;
      shannonEl.className = isSafe
        ? 'font-mono-tech text-sm font-bold text-[#0f766e] mt-1'
        : 'font-mono-tech text-sm font-bold text-[#0f172a] mt-1';
    }

    const blankEl = document.getElementById('dbs-out-blank');
    if (blankEl) {
      const periodMs = 1000.0 / freq;
      const blankMs = 2.0 * pw + 1.5;
      const freeMs = Math.max(0, periodMs - blankMs);
      blankEl.textContent = `Blank: ${blankMs.toFixed(1)} ms (Free: ${freeMs.toFixed(1)} ms)`;
    }

    const effEl = document.getElementById('dbs-out-eff');
    if (kVal >= 1.85) {
      effEl.textContent = t('เสี่ยงทำลายเนื้อเยื่อ (k ≥ 1.85)', 'Tissue Damage Risk (k ≥ 1.85)');
      effEl.className = 'font-mono-tech text-sm font-medium text-[#0f172a] mt-1';
    } else if (freq >= 85 && freq <= 125 && pw >= 0.3 && pw <= 1.1 && currUa <= 250) {
      effEl.textContent = t('เหมาะสมสูงสุด (Optimal)', 'Optimal Efficiency');
      effEl.className = 'font-mono-tech text-sm font-medium text-[#0f766e] mt-1';
    } else if (freq > 145 || pw > 1.3 || currUa > 300) {
      effEl.textContent = t('ใช้พลังงานสูง (Over-Stimulation)', 'High Power (Over-Stimulation)');
      effEl.className = 'font-mono-tech text-sm font-medium text-[#0f172a] mt-1';
    } else {
      effEl.textContent = t('กระตุ้นระดับต่ำ (Sub-Threshold)', 'Sub-Threshold Stimulation');
      effEl.className = 'font-mono-tech text-sm font-medium text-[#0f172a] mt-1';
    }
  }

  freqSlider.addEventListener('input', updateDbsExplorer);
  pwSlider.addEventListener('input', updateDbsExplorer);
  if (currSlider) currSlider.addEventListener('input', updateDbsExplorer);
  if (areaSelect) areaSelect.addEventListener('change', updateDbsExplorer);

  const dbsPresetBtns = document.querySelectorAll('.dbs-preset-btn');
  dbsPresetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      freqSlider.value = btn.getAttribute('data-freq');
      pwSlider.value = btn.getAttribute('data-pw');
      if (currSlider && btn.hasAttribute('data-curr')) {
        currSlider.value = btn.getAttribute('data-curr');
      }
      dbsPresetBtns.forEach(b => {
        b.className = b === btn
          ? 'dbs-preset-btn px-2.5 py-1 rounded-lg text-[11px] font-medium pill-active transition'
          : 'dbs-preset-btn px-2.5 py-1 rounded-lg text-[11px] pill-inactive transition';
      });
      updateDbsExplorer();
    });
  });

  updateDbsExplorer();

  i18nRefreshHooks.push(() => {
    renderClinicalDomain();
    renderDbsSteps();
    updateDbsExplorer();
  });

  const toggleReportBtn = document.getElementById('btn-toggle-report');
  const printReportBtn = document.getElementById('btn-print-report');
  if (toggleReportBtn) {
    toggleReportBtn.addEventListener('click', () => {
      const accordions = document.querySelectorAll('#thai-research-text details.report-accordion');
      const anyClosed = Array.from(accordions).some(d => !d.open);
      accordions.forEach(d => { d.open = anyClosed; });
    });
  }
  if (printReportBtn) {
    printReportBtn.addEventListener('click', () => {
      document.querySelectorAll('#thai-research-text details.report-accordion').forEach(d => { d.open = true; });
      window.print();
    });
  }

  const printLabNotebookBtn = document.getElementById('btn-print-lab-notebook');
  if (printLabNotebookBtn) {
    printLabNotebookBtn.addEventListener('click', () => {
      document.querySelectorAll('#thai-research-text details.report-accordion').forEach(d => { d.open = true; });

      const existing = document.getElementById('lab-notebook-snapshots');
      if (existing) existing.remove();

      const reportArticle = document.getElementById('thai-research-text');
      if (!reportArticle || !reportArticle.parentElement) {
        window.print();
        return;
      }

      const snapshotTargets = [
        { id: 'fscvRawChart', labelTh: 'โมดูล 2 · กระแสรวม I_total เทียบกระแสพื้นหลัง I_BG', labelEn: 'Module 2 · Total Current I_total vs. Background I_BG' },
        { id: 'fscvSubChart', labelTh: 'โมดูล 2 · Cyclic Voltammogram หลังหักพื้นหลัง', labelEn: 'Module 2 · Background-Subtracted Cyclic Voltammogram' },
        { id: 'pde-radial-profile-widget-canvas', labelTh: 'โมดูล 2 · โปรไฟล์การแพร่ทรงกระบอก 1D Radial PDE', labelEn: 'Module 2 · 1D Cylindrical Radial PDE Depletion Profile' },
        { id: 'materialsChart', labelTh: 'โมดูล 3 · เปรียบเทียบสมรรถนะวัสดุขั้วไฟฟ้า', labelEn: 'Module 3 · Electrode Material Performance Benchmark' },
        { id: 'cmosNoiseChart', labelTh: 'โมดูล 4 · สัญญาณรบกวนวงจร CMOS AFE เทียบพื้นที่ชิป', labelEn: 'Module 4 · CMOS AFE Input-Referred Noise vs. Silicon Area' },
        { id: 'wsSubCvChart', labelTh: 'โมดูล 8 · โวลแทมโมแกรมสดจาก NeuroStat-USB WebSerial', labelEn: 'Module 8 · Live NeuroStat-USB WebSerial Subtracted CV' }
      ];

      const figuresHtml = [];
      snapshotTargets.forEach(item => {
        const canvas = document.getElementById(item.id);
        if (!canvas || typeof canvas.toDataURL !== 'function' || canvas.width === 0 || canvas.height === 0) return;
        try {
          const dataUrl = canvas.toDataURL('image/png');
          if (!dataUrl || dataUrl.length < 64) return;
          figuresHtml.push(`
            <figure class="lab-snapshot-fig bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
              <figcaption class="font-mono-tech text-[10px] font-medium text-[#0f172a]">${t(item.labelTh, item.labelEn)}</figcaption>
              <img src="${dataUrl}" alt="${t(item.labelTh, item.labelEn)}" class="w-full h-auto rounded-lg border border-slate-100" />
            </figure>
          `);
        } catch (_) {}
      });

      const snapBlock = document.createElement('div');
      snapBlock.id = 'lab-notebook-snapshots';
      snapBlock.className = 'lab-notebook-snapshots space-y-3 mt-6 pt-4 border-t border-slate-200';
      const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
      snapBlock.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-semibold text-[#0f172a]">${t('ภาคผนวกภาพกราฟจากเครื่องจำลองสด (Lab-Notebook Snapshots)', 'Appendix: Live Simulator Figures (Lab-Notebook Snapshots)')}</h3>
          <span class="font-mono-tech text-[10px] text-[#64748b]">${nowStamp}</span>
        </div>
        <div class="lab-snapshots-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${figuresHtml.join('')}
        </div>
      `;

      reportArticle.insertAdjacentElement('afterend', snapBlock);
      document.body.classList.add('print-lab-notebook');

      const cleanup = () => {
        document.body.classList.remove('print-lab-notebook');
        const el = document.getElementById('lab-notebook-snapshots');
        if (el) el.remove();
      };
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
    });
  }

  const copyBtn = document.getElementById('btn-copy-research');
  const copyToast = document.getElementById('copy-toast');
  copyBtn.addEventListener('click', () => {
    const text = document.getElementById('thai-research-text').innerText;
    const tempArea = document.createElement('textarea');
    tempArea.value = text;
    tempArea.style.position = 'fixed';
    tempArea.style.opacity = '0';
    document.body.appendChild(tempArea);
    tempArea.select();
    try {
      document.execCommand('copy');
      copyToast.classList.remove('hidden');
      setTimeout(() => copyToast.classList.add('hidden'), 3500);
    } catch (err) {
      copyToast.textContent = t(
        'ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาเลือกข้อความด้านล่างเพื่อคัดลอก',
        'Auto-copy failed. Please select the text below manually.'
      );
      copyToast.classList.remove('hidden');
    }
    document.body.removeChild(tempArea);
  });
}

function initImplantSystemsModule() {
  const gridEl = document.getElementById('implant-sys-grid');
  const detailEl = document.getElementById('implant-sys-detail');
  if (!gridEl || !detailEl) return;

  let activeId = implantSystemSpecsThai[0].id;

  function render() {
    const list = currentLang === 'en' ? implantSystemSpecsEn : implantSystemSpecsThai;
    gridEl.innerHTML = list.map(item => {
      const isActive = item.id === activeId;
      return `<button type="button" data-id="${item.id}" class="text-left p-3.5 rounded-xl border transition flex flex-col justify-between ${
        isActive ? 'card-tab-active text-[#0f172a]' : 'card-tab-inactive text-[#334155]'
      }">
        <div>
          <div class="font-mono-tech text-[11px] ${isActive ? 'text-[#0f766e]' : 'text-[#64748b]'}">${item.code}</div>
          <div class="text-xs sm:text-sm font-medium mt-1 text-[#0f172a] leading-snug">${item.title}</div>
        </div>
        <div class="font-mono-tech text-[11px] text-[#0f766e] mt-2">${item.metric}</div>
      </button>`;
    }).join('');

    const cur = list.find(x => x.id === activeId) || list[0];
    const citeHtml = s => s.replace(/\[(\d+)\]/g, '<a href="#ref-$1" class="cite-link">[$1]</a>');
    detailEl.innerHTML = `
      <div class="space-y-2.5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
          <div>
            <span class="font-mono-tech text-xs text-[#0f766e]">${cur.code}</span>
            <h4 class="text-base font-medium text-[#0f172a] mt-0.5">${cur.title}</h4>
          </div>
          <span class="formula-pill self-start">${cur.metric}</span>
        </div>
        <p class="read-body text-[#334155]">${citeHtml(cur.detail)}</p>
      </div>
    `;

    gridEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeId = btn.getAttribute('data-id');
        render();
      });
    });
  }

  render();
  i18nRefreshHooks.push(render);
}

function initSensingParadigmsModule() {
  const gridEl = document.getElementById('paradigm-cards-grid');
  const detailEl = document.getElementById('paradigm-detail-box');
  const tbodyEl = document.getElementById('paradigm-table-body');
  if (!gridEl || !detailEl || !tbodyEl) return;

  if (window.EAB_PARADIGM_TH && !sensingParadigmsThai.some(p => p.id === window.EAB_PARADIGM_TH.id)) {
    sensingParadigmsThai.push(window.EAB_PARADIGM_TH);
  }
  if (window.EAB_PARADIGM_EN && !sensingParadigmsEn.some(p => p.id === window.EAB_PARADIGM_EN.id)) {
    sensingParadigmsEn.push(window.EAB_PARADIGM_EN);
  }

  let activeId = sensingParadigmsThai[0].id;

  function render() {
    const list = currentLang === 'en' ? sensingParadigmsEn : sensingParadigmsThai;
    gridEl.innerHTML = list.map(p => {
      const isActive = p.id === activeId;
      return `<button type="button" data-id="${p.id}" class="text-left p-3.5 rounded-xl border transition flex flex-col justify-between ${
        isActive ? 'card-tab-active text-[#0f172a]' : 'card-tab-inactive text-[#334155]'
      }">
        <div>
          <div class="font-mono-tech text-[11px] ${isActive ? 'text-[#0f766e]' : 'text-[#64748b]'}">${p.code}</div>
          <div class="text-xs sm:text-sm font-medium mt-1 text-[#0f172a] leading-snug">${p.name}</div>
        </div>
        <div class="font-mono-tech text-[11px] text-[#0f766e] mt-2">LoD: ${p.lod}</div>
      </button>`;
    }).join('');

    const cur = list.find(x => x.id === activeId) || list[0];
    const citeHtml = s => s.replace(/\[(\d+(?:,\s*\d+)*)\]/g, (_, nums) =>
      nums.split(',').map(n => `<a href="#ref-${n.trim()}" class="cite-link">[${n.trim()}]</a>`).join('')
    );

    detailEl.innerHTML = `
      <div class="space-y-3.5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <span class="font-mono-tech text-xs text-[#0f766e]">${cur.code}</span>
            <h4 class="text-base font-medium text-[#0f172a] mt-0.5">${cur.name}</h4>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <span class="formula-pill">${cur.resolution}</span>
            <span class="formula-pill">LoD: ${cur.lod}</span>
          </div>
        </div>
        <div class="text-xs text-[#334155]">
          <strong class="text-[#0f172a]">${t('สารสื่อประสาทเป้าหมาย:', 'Target Neurotransmitters:')}</strong>
          <span class="font-mono-tech ml-1">${cur.analytes}</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
          <div class="bg-white border border-slate-200 rounded-xl p-4">
            <div class="inline-block px-2 py-0.5 rounded bg-[#f1f5f9] text-[#0f766e] text-[11px] font-medium mb-2">${t('กลไกการแปรสัญญาณฟิสิกส์', 'Transduction Mechanism')}</div>
            <p class="read-card-text text-[#334155]">${citeHtml(cur.mechanism)}</p>
          </div>
          <div class="bg-white border border-slate-200 rounded-xl p-4">
            <div class="inline-block px-2 py-0.5 rounded bg-[#f1f5f9] text-[#0f172a] text-[11px] font-medium mb-2">${t('ข้อจำกัดทางวิศวกรรม', 'Key Physical Bottleneck')}</div>
            <p class="read-card-text text-[#334155]">${citeHtml(cur.limitation)}</p>
          </div>
          <div class="bg-white border border-slate-200 rounded-xl p-4">
            <div class="inline-block px-2 py-0.5 rounded bg-[#f1f5f9] text-[#0f172a] text-[11px] font-medium mb-2">${t('ความพร้อมใช้งานในมนุษย์', 'Human Clinical Translation')}</div>
            <p class="read-card-text text-[#334155]">${citeHtml(cur.clinical)}</p>
          </div>
        </div>
      </div>
    `;

    tbodyEl.innerHTML = list.map(p => `
      <tr class="hover:bg-slate-50 transition">
        <td class="py-3.5 px-4 font-medium text-[#0f172a]">${p.name}</td>
        <td class="py-3.5 px-4 font-mono-tech text-[#334155]">${p.analytes}</td>
        <td class="py-3.5 px-4 font-mono-tech text-[#0f172a]">${p.resolution}</td>
        <td class="py-3.5 px-4 font-mono-tech text-[#0f766e] font-medium">${p.lod}</td>
        <td class="py-3.5 px-4 text-[#334155]">${citeHtml(p.mechanism)}</td>
        <td class="py-3.5 px-4 text-[#334155]">${citeHtml(p.clinical)}</td>
      </tr>
    `).join('');

    gridEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeId = btn.getAttribute('data-id');
        render();
      });
    });
  }

  render();
  i18nRefreshHooks.push(render);
}

// =========================================================================
// Module 6: Interactive 6-Scenario IRL Deployment Explorer
// =========================================================================
function initIrlApplicationsModule() {
  const gridEl = document.getElementById('irl-scenario-grid');
  const panelEl = document.getElementById('irl-detail-panel');
  if (!gridEl || !panelEl) return;

  let activeScenarioId = irlScenariosThai[0].id;

  function renderIrl() {
    const list = currentLang === 'en' ? irlScenariosEn : irlScenariosThai;
    gridEl.innerHTML = list.map(item => {
      const isActive = item.id === activeScenarioId;
      return `<button data-id="${item.id}" class="text-left p-4 rounded-xl border transition flex flex-col justify-between ${
        isActive
          ? 'card-tab-active text-[#0f172a]'
          : 'card-tab-inactive text-[#334155]'
      }">
        <div>
          <div class="font-mono-tech text-xs ${isActive ? 'text-[#0f766e]' : 'text-[#64748b]'}">${item.code}</div>
          <div class="text-sm font-medium mt-1 leading-snug text-[#0f172a]">${item.title}</div>
        </div>
        <p class="text-xs text-[#64748b] mt-2 line-clamp-2 leading-relaxed">${item.summary}</p>
      </button>`;
    }).join('');

    const sc = list.find(s => s.id === activeScenarioId);
    panelEl.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <span class="font-mono-tech text-xs text-[#0f766e]">${sc.code}</span>
            <h4 class="text-base sm:text-lg font-medium text-[#0f172a] mt-0.5">${sc.title}</h4>
          </div>
          <span class="formula-pill self-start">Real-World Architecture</span>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div class="inline-block px-2.5 py-0.5 rounded bg-[#f1f5f9] text-[#0f172a] text-xs font-medium">
              ${t('ปัญหาในโลกจริง (Real-World Problem)', 'Real-World Problem')}
            </div>
            <p class="read-card-text text-[#334155] pt-1">${sc.problem}</p>
          </div>

          <div class="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div class="inline-block px-2.5 py-0.5 rounded bg-[#f1f5f9] text-[#0f766e] text-xs font-medium">
              ${t('ข้อได้เปรียบเหนือวิธีดั้งเดิม (IRL Advantage vs. Legacy Tech)', 'IRL Advantage vs. Legacy Tech')}
            </div>
            <p class="read-card-text text-[#334155] pt-1">${sc.advantage}</p>
          </div>
        </div>

        <div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-sm font-medium text-[#0f172a]">
              ${t('ชุดฮาร์ดแวร์และอัลกอริทึมที่ใช้งานจริง (Deployed Hardware & Algorithm Stack)', 'Deployed Hardware & Algorithm Stack')}
            </span>
            <span class="formula-pill-indigo hidden sm:inline-block">Co-Designed Stack</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 read-card-text">
            <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-3.5">
              <div class="font-mono-tech text-xs font-medium text-[#0f766e] mb-1">${t('1. Electrode (ขั้วไฟฟ้า)', '1. Electrode')}</div>
              <p class="text-[#334155]">${sc.stack.electrode}</p>
            </div>
            <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-3.5">
              <div class="font-mono-tech text-xs font-medium text-[#0f172a] mb-1">${t('2. Waveform (รูปคลื่นวัด)', '2. Waveform')}</div>
              <p class="text-[#334155]">${sc.stack.waveform}</p>
            </div>
            <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-3.5">
              <div class="font-mono-tech text-xs font-medium text-[#0f172a] mb-1">${t('3. CMOS AFE (วงจรส่วนหน้า)', '3. CMOS AFE')}</div>
              <p class="text-[#334155]">${sc.stack.afe}</p>
            </div>
            <div class="bg-[#f8fafc] border border-slate-200 rounded-lg p-3.5">
              <div class="font-mono-tech text-xs font-medium text-[#0f172a] mb-1">${t('4. Decoder (ตัวถอดรหัส AI)', '4. Decoder (AI)')}</div>
              <p class="text-[#334155]">${sc.stack.decoder}</p>
            </div>
          </div>
        </div>
      </div>
    `;

    gridEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeScenarioId = btn.getAttribute('data-id');
        renderIrl();
      });
    });
  }
  renderIrl();
  i18nRefreshHooks.push(renderIrl);
}

// =========================================================================
// UX Enhancements: Reading Progress Bar, Scroll-Spy & Back-to-Top
// =========================================================================
function initNavigationAndScrollUX() {
  const navPills = document.querySelectorAll('.nav-pill');
  const progressBar = document.getElementById('reading-progress');
  const backToTop = document.getElementById('back-to-top');
  const sections = Array.from(document.querySelectorAll('main > section[id^="module-"]'));

  function setActivePill(id) {
    navPills.forEach(p => {
      const isMatch = p.getAttribute('href') === `#${id}`;
      p.className = isMatch
        ? 'nav-pill px-3 py-1 rounded-lg pill-active transition font-medium'
        : 'nav-pill px-3 py-1 rounded-lg pill-inactive transition font-normal';
    });
  }

  navPills.forEach(pill => {
    pill.addEventListener('click', () => {
      const targetId = pill.getAttribute('href').slice(1);
      setActivePill(targetId);
    });
  });

  function onScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && docHeight > 0) {
      progressBar.style.width = `${Math.min(100, (scrollTop / docHeight) * 100)}%`;
    }

    if (backToTop) {
      backToTop.classList.toggle('visible', scrollTop > 420);
    }

    // Scroll-Spy: highlight the section closest to top offset
    const offset = 180;
    let currentId = sections[0]?.id;
    for (const sec of sections) {
      if (sec.getBoundingClientRect().top <= offset) {
        currentId = sec.id;
      }
    }
    if (currentId) setActivePill(currentId);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  onScroll();
}

// =========================================================================
// Glossary Modal, BibTeX Citation Copy & CMOS CSV Export
// =========================================================================
const glossaryTerms = [
  { term: 'FSCV', full: 'Fast-Scan Cyclic Voltammetry', th: 'เทคนิคกวาดศักย์ไฟฟ้าความเร็วสูง (เช่น 400 V/s ที่ 10 Hz) เพื่อตรวจวัดสารสื่อประสาทแบบ Phasic ระดับเสี้ยววินาที', en: 'High-speed triangular potential sweep (e.g., 400 V/s at 10 Hz) for sub-second phasic neurotransmitter sensing.' },
  { term: 'M-CSWV', full: 'Multiple-Cyclic Square Wave Voltammetry', th: 'เทคนิคพัลส์สี่เหลี่ยมหลายรอบสำหรับวัดระดับสารสื่อประสาทพื้นฐาน (Tonic) ความละเอียด ~10 วินาที', en: 'Multi-cyclic square-wave pulse train for quantifying basal tonic neurotransmitter concentrations (~10 s resolution).' },
  { term: 'CFME', full: 'Carbon-Fiber Microelectrode', th: 'ขั้วไฟฟ้าเส้นใยคาร์บอนมาตรฐานขนาดเส้นผ่านศูนย์กลาง ~7 µm รุกรานเนื้อเยื่อต่ำ', en: 'Standard ~7 µm diameter carbon-fiber microelectrode with minimal tissue perturbation.' },
  { term: 'CMOS / AFE', full: 'Complementary Metal-Oxide-Semiconductor Analog Front-End', th: 'วงจรรวมแอนะล็อกส่วนหน้าที่สร้างคลื่นกวาดศักย์และขยายกระแสรีดอกซ์ระดับพิโคแอมแปร์บนชิป', en: 'On-chip analog integrated circuit that drives potential sweeps and amplifies picoampere redox currents.' },
  { term: 'TIA / I-ΔΣ ADC', full: 'Transimpedance Amplifier / Current-to-Digital Delta-Sigma ADC', th: 'วงจรแปลงกระแสไฟฟ้าเป็นแรงดันหรือดิจิทัลโดยตรงที่มีสัญญาณรบกวนต่ำและช่วงไดนามิกสูง', en: 'Low-noise current-to-voltage or direct current-to-digital converter achieving high dynamic range.' },
  { term: 'CMR', full: 'Common-Mode Rejection (Background Subtraction)', th: 'การหักล้างกระแสประจุพื้นหลังขนาดใหญ่ (290–400 nA) ในภาคแอนะล็อกก่อนเข้าตัวแปลง ADC', en: 'Analog cancellation of massive capacitive charging backgrounds (290–400 nA) before ADC digitization.' },
  { term: 'LoD', full: 'Limit of Detection', th: 'ความเข้มข้นต่ำสุดของสารสื่อประสาทที่เซนเซอร์สามารถตรวจจับได้ (เช่น 2.03 nM สำหรับ PEDOT-CNT)', en: 'Lowest neurotransmitter concentration reliably detectable (e.g., 2.03 nM for PEDOT-CNT SWV).' },
  { term: 'Phasic vs. Tonic', full: 'Transient Burst vs. Basal Resting Concentration', th: 'Phasic คือการหลั่งฉับพลันระดับเสี้ยววินาที ส่วน Tonic คือระดับความเข้มข้นพื้นฐานต่อเนื่อง', en: 'Phasic refers to rapid sub-second burst release; Tonic refers to slow, sustained extracellular baseline levels.' },
  { term: 'DBS / STN-DBS', full: 'Deep Brain Stimulation (Subthalamic Nucleus)', th: 'การกระตุ้นสมองส่วนลึกด้วยพัลส์ไฟฟ้าเพื่อรักษาโรคพาร์กินสันและโรคทางระบบประสาท', en: 'Electrical neuromodulation of deep brain targets (e.g., STN) for Parkinson’s disease and neuropsychiatric disorders.' },
  { term: 'RPE', full: 'Reward Prediction Error', th: 'สัญญาณความแตกต่างระหว่างรางวัลที่คาดหวังกับรางวัลที่ได้รับจริง ซึ่งเข้ารหัสโดยโดปามีนใน Striatum', en: 'Difference between expected and actual/counterfactual reward encoded by subsecond striatal dopamine.' },
  { term: 'PCR / PLSR', full: 'Principal Component Regression / Partial Least Squares Regression', th: 'อัลกอริทึมสถิติหลายตัวแปรสำหรับแยกสัญญาณโดปามีนออกจาก pH และการเลื่อนของขั้วไฟฟ้า', en: 'Multivariate chemometric methods used to deconvolve dopamine from pH shifts and electrode drift.' },
  { term: 'PINNs', full: 'Physics-Informed Neural Networks', th: 'โครงข่ายประสาทเทียมที่ผสานสมการฟิสิกส์การแพร่และปฏิกิริยารีดอกซ์เพื่อความแม่นยำสูง', en: 'Deep neural networks embedding diffusion and redox physics constraints for robust concentration decoding.' },
  { term: 'GRAB_DA / dLight1', full: 'Genetically Encoded Fluorescent Dopamine Indicators', th: 'เซนเซอร์โปรตีนเรืองแสงที่ดัดแปลงจากตัวรับ GPCR สำหรับถ่ายภาพพลวัตโดปามีนระดับซินแนปส์ด้วยแสง', en: 'Engineered GPCR-cpEGFP optical biosensors resolving sub-second synaptic dopamine dynamics via fluorescence.' },
  { term: 'Aptamer-FET (λ_D)', full: 'Stem-Loop Aptamer Field-Effect Transistor', th: 'ทรานซิสเตอร์ที่พับสาย DNA ภายในระยะคัดกรองดีบาย (λ_D ≈ 0.7 nm) เพื่อวัดสารระดับเฟมโตโมลาร์ในน้ำเกลือสมอง', en: 'Nanoscale FET using stem-loop DNA conformational rearrangement within the 0.7 nm Debye length for femtomolar sensing in CSF.' },
  { term: 'Self-Referencing GluOx', full: 'Enzyme + Sentinel Microelectrode Array', th: 'ขั้วไฟฟ้าคู่เอนไซม์และขั้วอ้างอิงไร้เอนไซม์สำหรับวัดสารที่ไม่เกิดรีดอกซ์โดยตรง เช่น L-Glutamate และ GABA', en: 'Paired enzyme-coated and enzyme-free Pt micro-sites converting non-electroactive Glutamate/GABA into H₂O₂ with real-time interferent subtraction.' },
  { term: 'Shannon Index (k)', full: 'Shannon Charge-Density Stimulation Safety Model', th: 'เกณฑ์ความปลอดภัยการกระตุ้นเนื้อเยื่อประสาท k = log₁₀(D) + log₁₀(Q) < 1.85 เพื่อป้องกันการทำลายเซลล์สมอง', en: 'Empirical neural stimulation tissue-damage boundary k = log₁₀(D) + log₁₀(Q) < 1.85 relating charge per phase (µC) and charge density (µC/cm²).' },
  { term: 'WebSerial / NeuroStat-USB', full: 'USB-CDC Browser Potentiostat Interface', th: 'มาตรฐานเชื่อมต่อไมโครคอนโทรลเลอร์ผ่าน USB เข้ากับ Chrome/Edge โดยตรงเพื่อรับข้อมูลโวลแทมโมแกรม 10 Hz แบบเรียลไทม์', en: 'Browser hardware API streaming live 10 Hz FSCV voltammograms directly from ESP32-S3 over USB-C.' }
];

function initExtrasUX() {
  // 1. Glossary Modal
  const modal = document.getElementById('glossary-modal');
  const openBtn = document.getElementById('btn-open-glossary');
  const closeBtn = document.getElementById('btn-close-glossary');
  const searchInput = document.getElementById('glossary-search');
  const listEl = document.getElementById('glossary-list');

  function renderGlossary() {
    if (!listEl) return;
    const q = (searchInput?.value || '').trim().toLowerCase();
    const filtered = glossaryTerms.filter(item =>
      !q ||
      item.term.toLowerCase().includes(q) ||
      item.full.toLowerCase().includes(q) ||
      item.th.toLowerCase().includes(q) ||
      item.en.toLowerCase().includes(q)
    );
    listEl.innerHTML = filtered.map(item => `
      <div class="bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5 space-y-1">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <span class="font-mono-tech font-medium text-[#0f766e]">${item.term}</span>
          <span class="text-xs text-[#64748b]">${item.full}</span>
        </div>
        <p class="text-xs sm:text-sm text-[#334155]">${t(item.th, item.en)}</p>
      </div>
    `).join('') || `<p class="text-xs text-[#64748b] text-center py-6">${t('ไม่พบคำศัพท์ที่ค้นหา', 'No matching terms found')}</p>`;
  }

  if (openBtn && modal) {
    openBtn.addEventListener('click', () => {
      renderGlossary();
      modal.classList.remove('hidden');
      searchInput?.focus();
    });
  }
  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', renderGlossary);
  }
  i18nRefreshHooks.push(renderGlossary);

  // 2. CMOS Table CSV Export
  const csvBtn = document.getElementById('btn-export-cmos-csv');
  if (csvBtn) {
    csvBtn.addEventListener('click', () => {
      const list = currentLang === 'en' ? cmosArchitecturesEn : cmosArchitecturesThai;
      const headers = ['Architecture', 'CMOS Process', 'Topology', 'Input-Referred Noise', 'Dynamic Range', 'Power & Area'];
      const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
      const rows = list.map(r => [r.name, r.process, r.topology, r.noise, r.dr, r.powerArea].map(esc).join(','));
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cmos-potentiostat-benchmark-${currentLang}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  // 3. BibTeX Citation Copy
  const bibBtn = document.getElementById('btn-copy-bibtex');
  const copyToast = document.getElementById('copy-toast');
  if (bibBtn) {
    bibBtn.addEventListener('click', () => {
      const bibtex = `@misc{krobbang2026neurochemical,\n  author = {Krobbang, Chanawit},\n  title = {Implantable Neurochemical Biosensors and Low-Noise CMOS Potentiostats: Interactive Synthesis Dashboard},\n  year = {2026},\n  url = {https://qauzrck.github.io/Implantable-Neurochemical-Biosensors-MEAs/}\n}`;
      const ta = document.createElement('textarea');
      ta.value = bibtex;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        if (copyToast) {
          copyToast.textContent = t('คัดลอก BibTeX สำหรับอ้างอิงเรียบร้อยแล้ว', 'BibTeX citation copied to clipboard.');
          copyToast.classList.remove('hidden');
          setTimeout(() => copyToast.classList.add('hidden'), 3500);
        }
      } catch (e) {}
      document.body.removeChild(ta);
    });
  }
}

// =========================================================================
// Module 8: Benchtop USB FSCV Hardware & Live WebSerial Studio
// =========================================================================
let wsRawChart = null;
let wsSubChart = null;

function initWebSerialModule() {
  const statusBadge = document.getElementById('ws-status-badge');
  const btnConnect = document.getElementById('btn-ws-connect');
  const btnLoopback = document.getElementById('btn-ws-loopback');
  const btnCapBg = document.getElementById('btn-ws-capbg');
  const btnCsv = document.getElementById('btn-ws-csv');
  const selGain = document.getElementById('ws-select-gain');
  const selRate = document.getElementById('ws-select-rate');
  const btnAbs = document.getElementById('btn-ws-abs');
  const btnLpf = document.getElementById('btn-ws-lpf');
  const btnHum = document.getElementById('btn-ws-hum');
  const btnDrift = document.getElementById('btn-ws-drift');
  const selCell = document.getElementById('ws-select-cell');
  const bolusReadout = document.getElementById('ws-bolus-readout');
  const kpiSeq = document.getElementById('ws-kpi-seq');
  const kpiMode = document.getElementById('ws-kpi-mode');
  const cardFs = document.getElementById('ws-card-fs');
  const kpiFs = document.getElementById('ws-kpi-fs');
  const kpiFsSub = document.getElementById('ws-kpi-fs-sub');
  const kpiIox = document.getElementById('ws-kpi-iox');
  const kpiEstDa = document.getElementById('ws-kpi-est-da');
  const cardQstat = document.getElementById('ws-card-qstat');
  const kpiNoise = document.getElementById('ws-kpi-noise');
  const kpiQstat = document.getElementById('ws-kpi-qstat');
  const colorCanvas = document.getElementById('wsColorPlotCanvas');
  const cmdInput = document.getElementById('ws-cmd-input');
  const btnSend = document.getElementById('btn-ws-send');
  const serialLog = document.getElementById('ws-serial-log');

  if (!colorCanvas || !btnLoopback) return;

  const N_PTS = 170;
  const HISTORY_COLS = 150; // 15 seconds @ 10 Hz
  const TIA_RF = [100e3, 1.00e6, 4.02e6, 10.0e6];
  // Canonical NeuroStat-USB v1.0 TIA input-referred noise (pA_rms) @ 1 nF CFME
  const TIA_NOISE_5KHZ_PA = [106.9, 47.6, 38.9, 28.7];
  const TIA_NOISE_LPF_PA  = [93.6, 18.7, 13.7, 11.0];
  const Q_ALPHA_95 = 0.8035; // nA^2 (Keithley 95% threshold, 850-pt equivalent)

  // Precompute sweep potential axis (-0.40V -> +1.30V -> -0.40V across 170 bins)
  const potAxis = [];
  const potLabels = [];
  for (let k = 0; k < N_PTS; k++) {
    const half = N_PTS / 2;
    const e = k <= half
      ? (-0.40 + (k / half) * 1.70)
      : (1.30 - ((k - half) / half) * 1.70);
    potAxis.push(Number(e.toFixed(4)));
    potLabels.push(e.toFixed(2) + 'V');
  }

  // 4-Analyte Basis Vectors (per unit: 1 uM DA, 1 uM 5-HT, 100 uM AA, 0.10 pH) at 400 V/s
  function evalBasisAt(k, eEff, rateScale) {
    const anodic = k <= N_PTS / 2;
    const da = anodic
      ? 13.0 * rateScale * Math.exp(-Math.pow((eEff - 0.60) / 0.155, 2))
      : -0.62 * 13.0 * rateScale * Math.exp(-Math.pow((eEff - (-0.20)) / 0.175, 2));
    const ht = anodic
      ? 18.5 * rateScale * Math.exp(-Math.pow((eEff - 0.56) / 0.115, 2))
      : -0.42 * 18.5 * rateScale * Math.exp(-Math.pow((eEff - 0.00) / 0.120, 2));
    const aa = anodic
      ? 4.5 * Math.sqrt(rateScale) * (1 / (1 + Math.exp(-(eEff - 0.34) / 0.09)))
      : 0.0;
    const ph = anodic
      ? (-2.2 * Math.exp(-Math.pow((eEff - 0.15) / 0.18, 2)) + 1.8 * Math.exp(-Math.pow((eEff - 0.85) / 0.22, 2)))
      : (1.9 * Math.exp(-Math.pow((eEff - (-0.10)) / 0.20, 2)));
    return [da, ht, aa, ph];
  }

  function solve4x4(M, b) {
    const A = M.map((row, i) => [...row, b[i]]);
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

  function buildPcrModel(rate) {
    const rateScale = Math.sqrt(rate / 400.0);
    const cols = [[], [], [], []];
    for (let k = 0; k < N_PTS; k++) {
      const v = evalBasisAt(k, potAxis[k], rateScale);
      for (let j = 0; j < 4; j++) cols[j].push(v[j]);
    }
    const AtA = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        let s = 0;
        for (let k = 0; k < N_PTS; k++) s += cols[i][k] * cols[j][k];
        AtA[i][j] = s + (i === j ? 1e-6 : 0);
      }
    }
    return { cols, AtA };
  }

  let pcrModel = buildPcrModel(400);

  // Runtime state
  let serialPort = null;
  let serialReader = null;
  let serialWriter = null;
  let loopbackTimer = null;
  let isLoopback = false;
  let isUsbConnected = false;

  let gainIdx = 2;
  let scanRate = 400;
  let absEnabled = false;
  let lpfEnabled = true;
  let humEnabled = false;
  let driftEnabled = false;
  let cellPreset = 'cfme_pbs';

  let simDaBolusNm = 0;
  let simHtBolusNm = 0;
  let simAaBolusUm = 0;
  let simPhShift = 0;
  let simSeq = 0;

  let bgRef = new Float64Array(N_PTS);
  let hasBgRef = false;
  let bgAccumCount = 0;
  let bgTargetAvg = 0;
  let bgAccumSum = new Float64Array(N_PTS);

  let lastRaw = new Float64Array(N_PTS);
  let lastSub = new Float64Array(N_PTS);
  let colorHistory = []; // Array of Float32Array(N_PTS), max length HISTORY_COLS

  let lastFrameTs = performance.now();
  let measuredHz = 0;

  function appendLog(msg) {
    if (!serialLog) return;
    const ts = new Date().toLocaleTimeString('en-US', { hour12: false });
    const lines = serialLog.textContent.split('\n');
    if (lines.length > 45) lines.splice(0, lines.length - 45);
    lines.push(`[${ts}] ${msg}`);
    serialLog.textContent = lines.join('\n');
    serialLog.scrollTop = serialLog.scrollHeight;
  }

  // Initialize Chart.js Oscilloscope & Subtracted CV Loop (Strict Monochrome + Deep Teal)
  const c = getChartThemeColors();
  wsRawChart = new Chart(document.getElementById('wsRawScopeChart').getContext('2d'), {
    type: 'line',
    data: {
      labels: potLabels,
      datasets: [
        {
          label: 'I_total (nA)',
          data: new Array(N_PTS).fill(0),
          borderColor: c.inkTrace,
          backgroundColor: c.inkFill,
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          tension: 0.2
        },
        {
          label: 'Captured I_BG (nA)',
          data: new Array(N_PTS).fill(0),
          borderColor: c.mutedTrace,
          borderDash: [4, 4],
          borderWidth: 1.6,
          pointRadius: 0,
          fill: false,
          tension: 0.2
        }
      ]
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { font: { size: 10 }, boxWidth: 10, color: c.legend } },
        tooltip: { enabled: false }
      },
      scales: {
        x: { ticks: { maxTicksLimit: 5, font: { size: 9 }, color: c.tick }, grid: { color: c.grid } },
        y: { ticks: { font: { size: 9 }, color: c.tick }, grid: { color: c.grid }, title: { display: true, text: 'nA', font: { size: 9 }, color: c.title } }
      }
    }
  });

  wsSubChart = new Chart(document.getElementById('wsSubCvChart').getContext('2d'), {
    type: 'scatter',
    data: {
      datasets: [{
        label: 'ΔI_sub (nA)',
        data: potAxis.map(x => ({ x, y: 0 })),
        borderColor: c.tealTrace,
        backgroundColor: c.tealFill,
        borderWidth: 2.2,
        showLine: true,
        pointRadius: 0,
        fill: true,
        tension: 0.25
      }]
    },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { font: { size: 10 }, boxWidth: 10, color: c.legend } },
        tooltip: { enabled: false }
      },
      scales: {
        x: { type: 'linear', min: -0.45, max: 1.35, ticks: { font: { size: 9 }, color: c.tick }, grid: { color: c.grid }, title: { display: true, text: 'E vs. Ag/AgCl (V)', font: { size: 9 }, color: c.title } },
        y: { suggestedMin: -5, suggestedMax: 10, ticks: { font: { size: 9 }, color: c.tick }, grid: { color: c.grid }, title: { display: true, text: 'ΔI (nA)', font: { size: 9 }, color: c.title } }
      }
    }
  });

  // False-Color Diverging Scientific Colormap (FSCV Standard: Cyan/Blue neg <-> Dark Slate 0 <-> Teal/Emerald/Amber/White pos)
  function fscvFalseColorRGB(valNa, scaleMaxNa) {
    const norm = Math.max(-1, Math.min(1, valNa / Math.max(0.5, scaleMaxNa)));
    if (norm >= 0) {
      if (norm < 0.35) {
        const u = norm / 0.35;
        return [Math.round(15 + u * 0), Math.round(23 + u * 125), Math.round(42 + u * 94)];
      } else if (norm < 0.75) {
        const u = (norm - 0.35) / 0.40;
        return [Math.round(13 + u * 232), Math.round(148 + u * 30), Math.round(136 - u * 125)];
      } else {
        const u = (norm - 0.75) / 0.25;
        return [Math.round(245 + u * 10), Math.round(178 + u * 72), Math.round(11 + u * 210)];
      }
    } else {
      const a = -norm;
      return [Math.round(15 + a * 35), Math.round(23 + a * 85), Math.round(42 + a * 195)];
    }
  }

  function renderColorPlot(scalePeakNa) {
    const ctx = colorCanvas.getContext('2d');
    const W = colorCanvas.width;
    const H = colorCanvas.height;
    const img = ctx.createImageData(W, H);
    const data = img.data;
    const cols = colorHistory.length;
    const scaleMax = Math.max(2.5, scalePeakNa * 1.15);

    for (let x = 0; x < W; x++) {
      const histIdx = Math.floor((x / W) * HISTORY_COLS) - (HISTORY_COLS - cols);
      const col = histIdx >= 0 && histIdx < cols ? colorHistory[histIdx] : null;
      for (let y = 0; y < H; y++) {
        // y = 0 top (-0.4V start), y = H/2 middle (+1.3V apex), y = H-1 bottom (-0.4V end)
        const bin = Math.min(N_PTS - 1, Math.floor((y / H) * N_PTS));
        const val = col ? col[bin] : 0;
        const [r, g, b] = fscvFalseColorRGB(val, scaleMax);
        const idx = (y * W + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // Process incoming 170-pt FSCV frame (identical pipeline for Real USB & Browser Loopback!)
  function ingestSweepFrame(frame) {
    const now = performance.now();
    const dtSec = (now - lastFrameTs) / 1000;
    lastFrameTs = now;
    if (dtSec > 0.01 && dtSec < 1.5) {
      measuredHz = measuredHz === 0 ? (1 / dtSec) : (0.8 * measuredHz + 0.2 * (1 / dtSec));
    }

    const arr = frame.i;
    if (!Array.isArray(arr) || arr.length === 0) return;

    // Resample if needed to N_PTS
    for (let k = 0; k < N_PTS; k++) {
      const srcIdx = Math.min(arr.length - 1, Math.round((k / (N_PTS - 1)) * (arr.length - 1)));
      lastRaw[k] = Number(arr[srcIdx]) || 0;
    }

    // Auto-capture first frame if user hasn't captured background yet, or accumulate 10-sweep average
    if (bgTargetAvg > 0) {
      for (let k = 0; k < N_PTS; k++) bgAccumSum[k] += lastRaw[k];
      bgAccumCount++;
      if (bgAccumCount >= bgTargetAvg) {
        for (let k = 0; k < N_PTS; k++) bgRef[k] = bgAccumSum[k] / bgTargetAvg;
        hasBgRef = true;
        bgTargetAvg = 0;
        bgAccumCount = 0;
        bgAccumSum.fill(0);
        appendLog(`Captured clean 10-sweep I_BG reference.`);
      }
    } else if (!hasBgRef) {
      for (let k = 0; k < N_PTS; k++) bgRef[k] = lastRaw[k];
      hasBgRef = true;
    }

    // Compute subtracted voltammogram + metrics
    let peakOxNa = -Infinity;
    let maxSubAbs = 1.0;
    let baselineSqSum = 0;
    let baselineCnt = 0;
    const colSlice = new Float32Array(N_PTS);

    for (let k = 0; k < N_PTS; k++) {
      const sub = lastRaw[k] - bgRef[k];
      lastSub[k] = sub;
      colSlice[k] = sub;
      if (Math.abs(sub) > maxSubAbs) maxSubAbs = Math.abs(sub);
      // Dopamine anodic oxidation window (+0.48 V .. +0.72 V on forward scan)
      if (k < N_PTS / 2 && potAxis[k] >= 0.48 && potAxis[k] <= 0.72) {
        if (sub > peakOxNa) peakOxNa = sub;
      }
      // Quiet pre-redox baseline window (-0.35 V .. -0.05 V on forward scan)
      if (k > 3 && k < 18) {
        baselineSqSum += sub * sub;
        baselineCnt++;
      }
    }
    if (!Number.isFinite(peakOxNa)) peakOxNa = 0;

    colorHistory.push(colSlice);
    if (colorHistory.length > HISTORY_COLS) colorHistory.shift();

    // Update Charts
    wsRawChart.data.datasets[0].data = Array.from(lastRaw);
    wsRawChart.data.datasets[1].data = Array.from(bgRef);
    wsRawChart.update('none');

    wsSubChart.data.datasets[0].data = potAxis.map((x, idx) => ({ x, y: lastSub[idx] }));
    wsSubChart.options.scales.y.suggestedMax = Math.max(5, maxSubAbs * 1.18);
    wsSubChart.options.scales.y.suggestedMin = -Math.max(4, maxSubAbs * 0.85);
    wsSubChart.update('none');

    renderColorPlot(maxSubAbs);

    // Update Telemetry KPIs
    const fsPct = Number(frame.fs ?? 0);
    const clipped = fsPct >= 98.5;
    kpiSeq.textContent = `#${frame.seq ?? 0} · ${measuredHz.toFixed(1)} Hz`;
    const activeTicks = Math.round((3.4 / (frame.rate || scanRate)) * 100000);
    kpiMode.textContent = `${activeTicks} pts @ 100 kSPS (${frame.mode || 'LOOP'})`;

    kpiFs.textContent = `${fsPct.toFixed(1)}% FS`;
    if (clipped) {
      kpiFs.className = 'font-mono-tech text-lg font-bold text-[#0f172a] mt-0.5';
      kpiFsSub.textContent = t('อิ่มตัว! ลด Gain หรือเปิด ABS', 'CLIPPED! Lower Gain or Enable ABS');
      kpiFsSub.className = 'text-[11px] font-semibold text-[#0f172a] mt-0.5';
      cardFs.className = 'bg-[#f1f5f9] border border-slate-200 rounded-xl p-3.5 transition';
    } else {
      kpiFs.className = 'font-mono-tech text-lg font-bold text-[#0f172a] mt-0.5';
      kpiFsSub.textContent = t('เชิงเส้นปกติ (ไม่คลิป)', 'Linear (No Clipping)');
      kpiFsSub.className = 'text-[11px] text-[#0f766e] mt-0.5';
      cardFs.className = 'bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5 transition';
    }

    const sensNaPerUm = cellPreset === 'spce_fe' ? 1300.0 : (13.0 * Math.sqrt((frame.rate || scanRate) / 400.0));
    const naiveDaNm = Math.max(0, (peakOxNa / sensNaPerUm) * 1000.0);

    // 4-Analyte OLS/PCR Deconvolution + Keithley Q-Statistic (850-pt equivalent)
    const AtY = [0, 0, 0, 0];
    for (let j = 0; j < 4; j++) {
      let s = 0;
      for (let k = 0; k < N_PTS; k++) s += pcrModel.cols[j][k] * lastSub[k];
      AtY[j] = s;
    }
    const cHat = solve4x4(pcrModel.AtA, AtY);
    const pcrDaNm = Math.max(0, cHat[0] * 1000.0);
    let qSum = 0;
    for (let k = 0; k < N_PTS; k++) {
      const fit = cHat[0] * pcrModel.cols[0][k] + cHat[1] * pcrModel.cols[1][k] + cHat[2] * pcrModel.cols[2][k] + cHat[3] * pcrModel.cols[3][k];
      const res = lastSub[k] - fit;
      qSum += res * res;
    }
    const qStat = qSum * (850 / N_PTS);
    const qInvalid = qStat > Q_ALPHA_95;

    kpiIox.textContent = `${peakOxNa >= 0 ? '+' : ''}${peakOxNa.toFixed(2)} nA`;
    kpiEstDa.textContent = cellPreset === 'spce_fe'
      ? `Est. [Fe(CN)6] ≈ ${(naiveDaNm / 1000).toFixed(1)} µM`
      : `PCR: ${Math.round(pcrDaNm)} nM · Naive: ${Math.round(naiveDaNm)} nM`;

    const rmsPa = baselineCnt > 0 ? Math.sqrt(baselineSqSum / baselineCnt) * 1000.0 : 0;
    kpiNoise.textContent = `${rmsPa.toFixed(1)} pA_rms`;
    if (kpiQstat) {
      kpiQstat.textContent = qInvalid
        ? `Q = ${qStat.toFixed(2)} (${t('เตือน: DRIFT / INVALID', 'ALARM: INVALID > 0.80')})`
        : `Q = ${qStat.toFixed(2)} (${t('ปกติ VALID', 'VALID')} < 0.80)`;
      kpiQstat.className = qInvalid
        ? 'font-mono-tech text-[11px] font-semibold text-[#0f172a] mt-0.5'
        : 'font-mono-tech text-[11px] text-[#0f766e] mt-0.5';
    }
    if (cardQstat) {
      cardQstat.className = qInvalid
        ? 'bg-[#f1f5f9] border border-slate-400 rounded-xl p-3.5 transition'
        : 'bg-[#f8fafc] border border-slate-200 rounded-xl p-3.5 transition';
    }
  }

  // Browser-Native 10 Hz Physics Loopback Generator (mirrors ESP32-S3 firmware + #15 canonical specs!)
  function generateVirtualFrame() {
    simSeq++;
    // Decay transient boluses smoothly (~2.4 s time constant @ 10 Hz)
    if (simDaBolusNm > 0.2) simDaBolusNm *= 0.958; else simDaBolusNm = 0;
    if (simHtBolusNm > 0.2) simHtBolusNm *= 0.962; else simHtBolusNm = 0;
    if (simAaBolusUm > 0.2) simAaBolusUm *= 0.972; else simAaBolusUm = 0;
    if (Math.abs(simPhShift) > 0.002) simPhShift *= 0.970; else simPhShift = 0;

    if (bolusReadout) {
      const parts = [`[DA]: ${Math.round(simDaBolusNm)} nM`];
      if (simHtBolusNm > 1) parts.push(`[5-HT]: ${Math.round(simHtBolusNm)} nM`);
      if (simAaBolusUm > 1) parts.push(`[AA]: ${Math.round(simAaBolusUm)} µM`);
      if (Math.abs(simPhShift) > 0.005) parts.push(`ΔpH: ${simPhShift >= 0 ? '+' : ''}${simPhShift.toFixed(2)}`);
      bolusReadout.textContent = parts.join(' · ');
    }

    const rf = TIA_RF[gainIdx];
    const maxLinearNa = (2.048 / rf) * 1e9;
    const cdlNf = cellPreset === 'spce_fe' ? 18.0 : 1.0;
    const rShuntMohm = cellPreset === 'rc_dummy' ? 10.0 : 120.0;
    const ibgNom = cdlNf * scanRate;
    const rateScale = Math.sqrt(scanRate / 400.0);
    const driftV = driftEnabled ? 0.040 : 0.0; // +40 mV Ag/AgCl drift stress test
    const sigmaNa = (lpfEnabled ? TIA_NOISE_LPF_PA[gainIdx] : TIA_NOISE_5KHZ_PA[gainIdx]) * 1e-3;
    const sweepDurSec = 3.4 / scanRate;

    const iArr = new Array(N_PTS);
    let maxAbsMeasNa = 0;

    for (let k = 0; k < N_PTS; k++) {
      const anodic = k <= N_PTS / 2;
      const e = potAxis[k];
      const eEff = e + driftV;
      const rcTurn = anodic
        ? (1 - Math.exp(-(e + 0.40) / 0.065))
        : -(1 - Math.exp(-(1.30 - e) / 0.065));
      let iBg = ibgNom * rcTurn * (1 + 0.10 * (e + 0.40)) + (e / rShuntMohm) * 1000.0;
      if (driftEnabled) {
        // Subtle Ag/AgCl shift also tilts the surface oxide background slightly
        iBg += (anodic ? 1 : -1) * 0.65 * Math.exp(-Math.pow((e - 0.35) / 0.30, 2));
      }

      let iRedox = 0;
      if (cellPreset === 'cfme_pbs') {
        const b = evalBasisAt(k, eEff, rateScale);
        iRedox += (simDaBolusNm / 1000.0) * b[0]
          + (simHtBolusNm / 1000.0) * b[1]
          + (simAaBolusUm / 100.0) * b[2]
          + (simPhShift / 0.10) * b[3];
      } else if (cellPreset === 'spce_fe') {
        // Reversible 50 uM Ferricyanide benchmark on SPCE (+0.24V ox / +0.14V red, microamp scale)
        const fePeakNa = (6500.0 + simDaBolusNm * 4.0) * rateScale;
        iRedox += anodic
          ? fePeakNa * Math.exp(-Math.pow((eEff - 0.25) / 0.17, 2))
          : -0.92 * fePeakNa * Math.exp(-Math.pow((eEff - 0.13) / 0.17, 2));
      }

      // Physics-coupled TIA thermal + op-amp + quantization noise (canonical 5 kHz vs 1.5 kHz LPF)
      const u1 = Math.max(1e-7, Math.random());
      const u2 = Math.random();
      const gauss = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const noiseNa = gauss * sigmaNa;

      // Optional 50/60 Hz mains hum pickup across the sweep window
      const humNa = humEnabled
        ? 0.90 * Math.sin(2 * Math.PI * 60.0 * (simSeq * 0.1 + (k / N_PTS) * sweepDurSec))
        : 0;

      const iAbsCancel = absEnabled ? (anodic ? 0.94 * ibgNom : -0.94 * ibgNom) : 0;
      let iNet = iBg + iRedox - iAbsCancel + noiseNa + humNa;

      // Realistic ADS8860 rail clamping if TIA saturates!
      if (iNet > maxLinearNa) iNet = maxLinearNa;
      if (iNet < -maxLinearNa) iNet = -maxLinearNa;
      if (Math.abs(iNet) > maxAbsMeasNa) maxAbsMeasNa = Math.abs(iNet);

      iArr[k] = Number(iNet.toFixed(3));
    }

    const fsPct = Math.min(100.0, (maxAbsMeasNa / maxLinearNa) * 100.0);
    ingestSweepFrame({ seq: simSeq, mode: 'VIRTUAL-10Hz', rate: scanRate, gain: gainIdx, abs: absEnabled ? 1 : 0, i: iArr, fs: fsPct });
  }

  function updateStatusUI() {
    if (isUsbConnected) {
      statusBadge.textContent = t('เชื่อมต่อ USB ฮาร์ดแวร์แล้ว (921600)', 'USB Hardware Streaming (921600)');
      statusBadge.className = 'px-2.5 py-1 rounded-full bg-[#f1f5f9] border border-slate-200 text-[#0f766e] font-mono-tech text-xs font-medium';
      btnConnect.textContent = t('ตัดการเชื่อมต่อ USB', 'Disconnect USB');
    } else if (isLoopback) {
      statusBadge.textContent = t('กำลังจำลองฮาร์ดแวร์สด (10 Hz)', 'Virtual Loopback Active (10 Hz)');
      statusBadge.className = 'px-2.5 py-1 rounded-full bg-[#f1f5f9] border border-slate-200 text-[#0f172a] font-mono-tech text-xs font-medium';
      btnLoopback.textContent = t('⏸ หยุดการจำลอง (Pause)', '⏸ Pause Simulation');
      btnConnect.textContent = t('เชื่อมต่อพอร์ต USB (WebSerial)', 'Connect USB (WebSerial)');
    } else {
      statusBadge.textContent = t('○ พร้อมเชื่อมต่อ (Standby)', '○ Standby (Disconnected)');
      statusBadge.className = 'px-2.5 py-1 rounded-full bg-[#f1f5f9] border border-slate-200 text-[#475569] font-mono-tech text-xs font-medium';
      btnLoopback.textContent = t('▶ จำลองสัญญาณฮาร์ดแวร์ (10 Hz)', '▶ Simulate Hardware (10 Hz)');
      btnConnect.textContent = t('เชื่อมต่อพอร์ต USB (WebSerial)', 'Connect USB (WebSerial)');
    }

    btnAbs.textContent = absEnabled ? 'ABS: ON (-94% I_BG)' : 'ABS: OFF (0 nA)';
    btnAbs.className = absEnabled
      ? 'w-full px-3 py-2 rounded-xl bg-[#f1f5f9] border border-slate-400 text-xs font-mono-tech font-semibold text-[#0f766e] transition'
      : 'w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono-tech text-[#334155] hover:border-slate-400 transition';

    if (btnLpf) {
      btnLpf.textContent = lpfEnabled ? '1.5 kHz LPF: ON' : '1.5 kHz LPF: OFF (5 kHz)';
      btnLpf.className = lpfEnabled
        ? 'px-2.5 py-1 rounded-lg bg-[#f1f5f9] border border-slate-400 text-[11px] font-mono-tech font-medium text-[#0f766e] transition'
        : 'px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-mono-tech text-[#334155] hover:border-slate-400 transition';
    }
    if (btnHum) {
      btnHum.textContent = humEnabled ? '50/60 Hz Hum: ON' : '50/60 Hz Hum: OFF';
      btnHum.className = humEnabled
        ? 'px-2.5 py-1 rounded-lg bg-[#f1f5f9] border border-slate-400 text-[11px] font-mono-tech font-semibold text-[#0f172a] transition'
        : 'px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-mono-tech text-[#334155] hover:border-slate-400 transition';
    }
    if (btnDrift) {
      btnDrift.textContent = driftEnabled ? '+40 mV Ag/AgCl Drift: ON' : '+40 mV Ag/AgCl Drift: OFF';
      btnDrift.className = driftEnabled
        ? 'px-2.5 py-1 rounded-lg bg-[#f1f5f9] border border-slate-400 text-[11px] font-mono-tech font-semibold text-[#0f172a] transition'
        : 'px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-mono-tech text-[#334155] hover:border-slate-400 transition';
    }
  }

  async function sendUsbCommand(cmd) {
    if (!isUsbConnected || !serialWriter) return;
    try {
      const enc = new TextEncoder();
      await serialWriter.write(enc.encode(cmd.trim() + '\n'));
      appendLog(`TX → ${cmd}`);
    } catch (err) {
      appendLog(`TX Error: ${err.message}`);
    }
  }

  function stopLoopback() {
    if (loopbackTimer) {
      clearInterval(loopbackTimer);
      loopbackTimer = null;
    }
    isLoopback = false;
    updateStatusUI();
  }

  function startLoopback() {
    hasBgRef = false;
    isLoopback = true;
    lastFrameTs = performance.now();
    generateVirtualFrame();
    loopbackTimer = setInterval(generateVirtualFrame, 100);
    appendLog(`Started 10.0 Hz Virtual Hardware Loopback (${cellPreset}, GAIN ${gainIdx}).`);
    updateStatusUI();
  }

  // Real Chrome / Edge WebSerial Connection Handler
  btnConnect.addEventListener('click', async () => {
    if (isUsbConnected) {
      try {
        await sendUsbCommand('STOP');
        if (serialReader) { await serialReader.cancel(); serialReader.releaseLock(); serialReader = null; }
        if (serialWriter) { serialWriter.releaseLock(); serialWriter = null; }
        if (serialPort) { await serialPort.close(); serialPort = null; }
      } catch (_) {}
      isUsbConnected = false;
      appendLog('Disconnected USB serial port.');
      updateStatusUI();
      return;
    }

    if (!('serial' in navigator)) {
      appendLog('WebSerial API requires Chrome or Edge on desktop (HTTPS or localhost). Switching to Virtual Loopback!');
      if (!isLoopback) startLoopback();
      return;
    }

    try {
      stopLoopback();
      serialPort = await navigator.serial.requestPort();
      await serialPort.open({ baudRate: 921600 });
      serialWriter = serialPort.writable.getWriter();
      isUsbConnected = true;
      hasBgRef = false;
      updateStatusUI();
      appendLog('Connected to USB Potentiostat @ 921600 baud.');

      await sendUsbCommand(`GAIN ${gainIdx}`);
      await sendUsbCommand(`RATE ${scanRate}`);
      await sendUsbCommand('START');

      // Async line reader loop
      const decoder = new TextDecoder();
      let rxBuf = '';
      serialReader = serialPort.readable.getReader();
      (async () => {
        try {
          while (isUsbConnected && serialReader) {
            const { value, done } = await serialReader.read();
            if (done) break;
            rxBuf += decoder.decode(value, { stream: true });
            let nlIdx;
            while ((nlIdx = rxBuf.indexOf('\n')) >= 0) {
              const line = rxBuf.slice(0, nlIdx).trim();
              rxBuf = rxBuf.slice(nlIdx + 1);
              if (!line) continue;
              if (line.startsWith('{')) {
                try {
                  const obj = JSON.parse(line);
                  if (Array.isArray(obj.i)) ingestSweepFrame(obj);
                  else appendLog(`RX ← ${line}`);
                } catch (_) {}
              } else {
                appendLog(`RX ← ${line}`);
              }
            }
          }
        } catch (readErr) {
          appendLog(`Serial stream ended: ${readErr.message}`);
        }
      })();
    } catch (err) {
      appendLog(`USB Connection cancelled/failed: ${err.message}`);
      isUsbConnected = false;
      updateStatusUI();
    }
  });

  btnLoopback.addEventListener('click', () => {
    if (isUsbConnected) return;
    if (isLoopback) stopLoopback();
    else startLoopback();
  });

  btnCapBg.addEventListener('click', () => {
    bgAccumSum.fill(0);
    bgAccumCount = 0;
    bgTargetAvg = 10;
    appendLog('Averaging next 10 sweeps for zero-drift background subtraction...');
  });

  selGain.addEventListener('change', () => {
    gainIdx = Number(selGain.value);
    hasBgRef = false;
    sendUsbCommand(`GAIN ${gainIdx}`);
    appendLog(`Switched TMUX1104 to GAIN ${gainIdx} (R_F = ${(TIA_RF[gainIdx] / 1e6).toFixed(2)} MΩ). Recapturing I_BG.`);
  });

  selRate.addEventListener('change', () => {
    scanRate = Number(selRate.value);
    pcrModel = buildPcrModel(scanRate);
    hasBgRef = false;
    sendUsbCommand(`RATE ${scanRate}`);
    appendLog(`Set exact ratiometric scan rate to ${scanRate} V/s.`);
  });

  btnAbs.addEventListener('click', () => {
    absEnabled = !absEnabled;
    hasBgRef = false;
    updateStatusUI();
    sendUsbCommand(absEnabled ? 'ABS ON' : 'ABS OFF');
    appendLog(`DAC8563 Ch-B Analog Background Subtraction: ${absEnabled ? 'ENABLED' : 'DISABLED'}.`);
  });

  if (btnLpf) {
    btnLpf.addEventListener('click', () => {
      lpfEnabled = !lpfEnabled;
      updateStatusUI();
      appendLog(`1.5 kHz Digital LPF: ${lpfEnabled ? 'ENABLED (13.7/11.0 pA_rms)' : 'BYPASSED (5 kHz analog BW)'}.`);
    });
  }
  if (btnHum) {
    btnHum.addEventListener('click', () => {
      humEnabled = !humEnabled;
      updateStatusUI();
      appendLog(`50/60 Hz Mains Hum Injector: ${humEnabled ? 'ON (0.9 nA sine)' : 'OFF'}.`);
    });
  }
  if (btnDrift) {
    btnDrift.addEventListener('click', () => {
      driftEnabled = !driftEnabled;
      updateStatusUI();
      appendLog(`Ag/AgCl +40 mV Drift Stress Test: ${driftEnabled ? 'ACTIVE (check Keithley Q-stat)' : 'OFF'}.`);
    });
  }

  selCell.addEventListener('change', () => {
    cellPreset = selCell.value;
    simDaBolusNm = 0;
    simHtBolusNm = 0;
    simAaBolusUm = 0;
    simPhShift = 0;
    if (cellPreset === 'spce_fe' && gainIdx !== 0) {
      gainIdx = 0;
      selGain.value = '0';
      appendLog('Auto-selected GAIN 0 (100 kΩ) for macro SPCE microampere currents.');
    } else if (cellPreset !== 'spce_fe' && gainIdx === 0) {
      gainIdx = 2;
      selGain.value = '2';
      appendLog('Auto-selected GAIN 2 (4.02 MΩ) for 7 µm CFME nanoampere currents.');
    }
    hasBgRef = false;
    colorHistory = [];
    renderColorPlot(5);
  });

  document.querySelectorAll('.ws-bolus-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!isUsbConnected && !isLoopback) startLoopback();
      const daAdd = Number(btn.getAttribute('data-bolus-da') || 0);
      const aaAdd = Number(btn.getAttribute('data-bolus-aa') || 0);
      const htAdd = Number(btn.getAttribute('data-bolus-ht') || 0);
      const isMix = btn.getAttribute('data-bolus-mix') === '1';
      if (isMix) {
        simDaBolusNm = 250;
        simHtBolusNm = 120;
        simAaBolusUm = 200;
        simPhShift = 0.08;
        appendLog('Injected 4-Analyte Canonical Mix: 250 nM DA + 120 nM 5-HT + 200 µM AA + 0.08 ΔpH.');
      }
      if (daAdd > 0) {
        simDaBolusNm += daAdd;
        sendUsbCommand(`BOLUS ${daAdd}`);
        appendLog(`Injected +${daAdd} nM Dopamine bolus.`);
      }
      if (htAdd > 0) {
        simHtBolusNm += htAdd;
        appendLog(`Injected +${htAdd} nM Serotonin (5-HT) bolus.`);
      }
      if (aaAdd > 0) {
        simAaBolusUm += aaAdd;
        appendLog(`Injected +${aaAdd} µM Ascorbic Acid (Vitamin C) interferent.`);
      }
    });
  });

  if (btnSend && cmdInput) {
    const fireCmd = () => {
      const v = cmdInput.value.trim();
      if (!v) return;
      if (isUsbConnected) sendUsbCommand(v);
      else appendLog(`(Not connected to USB) Command queued locally: ${v}`);
      cmdInput.value = '';
    };
    btnSend.addEventListener('click', fireCmd);
    cmdInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') fireCmd(); });
  }

  btnCsv.addEventListener('click', () => {
    const rows = ['index,potential_V,i_total_nA,i_bg_nA,delta_i_sub_nA'];
    for (let k = 0; k < N_PTS; k++) {
      rows.push(`${k},${potAxis[k].toFixed(4)},${lastRaw[k].toFixed(3)},${bgRef[k].toFixed(3)},${lastSub[k].toFixed(3)}`);
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neurostat-fscv-sweep-${scanRate}Vs-gain${gainIdx}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Render an initial clean preview sweep + demo bolus snapshot so charts look alive immediately on page load!
  generateVirtualFrame();
  simDaBolusNm = 500;
  for (let pre = 0; pre < 18; pre++) generateVirtualFrame();
  simDaBolusNm = 0;

  i18nRefreshHooks.push(updateStatusUI);
  themeRefreshHooks.push((themeCols) => {
    wsRawChart.data.datasets[0].borderColor = themeCols.inkTrace;
    wsRawChart.data.datasets[0].backgroundColor = themeCols.inkFill;
    wsRawChart.data.datasets[1].borderColor = themeCols.mutedTrace;
    wsSubChart.data.datasets[0].borderColor = themeCols.tealTrace;
    wsSubChart.data.datasets[0].backgroundColor = themeCols.tealFill;
    applyChartTheme(wsRawChart, themeCols);
    applyChartTheme(wsSubChart, themeCols);
  });
}

// =========================================================================
// Initialize Everything on DOMContentLoaded
// =========================================================================
window.addEventListener('DOMContentLoaded', () => {
  setTheme(currentTheme);
  renderAllKatex();
  initBottlenecksModule();
  initFscvSimulatorModule();
  if (typeof window.initPdeProfileWidget === 'function') {
    window.initPdeProfileWidget('pde-radial-profile-widget');
    if (typeof window.solveRadialFscvPde === 'function' && typeof window.updatePdeProfileWidget === 'function') {
      window.updatePdeProfileWidget(window.solveRadialFscvPde({
        scanRate: 400, cdl: 1.0, conc: 250, k0: 0.035, ruKohm: 50, eHold: -0.40, fRep: 10, waveform: 'da_std'
      }));
    }
  }
  if (typeof window.initPcrDeconvLab === 'function') {
    window.initPcrDeconvLab('pcr-deconv-lab');
  }
  initModalitiesTable();
  initMaterialsModule();
  initSensingParadigmsModule();
  if (typeof window.initMod3PhysicsUpgrades === 'function') {
    window.initMod3PhysicsUpgrades('mod3-pareto-lab', 'mod3-degradation-lab', 'mod3-transduction-sandbox');
  }
  initCmosModule();
  if (typeof window.initCmosPsdLab === 'function') {
    window.initCmosPsdLab('cmos-psd-lab-container');
  }
  initImplantSystemsModule();
  initClinicalAndDbsModule();
  if (typeof window.initClosedLoopDbsLab === 'function') {
    window.initClosedLoopDbsLab('dbs-ode-race-container', 'dbs-safety-envelope-container');
  }
  initIrlApplicationsModule();
  if (typeof window.initEvidenceMatrix === 'function') {
    window.initEvidenceMatrix('evidence-matrix-root');
  }
  initWebSerialModule();
  if (typeof window.initRealDataUploader === 'function') {
    window.initRealDataUploader('real-data-uploader-lab');
  }
  initNavigationAndScrollUX();
  initExtrasUX();
  if (typeof window.initPublicationTools === 'function') {
    window.initPublicationTools();
  }
  setLanguage(currentLang);
});
