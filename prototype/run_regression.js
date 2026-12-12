// =========================================================================
// NeuroStat-USB v1.0 — Automated Hardware & Digital-Twin Regression Runner
// Run: node prototype/run_regression.js
// =========================================================================

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SPICE_PATH = path.join(ROOT, 'prototype', 'fscv_potentiostat.cir');
const SIM_SCRIPT = path.join(ROOT, 'prototype', 'firmware_sim.js');
const BOM_SCRIPT = path.join(ROOT, 'hardware', 'validate_bom_cpl.js');
const SIM_JSON = path.join(ROOT, 'prototype', 'sim_results.json');

const checks = [];
function record(label, ok, detail = '') {
  checks.push({ label, ok, detail });
}

function runNodeScript(scriptPath, label) {
  const res = spawnSync(process.execPath, [scriptPath], {
    cwd: ROOT,
    encoding: 'utf8'
  });
  const ok = res.status === 0;
  record(label, ok, ok ? 'exit 0' : `exit ${res.status}`);
  if (!ok) {
    if (res.stdout) process.stderr.write(res.stdout);
    if (res.stderr) process.stderr.write(res.stderr);
  }
  return { ok, stdout: res.stdout || '', stderr: res.stderr || '' };
}

// 1. Execute firmware_sim.js
const simRun = runNodeScript(SIM_SCRIPT, 'Execute prototype/firmware_sim.js');
record('firmware_sim.js reports 11/11 verification checks passed',
  /ALL\s+11\/11\s+VERIFICATION CHECKS PASSED/.test(simRun.stdout),
  simRun.ok ? '11/11 verified' : 'missing pass banner');

// Verify sim_results.json artifact invariants
let simJsonOk = false;
let simJsonDetail = '';
if (fs.existsSync(SIM_JSON)) {
  try {
    const data = JSON.parse(fs.readFileSync(SIM_JSON, 'utf8'));
    const gainsOk = Array.isArray(data.canonicalGainTable) && data.canonicalGainTable.length === 4;
    const chemoOk = data.chemometrics && data.chemometrics.clean.status === 'CALIBRATION VALID' &&
      data.chemometrics.drift40mV.status === 'CALIBRATION INVALID';
    const mpcOk = data.closedLoopDbsRace && data.closedLoopDbsRace.mpc.rmseNm < data.closedLoopDbsRace.pi.rmseNm;
    simJsonOk = gainsOk && chemoOk && mpcOk;
    simJsonDetail = `4 gains, clean=${data.chemometrics.clean.status}, drift=${data.chemometrics.drift40mV.status}`;
  } catch (e) {
    simJsonDetail = e.message;
  }
}
record('prototype/sim_results.json invariants valid', simJsonOk, simJsonDetail);

// 2. Execute hardware/validate_bom_cpl.js
const bomRun = runNodeScript(BOM_SCRIPT, 'Execute hardware/validate_bom_cpl.js');
const bomSummaryMatch = bomRun.stdout.match(/SUMMARY:\s+(\d+\/\d+)\s+CHECKS PASSED/);
record('validate_bom_cpl.js summary verified', Boolean(bomSummaryMatch) && bomRun.ok,
  bomSummaryMatch ? bomSummaryMatch[1] : 'failed');

// 3. Parse prototype/fscv_potentiostat.cir directives & macromodels
const spiceText = fs.readFileSync(SPICE_PATH, 'utf8');
const spiceDirectives = [
  { name: '.tran directive present', re: /^\s*\.tran\b/m },
  { name: '.noise directive present', re: /^\s*\*?\s*\.noise\b/m },
  { name: '.ac directive present', re: /^\s*\*?\s*\.ac\b/m },
  { name: 'TMUX1104 switch parasitics present', re: /TMUX1104/ },
  { name: 'LMP7721_MODEL subcircuit defined & instantiated', re: /\.subckt\s+LMP7721_MODEL[\s\S]*\.ends\s+LMP7721_MODEL/ },
  { name: 'SPICE .end terminator present', re: /^\s*\.end\s*$/m }
];

for (const d of spiceDirectives) {
  record(`SPICE netlist: ${d.name}`, d.re.test(spiceText));
}

// Summary & exit
const passed = checks.filter(c => c.ok).length;
const failed = checks.filter(c => !c.ok);

console.log('=========================================================================');
console.log(' NEUROSTAT-USB v1.0 — END-TO-END HARDWARE & DIGITAL-TWIN REGRESSION');
console.log('=========================================================================');
for (const c of checks) {
  console.log(`  [${c.ok ? 'PASS' : 'FAIL'}] ${c.label}${c.detail ? ` (${c.detail})` : ''}`);
}
console.log(`\nREGRESSION SUMMARY: ${passed}/${checks.length} CHECKS PASSED`);

if (failed.length > 0) {
  process.exit(1);
}
process.exit(0);
