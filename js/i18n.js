// =========================================================================
// Bilingual i18n Engine (Thai / English) & Theme Switcher (Light / Dark)
// =========================================================================

const urlLang = new URLSearchParams(window.location.search).get('lang');
let currentLang = (urlLang === 'en' || urlLang === 'th')
  ? urlLang
  : (localStorage.getItem('neuro_lang') || 'th');

let currentTheme = localStorage.getItem('neuro_theme') || 'light';

const TH_CACHE = {};
const i18nRefreshHooks = [];
const themeRefreshHooks = [];

const I18N_EN = {
  'doc.title': 'Electrochemical Biosensors & CMOS Potentiostats for Neurotransmitter Monitoring',
  'header.badge': 'Biomedical & Electrical Engineering Synthesis',
  'header.bench': 'Virtual Bench',
  'header.glossary': 'Glossary',
  'header.title': 'Implantable Neurochemical Biosensors & Microelectrode Arrays (MEAs)',
  'header.subtitle': 'Co-design of micro/nano-scale electrodes, picoampere-noise (<span class="font-mono-tech text-[#0f766e] font-medium">10⁻¹² A</span>) CMOS Analog Front-End circuits, and real-time electrochemical signal decoding',
  'nav.m0': '0. Start Here (Intro)',
  'nav.m1': '1. Overview & Bottlenecks',
  'nav.m2': '2. FSCV Physics',
  'nav.m3': '3. Electrode Materials',
  'nav.m4': '4. CMOS AFE',
  'nav.m5': '5. Clinical & DBS',
  'nav.m6': '6. Real-World (IRL)',
  'nav.m7': '7. Research Report',
  'nav.m8': '8. USB FSCV Hardware',

  'm0.badge': 'Start Here · Plain-Language Guide',
  'm0.title': 'What Is This Research? Think of It as a “Smart Thermostat for Brain Chemicals”',
  'm0.intro': 'Your brain communicates using tiny chemical messengers (like Dopamine for movement and motivation, or Serotonin for mood). This research pairs a probe 10× thinner than a human hair with a tiny microchip to listen to those chemicals live, second by second.',
  'm0.jumpBtn': 'Explore Deep Technical Details ↓',
  'm0.img1cap': 'Scale comparison: the carbon sensor (7 µm) is ~10× thinner than a human hair and connects to a tiny silicon chip.',
  'm0.q1.t': '1. What is this system?',
  'm0.q1.p': 'It is a “real-time brain chemistry meter.” Normally, doctors have to extract fluid from the brain and wait 10–20 minutes for a lab test. This system uses a hair-thin probe to measure dopamine and serotonin changes every 0.1 seconds.',
  'm0.q2.t': '2. Is this a biochip or just random research?',
  'm0.q2.p': 'Yes—it is a real implantable biochip system made of two parts: (1) a soft, hair-thin carbon sensor that avoids damaging brain tissue, and (2) an ultra-low-power silicon microchip (CMOS) that reads the tiny signals. Versions of it are already tested in animals and awake human brain surgeries.',
  'm0.q3.t': '3. What can this thing do?',
  'm0.q3.p': 'It powers smarter Parkinson’s brain stimulators (delivering pulses only when dopamine drops, like an AC thermostat), speeds up antidepressant and addiction drug testing from days to minutes, and helps build next-gen brain-computer interfaces that sense mood as well as movement.',
  'm0.q4.t': '4. How does it work step by step?',
  'm0.q4.sub': 'Follow the visual story left to right: Brain chemicals → Tiny sensor → Microchip & AI → Smart feedback pulse.',
  'm0.s1.t': 'Brain Releases Chemicals',
  'm0.s1.p': 'Whenever you move, think, or feel rewarded, brain cells release tiny amounts of chemical messengers like dopamine.',
  'm0.s2.t': 'Hair-Thin Probe Catches It',
  'm0.s2.p': 'The sensor applies a gentle voltage sweep that turns those chemical messengers into a tiny electrical current.',
  'm0.s3.t': 'Microchip + AI Decodes It',
  'm0.s3.p': 'The tiny CMOS chip filters out background noise, and an AI model instantly calculates the exact chemical level.',
  'm0.s4.t': 'Smart Pulse Restores Balance',
  'm0.s4.p': 'If dopamine drops too low, the device sends a gentle electrical pulse to bring brain chemistry back into balance.',

  'm1.badge': 'Module 1 · System Overview & Translational Bottlenecks',
  'm1.title': 'Co-Design Across Materials Science, Analog Integrated Circuits, and Computational Neuroscience',
  'm1.intro': '<p>Real-time in vivo monitoring of brain neurotransmitter dynamics requires tightly co-designing three subsystems:</p><ol class="list-decimal pl-5 space-y-1.5"><li><strong class="text-[#0f172a]">Implantable micro/nano-scale electrodes</strong> (carbon-fiber microelectrodes CFMEs at <span class="formula-pill">7 µm</span>, CNTs, graphene, boron-doped diamond BDD, PEDOT conducting polymers, and AuNPs)</li><li><strong class="text-[#0f172a]">Low-noise CMOS Potentiostats</strong> capable of fast potential sweeps while resolving picoampere redox currents (<span class="formula-pill-indigo">10⁻¹² A</span>) atop massive <span class="formula-pill">300–400 nA</span> charging backgrounds</li><li><strong class="text-[#0f172a]">Chemometric &amp; AI decoders</strong> to resolve dopamine and serotonin in Parkinson’s disease, addiction, and depression.</li></ol>',
  'm1.kpi1.label': 'Standard Electrode Footprint',
  'm1.kpi1.sub': 'Exposed tip ~100 µm',
  'm1.kpi1.desc': 'Standard carbon-fiber microelectrode diameter, minimizing tissue and vascular damage compared with ~200–300 µm microdialysis probes and 4 mm BOLD fMRI voxels.',
  'm1.kpi2.label': 'Signal vs. Background Current',
  'm1.kpi2.desc': 'Faradaic neurotransmitter current (<span class="font-mono-tech">I_redox</span>) is buried beneath a non-Faradaic background (<span class="font-mono-tech">I_BG</span>) 30–40× larger.',
  'm1.kpi3.label': 'CMOS AFE Input-Referred Noise',
  'm1.kpi3.desc': 'Input-referred noise of the CMOS AFE (Hall et al. 2022<a href="#ref-1" class="cite-link">[1]</a>) across a 5 kHz bandwidth at just <span class="font-mono-tech">3.74 µW</span> average power.',
  'm1.kpi4.label': 'Mechanical Stiffness Mismatch (Young’s Modulus)',
  'm1.kpi4.sub': 'Brain Tissue vs. Rigid Silicon/Metal',
  'm1.kpi4.desc': 'A <span class="font-mono-tech">10⁵–10⁶×</span> modulus mismatch between brain tissue and rigid silicon/metal shanks drives micromotion shear and glial scarring.',
  'm1.bn.title': 'Interactive 4-Pillar Translational Bottleneck Explorer',
  'm1.bn.sub': 'Select each pillar below to inspect the underlying engineering bottleneck and proven translational solutions.',
  'm1.diag.title': 'Closed-Loop System Architecture (Interactive Co-Design Signal Chain)',
  'm1.diag.sub': 'Click any block below to jump directly to its corresponding module.',
  'm1.diag.fb': 'Closed-Loop DBS Feedback (~100 Hz Charge-Balanced Pulses)',
  'm1.diag.n1t': 'Micro/Nano Electrode',
  'm1.diag.n2t': 'CMOS Potentiostat',
  'm1.diag.n3t': 'Chemometrics & AI',
  'm1.diag.n4t': 'Closed-Loop DBS',

  'm2.tag': 'Module 2 · Electrochemical Modalities & Signal Physics',
  'm2.title': 'Electrochemical Techniques, Phasic–Tonic Challenges & FSCV Physics Simulator',
  'm2.intro': 'In <span class="formula-pill">Fast-Scan Cyclic Voltammetry (FSCV)</span>, a triangular potential waveform (<span class="font-mono-tech text-[#0f172a]">-0.4 V → +1.3 V → -0.4 V vs. Ag/AgCl</span>) at <span class="font-mono-tech">10 Hz</span> oxidizes dopamine to dopamine-o-quinone (~<span class="font-mono-tech">+0.60 V</span>) and reduces it back (~<span class="font-mono-tech">-0.20 V</span>). Total Faradaic current combines Langmuir surface adsorption (<span class="formula-pill">i_ads ∝ v</span>)<a href="#ref-28" class="cite-link">[28]</a> with solution diffusion (<span class="formula-pill">i_diff ∝ √v</span>), atop a massive capacitive background <span class="px-2 py-0.5 rounded bg-[#f1f5f9] text-[#0f172a] font-mono-tech text-xs font-semibold">I_BG = C_dl · v</span>.',
  'm2.eq.title': 'Governing Physics: Mixed Langmuir Adsorption, Randles–Ševčík Diffusion & Butler–Volmer Kinetics',
  'm2.eq.note': 'At <span class="font-mono-tech">pH 7.4</span>, protonated dopamine pre-adsorbs onto oxide-functionalized <span class="font-mono-tech">T-650 CFME</span> sites (<span class="font-mono-tech">i<sub>ads</sub> ∝ v<sup>1</sup></span>)<a href="#ref-28" class="cite-link">[28]</a> alongside solution diffusion (<span class="font-mono-tech">i<sub>diff</sub> ∝ v<sup>1/2</sup></span>). Protein or serotonin biofouling depresses the heterogeneous rate constant <span class="font-mono-tech">k<sup>0</sup></span>, widening <span class="font-mono-tech">ΔE<sub>p</sub></span> and blocking active adsorption sites.',
  'm2.sim.title': 'FSCV Parameter Controls',
  'm2.sim.solver': 'Physics Solver Mode',
  'm2.solver.v2': 'Analytical V2',
  'm2.solver.pde': '1D Radial PDE',
  'm2.sim.wf': 'Potential Waveform Protocol',
  'm2.wf.std': 'Standard DA Triangle (-0.4 → +1.3 V)',
  'm2.wf.ext': 'Extended DA Triangle (-0.4 → +1.45 V)',
  'm2.wf.ht': 'Jackson 5-HT N-Shape (+0.2 → +1.0 → -0.1 V)',
  'm2.wf.steered': 'Steered FSCV (-0.6 → +1.3 V Pre-Adsorption)',
  'm2.pre.std': 'Standard CFME',
  'm2.pre.fast': 'Fast 5-HT (1000 V/s)',
  'm2.pre.pd': 'Parkinsonian Low-DA',
  'm2.pre.cnt': 'High-Area CNT',
  'm2.pre.foul': 'Biofouled CFME (Low k⁰)',
  'm2.sim.rate': 'Scan Rate <span class="font-mono-tech">(v)</span>',
  'm2.sim.rateStd': '400 V/s (Standard)',
  'm2.sim.cdl': 'Double-Layer Capacitance <span class="font-mono-tech">C<sub>dl</sub></span>',
  'm2.sim.conc': 'Dopamine Concentration <span class="font-mono-tech">[DA]</span>',
  'm2.sim.k0': 'Surface Kinetics / Fouling <span class="font-mono-tech">k<sup>0</sup></span>',
  'm2.sim.k0Foul': '0.002 (Fouled)',
  'm2.sim.k0Std': '0.035 (Clean CFME)',
  'm2.adv.title': 'Advanced Physics Parameters (R_u, E_hold, f_rep)',
  'm2.adv.ru': 'Uncompensated Tissue Resistance <span class="font-mono-tech">R<sub>u</sub></span>',
  'm2.adv.ehold': 'Holding Adsorption Potential <span class="font-mono-tech">E<sub>hold</sub></span>',
  'm2.adv.frep': 'Repetition Frequency <span class="font-mono-tech">f<sub>rep</sub></span>',
  'm2.sim.m1': 'Active Sweep Window',
  'm2.sim.m2': 'Duty Cycle (100 ms period)',
  'm2.sim.m3': 'Background <span class="font-mono-tech">I<sub>BG</sub></span>',
  'm2.sim.m4': 'Net Peak <span class="font-mono-tech">I<sub>redox</sub></span>',
  'm2.sim.m5': 'Peak Separation <span class="font-mono-tech">ΔE<sub>p</sub></span>',
  'm2.sim.m6': 'Scaling <span class="font-mono-tech">i<sub>p</sub> ∝ v<sup>α</sup></span>',
  'm2.sim.sbr': 'Signal-to-Background Ratio (<span class="font-mono-tech">I<sub>redox</sub> / I<sub>BG</sub></span>):',
  'm2.sim.ir': 'Ohmic Voltage Drop (<span class="font-mono-tech">iR<sub>u</sub></span> Drop):',
  'm2.c1.tag': 'Chart 1 · Total vs. Background Current',
  'm2.c1.title': 'Total Current <span class="font-mono-tech">I<sub>total</sub></span> vs. Background <span class="font-mono-tech">I<sub>BG</sub></span>',
  'm2.c1.desc': 'Illustrates how the large capacitive charging background dominates the redox current across the triangular sweep.',
  'm2.c2.tag': 'Chart 2 · Background-Subtracted CV',
  'm2.c2.title': 'Background-Subtracted Cyclic Voltammogram (CV)',
  'm2.c2.desc': 'Reveals the dopamine oxidation peak (~<span class="font-mono-tech">+0.60 V</span>) and quinone reduction peak (~<span class="font-mono-tech">-0.20 V</span>).',
  'm2.tbl.title': 'Comparison of 7 Electrochemical Modalities for Phasic & Tonic Sensing',
  'm2.tbl.sub': 'Filter by timescale on the right to isolate <span class="font-mono-tech">Phasic</span>, <span class="font-mono-tech">Tonic</span>, or dual-timescale modalities.',
  'm2.tbl.all': 'All (7)',
  'm2.tbl.h1': 'Modality',
  'm2.tbl.h2': 'Timescale',
  'm2.tbl.h3': 'Potential Waveform',
  'm2.tbl.h4': 'Temporal Resolution',
  'm2.tbl.h5': 'Selectivity Mechanism',
  'm2.tbl.h6': 'Key Engineering Limitation',

  'm3.tag': 'Module 3 · Nanomaterials & Electrode Mechanics',
  'm3.title': 'Advanced Electrode Materials & Mechanical Compatibility with Brain Tissue',
  'm3.intro': 'Surface modification with nanomaterials (<span class="formula-pill">PEDOT-CNT</span>, <span class="formula-pill">PEI-CNT</span>, <span class="formula-pill">B-NCD</span>, <span class="formula-pill">Graphene/AuNPs</span>) pushes limits of detection (<span class="font-mono-tech">LoD</span>) into the low nanomolar regime and resists protein/<span class="font-mono-tech">5-HT</span> fouling, while compliant polymer substrates mitigate shear stress in brain tissue.',
  'm3.chart.title': 'Electrode Material Performance Benchmark',
  'm3.chart.sub': 'Toggle between <span class="font-mono-tech">LoD (nM)</span> and <span class="font-mono-tech">Sensitivity (nA/µM)</span>',
  'm3.chart.btnLod': 'LoD (nM — Lower is Better)',
  'm3.ym.title': 'Mechanical Stiffness Comparison (Young’s Modulus — Log Scale)',
  'm3.ym.sub': 'The modulus gap between rigid silicon (<span class="font-mono-tech">&gt;100 GPa</span>) and brain tissue (<span class="font-mono-tech">&lt;30 kPa</span>) drives pulsation-induced shear and glial scarring.',
  'm3.ym.b1': '1. Brain Tissue',
  'm3.ym.b4': '4. Rigid Silicon / Metal Shanks',
  'm3.ab.title': 'Anti-Buckling Insertion Strategies for Compliant Probes',
  'm3.ab.li1': '<strong class="text-[#0f766e]">Transient Pullulan Shuttle:</strong> Coating flexible probes in water-soluble <span class="font-mono-tech">Pullulan</span> polysaccharide provides temporary stiffness for pial penetration and dissolves immediately post-implant.',
  'm3.ab.li2': '<strong class="text-[#0f172a]">16-Channel fGCFs Array:</strong> Flexible glassy carbon fibers can be inserted into deep brain targets without rigid guide needles.',
  'm3.ins.title': 'Selectivity & Chronic Stability Inspector (7 Material Classes)',
  'm3.ins.sub': 'Click any material group to inspect interferent selectivity ratios (<span class="font-mono-tech">DA/AA</span>, <span class="font-mono-tech">DA/DOPAC</span>) and in vivo longevity.',
  'm3.eq.title': 'Governing Physics: Ionic Debye Screening Length in Brain CSF & Multi-Enzyme Cascades',
  'm3.xpar.tag': 'Cross-Paradigm & Non-Electroactive Neurochemical Sensing',
  'm3.xpar.title': 'Cross-Paradigm Benchmark & Non-Electroactive Sensing (Glutamate, GABA, ACh)',
  'm3.xpar.sub': 'Benchmarking carbon voltammetry (<span class="font-mono-tech">FSCV / M-CSWV</span>) against genetically encoded optical sensors (<span class="font-mono-tech">GRAB<sub>DA</sub> / dLight1</span>)<a href="#ref-30" class="cite-link">[30]</a><a href="#ref-31" class="cite-link">[31]</a>, Debye-free stem-loop <span class="font-mono-tech">Aptamer-FETs</span><a href="#ref-29" class="cite-link">[29]</a>, and self-referencing enzymatic <span class="font-mono-tech">GluOx / GABAse Pt-MEAs</span><a href="#ref-32" class="cite-link">[32]</a>.',
  'm3.xpar.badge': '5 Sensing Paradigms',
  'm3.xtbl.h1': 'Sensing Paradigm',
  'm3.xtbl.h2': 'Target Analytes',
  'm3.xtbl.h3': 'Temporal / Spatial Res.',
  'm3.xtbl.h4': 'Limit of Detection (LoD)',
  'm3.xtbl.h5': 'Physical Mechanism & Core Bottleneck',
  'm3.xtbl.h6': 'Human Clinical Translation',

  'm4.tag': 'Module 4 · Low-Noise Analog Integrated Circuit Design',
  'm4.title': 'Low-Noise CMOS Potentiostats & AFE Design Trade-Offs',
  'm4.intro': 'Implantable CMOS Analog Front-End (<span class="formula-pill-indigo">AFE</span>) circuits must generate <span class="font-mono-tech">1.4–1.7 V<sub>pp</sub></span> sweep waveforms while resolving picoampere redox currents superimposed on <span class="font-mono-tech">300–400 nA</span> charging backgrounds within a microwatt power budget.',
  'm4.sc.title': 'Trade-Off Map: Input-Referred Noise (pA<sub>rms</sub>) vs. Silicon Area (mm²)',
  'm4.sc.sub': 'Log-scale comparison of 6 CMOS architectures (amperometric pixel arrays achieve femtoampere noise and tiny area, but saturate under a 400 nA FSCV background).',
  'm4.sc.note': '<span class="text-[#0f172a] font-bold">Architectural Takeaway:</span> <span class="font-mono-tech font-semibold">Hall et al. (2022)</span><a href="#ref-1" class="cite-link">[1]</a> achieves <span class="font-mono-tech font-semibold text-[#0f766e]">26.5 pA<sub>rms</sub></span> (Open) and <span class="font-mono-tech font-semibold text-[#0f766e]">39.2 pA<sub>rms</sub></span> (<span class="font-mono-tech">1 nF</span> load @ <span class="font-mono-tech">5 kHz</span>), while the <span class="font-mono-tech">128-Ch R-TIA</span><a href="#ref-2" class="cite-link">[2]</a> packs 128 channels into <span class="font-mono-tech">2.25 mm²</span>.',
  'm4.calc.title': 'AFE Noise Calculator (Hall et al.)',
  'm4.calc.desc': 'Based on the analytical <span class="font-mono-tech text-[#0f172a]">i²<sub>n,rms</sub></span> model of Hall et al. (2022)<a href="#ref-1" class="cite-link">[1]</a>, combining current-mirror shot noise (<span class="font-mono-tech">2q(I<sub>CMR</sub> + I<sub>CC</sub>)</span>) with opamp voltage noise (<span class="font-mono-tech">v²<sub>n,op</sub></span>) coupled through <span class="font-mono-tech">C<sub>dl</sub></span>.',
  'm4.eq.title': 'Governing Physics: Input-Referred Current Noise PSD & Thermal Limit',
  'm4.calc.cdl': 'Working-Electrode Capacitance (<span class="font-mono-tech">C<sub>dl</sub></span>)',
  'm4.calc.ibias': 'Bias Current (<span class="font-mono-tech">I<sub>CMR</sub> + I<sub>CC</sub></span>)',
  'm4.calc.vnop': 'Opamp Voltage Noise (<span class="font-mono-tech">v<sub>n,op</sub></span>)',
  'm4.calc.dr': 'Effective Dynamic Range (vs. 290 nA<sub>pp</sub> CMR):',
  'm4.topo.title': 'Potentiostat Architecture Analyzer (Topology Selector)',
  'm4.topo.sub': 'Compare the strengths and limitations of the 3 primary CMOS AFE topologies.',
  'm4.tbl.title': 'Benchmark Table: 6 CMOS Potentiostat & AFE Chips',
  'm4.tbl.csv': 'Export CSV',
  'm4.tbl.h1': 'Architecture / Study',
  'm4.tbl.h2': 'CMOS Process',
  'm4.tbl.h3': 'Circuit Topology',
  'm4.tbl.h4': 'Input-Referred Noise',
  'm4.tbl.h5': 'Dynamic Range / Current Span',
  'm4.tbl.h6': 'Power & Silicon Area',
  'm4.sys.tag': 'Implantable SoC System Co-Design Budgets',
  'm4.sys.title': 'Wireless Implant Systems Engineering: Power, Thermal Budget, Artifact Blanking & ALD Hermeticity',
  'm4.sys.sub': 'Select each system constraint to inspect ISO 14708-3 (< 40 mW/cm²) cortical heating limits, wireless power/telemetry links, DBS blanking switches, and ALD Al₂O₃/HfO₂ encapsulation.',

  'm5.tag': 'Module 5 · Clinical Applications & Closed-Loop Control',
  'm5.title': 'Chemometrics, Clinical Applications & Closed-Loop DBS Systems',
  'm5.intro': 'Combining multivariate statistics and deep neural networks with real-time voltammetry uncovers neuropsychiatric mechanisms and drives adaptive <span class="formula-pill">Closed-Loop DBS</span>.',
  'm5.tab1': '1. Chemometrics & AI',
  'm5.tab2': '2. Parkinson’s Disease',
  'm5.tab3': '3. Substance Addiction',
  'm5.tab4': '4. Depression & Human Surgery',
  'm5.dbs.title': '5-Stage Closed-Loop Deep Brain Stimulation Control Pipeline',
  'm5.dbs.sub': 'Click each pipeline stage and adjust <span class="font-mono-tech">Frequency (20–200 Hz)</span>, <span class="font-mono-tech">Pulse Width (0.1–2.0 ms)</span>, and <span class="font-mono-tech">Current I_stim</span> to simulate evoked dopamine response and Shannon tissue safety.',
  'm5.exp.title': 'DBS Stimulus Parameter & Shannon Tissue-Safety Explorer',
  'm5.eq.title': 'Governing Physics: Charge-Balanced Biphasic Stimulation & Shannon Tissue-Safety Boundary (k < 1.85)',
  'm5.pre.opt': 'Optimal Safe (100 Hz · 0.5 ms · 150 µA)',
  'm5.pre.low': 'Sub-Threshold (40 Hz · 0.3 ms · 80 µA)',
  'm5.pre.high': 'Over-Stim / High-k (180 Hz · 1.75 ms · 450 µA)',
  'm5.exp.areaLbl': 'Contact Area:',
  'm5.exp.sub': 'Adjust pulse frequency, pulse width, and current amplitude to evaluate evoked dopamine, blanking windows, and Shannon safety (k < 1.85).',
  'm5.exp.freq': 'Stimulation <span class="font-mono-tech">Frequency</span>',
  'm5.exp.freqMid': '100 Hz (Optimum)',
  'm5.exp.pw': 'Stimulation <span class="font-mono-tech">Pulse Width</span>',
  'm5.exp.curr': 'Stimulation Current <span class="font-mono-tech">I<sub>stim</sub></span>',
  'm5.exp.o1': 'Evoked Dopamine (<span class="font-mono-tech">Δ[DA]<sub>evoked</sub></span>)',
  'm5.exp.o1s': 'Physiological peak at ~100 Hz',
  'm5.exp.o2': 'Striatal Tonic Restoration',
  'm5.exp.o2s': 'Relative to healthy baseline',
  'm5.exp.o3': 'Charge/Phase & Charge Density',
  'm5.exp.o3s': 'Q = I_stim · t_pw, D = Q / A',
  'm5.exp.o5': 'Shannon Safety Index (k < 1.85)',
  'm5.exp.o4': 'Energy & Safety Status',
  'm5.exp.o4s': 'Avoids over-stimulation & tissue injury',

  'm6.tag': 'Module 6 · Real-World (IRL) Applications & Translational Systems',
  'm6.title': 'From Benchtop to Operating Room, Pharma R&D, and Next-Gen Neuroprosthetics',
  'm6.intro': 'Co-designed microelectrodes and picoampere-noise <span class="formula-pill-indigo">CMOS Potentiostats</span> are moving into <span class="font-mono-tech text-[#0f766e] font-semibold">IRL Deployment</span> across awake neurosurgery, adaptive brain stimulators, psychiatric drug discovery, soft gut–brain bioelectronics, and next-generation BCIs.',
  'm6.exp.title': 'Interactive 6-Scenario IRL Deployment Explorer',
  'm6.exp.sub': 'Select any real-world scenario below to inspect the clinical/industrial problem, deployed hardware/algorithm stack, and advantages over legacy tools.',
  'm6.tbl.title': 'Real-World Readiness Comparison: Legacy Tech vs. Modern Electrochemical + CMOS Systems',
  'm6.tbl.sub': 'Comparing clinical and industrial performance between legacy tools and high-resolution electrochemical architectures.',
  'm6.tbl.h1': 'Evaluation Dimension',
  'm6.tbl.h2': 'Legacy Technology (Microdialysis / Open-Loop DBS / Spike-Only BCI)',
  'm6.tbl.h3': 'Modern Electrochemical Biosensor + CMOS System',
  'm6.tbl.h4': 'Real-World (IRL) Impact',
  'm6.tbl.r1c1': '1. Temporal Resolution<br><span class="font-mono-tech text-[11px] font-normal text-[#64748b]">Timescale Precision</span>',
  'm6.tbl.r1c2': '<strong class="text-[#334155]">Microdialysis:</strong> 5–20 min per sample (misses sub-second release dynamics)<br><strong class="text-[#334155]">Open-Loop DBS:</strong> Constant 24/7 stimulation regardless of state',
  'm6.tbl.r1c3': '<strong class="text-[#0f766e]">FSCV / RPV-PLSR:</strong> <span class="font-mono-tech font-semibold">100 ms (10 Hz)</span> for Phasic and <span class="font-mono-tech font-semibold">10 s</span> (M-CSWV) for Tonic',
  'm6.tbl.r1c4': 'Captures human Reward Prediction Errors intraoperatively and adapts DBS pulses the moment dopamine drops.',
  'm6.tbl.r2c1': '2. Spatial Footprint<br><span class="font-mono-tech text-[11px] font-normal text-[#64748b]">Physical Scale</span>',
  'm6.tbl.r2c2': '<strong class="text-[#334155]">Microdialysis Probe:</strong> ~200–300 µm diameter, damaging capillaries and local tissue<br><strong class="text-[#334155]">BOLD fMRI:</strong> ~3–4 mm voxel resolution',
  'm6.tbl.r2c3': '<strong class="text-[#0f172a]">CFME / µIP-CFM:</strong> Only <span class="font-mono-tech font-semibold">7 µm</span> diameter (~30–40× smaller than microdialysis) and CMOS chips at <span class="font-mono-tech font-semibold">0.0176–0.256 mm²/ch</span>',
  'm6.tbl.r2c4': 'Targets micro-domains in Nucleus Accumbens / Striatum without disrupting local neural circuits.',
  'm6.tbl.r3c1': '3. Chronic Biocompatibility<br><span class="font-mono-tech text-[11px] font-normal text-[#64748b]">Long-Term Stability</span>',
  'm6.tbl.r3c2': '<strong class="text-[#334155]">Rigid Silicon/Metal Shanks (&gt;100 GPa):</strong> Pulsation shear causes glial scarring and biofouling within weeks',
  'm6.tbl.r3c3': '<strong class="text-[#0f172a]">NeuroString (SEBS / Polyimide &lt;30 kPa) + PEDOT/CNT + PSB:</strong> Complies with brain and gut tissue while resisting protein fouling',
  'm6.tbl.r3c4': 'Maintains chronic brain recordings for <span class="font-mono-tech font-semibold text-[#0f766e]">&gt;1 year</span> and operates safely inside the peristaltic GI tract (Gut–Brain Axis).',
  'm6.tbl.r4c1': '4. Closed-Loop Readiness<br><span class="font-mono-tech text-[11px] font-normal text-[#64748b]">Autonomous Control</span>',
  'm6.tbl.r4c2': '<strong class="text-[#334155]">Spike-Only BCI / Open-Loop DBS:</strong> Reads only electrical spikes, blind to mood/motivation, and relies on bulky benchtop power',
  'm6.tbl.r4c3': '<strong class="text-[#0f172a]">Neurochemostat / WINCS Harmoni / Hall et al. SoC:</strong> Ultra-low <span class="font-mono-tech font-semibold">3.74 µW</span> power, <span class="font-mono-tech font-semibold">39.2 pA<sub>rms</sub></span> noise, with on-chip AI/ANN decoding',
  'm6.tbl.r4c4': 'Acts as a wireless neurochemical thermostat, extending implant battery life and reducing speech/motor side effects.',

  'm7.tag': 'Module 7 · Complete Technical Synthesis',
  'm7.title': 'Full Research Synthesis Report (English & Thai + IRL Synthesis)',
  'm7.sub': 'Covering system co-design, electrochemistry, nanomaterials, CMOS circuits, clinical neuroscience, and real-world deployment.',
  'm7.copyBtn': 'Copy Research Report',
  'm7.bibBtn': '❞ BibTeX',
  'm7.toggleBtn': 'Expand / Collapse All',
  'm7.printBtn': 'Print / PDF',
  'm7.labPdfBtn': 'Lab-Notebook PDF',
  'm7.copyToast': 'Full research report copied to clipboard.',
  'm7.pub.title': 'IEEE TBioCAS Publication & Wet-Lab Kit',
  'm7.pub.sub': 'Two-column LaTeX manuscript, verified 35-reference BibTeX database, and 90-day wet-lab SOP',
  'm7.pub.tex': 'paper/main.tex',
  'm7.pub.bib': 'paper/references.bib',
  'm7.pub.sop': 'WETLAB_90DAY_SOP.md',
  'm7.s1.h': '1. Introduction & System Co-Design',
  'm7.s1.p': 'Real-time in vivo neurotransmitter monitoring requires tight co-design across three disciplines: (1) micro/nano-scale electrode engineering with minimal tissue perturbation—such as 7 µm T-650 carbon-fiber microelectrodes (~100 µm exposed tip), carbon nanotubes (CNTs), graphene, boron-doped diamond (BDD), PEDOT conducting polymers, and gold nanoparticles (AuNPs); (2) low-noise CMOS potentiostat integrated circuits at the picoampere floor (10⁻¹² A) that drive fast potential sweeps while resolving small redox currents (<10 nA) from massive charging backgrounds (300–400 nA); and (3) chemometric signal processing to separate structurally similar neurochemicals in Parkinson’s disease, addiction, and depression.',
  'm7.s2.h': '2. Electrochemical Modalities, Adsorption Kinetics & Phasic–Tonic Challenges',
  'm7.s2.p': 'Fast-Scan Cyclic Voltammetry (FSCV) sweeps a triangular waveform from -0.4 V to +1.3 V vs. Ag/AgCl at 400 V/s (8.5 ms active sweep at 10 Hz, 8.5% duty cycle). At pH 7.4, protonated dopamine pre-adsorbs onto oxide-functionalized T-650 CFME sites following a Langmuir isotherm (Bath & Wightman, Anal. Chem. 2000; i_ads ∝ v¹) alongside solution diffusion (Randles–Ševčík, i_diff ∝ v^(1/2)), yielding an effective scan-rate scaling exponent α ≈ 0.80–0.90. Protein or serotonin biofouling depresses the heterogeneous electron-transfer rate k⁰ (Butler–Volmer / Nicholson ψ), widening peak separation ΔE_p and attenuating active coverage. Because double-layer capacitance (C_dl ≈ 1 nF) produces I_BG = C_dl·v ≈ 400 nA, background subtraction erases tonic levels—motivating M-CSWV (10 s resolution, 134 ± 32 nM basal DA in rat NAcc), FSCAV, RPV-PLSR, Steered FSCV (0.17 nM LoD), and SDBR.',
  'm7.s3.h': '3. Nanomaterials, Flexible Mechanics & Cross-Paradigm Sensing (Optical, Aptamer-FET, Enzymatic)',
  'm7.s3.p': 'Nanomaterial coatings mitigate CFME brittleness and biofouling: PEDOT-CNT SWV reaches 2.03 ± 0.09 nM LoD, PEI-CNT 5.0 nM, µIP-CFM 5.7 nM (>1 year stability), PEDOT:Nafion 46 ± 13 nA/µM (1540× AA rejection), and B-NCD resists carbon etching, while soft substrates (PDMS 1.9 MPa, SEBS NeuroString, Polyimide) bridge the modulus gap with brain tissue (<30 kPa). Across sensing paradigms, genetically encoded fluorescent indicators (GRAB_DA, dLight1) offer synaptic spatial precision and DBS-artifact immunity but face AAV viral barriers in humans; stem-loop Aptamer-FETs (Nakatsuka et al., Science 2018) fold negatively charged DNA backbones inside the λ_D ≈ 0.7 nm Debye screening length in 1× PBS to reach femtomolar LoDs; and non-electroactive L-Glutamate, GABA, and ACh are resolved via self-referencing enzymatic GluOx/GABAse Pt-MEAs with mPD/Nafion exclusion layers (Burmeister & Gerhardt 2001).',
  'm7.s4.h': '4. Low-Noise CMOS Potentiostat Architectures & Wireless Implant System Budgets',
  'm7.s4.p': 'Hall et al. (IEEE TBioCAS 2022) in 0.18 µm CMOS uses a 2-electrode pseudo-differential Class-AB CMR stage with a regulated current conveyor and 1st-order I-ΔΣ ADC, canceling 290 nA_pp background while achieving 26.5 pArms (open) and 39.2 pArms (1 nF load, 5 kHz BW)—yielding 83 dB dynamic range at 3.74 µW duty-cycled power, while the 128-Ch R-TIA packs 128 channels into 2.25 mm² (220 pArms). Chronic cortical implants must additionally satisfy ISO 14708-3 thermal limits (ΔT < 1.0 °C, < 40 mW/cm²), pair 13.56 MHz near-field inductive or 1.8 MHz deep-tissue ultrasonic power/telemetry with on-chip compression, employ 2–5 ms HV blanking switches during biphasic DBS pulses, and encapsulate silicon dies in conformal ALD Al₂O₃/HfO₂ + Parylene-C thin-film barriers.',
  'm7.s5.h': '5. Chemometrics, Clinical Applications, Closed-Loop DBS & Shannon Safety',
  'm7.s5.p': 'PCR (Malinowski’s F-test), PLSR, Elastic Net, and deep learning (1D-CNN, LSTM, PINNs) deconvolve dopamine and serotonin from pH shifts and drift. Clinically, STN-DBS restores striatal tonic dopamine in Parkinson’s models; cocaine elevates phasic DA (2.4×) and tonic DA (1.9×) whereas opioids shift tonic baselines; and intraoperative human recordings (Kishida, Montague & Lee) show subsecond striatal dopamine encodes actual and counterfactual reward prediction errors. Closed-loop DBS links 10 Hz FSCV through a 100 Hz Butterworth filter and Levenberg–Marquardt ANN (150 hidden neurons) to tune stimulation frequency (~100 Hz), pulse width, and current amplitude while bounding charge/phase Q and charge density D below the Shannon tissue-injury boundary (k = log₁₀(D) + log₁₀(Q) < 1.85; IEEE TBME 1992).',
  'm7.s6.h': '6. Real-World (IRL) Clinical & Industrial Translation',
  'm7.s6.p': 'Microscale electrodes and picoampere-noise CMOS potentiostats are actively deployed across six real-world domains: (1) Awake human DBS surgery for real-time striatal dopamine mapping within 15–60 min IRB windows; (2) Adaptive closed-loop DBS (Neurochemostat / WINCS Harmoni / MAVEN) acting as a neurochemical thermostat to extend battery life and reduce dyskinesia and speech side effects; (3) Psychiatric & addiction drug R&D using 128-channel arrays and MAVEN to quantify Escitalopram (+42% 5-HT), cocaine, fentanyl, and oxycodone responses within minutes; (4) Soft NeuroString bioelectronics (SEBS/Polyimide <30 kPa) measuring real-time serotonin in the peristaltic gut–brain axis for IBS and depression; (5) MRI-compatible WINCS + BOLD fMRI linking nanomolar dopamine release to whole-brain network connectivity; and (6) Next-gen dual-mode neurochemical BCIs (PEDOT/CNT + PSB) recording motor spikes alongside emotional/motivational neurochemistry.',
  'm7.meth.h': '7. Methodology, Scope & Limitations',
  'm7.meth.p': 'Quantitative metrics across this dashboard are synthesized from 35 primary peer-reviewed references (1992–2026). The interactive physics tools—the Langmuir + Butler–Volmer FSCV Simulator & PCR Lab (Module 2), the Pareto/Degradation/Transduction Suite (Module 3), the Hall et al. PSD Noise Lab (Module 4), and the Closed-Loop DBS ODE Race & Shannon/Cogan Safety Map (Module 5)—use analytical equations and calibrated phenomenological models for educational and engineering co-design only; they are not clinical diagnostic or stimulation-prescribing devices.',
  'm7.ref.h': '8. Primary References & Literature (35 Citations)',
  'm8.badge': 'Module 8 · NeuroStat-USB v1.0 Benchtop Hardware & WebSerial Studio (~$77)',
  'm8.title': '4-Layer 3-Electrode USB FSCV Potentiostat & Real-Time WebSerial Voltammogram Studio',
  'm8.intro': 'Connect the <span class="formula-pill">ESP32-S3 + DAC8563 + LMP7721 + ADS8860</span> PCB directly to Chrome/Edge over USB-C (zero drivers required), or click <strong>Simulate Hardware (10 Hz)</strong> to test background subtraction (<span class="font-mono-tech">I_BG</span>), hardware <span class="font-mono-tech">DAC-B</span> analog cancellation, and live FSCV false-color plots right now.',
  'm8.btnConnect': 'Connect USB (WebSerial)',
  'm8.btnLoopback': '▶ Simulate Hardware (10 Hz)',
  'm8.btnCapBg': 'Capture Background (10-Avg)',
  'm8.btnCsv': 'CSV',
  'm8.lblGain': 'TIA Transimpedance Range (TMUX1104 Switchable R_F)',
  'm8.lblRate': 'Potential Scan Rate',
  'm8.lblAbs': 'Hardware Analog Sub (DAC-B ABS)',
  'm8.lblCell': 'Benchtop Test Cell Preset (Phase 1 RC Dummy → Phase 2 Wet-Lab Beaker)',
  'm8.cell.rc': 'Phase 1 · RC Dummy Cell (1.0 nF C0G + 10 MΩ · Chemical-Free)',
  'm8.cell.cfme': 'Phase 2A · 7 µm CFME in PBS 7.4 (Ready for Dopamine Bolus)',
  'm8.cell.spce': 'Phase 2B · Screen-Printed SPCE + 50 µM Ferricyanide (Use GAIN 0: 100 kΩ)',
  'm8.lblBolus': 'Transient Analyte Bolus Injector (Simulated / MCU Loopback)',
  'm8.btnMix': '4-Analyte Mix',
  'm8.k1': 'Sweep Counter & Frame Rate',
  'm8.k2': 'ADS8860 Full-Scale Headroom',
  'm8.k3': 'Net Peak & PCR vs. Naive [DA]',
  'm8.k4': 'Baseline Noise & Keithley Q-Stat',
  'm8.p1.tag': 'CH1 · TIA OSCILLOSCOPE',
  'm8.p1.title': 'Total Current (I_total) vs. Captured Background (I_BG)',
  'm8.p2.tag': 'CH2 · SUBTRACTED CV (ΔI)',
  'm8.p2.title': 'Background-Subtracted Cyclic Voltammogram (ΔI vs. E_cell)',
  'm8.p3.tag': 'CH3 · FSCV FALSE-COLOR PLOT',
  'm8.p3.title': '3D False-Color Plot (Time × Sweep Potential × ΔI)',
  'm8.logTitle': 'USB WebSerial Command Console & Stream Log (921600 baud JSON Protocol)',
  'm8.cmdPlaceholder': 'Type MCU command: STATUS, GAIN 2, RATE 400, ABS ON, BOLUS 500...',
  'm8.btnSend': 'Send',
  'm8.hw.title': '4-Layer PCB Architecture, Verified SPICE Metrics & Priced JLCPCB BOM (~$77 Assembled)',
  'm8.hw.sub': 'Ratiometric REF5040 (4.096 V → 62.5 µV/LSB) yields exact integer 64 LSB/10 µs = 400.000 V/s sweeps with an exposed-gold 2.048 V guard ring around LMP7721.',
  'm8.hw.dlBom': 'Download JLCPCB / LCSC BOM (CSV)',
  'm8.tbl.h1': 'TIA Gain Range',
  'm8.tbl.h2': 'R_F || C_F (C0G)',
  'm8.tbl.h3': 'Linear Current Span',
  'm8.tbl.h4': 'f_-3dB & Phase Margin (@ 1 nF)',
  'm8.tbl.h5': 'Input Noise (5 kHz / 1.5 kHz LPF)',
  'm8.tbl.h6': 'Target Benchtop Application',
  'm8.tbl.r0': 'Screen-Printed Carbon Electrode (SPCE) in PBS + Ferricyanide / Vitamin C beaker',
  'm8.tbl.r1': '7 µm CFME at fast 400–1000 V/s scan rates or high-area PEDOT-CNT coatings',
  'm8.tbl.r2': 'Sweet spot for bare 7 µm CFME @ 400 V/s (400 nA I_BG uses 81.6% ADC span)',
  'm8.tbl.r3': 'Maximum sensitivity paired with DAC-B analog background cancellation via 2.00 MΩ',
  'm8.f1': 'First-principles signal math, RC Dummy Cell → PBS beaker test protocol & FMEA',
  'm8.f2': 'Pin-by-pin IC netlist, 4-layer ENIG stackup & 2.048 V femtoampere guard-ring rules',
  'm8.f3': '3-electrode potentiostat SPICE netlist with behavioral dopamine cell & DAC-B ABS',
  'm8.f4': 'Deterministic 10 µs ISR C++ firmware with built-in virtual loopback mode',
  'm8.f5': '90-day university lab SOP: RC Dummy → FIA PBS/DA → 7 µm CFME → 4 quantitative pass/fail gates',
  'm8.f6': 'KiCad 8 schematic starter covering LMP7721, TMUX1104, DAC8563, ADS8860 & 2.048 V guard ring',
  'm8.f7': 'JLCPCB SMT pick-and-place centroid CSV covering all 29/29 surface-mount designators',
  'gl.title': 'Glossary & Abbreviations',
  'gl.placeholder': 'Search term (e.g., FSCV, CMOS, RPE, LoD)...',

  'footer.title': 'Electrochemical Biosensors & CMOS Potentiostats for Neurotransmitter Monitoring',
  'footer.edition': 'Editorial Precision Edition'
};

function t(thText, enText) {
  return currentLang === 'en' ? enText : thText;
}

function getChartThemeColors() {
  const isDark = currentTheme === 'dark';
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

function setLanguage(lang) {
  currentLang = lang === 'en' ? 'en' : 'th';
  localStorage.setItem('neuro_lang', currentLang);
  document.documentElement.lang = currentLang;
  document.title = currentLang === 'en'
    ? I18N_EN['doc.title']
    : (TH_CACHE['doc.title'] || document.title);

  Chart.defaults.font.family = '"Prompt", "Inter", sans-serif';

  const btnTh = document.getElementById('lang-btn-th');
  const btnEn = document.getElementById('lang-btn-en');
  if (btnTh && btnEn) {
    btnTh.className = currentLang === 'th'
      ? 'px-2.5 py-1 rounded-md text-xs pill-active transition'
      : 'px-2.5 py-1 rounded-md text-xs pill-inactive transition';
    btnEn.className = currentLang === 'en'
      ? 'px-2.5 py-1 rounded-md text-xs pill-active transition'
      : 'px-2.5 py-1 rounded-md text-xs pill-inactive transition';
  }

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (!(key in TH_CACHE)) TH_CACHE[key] = el.textContent;
    el.textContent = currentLang === 'en' ? (I18N_EN[key] || TH_CACHE[key]) : TH_CACHE[key];
  });

  document.querySelectorAll('[data-i18n-html]').forEach(el => {
    const key = el.getAttribute('data-i18n-html');
    if (!(key in TH_CACHE)) TH_CACHE[key] = el.innerHTML;
    el.innerHTML = currentLang === 'en' ? (I18N_EN[key] || TH_CACHE[key]) : TH_CACHE[key];
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (!(key in TH_CACHE)) TH_CACHE[key] = el.getAttribute('placeholder') || '';
    el.setAttribute('placeholder', currentLang === 'en' ? (I18N_EN[key] || TH_CACHE[key]) : TH_CACHE[key]);
  });

  i18nRefreshHooks.forEach(fn => fn());
}

const ICON_SUN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
const ICON_MOON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

function setTheme(theme) {
  currentTheme = theme === 'dark' ? 'dark' : 'light';
  localStorage.setItem('neuro_theme', currentTheme);
  document.documentElement.classList.toggle('dark', currentTheme === 'dark');

  const btnTheme = document.getElementById('theme-toggle-btn');
  if (btnTheme) {
    btnTheme.innerHTML = currentTheme === 'dark' ? ICON_SUN : ICON_MOON;
    btnTheme.setAttribute('title', currentTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  }

  const c = getChartThemeColors();
  Chart.defaults.color = c.tick;
  Chart.defaults.borderColor = c.grid;

  themeRefreshHooks.forEach(fn => fn(c));
}

function toggleTheme() {
  setTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

window.setLanguage = setLanguage;
window.setTheme = setTheme;
window.toggleTheme = toggleTheme;
