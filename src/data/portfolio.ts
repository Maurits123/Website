export type ChapterId = 'profile' | 'experience' | 'projects' | 'thesis' | 'contact'

export type OscilloscopeMode = 0 | 1 | 2 | 3 | 4

export type DutCartridgeId =
  | 'ddr-module'
  | 'business-card-pcb'
  | 'mems-probe'
  | 'sofa-minipc'
  | 'dune-monograph'

export interface BenchChapter {
  index: number
  code: string
  id: ChapterId
  label: string
  shortLabel: string
  defaultShader: OscilloscopeMode
  defaultDut: DutCartridgeId
  telemetryTitle: string
  telemetryUnit: string
}

export interface ShaderPresetMeta {
  mode: OscilloscopeMode
  code: string
  title: string
  subtitle: string
  channelA: string
  channelB: string
  axisXLabel: string
  axisYLabel: string
  passBadge: string
  formatReadout: (normX: number, normY: number) => {
    primaryLabel: string
    primaryValue: string
    secondaryLabel: string
    secondaryValue: string
    status: string
  }
}

export interface ExperienceItem {
  id: string
  company: string
  role: string
  period: string
  location: string
  statusBadge?: string
  domainTag: string
  shaderMode: OscilloscopeMode
  dut: DutCartridgeId
  summary: string
  highlights: string[]
  instrumentsAndStack: string[]
}

export interface EducationItem {
  id: string
  institution: string
  degree: string
  track: string
  period: string
  gpa: string
  honors: string[]
  details: string[]
}

export interface LeadershipItem {
  organization: string
  role: string
  period: string
  highlights: string[]
}

export interface FeaturedProject {
  id: string
  code: string
  title: string
  subtitle: string
  period: string
  category: string
  dut: DutCartridgeId
  shaderMode: OscilloscopeMode
  dutLabel: string
  keyMetric: string
  summary: string
  problem: string
  architecture: string[]
  validationAndResults: string[]
  tags: string[]
  repoUrl?: string
  liveUrl?: string
  pdfUrl?: string
  internalAnchor?: string
}

export interface CourseworkLab {
  code: string
  title: string
  platform: string
  summary: string
  FocusAreas: string[]
}

export const BENCH_CHAPTERS: BenchChapter[] = [
  {
    index: 0,
    code: '01',
    id: 'profile',
    label: '01 PROFILE',
    shortLabel: 'PROFILE',
    defaultShader: 0,
    defaultDut: 'ddr-module',
    telemetryTitle: 'DDR5-6400 DQ/DQS EYE MARGIN',
    telemetryUnit: 'ps / mV',
  },
  {
    index: 1,
    code: '02',
    id: 'experience',
    label: '02 EXPERIENCE',
    shortLabel: 'EXPERIENCE',
    defaultShader: 0,
    defaultDut: 'ddr-module',
    telemetryTitle: 'ULTRAFLEXPLUS LPDDR5 ATE SHMOO',
    telemetryUnit: '-30% TEST TIME',
  },
  {
    index: 2,
    code: '03',
    id: 'projects',
    label: '03 PROJECTS',
    shortLabel: 'PROJECTS',
    defaultShader: 1,
    defaultDut: 'business-card-pcb',
    telemetryTitle: '13.56 MHz S11 ANTENNA RETURN LOSS',
    telemetryUnit: 'dB / MHz',
  },
  {
    index: 3,
    code: '04',
    id: 'thesis',
    label: '04 THESIS',
    shortLabel: 'THESIS',
    defaultShader: 4,
    defaultDut: 'dune-monograph',
    telemetryTitle: 'STANDING DESERT HARMONIC FIELD',
    telemetryUnit: 'TC 660H // PLAN II',
  },
  {
    index: 4,
    code: '05',
    id: 'contact',
    label: '05 CONTACT',
    shortLabel: 'CONTACT',
    defaultShader: 0,
    defaultDut: 'business-card-pcb',
    telemetryTitle: 'NFC NDEF HANDSHAKE READY',
    telemetryUnit: 'AUSTIN, TX',
  },
]

export const SHADER_PRESETS: Record<OscilloscopeMode, ShaderPresetMeta> = {
  0: {
    mode: 0,
    code: 'SIG-01 // EYE',
    title: 'DDR5 High-Speed Eye Diagram',
    subtitle: 'AMD Systems Memory Validation · NXP i.MX LPDDR5/4/x (-30% ATE test time)',
    channelA: 'CH1 DQ0-7 DIFF',
    channelB: 'CH2 DQS STROBE',
    axisXLabel: 'PHASE OFFSET (UI / ps)',
    axisYLabel: 'VREF THRESHOLD (mV)',
    passBadge: 'MASK PASS',
    formatReadout: (nx, ny) => {
      const ps = ((nx - 0.5) * 78).toFixed(1)
      const mv = Math.round(142 - Math.abs(ny - 0.5) * 68)
      const vref = Math.round((ny - 0.5) * 90)
      return {
        primaryLabel: 'TIMING PROBE',
        primaryValue: `${Number(ps) >= 0 ? '+' : ''}${ps} ps`,
        secondaryLabel: 'EYE HEIGHT / VREF',
        secondaryValue: `${mv} mV (${vref >= 0 ? '+' : ''}${vref} mV)`,
        status: mv > 112 ? 'JEDEC MASK LOCK' : 'MARGIN GUARD',
      }
    },
  },
  1: {
    mode: 1,
    code: 'SIG-02 // S11',
    title: '13.56 MHz S11 Return-Loss & NFC Field',
    subtitle: 'BusinessCardPCB · ST25DV04K Planar Loop Antenna (18 pF AN2972 Match)',
    channelA: 'VNA |S11| LOG MAG',
    channelB: 'H-FIELD 13.56 MHz',
    axisXLabel: 'SWEEP 10.0 – 17.0 MHz',
    axisYLabel: 'RETURN LOSS (dB)',
    passBadge: '-26.4 dB RESONANCE',
    formatReadout: (nx, ny) => {
      const freq = (13.56 + (nx - 0.5) * 1.1).toFixed(2)
      const cap = (18.0 + (0.5 - nx) * 2.8).toFixed(1)
      const s11 = (-26.4 + Math.abs(nx - 0.5) * 24 + (ny - 0.5) * 3).toFixed(1)
      return {
        primaryLabel: 'F_RES / C_TUNE',
        primaryValue: `${freq} MHz (${cap} pF)`,
        secondaryLabel: '|S11| RETURN LOSS',
        secondaryValue: `${s11} dB`,
        status: Number(s11) < -18 ? 'ISO15693 COUPLED' : 'DETUNED Q-SHIFT',
      }
    },
  },
  2: {
    mode: 2,
    code: 'SIG-03 // FFT',
    title: 'MEMS Acoustic Resonance FFT Spectrogram',
    subtitle: 'Watermelon Lovers ECE Capstone · ±0.2 Brix ML Sweetness Prediction',
    channelA: 'MEMS TRANSDUCER',
    channelB: 'ML BRIX MODEL',
    axisXLabel: 'SPECTRUM 80 – 1200 Hz',
    axisYLabel: 'PSD / WATERFALL',
    passBadge: '±0.2 / 7.0 BRIX',
    formatReadout: (nx, ny) => {
      const hz = Math.round(140 + nx * 720)
      const brixScore = (5.4 + (0.5 - Math.abs(nx - 0.38)) * 2.2 + (ny - 0.5) * 0.4).toFixed(2)
      return {
        primaryLabel: 'MODAL CURSOR',
        primaryValue: `${hz} Hz (Q=14.2)`,
        secondaryLabel: 'PREDICTED RIPENESS',
        secondaryValue: `${brixScore} / 7.0 (±0.2)`,
        status: 'ACOUSTIC LOCK',
      }
    },
  },
  3: {
    mode: 3,
    code: 'SIG-04 // CEC',
    title: '10-Foot TV Tile Focus & HDMI-CEC Pulse',
    subtitle: 'SofaOS · NixOS + KDE Plasma Bigscreen Wayland + libcec TV Control',
    channelA: 'WAYLAND D-PAD FOCUS',
    channelB: 'HDMI-CEC 0x82 FRAME',
    axisXLabel: 'TILE MATRIX / 2.4 ms BIT',
    axisYLabel: 'LOGIC 3.3V CEC BUS',
    passBadge: 'SMART HUB INTACT',
    formatReadout: (nx, ny) => {
      const col = Math.min(4, Math.max(1, Math.ceil(nx * 4)))
      const row = ny > 0.5 ? 1 : 2
      const latency = (3.8 + Math.abs(nx - 0.5) * 1.6).toFixed(1)
      return {
        primaryLabel: 'D-PAD TILE FOCUS',
        primaryValue: `SLOT [R${row}:C${col}]`,
        secondaryLabel: 'CEC ACK LATENCY',
        secondaryValue: `${latency} ms (0x82)`,
        status: 'PIPEWIRE 48kHz',
      }
    },
  },
  4: {
    mode: 4,
    code: 'SIG-05 // WAVE',
    title: 'Standing Desert Wave & Harmonic Interference',
    subtitle: 'Orientalism in Frank Herbert’s Dune (Plan II Thesis) & JS-Poll Harmonics',
    channelA: 'PHASE HARMONIC A',
    channelB: 'INTERFERENCE ENVELOPE',
    axisXLabel: 'SPATIAL PHASE λ',
    axisYLabel: 'AMPLITUDE / ENTROPY',
    passBadge: 'SAIDIAN DIALECTIC',
    formatReadout: (nx, ny) => {
      const phase = Math.round(nx * 360)
      const harmonic = (1.0 + ny * 3.0).toFixed(2)
      return {
        primaryLabel: 'PHASE NODAL ANGLE',
        primaryValue: `${phase}° λ`,
        secondaryLabel: 'DISPERSION RATIO',
        secondaryValue: `${harmonic}:1`,
        status: 'COHERENT FIELD',
      }
    },
  },
}

export const DUT_METADATA: Record<
  DutCartridgeId,
  {
    id: DutCartridgeId
    partNumber: string
    name: string
    substrate: string
    dimensions: string
    shaderMode: OscilloscopeMode
    summary: string
  }
> = {
  'ddr-module': {
    id: 'ddr-module',
    partNumber: 'DUT-01 // HBM-DDR5-VAL',
    name: 'Silicon HBM / DDR5 Validation Module',
    substrate: '12-Layer Megtron-6 · Exposed Compute + 4× DRAM Stacks',
    dimensions: '42.0 × 34.0 × 3.8 mm',
    shaderMode: 0,
    summary: '12-layer Megtron-6 module with an exposed compute die and four DRAM stacks.',
  },
  'business-card-pcb': {
    id: 'business-card-pcb',
    partNumber: 'DUT-02 // ST25DV-NFC',
    name: 'NFC BusinessCardPCB (KiCad 10)',
    substrate: 'Matte Black FR-4 ENIG · 3.16 µH Loop + Longhorn/Texas Art',
    dimensions: '85.60 × 53.98 × 1.61 mm',
    shaderMode: 1,
    summary: 'Matte-black FR-4 NFC card with an ENIG loop antenna and ST25DV04K tag.',
  },
  'mems-probe': {
    id: 'mems-probe',
    partNumber: 'DUT-03 // MEMS-FH10B',
    name: 'MEMS Acoustic Sweetness Sensor Probe',
    substrate: 'Anodized Transducer Bell · Piezo/MEMS Front-End PCB',
    dimensions: 'Ø 38.0 × 26.0 mm',
    shaderMode: 2,
    summary: 'Anodized acoustic transducer probe for non-destructive Brix sensing.',
  },
  'sofa-minipc': {
    id: 'sofa-minipc',
    partNumber: 'DUT-04 // X86-CEC-NODE',
    name: 'SofaOS Living-Room HDMI Mini-PC',
    substrate: 'CNC Gunmetal Enclosure · HDMI 2.1 + libcec Bridge',
    dimensions: '112 × 112 × 36 mm',
    shaderMode: 3,
    summary: 'CNC gunmetal HDMI mini-PC running SofaOS with a libcec bridge.',
  },
  'dune-monograph': {
    id: 'dune-monograph',
    partNumber: 'DUT-05 // TC-660H-2025',
    name: 'Orientalism in Dune Clothbound Monograph',
    substrate: 'Linen Spice-Ochre Hardcover · Foil Astrolabe Deboss',
    dimensions: '152 × 229 × 18 mm (42 pp.)',
    shaderMode: 4,
    summary: 'Linen spice-ochre hardcover of the Plan II Dune thesis.',
  },
}

export const PROFILE = {
  name: 'Maurits Deman',
  fullName: 'Maurits Amadeus Deman',
  monogram: 'MD',
  benchSerial: 'MD // BENCH REV 2026.4',
  role: 'Systems Memory Validation Engineer II @ AMD',
  academicHeadline: 'MSE ECE & BA Plan II Honors @ UT Austin',
  location: 'Austin, Texas',
  citizenshipAndLanguages: 'US / EU Dual Citizen · Fluent in English & Dutch · Basic French',
  email: 'maurits.deman@utexas.edu',
  secondaryEmail: 'maurits.deman@gmail.com',
  github: 'https://github.com/Maurits123',
  linkedin: 'https://www.linkedin.com/in/maurits-deman/',
  siteUrl: 'https://mauritsdeman.vercel.app',
  formspreeEndpoint: 'https://formspree.io/f/xpwgkqkp',
  resumePath: '/Maurits Deman Resume.pdf',
  thesisPdfPath: '/Final Draft.pdf',
  heroSummary:
    'Hardware and systems engineer validating high-speed DDR memory subsystems at AMD while completing a 4.0-GPA Master’s in Integrated Circuits & Systems at UT Austin. Trained simultaneously in nanoelectronics and Plan II Honors humanities—equally at home characterizing picosecond eye margins on Teradyne ATE, laying out resonant 13.56 MHz PCBs, or dissecting postcolonial philosophy in Frank Herbert’s Dune.',
  heroMetrics: [
    {
      label: 'CURRENT BENCH',
      value: 'AMD',
      detail: 'Systems Memory Validation II',
    },
    {
      label: 'NXP DDR ATE GAIN',
      value: '-30%',
      detail: 'Test time on 2/5 core DDR suites',
    },
    {
      label: 'UT MSE ECE GPA',
      value: '4.00',
      detail: 'ICs & Systems + Phi Beta Kappa',
    },
    {
      label: 'MEMS CAPSTONE',
      value: '±0.2',
      detail: '7-pt Brix ML sweetness error',
    },
  ],
  skillGroups: [
    {
      category: 'Silicon, Memory & ATE Validation',
      items: [
        'DDR5 / LPDDR5 / DDR4 Margining',
        'Teradyne UltraFLEXplus',
        'Advantest ATE',
        'Siemens Veloce Emulation',
        'High-Speed Eye / Shmoo Analysis',
        'Cleanroom & Wafer Probe',
      ],
    },
    {
      category: 'PCB, RF, IC & Hardware Design',
      items: [
        'KiCad 10 Schematic & Layout',
        'Keysight ADS (RF / S11)',
        'Cadence Virtuoso',
        'Verilog RTL & Xilinx Vivado',
        'LTspice / Qspice',
        'MEMS Transducers & 3D CAD',
      ],
    },
    {
      category: 'Systems, Firmware & Automation',
      items: [
        'C / C++ & ARM Cortex-M',
        'Python (DSP, ML, PySide6)',
        'Perl & VBA / VBT ATE Scripting',
        'NixOS / Wayland / Linux',
        'LC-3 Assembly & PLC Ladder Logic',
        'MATLAB, SQL, Flask & TypeScript',
      ],
    },
  ],
  interests: [
    'Semiconductors',
    'High-Speed Memory',
    'FPGAs & IC Design',
    'Quantum Computing',
    'Geopolitics & History',
    'Philosophy & Literature',
    'College Football',
    'Golf',
  ],
}

export const EXPERIENCE: ExperienceItem[] = [
  {
    id: 'amd',
    company: 'AMD',
    role: 'Systems Memory Validation Engineer II',
    period: 'Jun 2026 – Present',
    location: 'Austin, TX',
    statusBadge: 'ACTIVE BENCH',
    domainTag: 'DDR5 / LPDDR5 POST-SILICON',
    shaderMode: 0,
    dut: 'ddr-module',
    summary:
      'Validating next-generation system memory interfaces across AMD platforms—characterizing high-speed DDR signal integrity, voltage/timing eye margins, training firmware, and corner-case stability from silicon bring-up to production qualification.',
    highlights: [
      'Execute post-silicon DDR5/LPDDR5 electrical, protocol, and thermal-voltage margin validation across system boards and DIMM/package topologies.',
      'Correlate oscilloscope eye-diagram measurements, PHY training registers, and stress workloads to isolate root-cause silicon, BIOS/AGESA, and board-routing sensitivities.',
      'Build repeatable Python validation harnesses and telemetry pipelines to accelerate memory qualification across multi-SKU test benches.',
    ],
    instrumentsAndStack: [
      'DDR5 / LPDDR5',
      'System Memory Margining',
      'High-Bandwidth Scopes',
      'Python Automation',
      'Post-Silicon Bring-Up',
    ],
  },
  {
    id: 'nxp',
    company: 'NXP Semiconductors',
    role: 'Mixed-Signal SoC ATE Test Engineer',
    period: 'Summer 2025 – Jun 2026',
    location: 'Austin, TX',
    domainTag: 'i.MX DDR PRODUCTION ATE',
    shaderMode: 0,
    dut: 'ddr-module',
    summary:
      'Owned and optimized production DDR (LPDDR5/DDR4/LPDDR4x) test suites for i.MX and IIoT SoC families on Teradyne UltraFLEXplus testers across 4 silicon products, spanning pre-silicon emulation through high-volume manufacturing.',
    highlights: [
      'Cut DDR production test time by 30% across 2 of 5 major DDR test suites on two new product introductions, directly expanding tester throughput and gross margin.',
      'Partially owned LPDDR5/4/x characterization and production test flows across 4 IIoT/i.MX parts alongside mixed-signal IP blocks on Teradyne UltraFLEXplus.',
      'Leveraged Siemens Veloce hardware emulation to bring up and validate test coverage vectors prior to first silicon arrival.',
      'Authored Python, Perl, and VBA/VBT automation for test vector manipulation, yield/shmoo analysis, and internal engineering workflows across Product, Validation, and DFT teams.',
    ],
    instrumentsAndStack: [
      'Teradyne UltraFLEXplus',
      'i.MX LPDDR5/4/x',
      'Siemens Veloce',
      'Python',
      'Perl',
      'VBA / VBT',
    ],
  },
  {
    id: 'samsung',
    company: 'Samsung Austin Semiconductor',
    role: 'Semiconductor Engineering Intern',
    period: 'May 2024 – Aug 2024',
    location: 'Austin, TX',
    domainTag: 'FAB SENSING & AUTOMATION',
    shaderMode: 2,
    dut: 'mems-probe',
    summary:
      'Engineered custom cleanroom hardware instrumentation and zero-downtime tool automation inside Samsung’s high-volume wafer fabrication facility.',
    highlights: [
      'Designed and deployed a heat-resistant vibration sensor and custom interface PCB directly onto a Tokyo Electron (TEL) fab tool, transmitting real-time vibration telemetry back to engineering offices for DSP diagnostics.',
      'Created an automated BKM data backup routine for Applied Materials (AMAT) Epitaxy tools that archived critical process parameters with zero tool idle time.',
      'Modeled and 3D-printed cleanroom-safe mechanical fixtures in CAD, upgraded equipment ownership databases, interfaced with tool vendors, and contributed PLC ladder logic deployed in the fab.',
    ],
    instrumentsAndStack: [
      'Custom Sensor PCB',
      'TEL & AMAT Epi Tools',
      'Cleanroom Operations',
      'PLC Ladder Logic',
      '3D CADFixtures',
      'Signal Processing',
    ],
  },
]

export const EDUCATION: EducationItem[] = [
  {
    id: 'ut-mse',
    institution: 'The University of Texas at Austin — Cockrell School of Engineering',
    degree: 'M.S.E. in Electrical & Computer Engineering',
    track: 'Integrated Circuits & Systems Track',
    period: 'Aug 2025 – 2027',
    gpa: '4.00 / 4.00',
    honors: ['4.0 Graduate GPA', 'Integrated Circuits & Systems Concentration'],
    details: [
      'Graduate focus on high-speed digital/mixed-signal integrated circuits, computer architecture, memory subsystems, and semiconductor verification.',
    ],
  },
  {
    id: 'ut-undergrad',
    institution: 'The University of Texas at Austin',
    degree: 'B.S. in Electrical & Computer Engineering + B.A. in Plan II Honors',
    track: 'Nanotechnology & Nanoelectronics Core · Minor in History',
    period: 'Aug 2021 – May 2025',
    gpa: '3.7445 / 4.00',
    honors: [
      'Phi Beta Kappa (Texas Alpha — Top 8% of UT Graduating Class)',
      'UT College Scholar (Top 15% in both Engineering & Liberal Arts)',
      'President’s Volunteer Service Gold Award',
    ],
    details: [
      'Dual-degree curriculum pairing Solid-State Devices, IC Nanomanufacturing, Quantum Information Science, and Electromagnetics with Plan II Honors seminars and a 42-page thesis on Frank Herbert’s Dune.',
    ],
  },
]

export const LEADERSHIP: LeadershipItem[] = [
  {
    organization: 'Plan II Consulting',
    role: 'President',
    period: 'Spring 2022 – May 2025',
    highlights: [
      'Led interdisciplinary pro-bono strategy and operations engagements for early-stage Austin companies; authored the analyst training curriculum and mentored incoming cohorts.',
    ],
  },
  {
    organization: 'Dutch School USA / Chaptr House of Education',
    role: 'CTO & Technical Recruiter',
    period: 'Jun 2025 – Present',
    highlights: [
      'Guided technical operations, web/accounting workflows, pricing, and recruitment of 12 tutors and staff from UT Austin and Rice University for an accredited 100+ student national language-education startup.',
    ],
  },
  {
    organization: 'Phi Kappa Psi (Texas Alpha)',
    role: 'Philanthropy Chair & Head of Out-of-State Recruitment',
    period: 'Dec 2022 – Dec 2023',
    highlights: [
      'Coordinated 1,000+ community service hours per semester across ~150 members and raised $10,000+ for Austin Boys & Girls Club and anti-drunk-driving initiatives.',
      'Managed a $70,000 recruitment budget and 30-person team, growing the incoming Fall class by nearly 50% (from 38 to 63 members).',
    ],
  },
]

export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    id: 'sofaos',
    code: 'PRJ-01 // OS',
    title: 'SofaOS',
    subtitle: 'Declarative Living-Room Linux OS & 10-Foot Flatpak App Store',
    period: '2026',
    category: 'Systems / OS / Wayland',
    dut: 'sofa-minipc',
    shaderMode: 3,
    dutLabel: 'DUT-04 // X86-CEC-NODE',
    keyMetric: '10-Foot D-Pad UX + HDMI-CEC',
    summary:
      'Reproducible NixOS appliance operating system turning compact x86-64 HDMI mini-PCs into couch-native TV consoles on KDE Plasma Bigscreen (Wayland)—preserving native Samsung Smart Hub apps via seamless HDMI-CEC input switching.',
    problem:
      'Smart TVs lock power users into sluggish proprietary app ecosystems, while plugging a standard Linux desktop into a 65-inch TV fails the 10-foot couch test due to pointer-centric UIs, broken audio routing, and lost TV remote control.',
    architecture: [
      'Declarative NixOS system configuration booting directly into a Wayland KDE Plasma Bigscreen session with PipeWire low-latency TV audio and Flatpak sandboxing.',
      'Custom 10-foot D-pad Flatpak App Store built in Python 3.13 and PySide6/Qt6 with spatial focus navigation, controller/remote bindings, and curated living-room packages.',
      'Hardware-level libcec HDMI-CEC integration enabling a single Samsung TV remote to navigate SofaOS tiles while retaining instant input-switch return to native Smart Hub streaming.',
    ],
    validationAndResults: [
      'Engineered reproducible Nix VM and bootable ISO builders alongside automated GitHub Actions CI checks (check.yml) and a desktop simulator (preview.cmd).',
      'Authored a structured hardware qualification plan validating wake-from-suspend, 4K60 HDR Wayland compositing, and HDMI-CEC logical address negotiation.',
    ],
    tags: [
      'NixOS',
      'Python 3.13',
      'PySide6 / Qt6',
      'KDE Plasma Bigscreen',
      'Wayland',
      'PipeWire',
      'libcec (HDMI-CEC)',
      'Flatpak',
    ],
    repoUrl: 'https://github.com/Maurits123/SofaOS',
  },
  {
    id: 'business-card-pcb',
    code: 'PRJ-02 // RF-PCB',
    title: 'BusinessCardPCB',
    subtitle: '13.56 MHz Dynamic NFC/RFID KiCad 10 PCB Business Card',
    period: 'May – Jul 2026',
    category: 'RF Hardware / KiCad 10',
    dut: 'business-card-pcb',
    shaderMode: 1,
    dutLabel: 'DUT-02 // ST25DV-NFC',
    keyMetric: '13.56 MHz / 18 pF Tuned Loop',
    summary:
      'Battery-free custom NFC PCB business card co-designed as schematic & layout lead ("Mo", with Luke Elliott), pairing an ST25DV04K dynamic RFID tag IC with an impedance-matched 13.56 MHz planar loop antenna and custom UT Austin / Texas copper artwork.',
    problem:
      'Paper business cards disappear immediately, while off-the-shelf NFC stickers hide the engineering. Designing an FR-4 PCB that harvests smartphone RF energy reliably requires precise planar inductance geometry so copper art does not detune the 13.56 MHz tank.',
    architecture: [
      'Designed around STMicroelectronics ST25DV04K-IER6C3 (UFDFPN-8 / DFN-8) ISO/IEC 15693 dynamic NFC/RFID tag IC with 4-Kbit EEPROM, 1 µF (0402) energy-harvesting storage (C3), and V_EH test pad (TP1).',
      'Calculated and laid out a 3.16 µH multi-turn perimeter ENIG copper planar loop antenna matched with an 18 pF (0402) tuning capacitor (C1) to resonate cleanly at 13.56 MHz following ST AN2972.',
      'Crafted bespoke KiCad 10 matte-black solder-mask, ENIG gold copper, and silkscreen footprints celebrating Austin and personal craft: UT Longhorn, Texas outline, BBQ smoker pit, guitar pedal, and triathlon emblems.',
    ],
    validationAndResults: [
      'Verified loop inductance, Q-factor, and S11 return-loss dip across target 13.56 MHz carrier with documented impedance plots in pcbdesignmethodology/.',
      'Instant tap-to-phone NDEF URI launch with zero battery required; inspectable right now as DUT-02 in the 3D Validation Chuck.',
    ],
    tags: [
      'KiCad 10',
      'ST25DV04K NFC IC',
      '13.56 MHz RF Antenna',
      'Impedance Matching',
      'PCB Layout',
      'DFM / ENIG',
    ],
    repoUrl: 'https://github.com/Maurits123/BusinessCardPCB',
  },
  {
    id: 'watermelon-lovers',
    code: 'PRJ-03 // MEMS-ML',
    title: 'Watermelon Lovers — ECE Honors Capstone',
    subtitle: 'Non-Destructive MEMS Acoustic & ML Sweetness Analyzer',
    period: 'Aug 2024 – May 2025',
    category: 'MEMS / Embedded DSP / ML',
    dut: 'mems-probe',
    shaderMode: 2,
    dutLabel: 'DUT-03 // MEMS-FH10B',
    keyMetric: '±0.2 Error on 7-Pt Brix Scale',
    summary:
      'UT Austin ECE Honors Senior Design Capstone (Project Lead under Dr. Neal Hall, UT Acoustics MEMS Lab). Full-stack hardware/ML instrument that non-destructively predicts internal watermelon sweetness within ±0.2 on a 7-point scale.',
    problem:
      'Agricultural and grocery quality control still relies on destructive Refractometer Brix sampling or subjective hollow-thump tapping. Accurately quantifying internal sugar density without cutting the rind requires repeatable acoustic excitation and low-noise MEMS capture.',
    architecture: [
      'Led end-to-end product architecture across acoustic MEMS transducer coupling, custom analog/digital sensor PCB layout, mechanical enclosure packaging, and embedded C firmware.',
      'Streamed impulse-response time series over UART into a Python DSP feature-extraction pipeline computing modal resonance peaks, damping ratios, spectral centroids, and rind visual cues.',
      'Trained and validated supervised machine-learning regression models surfaced through a clean Flask operator web dashboard.',
    ],
    validationAndResults: [
      'Achieved a validated ±0.2 sweetness prediction accuracy rating on a 7-point scale across physical fruit test cohorts.',
      'Delivered complete hardware prototype, custom PCBs, firmware, ML training notebooks, and stakeholder capstone report for Dr. Neal Hall’s UT Acoustics MEMS Lab.',
    ],
    tags: [
      'MEMS Acoustics',
      'Custom PCB',
      'Embedded C',
      'UART / Python DSP',
      'Machine Learning',
      'Flask',
      'Hardware Packaging',
    ],
    repoUrl: 'https://github.com/spencshis-prog/Watermelon_Lovers_FH10b',
  },
  {
    id: 'js-poll',
    code: 'PRJ-04 // WEB-SYS',
    title: 'JS-Poll — AP Top-25 Simulator',
    subtitle: 'Live Interactive College Football Ballot Compiler & Redis Poll Engine',
    period: 'Sep 2025',
    category: 'Full-Stack Web / Redis',
    dut: 'dune-monograph',
    shaderMode: 4,
    dutLabel: 'DUT-05 // POLL-ENGINE',
    keyMetric: '134 FBS Teams + Live Redis',
    summary:
      'Production Flask + Vanilla JS + Upstash Redis web application simulating the AP College Football Top-25 Poll with fuzzy FBS team validation, Excel (.xlsx) bulk ballot ingestion, weighted Borda point aggregation, and historical poll snapshots.',
    problem:
      'Running community and analytics Top-25 college football polls across dozens of voters in spreadsheets breaks down on team-name typos, duplicate ranks, and manual 25-to-1 Borda score tallying.',
    architecture: [
      'Interactive 25-slot ballot builder supporting all FBS programs with instant client-side duplicate prevention, conference metadata, and fuzzy search.',
      'SheetJS (.xlsx) batch ballot parser allowing commissioners to ingest multi-voter spreadsheets in one click.',
      'Serverless Flask backend backed by Upstash Redis on Vercel for atomic ballot storage, consensus Top-25 leaderboard compilation, first-place vote tallies, and historical poll tracking.',
    ],
    validationAndResults: [
      'Deployed live on Vercel with sub-100ms Redis leaderboard reads and zero-config voter onboarding.',
    ],
    tags: [
      'Python',
      'Flask',
      'Upstash Redis',
      'JavaScript',
      'SheetJS (.xlsx)',
      'Vercel Serverless',
    ],
    repoUrl: 'https://github.com/Maurits123/JS-Poll',
    liveUrl: 'https://js-poll.vercel.app/',
  },
]

export const COURSEWORK_LABS: CourseworkLab[] = [
  {
    code: 'LAB-01 // ARM',
    title: 'TM4C123 ARM Cortex-M Embedded Systems',
    platform: 'Bare-Metal C · Keil / Valvano UT ECE',
    summary:
      'Designed real-time SysTick interrupt audio synthesis via resistor-ladder DAC (multi-voice digital piano), SPI ST7735 color LCD drivers, and deterministic finite-state-machine traffic & sensor controllers.',
    FocusAreas: ['Embedded C', 'SysTick ISRs', 'SPI & DAC', 'Finite State Machines'],
  },
  {
    code: 'LAB-02 // EM',
    title: 'MATLAB Electromagnetic Transmission Lines',
    platform: 'MATLAB · RF & Wave Propagation',
    summary:
      'Modeled lossy and lossless high-frequency transmission lines, computing reflection coefficients (Γ), VSWR, S11 return loss, Smith-chart impedance transformations, and dispersive pulse bounce diagrams.',
    FocusAreas: ['MATLAB', 'Transmission Lines', 'Return Loss (S11)', 'Electromagnetics'],
  },
  {
    code: 'LAB-03 // VLSI',
    title: 'Verilog FPGA & Cadence Virtuoso IC Design',
    platform: 'Xilinx Vivado · Cadence Virtuoso · LTspice / Qspice',
    summary:
      'Synthesized synchronous digital logic and FSM pipelines in Verilog on Xilinx FPGAs alongside transistor-level CMOS gate sizing, parasitic delay analysis, and SPICE transient simulations.',
    FocusAreas: ['Verilog RTL', 'Xilinx Vivado', 'Cadence Virtuoso', 'SPICE Simulation'],
  },
  {
    code: 'LAB-04 // ISA',
    title: 'LC-3 Microprocessor Architecture & Assembly',
    platform: 'LC-3 ISA · Low-Level Systems & Java Algorithms',
    summary:
      'Implemented bare-metal assembly routines for in-place record sorting, pointer/linked-structure traversal, memory-mapped I/O routines, plus Java Gale-Shapley stable matching & MST graph benchmarks.',
    FocusAreas: ['LC-3 Assembly', 'Memory Management', 'Gale-Shapley / MST', 'Computer Architecture'],
  },
]
