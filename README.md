# Maurits Deman — Validation Bench

Personal engineering and academic portfolio for **Maurits Deman** — Memory Validation Engineer at AMD, UT Austin MSE ECE (`4.0 GPA`) & BS ECE / BA Plan II Honors (*Phi Beta Kappa*).

Live site: [https://mauritsdeman.vercel.app](https://mauritsdeman.vercel.app)

## Architecture

- **Framework**: Next.js 14 App Router (`TypeScript`, `Tailwind CSS`)
- **2D Oscilloscope**: A raw WebGL screen (`src/components/scope/`) in a CSS instrument bezel, with a device-under-test card beneath it
- **3D Power-On Intro**: A DDR5 memory module sends out a noisy signal that settles into the clean DDR5 eye diagram. Built with React Three Fiber (`@react-three/fiber`) and `three` with zero-network `RoomEnvironment` IBL lighting, and loaded only when the intro plays (`src/components/intro/`). It plays once per browser session; `?intro=1` forces it and `?intro=0` turns it off
- **Real KiCad Hardware Artifact**: The NFC PCB card images were rendered from `public/models/business-card-pcb.glb`, exported directly from Maurits's `BusinessCard.kicad_pcb` (`85.6 mm × 53.98 mm` ISO/IEC 7810 ID-1 13.56 MHz NFC board with ENIG gold antenna loop, `ST25DV04K` dynamic tag IC, and front/back silkscreen & copper artwork)
- **Live GLSL Oscilloscope Shaders**:
  - `CH1`: DDR5 / LPDDR5 Eye Diagram with JEDEC diamond mask
  - `CH2`: 13.56 MHz `|S11|` Return-Loss Notch & NFC H-Field Radar
  - `CH3`: MEMS Acoustic FFT + Scrolling Waterfall Spectrogram
  - `CH4`: SofaOS 10-Foot TV Focus Matrix + HDMI-CEC `0x82` PWM Bus
  - `CH5`: Arrakis Standing Desert Harmonic Interference Waves
- **Plan II Honors Monograph Reader**: Server-parsed interactive edition of *Orientalism in Dune: A Literary Analysis of the Use of Orientalism and Orientalist Tropes in Frank Herbert's Dune* (`public/Final Draft.txt` + downloadable `public/Final Draft.pdf`)

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build & Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
node scripts/check-render.mjs http://localhost:3000 render   # headless Chrome screenshot and console check
```
