// =========================================================================
// Primary References Registry, Interactive Evidence Matrix, Inline Citation
// Popovers & Publication-Grade Export Tools (300-DPI PNG + Permalink)
// Strictly Monochrome Slate + Single Deep Muted Teal (#0f766e / #2dd4bf)
// Bilingual TH/EN via t(th, en) & i18nRefreshHooks — Zero Emojis
// =========================================================================

const PRIMARY_REFS = [
  {
    id: 1,
    authors: 'Hall, D. A., et al.',
    year: 2022,
    venue: 'IEEE Trans. Biomed. Circuits Syst. (TBioCAS)',
    domain: 'cmos',
    title: 'A 26.5 pArms Neurotransmitter Front-End With Class-AB Background Subtraction',
    metric: '26.5 / 39.2 pArms @ 5 kHz, 3.74 uW, 83 dB DR, 290 nApp CMR',
    url: 'https://bioee.ucsd.edu/papers/A%2026.5%20pArms%20Neurotransmitter%20Front-End%20With%20Class-AB%20Background%20Subtraction%20-%20Hall%20(TBioCAS,%202022).pdf',
    bibtex: `@article{hall2022tbiocas,
  author  = {Hall, Drew A. and others},
  title   = {A 26.5 pArms Neurotransmitter Front-End With Class-AB Background Subtraction},
  journal = {IEEE Transactions on Biomedical Circuits and Systems},
  year    = {2022},
  url     = {https://bioee.ucsd.edu/papers/A%2026.5%20pArms%20Neurotransmitter%20Front-End%20With%20Class-AB%20Background%20Subtraction%20-%20Hall%20(TBioCAS,%202022).pdf}
}`
  },
  {
    id: 2,
    authors: 'White, K. A., Darroudi, L., Park, J. & Kim, B. N.',
    year: 2024,
    venue: 'bioRxiv 2023 / IEEE Sensors J. 2024',
    domain: 'cmos',
    title: '128-Channel Resistive-Feedback TIA Array for High-Density Neurochemical Sensing',
    metric: '128 ch, 220 pArms, 2.25 mm2 total (0.0176 mm2/ch)',
    url: 'https://www.biorxiv.org/content/10.1101/2023.06.20.545834v1',
    bibtex: `@article{white2024rtia128,
  author  = {White, K. A. and Darroudi, L. and Park, J. and Kim, B. N.},
  title   = {128-Channel Resistive-Feedback TIA Array for High-Density Neurochemical Sensing},
  journal = {IEEE Sensors Journal (preprint bioRxiv 2023.06.20.545834)},
  year    = {2024},
  doi     = {10.1101/2023.06.20.545834},
  url     = {https://www.biorxiv.org/content/10.1101/2023.06.20.545834v1}
}`
  },
  {
    id: 3,
    authors: 'Nasri, B., Wu, T., Alharbi, A., You, K.-D., Gupta, M., Sebastian, S., Kiani, R. & Shahrjerdi, D.',
    year: 2018,
    venue: 'IEEE Trans. Biomed. Circuits Syst. (PMC5936076)',
    domain: 'cmos',
    title: 'Hybrid CMOS-Graphene Sensor Array for Subsecond Dopamine Detection (Dual-Slope ROI ADC)',
    metric: '70.7 dB SNR, Dual-Slope ROI ADC, CMOS-Graphene',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5936076/',
    bibtex: `@article{nasri2018cmosgraphene,
  author  = {Nasri, B. and Wu, T. and Alharbi, A. and You, K.-D. and Gupta, M. and Sebastian, S. and Kiani, R. and Shahrjerdi, D.},
  title   = {Hybrid CMOS-Graphene Sensor Array for Subsecond Dopamine Detection},
  journal = {IEEE Transactions on Biomedical Circuits and Systems},
  year    = {2018},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC5936076/}
}`
  },
  {
    id: 4,
    authors: 'Frontiers in Nanotechnology Authors',
    year: 2026,
    venue: 'Frontiers in Nanotechnology',
    domain: 'cmos',
    title: '180 nm Switched-Capacitor TIA With 3-Bit PGA and SAR ADC for Implantable Neurosensing',
    metric: '0.21 mW, 180 nm CMOS, SC-TIA + 3-Bit PGA + SAR ADC',
    url: 'https://www.frontiersin.org/journals/nanotechnology/articles/10.3389/fnano.2026.1888883/full',
    bibtex: `@article{fnano2026sctia,
  author  = {{Frontiers in Nanotechnology Authors}},
  title   = {180 nm Switched-Capacitor TIA With 3-Bit PGA and SAR ADC for Implantable Neurosensing},
  journal = {Frontiers in Nanotechnology},
  year    = {2026},
  doi     = {10.3389/fnano.2026.1888883},
  url     = {https://www.frontiersin.org/journals/nanotechnology/articles/10.3389/fnano.2026.1888883/full}
}`
  },
  {
    id: 5,
    authors: 'Bozorgzadeh, B., Schuweiler, D. R., Bobak, M. J., Garris, P. A. & Mohseni, P.',
    year: 2016,
    venue: 'IEEE Trans. Biomed. Circuits Syst. (PMC4809062)',
    domain: 'cmos',
    title: 'Neurochemostat: A Neural Interface SoC With Integrated Chemometrics for Closed-Loop Regulation of Brain Dopamine',
    metric: '0.35 um CMOS, Wireless Closed-Loop DA SoC',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4809062/',
    bibtex: `@article{bozorgzadeh2016neurochemostat,
  author  = {Bozorgzadeh, B. and Schuweiler, D. R. and Bobak, M. J. and Garris, P. A. and Mohseni, P.},
  title   = {Neurochemostat: A Neural Interface SoC With Integrated Chemometrics for Closed-Loop Regulation of Brain Dopamine},
  journal = {IEEE Transactions on Biomedical Circuits and Systems},
  year    = {2016},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC4809062/}
}`
  },
  {
    id: 6,
    authors: 'Bozorgzadeh, B., Covey, D. P., Heidenreich, B. A., Garris, P. A. & Mohseni, P.',
    year: 2014,
    venue: 'IEEE J. Solid-State Circuits (JSSC)',
    domain: 'cmos',
    title: 'A Neurochemical Pattern Generator SoC With Switched-Electrode Management for Single-Chip Electrical Stimulation and 9.3 uW, 78 pArms FSCV Sensing',
    metric: '9.3 uW, 78 pArms, Stim + FSCV SoC',
    url: 'https://www.semanticscholar.org/paper/A-Neurochemical-Pattern-Generator-SoC-With-for-and-Bozorgzadeh-Covey/83c52c33ec068356bd8f0f51be5c0526397a5a9f',
    bibtex: `@article{bozorgzadeh2014jssc,
  author  = {Bozorgzadeh, B. and Covey, D. P. and Heidenreich, B. A. and Garris, P. A. and Mohseni, P.},
  title   = {A Neurochemical Pattern Generator SoC With Switched-Electrode Management for Single-Chip Electrical Stimulation and 9.3 uW, 78 pArms FSCV Sensing},
  journal = {IEEE Journal of Solid-State Circuits},
  year    = {2014},
  url     = {https://www.semanticscholar.org/paper/A-Neurochemical-Pattern-Generator-SoC-With-for-and-Bozorgzadeh-Covey/83c52c33ec068356bd8f0f51be5c0526397a5a9f}
}`
  },
  {
    id: 7,
    authors: 'Alkhalifa, R., Eskandari, H., Sawan, M. & Salama, K. N.',
    year: 2026,
    venue: 'IEEE Sensors Reviews',
    domain: 'cmos',
    title: 'CMOS Potentiostats for Electrochemical Biosensors: Multimodal Architectures and Design Trade-Offs',
    metric: 'Multimodal CMOS Potentiostat Taxonomy & Trade-Offs',
    url: 'https://www.researchgate.net/figure/General-multimodal-potentiostat-architecture_fig4_408851646',
    bibtex: `@article{alkhalifa2026cmosreview,
  author  = {Alkhalifa, R. and Eskandari, H. and Sawan, M. and Salama, K. N.},
  title   = {CMOS Potentiostats for Electrochemical Biosensors: Multimodal Architectures and Design Trade-Offs},
  journal = {IEEE Sensors Reviews},
  year    = {2026},
  url     = {https://www.researchgate.net/figure/General-multimodal-potentiostat-architecture_fig4_408851646}
}`
  },
  {
    id: 8,
    authors: 'Steered FSCV Study Authors',
    year: 2021,
    venue: 'ACS Omega',
    domain: 'electrochem',
    title: 'Steered Fast-Scan Cyclic Voltammetry for Ultra-Low-LoD Dopamine and Serotonin Detection',
    metric: '0.17 nM DA LoD, 39x Serotonin LoD Reduction',
    url: 'https://pubs.acs.org/doi/10.1021/acsomega.1c04475',
    bibtex: `@article{steeredfscv2021acsomega,
  author  = {{ACS Omega Steered FSCV Authors}},
  title   = {Steered Fast-Scan Cyclic Voltammetry for Ultra-Low-LoD Dopamine and Serotonin Detection},
  journal = {ACS Omega},
  year    = {2021},
  doi     = {10.1021/acsomega.1c04475},
  url     = {https://pubs.acs.org/doi/10.1021/acsomega.1c04475}
}`
  },
  {
    id: 9,
    authors: 'Hermans, A., Keithley, R. B., Kita, J. M., Sombers, L. A. & Wightman, R. M.',
    year: 2008,
    venue: 'Analytical Chemistry',
    domain: 'electrochem',
    title: 'Dopamine Detection With Fast-Scan Cyclic Voltammetry Used With Analog Background Subtraction',
    metric: 'Analog Background Subtraction (ABS) & SDBR Drift Removal',
    url: 'https://www.researchgate.net/publication/5420055_Dopamine_Detection_with_Fast-Scan_Cyclic_Voltammetry_Used_with_Analog_Background_Subtraction',
    bibtex: `@article{hermans2008abs,
  author  = {Hermans, A. and Keithley, R. B. and Kita, J. M. and Sombers, L. A. and Wightman, R. M.},
  title   = {Dopamine Detection With Fast-Scan Cyclic Voltammetry Used With Analog Background Subtraction},
  journal = {Analytical Chemistry},
  year    = {2008},
  url     = {https://www.researchgate.net/publication/5420055_Dopamine_Detection_with_Fast-Scan_Cyclic_Voltammetry_Used_with_Analog_Background_Subtraction}
}`
  },
  {
    id: 10,
    authors: 'UC eScholarship RPV-PLSR Authors',
    year: 2020,
    venue: 'UC eScholarship',
    domain: 'electrochem',
    title: 'Rapid-Pulse Voltammetry With Partial Least Squares Regression (RPV-PLSR) for Neurochemical Sensing',
    metric: 'RPV-PLSR Simultaneous Tonic & Phasic Decoding',
    url: 'https://escholarship.org/uc/item/3tb4231s',
    bibtex: `@misc{rpvplsr2020escholarship,
  author       = {{UC eScholarship Authors}},
  title        = {Rapid-Pulse Voltammetry With Partial Least Squares Regression (RPV-PLSR)},
  howpublished = {UC eScholarship},
  year         = {2020},
  url          = {https://escholarship.org/uc/item/3tb4231s}
}`
  },
  {
    id: 11,
    authors: 'Keithley, R. B., Heien, M. L. & Wightman, R. M.',
    year: 2009,
    venue: 'TrAC Trends in Analytical Chemistry (PubMed 20527815)',
    domain: 'electrochem',
    title: 'Multivariate Concentration Determination Using Principal Component Regression With Residual Analysis (Malinowski F-Test)',
    metric: 'PCR Rank Estimation, Malinowski F-Test & Q-Residual',
    url: 'https://pubmed.ncbi.nlm.nih.gov/20527815/',
    bibtex: `@article{keithley2009pcr,
  author  = {Keithley, R. B. and Heien, M. L. and Wightman, R. M.},
  title   = {Multivariate Concentration Determination Using Principal Component Regression With Residual Analysis},
  journal = {TrAC Trends in Analytical Chemistry},
  year    = {2009},
  url     = {https://pubmed.ncbi.nlm.nih.gov/20527815/}
}`
  },
  {
    id: 12,
    authors: 'Venton, B. J. & Cao, Q. (Comparative CFME Review)',
    year: 2021,
    venue: 'PMC7922317',
    domain: 'electrochem',
    title: 'Comparative Review of DPV, SWV, and FSCV on Carbon-Fiber Microelectrodes',
    metric: 'DPV vs. SWV vs. FSCV Sensitivity & Timescale Benchmark',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7922317/',
    bibtex: `@article{pmc7922317cfme,
  author  = {Venton, B. J. and others},
  title   = {Comparative Review of DPV, SWV, and FSCV on Carbon-Fiber Microelectrodes},
  journal = {PubMed Central PMC7922317},
  year    = {2021},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC7922317/}
}`
  },
  {
    id: 13,
    authors: 'Taylor, I. M., Patel, N. A., Freedman, N. C., Castagnola, E. & Cui, X. T.',
    year: 2019,
    venue: 'Analytical Chemistry',
    domain: 'materials',
    title: 'Direct In Vivo Electrochemical Detection of Resting Dopamine Using Poly(3,4-ethylenedioxythiophene)/Carbon Nanotube Functionalized Microelectrodes',
    metric: 'PEDOT-CNT + SWV, Resting DA LoD 2.03 +/- 0.09 nM',
    url: 'https://doi.org/10.1021/acs.analchem.9b02904',
    bibtex: `@article{taylor2019pedotcnt,
  author  = {Taylor, I. M. and Patel, N. A. and Freedman, N. C. and Castagnola, E. and Cui, X. T.},
  title   = {Direct In Vivo Electrochemical Detection of Resting Dopamine Using PEDOT/Carbon Nanotube Functionalized Microelectrodes},
  journal = {Analytical Chemistry},
  year    = {2019},
  doi     = {10.1021/acs.analchem.9b02904},
  url     = {https://doi.org/10.1021/acs.analchem.9b02904}
}`
  },
  {
    id: 14,
    authors: 'Vreeland, R. F., Atcherley, C. W., Russell, W. S., Xie, J. Y., Lu, D., Laude, N. D., Porreca, F. & Heien, M. L.',
    year: 2015,
    venue: 'Analytical Chemistry',
    domain: 'materials',
    title: 'Biocompatible PEDOT:Nafion Composite Electrode Coatings for Selective Detection of Neurotransmitters In Vivo',
    metric: '46 +/- 13 nA/uM, 1540x DA/AA Selectivity',
    url: 'https://doi.org/10.1021/ac502165f',
    bibtex: `@article{vreeland2015pedotnafion,
  author  = {Vreeland, R. F. and Atcherley, C. W. and Russell, W. S. and Xie, J. Y. and Lu, D. and Laude, N. D. and Porreca, F. and Heien, M. L.},
  title   = {Biocompatible PEDOT:Nafion Composite Electrode Coatings for Selective Detection of Neurotransmitters In Vivo},
  journal = {Analytical Chemistry},
  year    = {2015},
  doi     = {10.1021/ac502165f},
  url     = {https://doi.org/10.1021/ac502165f}
}`
  },
  {
    id: 15,
    authors: 'Li, J., Liu, Y., Yuan, L., Zhang, B., Bishop, E. S., Wang, K., Tang, J., Zheng, Y.-Q., Xu, W., Niu, S., Beker, L., Li, T. L., Chen, G., Diyaolu, M., Thomas, A.-L., Mottini, V., Tok, J. B.-H., Dunn, J. C. Y., Cui, B., Pasca, S. P., Cui, Y., Habtezion, A., Chen, X. & Bao, Z.',
    year: 2022,
    venue: 'Nature',
    domain: 'materials',
    title: 'A Tissue-Like Neurotransmitter Sensor for the Brain and Gut (NeuroString)',
    metric: 'SEBS/Graphene <30 kPa Tissue-Like Modulus, Brain + Gut 5-HT/DA',
    url: 'https://doi.org/10.1038/s41586-022-04615-2',
    bibtex: `@article{li2022neurostring,
  author  = {Li, J. and Liu, Y. and Bao, Z. and others},
  title   = {A Tissue-Like Neurotransmitter Sensor for the Brain and Gut},
  journal = {Nature},
  year    = {2022},
  doi     = {10.1038/s41586-022-04615-2},
  url     = {https://doi.org/10.1038/s41586-022-04615-2}
}`
  },
  {
    id: 16,
    authors: 'B-NCD CFME Study Authors',
    year: 2025,
    venue: 'PubMed 41409014',
    domain: 'materials',
    title: 'Boron-Doped Nanocrystalline Diamond (B-NCD) Coatings on Carbon-Fiber Microelectrodes',
    metric: 'Wide Water Window, Low-Fouling B-NCD on CFME',
    url: 'https://pubmed.ncbi.nlm.nih.gov/41409014/',
    bibtex: `@article{bncd2025pubmed,
  author  = {{B-NCD CFME Authors}},
  title   = {Boron-Doped Nanocrystalline Diamond (B-NCD) Coatings on Carbon-Fiber Microelectrodes},
  journal = {PubMed 41409014},
  year    = {2025},
  url     = {https://pubmed.ncbi.nlm.nih.gov/41409014/}
}`
  },
  {
    id: 17,
    authors: 'BDD Biointerfaces Review Authors',
    year: 2023,
    venue: 'PMC9855027',
    domain: 'materials',
    title: 'Boron-Doped Diamond (BDD) Biointerfaces and Neurosensing Applications',
    metric: 'Chemically Inert BDD, Chronic Biocompatibility',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9855027/',
    bibtex: `@article{bdd2023pmc9855027,
  author  = {{BDD Biointerfaces Authors}},
  title   = {Boron-Doped Diamond (BDD) Biointerfaces and Neurosensing Applications},
  journal = {PubMed Central PMC9855027},
  year    = {2023},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC9855027/}
}`
  },
  {
    id: 18,
    authors: 'Puthongkham, P. & Venton, B. J.',
    year: 2019,
    venue: 'ACS Applied Nano Materials',
    domain: 'materials',
    title: 'Nanodiamond Coating Improves the Sensitivity and Antifouling Properties of Carbon Fiber Microelectrodes',
    metric: 'ND-COOH Coating, Enhanced Sensitivity & Anti-Biofouling',
    url: 'https://pubs.acs.org/ascefj/article/4/9/2403/504275/Nanodiamond-Coating-Improves-the-Sensitivity-and',
    bibtex: `@article{puthongkham2019ndcooh,
  author  = {Puthongkham, P. and Venton, B. J.},
  title   = {Nanodiamond Coating Improves the Sensitivity and Antifouling Properties of Carbon Fiber Microelectrodes},
  journal = {ACS Applied Nano Materials},
  year    = {2019},
  url     = {https://pubs.acs.org/ascefj/article/4/9/2403/504275/Nanodiamond-Coating-Improves-the-Sensitivity-and}
}`
  },
  {
    id: 19,
    authors: 'PSB Antifouling MEA Study Authors',
    year: 2026,
    venue: 'PMC12918813',
    domain: 'materials',
    title: 'Zwitterionic PSB Antifouling Ag/AgCl Reference and PEDOT/CNT Flexible Microelectrode Arrays',
    metric: 'PSB Antifouling + PEDOT/CNT Flexible MEA, >1 Yr Stability',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12918813/',
    bibtex: `@article{psb2026pmc12918813,
  author  = {{PSB Flexible MEA Authors}},
  title   = {Zwitterionic PSB Antifouling Ag/AgCl Reference and PEDOT/CNT Flexible Microelectrode Arrays},
  journal = {PubMed Central PMC12918813},
  year    = {2026},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC12918813/}
}`
  },
  {
    id: 20,
    authors: 'ChemRxiv CNF Antifouling Authors',
    year: 2025,
    venue: 'ChemRxiv',
    domain: 'materials',
    title: 'Antifouling Carbon-Nanofiber Electrodes and >+1.3 V Surface Oxidation Protocols',
    metric: 'CNF Antifouling & >+1.3 V In Situ Surface Renewal',
    url: 'https://chemrxiv.org/doi/10.26434/chemrxiv.10002065',
    bibtex: `@misc{cnf2025chemrxiv,
  author       = {{ChemRxiv CNF Authors}},
  title        = {Antifouling Carbon-Nanofiber Electrodes and >+1.3 V Surface Oxidation Protocols},
  howpublished = {ChemRxiv},
  year         = {2025},
  doi          = {10.26434/chemrxiv.10002065},
  url          = {https://chemrxiv.org/doi/10.26434/chemrxiv.10002065}
}`
  },
  {
    id: 21,
    authors: 'Kishida, K. T., Saez, I., Lohrenz, T., Witcher, M. R., Laxton, A. W., Tatter, S. B., White, J. P., Ellis, T. L., Phillips, P. E. M. & Montague, P. R.',
    year: 2016,
    venue: 'PNAS',
    domain: 'clinical',
    title: 'Subsecond Dopamine Fluctuations in Human Striatum Encode Superposed Error Signals About Actual and Counterfactual Reward',
    metric: 'Awake Human Striatum FSCV (15-60 min IRB), Actual + Counterfactual RPE',
    url: 'https://doi.org/10.1073/pnas.1513619112',
    bibtex: `@article{kishida2016pnas,
  author  = {Kishida, K. T. and Saez, I. and Lohrenz, T. and Witcher, M. R. and Laxton, A. W. and Tatter, S. B. and White, J. P. and Ellis, T. L. and Phillips, P. E. M. and Montague, P. R.},
  title   = {Subsecond Dopamine Fluctuations in Human Striatum Encode Superposed Error Signals About Actual and Counterfactual Reward},
  journal = {Proceedings of the National Academy of Sciences (PNAS)},
  year    = {2016},
  doi     = {10.1073/pnas.1513619112},
  url     = {https://doi.org/10.1073/pnas.1513619112}
}`
  },
  {
    id: 22,
    authors: 'Lee, K. H., Lujan, J. L., Trevathan, J. K., Ross, E. K., Bartoletta, J. J., Park, H. O., Paek, S. B., Nicolai, E. N., Bennet, K. E. & Blaha, C. D.',
    year: 2017,
    venue: 'Scientific Reports',
    domain: 'clinical',
    title: 'WINCS Harmoni: Closed-Loop Dynamic Neurochemical Control of Therapeutic Interventions',
    metric: 'Wireless Closed-Loop FSCV + DBS Platform (WINCS Harmoni)',
    url: 'https://doi.org/10.1038/srep46675',
    bibtex: `@article{lee2017wincsharmoni,
  author  = {Lee, K. H. and Lujan, J. L. and Trevathan, J. K. and Ross, E. K. and Bennet, K. E. and Blaha, C. D. and others},
  title   = {WINCS Harmoni: Closed-Loop Dynamic Neurochemical Control of Therapeutic Interventions},
  journal = {Scientific Reports},
  year    = {2017},
  doi     = {10.1038/srep46675},
  url     = {https://doi.org/10.1038/srep46675}
}`
  },
  {
    id: 23,
    authors: 'Yuen, J., Goyal, A., Rusheen, A. E., Kouzani, A. Z., Berk, M., Kim, J. H., Blaha, C. D., Bennet, K. E. & Oh, Y.',
    year: 2021,
    venue: 'Frontiers in Neuroscience (PMC8290896)',
    domain: 'clinical',
    title: 'Multiple-Cyclic Square Wave Voltammetry (M-CSWV) for Tonic and Phasic Dopamine in Rat Nucleus Accumbens',
    metric: '10 s Resolution, 134 +/- 32 nM Tonic DA in Rat NAcc',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8290896/',
    bibtex: `@article{yuen2021mcswv,
  author  = {Yuen, J. and Goyal, A. and Rusheen, A. E. and Blaha, C. D. and Bennet, K. E. and Oh, Y. and others},
  title   = {Multiple-Cyclic Square Wave Voltammetry (M-CSWV) for Tonic and Phasic Dopamine in Rat Nucleus Accumbens},
  journal = {Frontiers in Neuroscience},
  year    = {2021},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC8290896/}
}`
  },
  {
    id: 24,
    authors: 'Yuen, J., Rusheen, A. E., Price, J. B., Barath, A. S., Shin, H., Kouzani, A. Z., Blaha, C. D., Bennet, K. E., Lee, K. H. & Oh, Y.',
    year: 2023,
    venue: 'Frontiers in Neuroscience',
    domain: 'clinical',
    title: 'High-Frequency Deep Brain Stimulation Modulates M-CSWV Tonic Dopamine in Rat Nucleus Accumbens',
    metric: 'STN/NAcc High-Frequency DBS Tonic DA Quantification',
    url: 'https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2023.1061578/full',
    bibtex: `@article{yuen2023dbsmcswv,
  author  = {Yuen, J. and Rusheen, A. E. and Blaha, C. D. and Bennet, K. E. and Lee, K. H. and Oh, Y. and others},
  title   = {High-Frequency Deep Brain Stimulation Modulates M-CSWV Tonic Dopamine in Rat Nucleus Accumbens},
  journal = {Frontiers in Neuroscience},
  year    = {2023},
  doi     = {10.3389/fnins.2023.1061578},
  url     = {https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2023.1061578/full}
}`
  },
  {
    id: 25,
    authors: 'N-MCSWV / MAVEN Study Authors',
    year: 2025,
    venue: 'PMC13110376',
    domain: 'clinical',
    title: 'Oxycodone Tonic and Phasic Serotonin in Rat NAcc via N-MCSWV, ESW 5-HT, and MAVEN',
    metric: 'N-MCSWV / ESW 5-HT / MAVEN, Escitalopram +42% 5-HT',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13110376/',
    bibtex: `@article{maven2025pmc13110376,
  author  = {{N-MCSWV MAVEN Study Authors}},
  title   = {Oxycodone Tonic and Phasic Serotonin in Rat NAcc via N-MCSWV, ESW 5-HT, and MAVEN},
  journal = {PubMed Central PMC13110376},
  year    = {2025},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC13110376/}
}`
  },
  {
    id: 26,
    authors: 'Grahn, P. J., Mallory, G. W., Khurram, O. U., Berry, B. M., Hachmann, J. T., Bieber, A. J., Bennet, K. E., Min, H.-K., Chang, S.-Y., Lee, K. H. & Lujan, J. L.',
    year: 2014,
    venue: 'Frontiers in Neuroscience (PMC4070176)',
    domain: 'clinical',
    title: 'A Neurochemical Closed-Loop Controller for Deep Brain Stimulation: Toward Individualized Smart Neuromodulation Therapies',
    metric: '10 Hz FSCV + 100 Hz Butterworth + 150-Neuron LM-ANN DBS',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4070176/',
    bibtex: `@article{grahn2014closedloop,
  author  = {Grahn, P. J. and Mallory, G. W. and Khurram, O. U. and Bennet, K. E. and Lee, K. H. and Lujan, J. L. and others},
  title   = {A Neurochemical Closed-Loop Controller for Deep Brain Stimulation: Toward Individualized Smart Neuromodulation Therapies},
  journal = {Frontiers in Neuroscience},
  year    = {2014},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC4070176/}
}`
  },
  {
    id: 27,
    authors: 'Adaptive DBS Neurochemical Review Authors',
    year: 2019,
    venue: 'PMC6710388',
    domain: 'clinical',
    title: 'Neurochemical Closed-Loop Neuromodulation and Adaptive Deep Brain Stimulation Review',
    metric: 'Closed-Loop Neurochemical DBS Clinical Translation Review',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6710388/',
    bibtex: `@article{adaptivedbs2019pmc6710388,
  author  = {{Adaptive DBS Review Authors}},
  title   = {Neurochemical Closed-Loop Neuromodulation and Adaptive Deep Brain Stimulation Review},
  journal = {PubMed Central PMC6710388},
  year    = {2019},
  url     = {https://pmc.ncbi.nlm.nih.gov/articles/PMC6710388/}
}`
  },
  {
    id: 28,
    authors: 'Bath, B. D., Michael, D. J., Trafton, B. J., Joseph, J. D., Runnels, P. L. & Wightman, R. M.',
    year: 2000,
    venue: 'Analytical Chemistry',
    domain: 'electrochem',
    title: 'Subsecond Adsorption and Desorption of Dopamine at Carbon-Fiber Microelectrodes',
    metric: 'Langmuir DA Pre-Adsorption (i_ads ~ v^1, alpha ~ 0.80-0.90)',
    url: 'https://doi.org/10.1021/ac000849y',
    bibtex: `@article{bath2000adsorption,
  author  = {Bath, B. D. and Michael, D. J. and Trafton, B. J. and Joseph, J. D. and Runnels, P. L. and Wightman, R. M.},
  title   = {Subsecond Adsorption and Desorption of Dopamine at Carbon-Fiber Microelectrodes},
  journal = {Analytical Chemistry},
  year    = {2000},
  doi     = {10.1021/ac000849y},
  url     = {https://doi.org/10.1021/ac000849y}
}`
  },
  {
    id: 29,
    authors: 'Nakatsuka, N., Yang, K.-A., Abendroth, J. M., Cheung, K. M., Xu, X., Yang, H., Zhao, C., Zhu, B., Rim, Y. S., Chen, Y., Weiss, P. S., Stojanovic, M. N. & Andrews, A. M.',
    year: 2018,
    venue: 'Science',
    domain: 'frontier',
    title: 'Aptamer-Field-Effect Transistors Overcome Debye Length Limitations for Small-Molecule Sensing',
    metric: 'Stem-Loop Aptamer-FET overcomes lambda_D ~ 0.7 nm (fM-pM LoD)',
    url: 'https://doi.org/10.1126/science.aao6750',
    bibtex: `@article{nakatsuka2018aptamerfet,
  author  = {Nakatsuka, N. and Yang, K.-A. and Weiss, P. S. and Stojanovic, M. N. and Andrews, A. M. and others},
  title   = {Aptamer-Field-Effect Transistors Overcome Debye Length Limitations for Small-Molecule Sensing},
  journal = {Science},
  year    = {2018},
  doi     = {10.1126/science.aao6750},
  url     = {https://doi.org/10.1126/science.aao6750}
}`
  },
  {
    id: 30,
    authors: 'Sun, F., Zeng, J., Jing, M., Zhou, J., Feng, J., Owen, S. F., Luo, Y., Li, F., Wang, H., Yamaguchi, T., Yong, Z., Gao, Y., Peng, W., Wang, L., Zhang, S., Du, J., Lin, D., Xu, M., Kreitzer, A. C., Cui, G. & Li, Y.',
    year: 2018,
    venue: 'Cell',
    domain: 'frontier',
    title: 'A Genetically Encoded Fluorescent Sensor Enables Rapid and Specific Detection of Dopamine in Flies, Fish, and Mice (GRAB_DA)',
    metric: 'GRAB_DA Optical GPCR Sensor, Subsecond & Cell-Type Specific',
    url: 'https://doi.org/10.1016/j.cell.2018.06.042',
    bibtex: `@article{sun2018grabda,
  author  = {Sun, F. and Zeng, J. and Jing, M. and Li, Y. and others},
  title   = {A Genetically Encoded Fluorescent Sensor Enables Rapid and Specific Detection of Dopamine in Flies, Fish, and Mice},
  journal = {Cell},
  year    = {2018},
  doi     = {10.1016/j.cell.2018.06.042},
  url     = {https://doi.org/10.1016/j.cell.2018.06.042}
}`
  },
  {
    id: 31,
    authors: 'Patriarchi, T., Cho, J. R., Merten, K., Howe, M. W., Marley, A., Xiong, W.-H., Folk, R. W., Broussard, G. J., Liang, R., Jang, M. J., Zhong, H., Dombeck, D., von Zastrow, M., Nimmerjahn, A., Gradinaru, V., Williams, J. T. & Tian, L.',
    year: 2018,
    venue: 'Science',
    domain: 'frontier',
    title: 'Ultrafast Neuronal Imaging of Dopamine Dynamics With Designed Genetically Encoded Sensors (dLight1)',
    metric: 'dLight1 Optical DA Imaging, ~10 ms Rise Time',
    url: 'https://doi.org/10.1126/science.aat4422',
    bibtex: `@article{patriarchi2018dlight1,
  author  = {Patriarchi, T. and Cho, J. R. and Merten, K. and Tian, L. and others},
  title   = {Ultrafast Neuronal Imaging of Dopamine Dynamics With Designed Genetically Encoded Sensors},
  journal = {Science},
  year    = {2018},
  doi     = {10.1126/science.aat4422},
  url     = {https://doi.org/10.1126/science.aat4422}
}`
  },
  {
    id: 32,
    authors: 'Burmeister, J. J. & Gerhardt, G. A.',
    year: 2001,
    venue: 'Analytical Chemistry',
    domain: 'frontier',
    title: 'Self-Referencing Ceramic-Based Multisite Microelectrodes for the Detection and Elimination of Interferences From the Measurement of L-Glutamate and Other Analytes',
    metric: 'Self-Referencing GluOx Pt-MEA (+0.7 V H2O2, mPD/Nafion)',
    url: 'https://doi.org/10.1021/ac0010429',
    bibtex: `@article{burmeister2001glutamate,
  author  = {Burmeister, J. J. and Gerhardt, G. A.},
  title   = {Self-Referencing Ceramic-Based Multisite Microelectrodes for the Detection and Elimination of Interferences From the Measurement of L-Glutamate and Other Analytes},
  journal = {Analytical Chemistry},
  year    = {2001},
  doi     = {10.1021/ac0010429},
  url     = {https://doi.org/10.1021/ac0010429}
}`
  },
  {
    id: 33,
    authors: 'Shannon, R. V.',
    year: 1992,
    venue: 'IEEE Trans. Biomed. Eng. (TBME)',
    domain: 'clinical',
    title: 'A Model of Safe Levels for Electrical Stimulation',
    metric: 'Tissue Safety Boundary k = log10(D) + log10(Q) < 1.85',
    url: 'https://doi.org/10.1109/10.126616',
    bibtex: `@article{shannon1992safety,
  author  = {Shannon, Robert V.},
  title   = {A Model of Safe Levels for Electrical Stimulation},
  journal = {IEEE Transactions on Biomedical Engineering},
  year    = {1992},
  volume  = {39},
  number  = {4},
  pages   = {424--426},
  doi     = {10.1109/10.126616},
  url     = {https://doi.org/10.1109/10.126616}
}`
  },
  {
    id: 34,
    authors: 'Cogan, S. F.',
    year: 2008,
    venue: 'Annual Review of Biomedical Engineering',
    domain: 'clinical',
    title: 'Neural Stimulation and Recording Electrodes',
    metric: 'Charge-Injection Limits (Pt 0.05-0.15, IrOx 1-5, PEDOT 1-15 mC/cm2)',
    url: 'https://doi.org/10.1146/annurev.bioeng.10.061807.160518',
    bibtex: `@article{cogan2008neural,
  author  = {Cogan, Stuart F.},
  title   = {Neural Stimulation and Recording Electrodes},
  journal = {Annual Review of Biomedical Engineering},
  year    = {2008},
  volume  = {10},
  pages   = {275--309},
  doi     = {10.1146/annurev.bioeng.10.061807.160518},
  url     = {https://doi.org/10.1146/annurev.bioeng.10.061807.160518}
}`
  },
  {
    id: 35,
    authors: 'Arroyo-Curras, N., Somerson, J., Vieira, P. A., Ploense, K. L., Kippin, T. E. & Plaxco, K. W.',
    year: 2017,
    venue: 'PNAS',
    domain: 'frontier',
    title: 'Real-Time Measurement of Small Molecules Directly in Awake, Ambulatory Animals',
    metric: 'In Vivo E-AB SWV Real-Time Continuous Molecular Tracking',
    url: 'https://doi.org/10.1073/pnas.1613458114',
    bibtex: `@article{arroyocurras2017eab,
  author  = {Arroyo-Curras, Netzahualcoyotl and Somerson, Jacob and Vieira, Philip A. and Ploense, Kyle L. and Kippin, Tod E. and Plaxco, Kevin W.},
  title   = {Real-Time Measurement of Small Molecules Directly in Awake, Ambulatory Animals},
  journal = {Proceedings of the National Academy of Sciences (PNAS)},
  year    = {2017},
  volume  = {114},
  number  = {4},
  pages   = {645--650},
  doi     = {10.1073/pnas.1613458114},
  url     = {https://doi.org/10.1073/pnas.1613458114}
}`
  }
];

// Safe i18n helper fallback
function _tr(th, en) {
  if (typeof t === 'function') return t(th, en);
  const lang = (typeof currentLang !== 'undefined') ? currentLang : 'th';
  return lang === 'en' ? en : th;
}

function _escHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function _copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).catch(() => _fallbackCopy(text));
  }
  return Promise.resolve(_fallbackCopy(text));
}

function _fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  ta.style.pointerEvents = 'none';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch (e) {}
  document.body.removeChild(ta);
}

function _downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatBibtexBundle(refsList) {
  const header = `% Implantable Neurochemical Biosensors & CMOS Potentiostats — Primary Literature (${refsList.length} Entries)\n% Exported from: https://qauzrck.github.io/Implantable-Neurochemical-Biosensors-MEAs/\n\n`;
  return header + refsList.map(r => r.bibtex).join('\n\n') + '\n';
}

const DOMAIN_META = {
  all:         { th: 'ทั้งหมด',               en: 'All Domains' },
  cmos:        { th: 'วงจร CMOS AFE',         en: 'CMOS AFE & SoC' },
  electrochem: { th: 'เคมีไฟฟ้า / Chemometrics', en: 'Electrochem & PCR' },
  materials:   { th: 'วัสดุนาโน / โพรบยืดหยุ่น',  en: 'Materials & Probes' },
  clinical:    { th: 'คลินิก / DBS & ความปลอดภัย', en: 'Clinical & Safety' },
  frontier:    { th: 'ไบโอเซนเซอร์แนวหน้า',      en: 'Frontier Biosensors' }
};

function _domainLabel(domain) {
  const m = DOMAIN_META[domain] || { th: domain, en: domain };
  return _tr(m.th, m.en);
}

// =========================================================================
// Inline SVG Icons (Monochrome, Stroke-Based, Zero Emojis)
// =========================================================================
const SVG_COPY = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const SVG_DOWNLOAD = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
const SVG_LINK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const SVG_EXT = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';

// =========================================================================
// 1. Scoped Styles for Popover, Highlight Pulse & Publication Buttons
// =========================================================================
let _refsStylesInjected = false;

function _injectRefsExportStyles() {
  if (_refsStylesInjected) return;
  _refsStylesInjected = true;
  const style = document.createElement('style');
  style.id = 'refs-export-styles';
  style.textContent = `
    .cite-popover {
      position: fixed;
      z-index: 90;
      width: 340px;
      max-width: calc(100vw - 24px);
      background-color: var(--bg-card, #ffffff);
      color: var(--text-body, #334155);
      border: 1px solid var(--border-strong, #cbd5e1);
      border-left: 3px solid var(--accent-teal, #0f766e);
      border-radius: 10px;
      padding: 12px 14px;
      box-shadow: 0 12px 28px -6px rgba(15, 23, 42, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08);
      font-size: 12px;
      line-height: 1.5;
      pointer-events: auto;
      opacity: 0;
      transform: translateY(4px);
      transition: opacity 0.14s ease, transform 0.14s ease;
    }
    .cite-popover.is-visible {
      opacity: 1;
      transform: translateY(0);
    }
    .ref-jump-highlight {
      outline: 2px solid var(--accent-teal, #0f766e);
      outline-offset: 3px;
      border-radius: 6px;
      background-color: var(--bg-recessed, #f1f5f9);
      transition: outline-color 0.4s ease, background-color 0.4s ease;
    }
    .pub-export-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 500;
      line-height: 1.2;
      background-color: var(--bg-recessed, #f1f5f9);
      color: var(--text-body, #334155);
      border: 1px solid var(--border-color, #e2e8f0);
      cursor: pointer;
      transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
    }
    .pub-export-btn:hover {
      border-color: var(--border-strong, #cbd5e1);
      color: var(--text-heading, #0f172a);
    }
    .pub-export-btn:focus-visible {
      outline: 2px solid var(--accent-teal, #0f766e);
      outline-offset: 2px;
    }
    @media print {
      .cite-popover,
      .pub-export-btn,
      #btn-copy-permalink {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);
}

// =========================================================================
// 2. Inline .cite-link Auto-Expand <details> + Monochrome Hover Popover
// =========================================================================
let _citeEnhancementsBound = false;

function _findRefByHref(href) {
  if (!href) return null;
  const match = String(href).match(/#ref-(\d+)$/);
  if (!match) return null;
  const id = parseInt(match[1], 10);
  return PRIMARY_REFS.find(r => r.id === id) || null;
}

function _expandAncestorDetails(el) {
  let node = el;
  while (node && node !== document.body) {
    if (node.tagName === 'DETAILS' && !node.open) {
      node.open = true;
    }
    node = node.parentElement;
  }
}

function _initCitationLinksAndPopovers() {
  if (_citeEnhancementsBound) return;
  _citeEnhancementsBound = true;
  _injectRefsExportStyles();

  const popover = document.createElement('div');
  popover.id = 'cite-hover-popover';
  popover.className = 'cite-popover hidden';
  popover.setAttribute('role', 'tooltip');
  document.body.appendChild(popover);

  let hideTimer = null;
  let activeAnchor = null;

  function showPopover(anchor, ref) {
    clearTimeout(hideTimer);
    activeAnchor = anchor;

    popover.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
        <span class="font-mono-tech" style="font-weight:600;color:var(--accent-teal,#0f766e);font-size:11px;">[${ref.id}] · ${ref.year}</span>
        <span class="font-mono-tech" style="font-size:10px;padding:1px 6px;border-radius:4px;background:var(--bg-recessed,#f1f5f9);border:1px solid var(--border-color,#e2e8f0);color:var(--text-muted,#64748b);">${_escHtml(_domainLabel(ref.domain))}</span>
      </div>
      <div style="font-weight:600;color:var(--text-heading,#0f172a);margin-bottom:3px;font-size:12px;">${_escHtml(ref.title)}</div>
      <div style="color:var(--text-muted,#64748b);font-size:11px;margin-bottom:6px;">${_escHtml(ref.authors)} — <em>${_escHtml(ref.venue)}</em></div>
      <div class="font-mono-tech" style="font-size:11px;padding:4px 7px;border-radius:6px;background:var(--bg-subtle,#f8fafc);border:1px solid var(--border-color,#e2e8f0);color:var(--text-heading,#0f172a);margin-bottom:6px;">${_escHtml(ref.metric)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10.5px;color:var(--text-muted,#64748b);">
        <span>${_tr('คลิกเพื่อเลื่อนไปยังรายการอ้างอิง', 'Click to jump to reference')}</span>
        <a href="${_escHtml(ref.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:3px;color:var(--accent-teal,#0f766e);font-weight:500;text-decoration:none;">
          ${_tr('เปิดบทความ', 'Open Paper')} ${SVG_EXT}
        </a>
      </div>
    `;

    popover.classList.remove('hidden');
    // Measure and position cleanly within viewport
    const rect = anchor.getBoundingClientRect();
    const pw = popover.offsetWidth || 340;
    const ph = popover.offsetHeight || 150;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = rect.left + rect.width / 2 - pw / 2;
    left = Math.max(12, Math.min(left, vw - pw - 12));

    let top = rect.bottom + 8;
    if (top + ph > vh - 12 && rect.top - ph - 8 > 12) {
      top = rect.top - ph - 8;
    } else if (top + ph > vh - 12) {
      top = Math.max(12, vh - ph - 12);
    }

    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
    requestAnimationFrame(() => popover.classList.add('is-visible'));
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      popover.classList.remove('is-visible');
      setTimeout(() => {
        if (!popover.classList.contains('is-visible')) {
          popover.classList.add('hidden');
          activeAnchor = null;
        }
      }, 150);
    }, 140);
  }

  // Hover & focus delegation on document (survives i18n innerHTML updates)
  document.addEventListener('mouseover', (e) => {
    const link = e.target && e.target.closest ? e.target.closest('a.cite-link') : null;
    if (!link) return;
    const ref = _findRefByHref(link.getAttribute('href'));
    if (ref) showPopover(link, ref);
  });

  document.addEventListener('mouseout', (e) => {
    const link = e.target && e.target.closest ? e.target.closest('a.cite-link') : null;
    if (link && link === activeAnchor) scheduleHide();
  });

  document.addEventListener('focusin', (e) => {
    const link = e.target && e.target.closest ? e.target.closest('a.cite-link') : null;
    if (!link) return;
    const ref = _findRefByHref(link.getAttribute('href'));
    if (ref) showPopover(link, ref);
  });

  document.addEventListener('focusout', (e) => {
    const link = e.target && e.target.closest ? e.target.closest('a.cite-link') : null;
    if (link && link === activeAnchor) scheduleHide();
  });

  popover.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  popover.addEventListener('mouseleave', scheduleHide);

  window.addEventListener('scroll', () => {
    if (activeAnchor) {
      popover.classList.remove('is-visible');
      popover.classList.add('hidden');
      activeAnchor = null;
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeAnchor) {
      popover.classList.remove('is-visible');
      popover.classList.add('hidden');
      activeAnchor = null;
    }
  });

  // Click handler: auto-expand ancestor <details> and smoothly reveal target
  document.addEventListener('click', (e) => {
    const link = e.target && e.target.closest ? e.target.closest('a.cite-link') : null;
    if (!link) return;
    const href = link.getAttribute('href') || '';
    const match = href.match(/^#(ref-\d+)$/);
    if (!match) return;

    const targetId = match[1];
    let targetEl = document.getElementById(targetId) || document.getElementById(`em-${targetId}`);
    if (!targetEl) return;

    e.preventDefault();
    popover.classList.remove('is-visible');
    popover.classList.add('hidden');
    activeAnchor = null;

    _expandAncestorDetails(targetEl);

    setTimeout(() => {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      targetEl.classList.add('ref-jump-highlight');
      setTimeout(() => targetEl.classList.remove('ref-jump-highlight'), 2200);
    }, 40);
  });
}

// =========================================================================
// 3. Module 7: Searchable, Domain-Filterable Evidence Matrix + BibTeX Export
// =========================================================================
function initEvidenceMatrix(containerId) {
  _injectRefsExportStyles();
  _initCitationLinksAndPopovers();

  const targetId = containerId || 'evidence-matrix-root';
  let root = document.getElementById(targetId);

  // Graceful fallback: if containerId not yet in DOM, mount inside #module-7 card
  if (!root) {
    const m7Card = document.querySelector('#module-7 .clinical-card') || document.getElementById('module-7');
    if (!m7Card) return;
    root = document.createElement('div');
    root.id = targetId;
    m7Card.appendChild(root);
  }

  const state = {
    query: '',
    domain: 'all'
  };

  function getFilteredRefs() {
    const q = state.query.trim().toLowerCase();
    return PRIMARY_REFS.filter(ref => {
      if (state.domain !== 'all' && ref.domain !== state.domain) return false;
      if (!q) return true;
      const hay = `[${ref.id}] ${ref.authors} ${ref.year} ${ref.venue} ${ref.title} ${ref.metric} ${ref.domain}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderMatrix() {
    const filtered = getFilteredRefs();
    const counts = { all: PRIMARY_REFS.length, cmos: 0, electrochem: 0, materials: 0, clinical: 0, frontier: 0 };
    PRIMARY_REFS.forEach(r => { if (counts[r.domain] !== undefined) counts[r.domain]++; });

    const domainOrder = ['all', 'cmos', 'electrochem', 'materials', 'clinical', 'frontier'];
    const filterButtonsHtml = domainOrder.map(dom => {
      const active = state.domain === dom;
      const cls = active ? 'pill-active' : 'pill-inactive';
      return `<button type="button" data-em-domain="${dom}" class="px-2.5 py-1 rounded-lg text-[11px] transition ${cls}">
        ${_escHtml(_domainLabel(dom))} <span class="font-mono-tech opacity-80">(${counts[dom]})</span>
      </button>`;
    }).join('');

    const rowsHtml = filtered.length === 0
      ? `<tr><td colspan="5" class="py-8 px-4 text-center text-xs" style="color:var(--text-muted,#64748b);">${_tr('ไม่พบเอกสารอ้างอิงที่ตรงกับเงื่อนไขการค้นหา', 'No primary references match your search filter.')}</td></tr>`
      : filtered.map(ref => `
        <tr id="em-ref-${ref.id}" class="border-t transition" style="border-color:var(--border-color,#e2e8f0);">
          <td class="py-3 px-3 align-top font-mono-tech text-xs font-semibold whitespace-nowrap" style="color:var(--accent-teal,#0f766e);">[${ref.id}]</td>
          <td class="py-3 px-3 align-top text-xs min-w-[220px]">
            <div class="font-medium leading-snug" style="color:var(--text-heading,#0f172a);">
              <a href="${_escHtml(ref.url)}" target="_blank" rel="noopener noreferrer" class="hover:underline inline-flex items-baseline gap-1">
                <span>${_escHtml(ref.title)}</span>
                <span class="shrink-0" style="color:var(--accent-teal,#0f766e);">${SVG_EXT}</span>
              </a>
            </div>
            <div class="mt-0.5 text-[11px]" style="color:var(--text-muted,#64748b);">
              ${_escHtml(ref.authors)} · <span class="font-mono-tech">${ref.year}</span> · <em>${_escHtml(ref.venue)}</em>
            </div>
          </td>
          <td class="py-3 px-3 align-top whitespace-nowrap">
            <span class="font-mono-tech text-[10.5px] px-2 py-0.5 rounded-md border" style="background:var(--bg-recessed,#f1f5f9);border-color:var(--border-color,#e2e8f0);color:var(--text-body,#334155);">
              ${_escHtml(_domainLabel(ref.domain))}
            </span>
          </td>
          <td class="py-3 px-3 align-top font-mono-tech text-[11px] leading-snug" style="color:var(--text-body,#334155);">
            ${_escHtml(ref.metric)}
          </td>
          <td class="py-3 px-3 align-top text-right whitespace-nowrap">
            <button type="button" data-em-copy="${ref.id}" class="pub-export-btn" title="Copy BibTeX">
              ${SVG_COPY}
              <span>${_tr('คัดลอก BibTeX', 'Copy BibTeX')}</span>
            </button>
          </td>
        </tr>
      `).join('');

    root.innerHTML = `
      <div class="mt-6 pt-6 border-t space-y-4" style="border-color:var(--border-color,#e2e8f0);">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <span class="font-mono-tech text-[11px] font-semibold uppercase tracking-wider" style="color:var(--accent-teal,#0f766e);">
              ${_tr('ตารางหลักฐานงานวิจัยและระบบส่งออก BibTeX', 'Evidence Matrix & BibTeX Registry')}
            </span>
            <h3 class="text-base sm:text-lg font-medium mt-0.5" style="color:var(--text-heading,#0f172a);">
              ${_tr('คลังเอกสารอ้างอิงปฐมภูมิครบชุด (35 Primary Citations · 1992–2026)', 'Complete Primary Literature Evidence Matrix (35 Citations · 1992–2026)')}
            </h3>
            <p class="text-xs mt-0.5" style="color:var(--text-muted,#64748b);">
              ${_tr('ค้นหา กรองตามสาขา คัดลอก BibTeX รายฉบับ หรือดาวน์โหลดไฟล์ .bib สำหรับ LaTeX / Overleaf', 'Search, filter by domain, copy per-paper BibTeX, or download .bib bundles for LaTeX / Overleaf.')}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button id="em-btn-dl-filtered" type="button" class="pub-export-btn">
              ${SVG_DOWNLOAD}
              <span>${_tr('ดาวน์โหลดที่กรอง (.bib)', 'Download Filtered (.bib)')}</span>
              <span class="font-mono-tech opacity-80">(${filtered.length})</span>
            </button>
            <button id="em-btn-dl-all" type="button" class="px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 pill-active transition">
              ${SVG_DOWNLOAD}
              <span>${_tr('ดาวน์โหลดทั้งหมด 35 รายการ (.bib)', 'Download All 35 (.bib)')}</span>
            </button>
          </div>
        </div>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="relative flex-1 max-w-md">
            <input
              id="em-search-input"
              type="search"
              value="${_escHtml(state.query)}"
              placeholder="${_escHtml(_tr('ค้นหาผู้แต่ง ปี วารสาร ตัวชี้วัด หรือรหัสอ้างอิง...', 'Search authors, year, venue, metric, or ref #...'))}"
              class="w-full px-3.5 py-2 rounded-xl text-xs border focus:outline-none"
              style="background:var(--bg-subtle,#f8fafc);border-color:var(--border-color,#e2e8f0);color:var(--text-heading,#0f172a);"
            />
          </div>
          <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Domain filter">
            ${filterButtonsHtml}
          </div>
        </div>

        <div class="flex items-center justify-between text-[11px] font-mono-tech" style="color:var(--text-muted,#64748b);">
          <span>${_tr(`แสดง ${filtered.length} จาก ${PRIMARY_REFS.length} รายการ`, `Showing ${filtered.length} of ${PRIMARY_REFS.length} primary references`)}</span>
          <span id="em-status-msg" style="color:var(--accent-teal,#0f766e);"></span>
        </div>

        <div class="overflow-x-auto rounded-xl border" style="border-color:var(--border-color,#e2e8f0);background:var(--bg-card,#ffffff);">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="text-[11px] font-mono-tech uppercase tracking-wider" style="background:var(--bg-subtle,#f8fafc);color:var(--text-muted,#64748b);">
                <th class="py-2.5 px-3 font-medium">#</th>
                <th class="py-2.5 px-3 font-medium">${_tr('งานวิจัย / ผู้แต่ง / แหล่งตีพิมพ์', 'Paper / Authors / Venue')}</th>
                <th class="py-2.5 px-3 font-medium">${_tr('สาขา', 'Domain')}</th>
                <th class="py-2.5 px-3 font-medium">${_tr('ตัวชี้วัดหลัก (Benchmark Metric)', 'Benchmark Metric')}</th>
                <th class="py-2.5 px-3 font-medium text-right">BibTeX</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Bind search input (preserve focus & caret when typing)
    const searchEl = root.querySelector('#em-search-input');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        state.query = e.target.value;
        const pos = e.target.selectionStart;
        renderMatrix();
        const nextInput = root.querySelector('#em-search-input');
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    // Bind domain filters
    root.querySelectorAll('[data-em-domain]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.domain = btn.getAttribute('data-em-domain') || 'all';
        renderMatrix();
      });
    });

    // Bind per-paper Copy BibTeX
    root.querySelectorAll('[data-em-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const refId = parseInt(btn.getAttribute('data-em-copy'), 10);
        const ref = PRIMARY_REFS.find(r => r.id === refId);
        if (!ref) return;
        _copyTextToClipboard(ref.bibtex).then(() => {
          const orig = btn.innerHTML;
          btn.innerHTML = `${SVG_COPY}<span>${_tr('คัดลอกแล้ว', 'Copied')}</span>`;
          btn.style.borderColor = 'var(--accent-teal, #0f766e)';
          btn.style.color = 'var(--accent-teal, #0f766e)';
          const status = root.querySelector('#em-status-msg');
          if (status) {
            status.textContent = _tr(`คัดลอก BibTeX [${ref.id}] แล้ว`, `Copied BibTeX for [${ref.id}]`);
          }
          setTimeout(() => {
            btn.innerHTML = orig;
            btn.style.borderColor = '';
            btn.style.color = '';
          }, 2000);
        });
      });
    });

    // Bind Download All (.bib)
    const btnDlAll = root.querySelector('#em-btn-dl-all');
    if (btnDlAll) {
      btnDlAll.addEventListener('click', () => {
        _downloadTextFile('neurochemical-biosensors-all-35-refs.bib', formatBibtexBundle(PRIMARY_REFS), 'application/x-bibtex;charset=utf-8;');
        const status = root.querySelector('#em-status-msg');
        if (status) {
          status.textContent = _tr('ดาวน์โหลดไฟล์ .bib ทั้งหมด 35 รายการแล้ว', 'Downloaded all 35 references (.bib).');
        }
      });
    }

    // Bind Download Filtered (.bib)
    const btnDlFiltered = root.querySelector('#em-btn-dl-filtered');
    if (btnDlFiltered) {
      btnDlFiltered.addEventListener('click', () => {
        const subset = getFilteredRefs();
        if (subset.length === 0) return;
        const slug = state.domain === 'all' ? 'filtered' : state.domain;
        _downloadTextFile(`neurochemical-biosensors-${slug}-${subset.length}refs.bib`, formatBibtexBundle(subset), 'application/x-bibtex;charset=utf-8;');
        const status = root.querySelector('#em-status-msg');
        if (status) {
          status.textContent = _tr(`ดาวน์โหลดไฟล์ .bib (${subset.length} รายการ) แล้ว`, `Downloaded ${subset.length} filtered references (.bib).`);
        }
      });
    }
  }

  renderMatrix();

  if (typeof i18nRefreshHooks !== 'undefined' && Array.isArray(i18nRefreshHooks)) {
    i18nRefreshHooks.push(renderMatrix);
  }
}

// =========================================================================
// 4. Publication Tools: 300-DPI PNG Chart Export + Simulator Permalink
// =========================================================================
const SIM_PARAM_MAP = [
  { key: 'rate', id: 'input-scan-rate' },
  { key: 'cdl',  id: 'input-cdl' },
  { key: 'conc', id: 'input-conc' },
  { key: 'k0',   id: 'input-k0' },
  { key: 'freq', id: 'dbs-freq-slider' },
  { key: 'pw',   id: 'dbs-pw-slider' },
  { key: 'curr', id: 'dbs-curr-slider' }
];

function buildPermalinkUrl() {
  const url = new URL(window.location.href);
  const params = new URLSearchParams();
  const lang = (typeof currentLang !== 'undefined') ? currentLang : (document.documentElement.lang || 'th');
  params.set('lang', lang);

  SIM_PARAM_MAP.forEach(({ key, id }) => {
    const el = document.getElementById(id);
    if (el && el.value !== '') {
      params.set(key, String(el.value));
    }
  });

  url.search = params.toString();
  return url.toString();
}

function _restoreSimulatorParamsFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const urlLangParam = params.get('lang');
  if ((urlLangParam === 'en' || urlLangParam === 'th') && typeof setLanguage === 'function') {
    if (typeof currentLang === 'undefined' || currentLang !== urlLangParam) {
      setLanguage(urlLangParam);
    }
  }

  SIM_PARAM_MAP.forEach(({ key, id }) => {
    const raw = params.get(key);
    if (raw === null || raw === '') return;
    const el = document.getElementById(id);
    if (!el) return;
    const num = parseFloat(raw);
    if (!Number.isFinite(num)) return;

    const min = el.min !== '' ? parseFloat(el.min) : -Infinity;
    const max = el.max !== '' ? parseFloat(el.max) : Infinity;
    const clamped = Math.min(max, Math.max(min, num));
    el.value = String(clamped);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function _getActiveParamCaption(canvasId) {
  const v = (id) => {
    const el = document.getElementById(id);
    return el ? el.value : null;
  };
  if (canvasId === 'fscvRawChart' || canvasId === 'fscvSubChart') {
    const rate = v('input-scan-rate');
    const cdl = v('input-cdl');
    const conc = v('input-conc');
    const k0 = v('input-k0');
    if (rate && cdl && conc && k0) {
      return `Parameters: v = ${rate} V/s · C_dl = ${cdl} nF · [DA] = ${conc} nM · k0 = ${k0} cm/s`;
    }
  }
  if (canvasId === 'noiseBreakdownChart') {
    const cdl = v('calc-slider-cdl');
    const ibias = v('calc-slider-ibias');
    const vnop = v('calc-slider-vnop');
    if (cdl && ibias && vnop) {
      return `Parameters: C_dl = ${cdl} nF · I_bias = ${ibias} nA · v_n,op = ${vnop} nV/rtHz · BW = 5 kHz`;
    }
  }
  return '';
}

function _extractCardTitle(canvas) {
  const card = canvas.closest('.clinical-card') || canvas.parentElement?.parentElement;
  if (card) {
    const heading = card.querySelector('h3, h4, h2');
    if (heading && heading.textContent.trim()) {
      return heading.textContent.replace(/\s+/g, ' ').trim();
    }
  }
  return canvas.id || 'Figure';
}

function _applyTemporaryLightColors(chart) {
  const saved = [];
  const opts = chart.options || {};

  // Save & set light editorial scale colors
  if (opts.scales) {
    Object.keys(opts.scales).forEach(axisKey => {
      const axis = opts.scales[axisKey];
      if (!axis) return;
      const snap = { axisKey };
      if (axis.grid) {
        snap.gridColor = axis.grid.color;
        axis.grid.color = '#e2e8f0';
      }
      if (axis.ticks) {
        snap.tickColor = axis.ticks.color;
        axis.ticks.color = '#334155';
      }
      if (axis.title) {
        snap.titleColor = axis.title.color;
        axis.title.color = '#0f172a';
      }
      saved.push(snap);
    });
  }

  let savedLegendColor = null;
  if (opts.plugins && opts.plugins.legend && opts.plugins.legend.labels) {
    savedLegendColor = opts.plugins.legend.labels.color;
    opts.plugins.legend.labels.color = '#0f172a';
  }

  chart.update('none');

  return () => {
    saved.forEach(snap => {
      const axis = opts.scales[snap.axisKey];
      if (!axis) return;
      if (axis.grid && 'gridColor' in snap) axis.grid.color = snap.gridColor;
      if (axis.ticks && 'tickColor' in snap) axis.ticks.color = snap.tickColor;
      if (axis.title && 'titleColor' in snap) axis.title.color = snap.titleColor;
    });
    if (opts.plugins && opts.plugins.legend && opts.plugins.legend.labels) {
      opts.plugins.legend.labels.color = savedLegendColor;
    }
    chart.update('none');
  };
}

function exportChart300Dpi(canvas) {
  if (!canvas) return;
  const chart = (typeof Chart !== 'undefined' && typeof Chart.getChart === 'function')
    ? Chart.getChart(canvas)
    : null;

  const isDark = document.documentElement.classList.contains('dark');
  const restoreTheme = (chart && isDark) ? _applyTemporaryLightColors(chart) : null;

  try {
    // Target ~300 DPI editorial figure width (2400 px for 8-inch print column)
    const targetWidth = 2400;
    const padX = 110;
    const headerH = 195;
    const footerH = 110;
    const srcW = Math.max(canvas.width, 1);
    const srcH = Math.max(canvas.height, 1);
    const drawW = targetWidth - padX * 2;
    const drawH = Math.round(drawW * (srcH / srcW));
    const targetHeight = headerH + drawH + footerH;

    const out = document.createElement('canvas');
    out.width = targetWidth;
    out.height = targetHeight;
    const ctx = out.getContext('2d');

    // Pure white editorial canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    // Top deep-teal editorial accent bar
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, targetWidth, 12);

    // Subtle outer border
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, targetWidth - 3, targetHeight - 3);

    // Header: Title + Subtitle / Parameters
    const title = _extractCardTitle(canvas);
    const paramCaption = _getActiveParamCaption(canvas.id);

    ctx.fillStyle = '#0f766e';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('NEUROCHEMICAL BIOSENSORS & CMOS POTENTIOSTATS · 300-DPI FIGURE', padX, 66);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 40px "Inter", "Prompt", sans-serif';
    ctx.fillText(title, padX, 120, drawW);

    if (paramCaption) {
      ctx.fillStyle = '#475569';
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.fillText(paramCaption, padX, 162, drawW);
    }

    // Divider line
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, headerH - 14);
    ctx.lineTo(targetWidth - padX, headerH - 14);
    ctx.stroke();

    // High-DPI Chart draw
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, padX, headerH, drawW, drawH);

    // Footer divider + citation line
    const footY = headerH + drawH + 28;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, footY);
    ctx.lineTo(targetWidth - padX, footY);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '400 22px "Inter", "Prompt", sans-serif';
    ctx.fillText(
      'Source: Krobbang, C. (2026) — Implantable Neurochemical Biosensors & CMOS Potentiostats Synthesis',
      padX,
      footY + 40,
      drawW - 340
    );

    ctx.fillStyle = '#475569';
    ctx.font = '500 21px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`300 DPI · ${new Date().toISOString().slice(0, 10)}`, targetWidth - padX, footY + 40);
    ctx.textAlign = 'left';

    const dataUrl = out.toDataURL('image/png', 1.0);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `figure-${canvas.id || 'chart'}-300dpi.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    if (restoreTheme) restoreTheme();
  }
}

let _pubToolsInitialized = false;

function initPublicationTools() {
  _injectRefsExportStyles();
  _restoreSimulatorParamsFromUrl();

  // 1. Attach restrained "Export 300-DPI PNG" button onto every Chart.js canvas card
  function attachChartExportButtons() {
    const canvases = document.querySelectorAll('canvas');
    canvases.forEach(canvas => {
      if (!canvas.id || canvas.id === 'wsColorPlotCanvas') return;
      const isChartBox = Boolean(canvas.closest('.chart-box, .chart-box-sm'));
      const hasChartInstance = (typeof Chart !== 'undefined' && typeof Chart.getChart === 'function' && Boolean(Chart.getChart(canvas)));
      if (!isChartBox && !hasChartInstance) return;

      const wrapper = canvas.closest('.chart-box, .chart-box-sm') || canvas.parentElement;
      if (!wrapper || !wrapper.parentElement) return;
      const existingBtn = wrapper.parentElement.querySelector(`[data-export-canvas="${canvas.id}"]`);
      if (existingBtn) {
        const labelSpan = existingBtn.querySelector('[data-pub-label]');
        if (labelSpan) labelSpan.textContent = _tr('ส่งออก 300-DPI PNG', 'Export 300-DPI PNG');
        return;
      }

      const bar = document.createElement('div');
      bar.className = 'flex items-center justify-end mt-2';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pub-export-btn';
      btn.setAttribute('data-export-canvas', canvas.id);
      btn.innerHTML = `${SVG_DOWNLOAD}<span data-pub-label>${_tr('ส่งออก 300-DPI PNG', 'Export 300-DPI PNG')}</span>`;
      btn.addEventListener('click', () => exportChart300Dpi(canvas));

      bar.appendChild(btn);
      wrapper.insertAdjacentElement('afterend', bar);
    });
  }

  // 2. Attach "Copy Permalink" button (uses #btn-copy-permalink if present, else mounts in header toolbar)
  function attachPermalinkButton() {
    let btn = document.getElementById('btn-copy-permalink');
    if (!btn) {
      const glossaryBtn = document.getElementById('btn-open-glossary');
      const mountParent = glossaryBtn ? glossaryBtn.parentElement : null;
      if (mountParent) {
        btn = document.createElement('button');
        btn.id = 'btn-copy-permalink';
        btn.type = 'button';
        btn.className = 'px-2.5 py-1.5 rounded-lg pill-inactive text-xs transition inline-flex items-center gap-1.5';
        mountParent.insertBefore(btn, glossaryBtn.nextSibling);
      }
    }
    if (!btn) return;

    const updatePermalinkLabel = () => {
      btn.innerHTML = `${SVG_LINK}<span>${_tr('คัดลอกลิงก์ค่าจำลอง', 'Copy Permalink')}</span>`;
      btn.setAttribute('title', _tr('คัดลอก URL พร้อมพารามิเตอร์เครื่องจำลองปัจจุบัน', 'Copy shareable URL with current simulator parameters'));
    };
    updatePermalinkLabel();

    if (!btn.dataset.permalinkBound) {
      btn.dataset.permalinkBound = '1';
      btn.addEventListener('click', () => {
        const permalink = buildPermalinkUrl();
        try {
          window.history.replaceState(null, '', permalink);
        } catch (_) {}
        _copyTextToClipboard(permalink).then(() => {
          btn.innerHTML = `${SVG_LINK}<span>${_tr('คัดลอกลิงก์แล้ว', 'Permalink Copied')}</span>`;
          btn.style.borderColor = 'var(--accent-teal, #0f766e)';
          btn.style.color = 'var(--accent-teal, #0f766e)';
          setTimeout(() => {
            btn.style.borderColor = '';
            btn.style.color = '';
            updatePermalinkLabel();
          }, 2200);
        });
      });
    }
  }

  attachChartExportButtons();
  attachPermalinkButton();

  if (!_pubToolsInitialized) {
    _pubToolsInitialized = true;
    if (typeof i18nRefreshHooks !== 'undefined' && Array.isArray(i18nRefreshHooks)) {
      i18nRefreshHooks.push(() => {
        attachChartExportButtons();
        attachPermalinkButton();
      });
    }
  }
}

// Expose public API on window for classic script integration
if (typeof window !== 'undefined') {
  window.PRIMARY_REFS = PRIMARY_REFS;
  window.initEvidenceMatrix = initEvidenceMatrix;
  window.initPublicationTools = initPublicationTools;
  window.exportChart300Dpi = exportChart300Dpi;
  window.buildPermalinkUrl = buildPermalinkUrl;
  window.formatBibtexBundle = formatBibtexBundle;
}
