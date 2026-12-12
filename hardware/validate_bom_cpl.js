// =========================================================================
// NeuroStat-USB v1.0 — Automated BOM / CPL / Canonical Gain / KiCad Validator
// Run: node hardware/validate_bom_cpl.js
// =========================================================================

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BOM_PATH = path.join(ROOT, 'hardware', 'BOM_JLCPCB_LCSC.csv');
const CPL_PATH = path.join(ROOT, 'hardware', 'CPL_JLCPCB.csv');
const README_PATH = path.join(ROOT, 'hardware', 'README_HARDWARE.md');
const SPICE_PATH = path.join(ROOT, 'prototype', 'fscv_potentiostat.cir');
const SIM_PATH = path.join(ROOT, 'prototype', 'firmware_sim.js');
const SCH_PATH = path.join(ROOT, 'hardware', 'kicad', 'NeuroStat_USB_v1.kicad_sch');

const CANONICAL_GAINS = [
  { idx: 0, rfDes: 'R_F0', cfDes: 'C_F0', rfOhm: 100e3,  cfPf: 100.0, readmeRf: '100 k',  readmeCf: '100 pF', cirRf: '100k',    cirCf: '100p' },
  { idx: 1, rfDes: 'R_F1', cfDes: 'C_F1', rfOhm: 1.00e6, cfPf: 10.0,  readmeRf: '1.00 M', readmeCf: '10 pF',  cirRf: '1.00Meg', cirCf: '10p'  },
  { idx: 2, rfDes: 'R_F2', cfDes: 'C_F2', rfOhm: 4.02e6, cfPf: 3.3,   readmeRf: '4.02 M', readmeCf: '3.3 pF', cirRf: '4.02Meg', cirCf: '3.3p' },
  { idx: 3, rfDes: 'R_F3', cfDes: 'C_F3', rfOhm: 10.0e6, cfPf: 2.2,   readmeRf: '10.0 M', readmeCf: '2.2 pF', cirRf: '10.0Meg', cirCf: '2.2p' }
];

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function readCsv(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').trim().split(/\r?\n/);
  const headers = parseCsvLine(raw[0]);
  return raw.slice(1).filter(Boolean).map(line => {
    const cols = parseCsvLine(line);
    const obj = {};
    headers.forEach((h, i) => { obj[h] = cols[i] || ''; });
    return obj;
  });
}

function parseValueToOhms(str) {
  const m = str.match(/([\d.]+)\s*(kOhm|MOhm|Ohm|kΩ|MΩ|Ω)/i);
  if (!m) return NaN;
  const val = parseFloat(m[1]);
  const unit = m[2].toLowerCase();
  if (unit.startsWith('m')) return val * 1e6;
  if (unit.startsWith('k')) return val * 1e3;
  return val;
}

function parseValueToPf(str) {
  const m = str.match(/([\d.]+)\s*(pF|nF|uF)/i);
  if (!m) return NaN;
  const val = parseFloat(m[1]);
  const unit = m[2].toLowerCase();
  if (unit === 'uf') return val * 1e6;
  if (unit === 'nf') return val * 1e3;
  return val;
}

const results = [];
function check(label, ok, detail = '') {
  results.push({ label, ok, detail });
}

// =========================================================================
// (A) BOM SMT Designator, LCSC C-Number, Footprint & CPL 100% Coverage
// =========================================================================
const bomRows = readCsv(BOM_PATH);
const cplRows = readCsv(CPL_PATH);
const cplMap = new Map(cplRows.map(r => [r.Designator, r]));

const EXCLUDED_NON_SMT = new Set(['PASSIVES', 'PCB_4L', 'PCBA_FEE', 'TOTAL']);
const smtBomRows = bomRows.filter(r => {
  const tier = (r['SMT Tier'] || '').trim();
  return r.Designator && !EXCLUDED_NON_SMT.has(r.Designator) && tier !== 'Manual' && tier !== 'Fab' && tier !== 'Assembly';
});

check('BOM SMT row count >= 25', smtBomRows.length >= 25, `found ${smtBomRows.length} SMT designators`);

const missingInCpl = [];
const invalidLcsc = [];
const missingFootprint = [];
const invalidCplCoords = [];

for (const row of smtBomRows) {
  const des = row.Designator;
  const lcsc = row['LCSC Part #'] || '';
  const pkg = row.Package || '';
  if (!/^C\d{4,}$/.test(lcsc)) invalidLcsc.push(`${des}(${lcsc})`);
  if (!pkg || pkg === 'N/A') missingFootprint.push(des);
  const cpl = cplMap.get(des);
  if (!cpl) {
    missingInCpl.push(des);
  } else {
    const xOk = /^[\d.]+mm$/.test(cpl['Mid X']);
    const yOk = /^[\d.]+mm$/.test(cpl['Mid Y']);
    const layerOk = cpl.Layer === 'Top' || cpl.Layer === 'Bottom';
    const rotOk = !Number.isNaN(Number(cpl.Rotation));
    if (!xOk || !yOk || !layerOk || !rotOk) invalidCplCoords.push(des);
  }
}

check('Every BOM SMT designator exists in CPL_JLCPCB.csv', missingInCpl.length === 0,
  missingInCpl.length ? `missing: ${missingInCpl.join(', ')}` : `${smtBomRows.length}/${smtBomRows.length} matched`);
check('Every BOM SMT part has valid LCSC C-number', invalidLcsc.length === 0,
  invalidLcsc.length ? `invalid: ${invalidLcsc.join(', ')}` : `${smtBomRows.length}/${smtBomRows.length} valid`);
check('Every BOM SMT part has non-empty footprint/package', missingFootprint.length === 0,
  missingFootprint.length ? `missing: ${missingFootprint.join(', ')}` : `${smtBomRows.length}/${smtBomRows.length} valid`);
check('Every CPL entry has valid Mid X/Y (mm), Layer, Rotation', invalidCplCoords.length === 0,
  invalidCplCoords.length ? `bad coords: ${invalidCplCoords.join(', ')}` : `${cplRows.length}/${cplRows.length} valid`);

// =========================================================================
// (B) Canonical R_F || C_F Consistency Across BOM, README, SPICE, Firmware Sim
// =========================================================================
const bomMap = new Map(bomRows.map(r => [r.Designator, r]));
const readmeText = fs.readFileSync(README_PATH, 'utf8');
const spiceText = fs.readFileSync(SPICE_PATH, 'utf8');
const simText = fs.readFileSync(SIM_PATH, 'utf8');

for (const g of CANONICAL_GAINS) {
  const bomRf = bomMap.get(g.rfDes);
  const bomCf = bomMap.get(g.cfDes);
  const bomRfVal = bomRf ? parseValueToOhms(bomRf['Value / Part Name']) : NaN;
  const bomCfVal = bomCf ? parseValueToPf(bomCf['Value / Part Name']) : NaN;

  const bomRfOk = Math.abs(bomRfVal - g.rfOhm) / g.rfOhm < 0.005;
  const bomCfOk = Math.abs(bomCfVal - g.cfPf) / g.cfPf < 0.005;
  check(`BOM GAIN ${g.idx} (${g.rfDes} || ${g.cfDes}) matches canonical`, bomRfOk && bomCfOk,
    `BOM=${bomRf ? bomRf['Value / Part Name'] : 'MISSING'} || ${bomCf ? bomCf['Value / Part Name'] : 'MISSING'}`);

  const readmeLineRe = new RegExp(`GAIN\\s+${g.idx}[^\\n]*${g.readmeRf.replace('.', '\\.')}[^\\n]*${g.readmeCf.replace('.', '\\.')}`);
  check(`README_HARDWARE.md GAIN ${g.idx} matches canonical`, readmeLineRe.test(readmeText),
    `expected ${g.readmeRf} || ${g.readmeCf}`);

  const cirLineRe = new RegExp(`GAIN\\s+${g.idx}[^\\n]*r_f=${g.cirRf.replace('.', '\\.')}[^\\n]*c_f=${g.cirCf.replace('.', '\\.')}`);
  check(`fscv_potentiostat.cir GAIN ${g.idx} matches canonical`, cirLineRe.test(spiceText),
    `expected r_f=${g.cirRf}, c_f=${g.cirCf}`);

  const simLineRe = new RegExp(`GAIN\\s+${g.idx}[^\\n]*rf:\\s*${g.rfOhm === 100e3 ? '100e3' : (g.rfOhm / 1e6).toFixed(2).replace(/\.00$/, '(?:\\.00|\\.0)') + 'e6'}[^\\n]*cf:\\s*${String(g.cfPf).replace('.', '\\.')}e-12`);
  check(`firmware_sim.js GAIN ${g.idx} matches canonical`, simLineRe.test(simText),
    `expected rf=${g.rfOhm}, cf=${g.cfPf}pF`);
}

// =========================================================================
// (C) KiCad 8 Schematic S-Expression Balance & Core IC / Guard-Ring Presence
// =========================================================================
const schText = fs.readFileSync(SCH_PATH, 'utf8');
let depth = 0;
let inString = false;
let escaped = false;
let minDepth = 0;
for (let i = 0; i < schText.length; i++) {
  const ch = schText[i];
  if (inString) {
    if (escaped) {
      escaped = false;
    } else if (ch === '\\') {
      escaped = true;
    } else if (ch === '"') {
      inString = false;
    }
  } else {
    if (ch === '"') inString = true;
    else if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth < minDepth) minDepth = depth;
    }
  }
}

check('KiCad schematic starts with (kicad_sch and has balanced parentheses',
  schText.trim().startsWith('(kicad_sch') && depth === 0 && minDepth === 0 && !inString,
  `finalDepth=${depth}, minDepth=${minDepth}`);

const requiredSchTokens = [
  'ESP32-S3', 'REF5040', 'DAC8563', 'OPA2320', 'LMP7721', 'TMUX1104', 'ADS8860',
  '"U1"', '"U2"', '"U3"', '"U4"', '"U5"', '"U6"', '"U7"', '"U8"',
  '"R_F0"', '"R_F1"', '"R_F2"', '"R_F3"', '"C_F0"', '"C_F1"', '"C_F2"', '"C_F3"',
  'V_VGND_GUARD', 'WE_SUM_NODE'
];
const missingSchTokens = requiredSchTokens.filter(tok => !schText.includes(tok));
check('KiCad schematic contains all core ICs, R_F0..3/C_F0..3 & guard-ring nets',
  missingSchTokens.length === 0,
  missingSchTokens.length ? `missing: ${missingSchTokens.join(', ')}` : `${requiredSchTokens.length}/${requiredSchTokens.length} present`);

// =========================================================================
// Report & Exit Code
// =========================================================================
const passed = results.filter(r => r.ok).length;
const failed = results.filter(r => !r.ok);

console.log('=========================================================================');
console.log(' NEUROSTAT-USB v1.0 — BOM / CPL / CANONICAL GAIN / KICAD VALIDATOR');
console.log('=========================================================================');
for (const r of results) {
  console.log(`  [${r.ok ? 'PASS' : 'FAIL'}] ${r.label}${r.detail ? ` (${r.detail})` : ''}`);
}
console.log(`\nSUMMARY: ${passed}/${results.length} CHECKS PASSED`);

if (failed.length > 0) {
  process.exit(1);
}
process.exit(0);
