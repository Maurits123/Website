# Validation Bench: work plan for Claude Opus 5.6

Written 2026-12-27, revised the same day. Direction: **retire the 3D oscilloscope console, replace it with a 2D oscilloscope, and move the 3D graphics into a short power-on intro that plays when the site loads.**

Work through one phase per session, top to bottom. Tick the checkboxes and add a line under "Progress log" when a phase is done.

## How to run a session

1. Start Grok in `C:\Users\thoma\Website` and pick **Claude Opus 5.6, high effort**. Medium effort is enough for phase 6 and for content-only edits.
2. Prompt: `Read PLAN.md and do the next unchecked phase.` Start a fresh session for each phase so the context stays small.
3. The dev server should already be running on `http://localhost:3000`. If not, start `npm run dev` as a background job.

## Rules for every phase

- Work on branch `feat/validation-bench-redesign`. Commit at the end of each phase with a clear message. Do not push, merge, or deploy until phase 7, and only after the user says yes.
- After any visual change, run the render check and **look at the screenshots** before calling the phase done. Most bugs here look fine in code and only show on screen.
  ```
  node scripts/check-render.mjs http://localhost:3000 <label>                        # desktop
  node scripts/check-render.mjs http://localhost:3000 <label> --mobile               # 390x844 phone
  node scripts/check-render.mjs http://localhost:3000 <label> --software             # SwiftShader, rules out GPU-driver issues
  node scripts/check-render.mjs http://localhost:3000 <label> --click="MEMS FFT"     # press a UI button first
  node scripts/check-render.mjs "http://localhost:3000/?intro=1" <label> --frames=300,1000,2000,3000,4000   # intro frames
  ```
  Screenshots land in `%TEMP%\website-render\`: `<label>.png`, `<label>-scope.png` (2x zoom of the first canvas on the page), and `<label>-t<ms>.jpg` for each `--frames` time. The script prints console warnings and errors.
- Before committing: `npx tsc --noEmit` and `npm run lint` must pass (both pass today).
- Do not run `npm run build` while the dev server is running; both write to `.next`. Stop the dev server first, build, then restart it.
- Keep the code style of the files you touch. Ask before adding any dependency; `three`, `@react-three/fiber`, `@react-three/drei`, and `framer-motion` are already installed and cover everything here.
- If you use drei's `RoundedBox` anywhere in the intro, keep `radius < height / 2`. Larger radii silently make the box taller than its `args` (this is what hid the old 3D oscilloscope screen).

## Current state (verified 2026-12-27)

- Stack: Next.js 14 App Router, TypeScript, Tailwind, React Three Fiber 8, drei 9.117, three 0.169, framer-motion 10.
- The 3D redesign is one local commit (`65d0a1c`) on `feat/validation-bench-redesign`. It has never been pushed. The live site, https://mauritsdeman.vercel.app, still serves the old `master`.
- Type-check and lint pass. All pages (`/`, `/projects`, `/thesis`, `/about`, `/contact`) load with no console errors.
- The home page (`src/app/page.tsx` → `src/components/ValidationBenchWorkspace.tsx`) is a two-column layout. The editorial chapters are on the left. On the right is a sticky panel that loads `bench3d/ValidationBenchStage.tsx` through `next/dynamic` with `ssr: false`. On phones that panel sits above the intro text.
- `ValidationBenchStage.tsx` contains the HTML chrome (header, SIG and DUT button rows, corner labels, telemetry readout) around an R3F `<Canvas>` that renders `ValidationConsoleScene.tsx`: the 3D console, the oscilloscope plane, and `DutCartridges.tsx`.
- The 3D console is broken today: the oscilloscope screen is buried inside its bezel, and the camera crops the console on desktop and phone. Rather than fix it, we are replacing it.
- Shared state lives in `src/components/BenchContext.tsx`: active chapter (synced from scroll), `shaderMode` (0–4), `activeDut`, `pcbFlipped`, and the probe position (`probeRef`, `updateProbeCoords`). Chapter, shader, and artifact metadata are in `src/data/portfolio.ts` (`BENCH_CHAPTERS`, `SHADER_PRESETS`, `DUT_METADATA`).
- `src/components/bench3d/OscilloscopeShader.ts` holds the GLSL for the five signal modes. It is good and is kept. Only `createOscilloscopeMaterial` (the three.js wrapper) goes away.
- `public/models/business-card-pcb.glb` (574 KB) is a real KiCad export of Maurits's NFC business-card PCB. It becomes the star of the intro.

## Phase 1: Build the 2D oscilloscope

- [x] Done

**Goal.** The right-hand panel becomes a flat, crisp instrument: an HTML/CSS bezel with a screen that runs the existing GLSL on a 2D canvas. There is no 3D scene and no three.js on the main page.

**Do.**
- Create `src/components/scope/ScopeScreen.tsx`: a `<canvas>` that runs `OSCILLOSCOPE_FRAGMENT_SHADER` with raw WebGL (WebGL2, falling back to WebGL1) on one full-screen triangle or quad. Write a tiny vertex shader that passes `vUv`; the shader must not depend on three.js built-ins like `projectionMatrix`. Feed the same uniforms (`uTime`, `uMode`, `uPrevMode`, `uMix`, `uPointer`, `uCleanroom`) from a `requestAnimationFrame` loop, using the same easing the 3D scene used: `uMix` rises at `dt * 3.8`, `uCleanroom` lerps at `dt * 5`, and the pointer lerps at `dt * 12`.
- Size the canvas to its CSS box times `devicePixelRatio` (capped at 2) with a `ResizeObserver`. Pause the loop when the canvas is off screen (`IntersectionObserver`) or the tab is hidden. Freeze `uTime` when `prefers-reduced-motion` is on. Clean up the GL context on unmount.
- Pointer: move over the screen and call `updateProbeCoords(x, 1 - y)` in canvas-relative units. Touch should also probe. Arrow keys nudge the probe while the screen has focus.
- No-WebGL fallback: a static image per mode or a simple Canvas 2D drawing, plus the existing text readout.
- Rewrite `ValidationBenchStage.tsx` (or replace it with `src/components/scope/BenchScope.tsx`) so it keeps the current header, SIG buttons, corner channel labels, probe readout, and telemetry row, but puts `ScopeScreen` in the middle instead of the `<Canvas>`. Style the bezel in CSS, in the Braun-instrument look of the rest of the site: rounded graphite bezel, inset screen, a few real buttons under the screen.
- The physical controls the 3D console had (chapter knob, five keys, cleanroom switch) become real HTML controls: a row of five chapter keys that call `navigateToChapter`, plus the existing cleanroom toggle. They must be keyboard accessible with visible focus states.
- Fix the `X4000: use of potentially uninitialized variable (f_evaluateByIndex)` warning while you are in the shader. Make `evaluateByIndex` set one `vec3` result and return it once, instead of a chain of early returns.
- Update the `next/dynamic` loading placeholder text in `ValidationBenchWorkspace.tsx`; it still says "Initializing 3D Validation Console".

**Done when.**
- The desktop render shows the graticule grid and a bright trace on the screen.
- Each of the five SIG buttons, pressed with `--click`, draws its own picture and the switch cross-fades.
- Cleanroom mode looks right, and one render with `--software` matches.
- The `--mobile` render shows the whole instrument with nothing cropped.
- No console warnings.

## Phase 2: Retire the 3D console code and make the DUT row 2D

- [x] Done

**Do.**
- Delete `bench3d/ValidationConsoleScene.tsx` and `createOscilloscopeMaterial`. Move the GLSL file to `src/components/scope/` if that reads better.
- The DUT buttons (HBM/DDR, NFC PCB, MEMS PROBE, MINI-PC, MONOGRAPH) currently swap 3D cartridges. Replace those with a small 2D "device under test" card beside or under the screen: an image, the part number, and a one-line description from `DUT_METADATA`.
- For the NFC PCB, show front and back renders of the real board, with a CSS 3D flip on click that keeps the `pcbFlipped` behaviour. Make the two PNG renders from the GLB: build a throwaway page (for example `src/app/dev-pcb-render/page.tsx`) that renders the GLB front-on and back-on on a transparent background, capture it with `check-render.mjs`, save the images to `public/images/`, then delete the throwaway page. For the other four artifacts, use simple SVG illustrations in the site's line-art style.
- Remove `DutCartridges.tsx` once nothing imports it. The intro in phase 3 loads the GLB on its own.
- Make sure no main-page module imports `three` or `@react-three/*` any more. Search the imports to confirm.

**Done when.** Every DUT button shows its card. The PCB flips front to back. The home page renders with no `three` import in its chunk; a production build in phase 7 confirms this through the "First Load JS" size. Type-check and lint pass.

## Phase 3: Design the 3D power-on intro (storyboard first)

- [x] Done

**Concept: "From silicon to signal."** When the site first loads, a full-screen 3D scene plays for about 4 seconds, then hands off to the 2D oscilloscope. It tells Maurits's story in one move: a real board he designed powers up, and its signal becomes the trace on his scope.

| Time | What happens |
|---|---|
| 0.0–0.8 s | Dark bench. The real KiCad NFC business card (`business-card-pcb.glb`) fades in under a warm key light, tilted about 25°, rotating slowly. The gold antenna loop catches the light. A small mono caption types in: `MAURITS DEMAN // BENCH REV 2026.4`. |
| 0.8–2.2 s | The camera glides low across the board. A bright amber pulse travels around the antenna loop (an emissive tube or line following the loop), the ST25DV chip's LED wakes, and soft NFC field rings ripple outward, the same look as the scope's 13.56 MHz mode. |
| 2.2–3.4 s | The pulse leaves the board as a glowing line that streaks toward the camera and flattens into a horizontal trace. The camera pulls back, and the trace slides to the exact screen position of the 2D scope, measured with `getBoundingClientRect()` on the scope screen element. |
| 3.4–4.0 s | The 3D overlay dissolves. The 2D scope's first frame shows a matching trace, so the handoff reads as one continuous motion. The left-column content staggers in with framer-motion. |

**Alternatives to show the user if the main concept doesn't land:**
- *Exploded board:* the PCB's layers (copper, solder mask, silkscreen, chip) float apart, hover, then snap together with a click and a flash.
- *Memory stack:* a stylised HBM/DDR die stack assembles layer by layer, for the AMD memory-validation angle. It would need procedural geometry, since there's no model for it.

**Rules the intro must follow:**
- It never blocks the page. The page content is server-rendered underneath, and the intro is a fixed overlay with `aria-hidden="true"` and `pointer-events` only for the skip control. Nothing waits on it for first paint.
- Skippable: a visible "Skip" button; any click, key press, or scroll also skips with a short fade.
- Plays once per browser session (`sessionStorage`). A small "Replay power-on" control in the header or footer plays it again. URL overrides: `?intro=1` forces it and `?intro=0` disables it. The render checks use these.
- Skip it entirely, with just a quick fade-in, when `prefers-reduced-motion` is on, when WebGL is unavailable, or when the GLB hasn't loaded within about 1.5 s.
- Shorter on phones (about 2.5 s), with DPR capped at 1.5 and no shadows.
- Load `three`, R3F, and drei only for the intro, through `next/dynamic` with `ssr: false`, so the main bundle stays light. When the intro finishes, unmount the `<Canvas>` and free the GPU: dispose of geometries, materials, and textures, and call `gl.dispose()` and `gl.forceContextLoss()`.
- The camera framing must adapt to the viewport's aspect ratio. Fit the board to the view rather than using fixed camera numbers; fixed numbers are what cropped the old console.
- Total length: 4.5 s or less on desktop.

**Do in this phase.** Build the intro as a standalone prototype on a throwaway route (`src/app/intro-lab/page.tsx`) so it can be tuned without touching the home page. Capture frames with `--frames=300,800,1500,2200,3000,3600,4200` on desktop and phone, and show them to the user. **Stop and get the user's approval of the look and timing before phase 4.** Offer the alternatives above if they don't like it.

**Done when.** The user has approved the storyboard frames, or has picked an alternative and approved that.

## Phase 4: Wire the intro into the home page

- [x] Done

**Do.**
- Mount the approved intro from `ValidationBenchWorkspace.tsx` (or `layout.tsx` if it should play on any first page visit; ask the user) as a dynamic, client-only overlay.
- Implement the handoff: the intro reads the 2D scope screen's on-screen rectangle, lands its trace there, then signals the scope (through `BenchContext` or a small event) to start showing the matching mode, so the switchover is seamless.
- Implement skip, once-per-session, replay, the `?intro=` overrides, the reduced-motion, no-WebGL, and slow-GLB fallbacks, and GPU cleanup.
- Delete the `intro-lab` route.

**Done when.**
- Frames from `"/?intro=1" --frames=...` match the approved storyboard on desktop and phone.
- After the intro, the scope is live with no visual jump.
- A second load in the same session shows no intro, and `?intro=0` shows none.
- After the intro, the page has exactly one canvas, the scope's. Check this with `document.querySelectorAll('canvas').length`.
- No console warnings.

## Phase 5: Mobile layout and performance

- [x] Done

- On a phone the scope panel appears above the name and intro text. Ask the user whether to keep that order, or put the name first and the scope below it.
- Confirm `prefers-reduced-motion` stops the scope animation and skips the intro.
- In a production build (stop the dev server first), compare the home page's "First Load JS" before and after. The `three` stack should now load only for the intro chunk.
- If the GLB is the slow part of the intro, check whether it can be compressed. Ask before adding tooling such as `gltf-transform`.

## Phase 6: Content pass (medium effort is enough)

- [x] Done

- Read through `src/data/portfolio.ts` and each page for typos, out-of-date facts, broken links, and leftover wording about the "3D console" (for example in `README.md`, the page metadata, and `SHADER_PRESETS` text). Check that `public/Maurits Deman Resume.pdf` and `public/Final Draft.pdf` open from their buttons.
- Check that the contact form still posts to Formspree (`formspreeEndpoint` in `portfolio.ts`). Don't send a real message without asking.

## Phase 7: Ship (only with the user's go-ahead)

- [x] Done

1. Stop the dev server, run `npm run build`, and fix any errors. Restart the dev server.
2. Ask the user, then push `feat/validation-bench-redesign` to `origin` (https://github.com/Maurits123/Website).
3. If Vercel creates a preview deployment for the branch, run the render checks against the preview URL: desktop, phone, and intro frames.
4. After the user approves the preview, merge into `master` so production updates.

## Progress log

- 2026-12-27: Plan written. Found the cause of the old 3D screen bug: `RoundedBox` radius was larger than half the box height.
- 2026-12-27: Direction changed: 2D oscilloscope, with 3D moved into a load-in intro. Old phases for fixing the 3D console were dropped.
- 2026-12-27: Phase 1 done. The home-page panel is now a 2D oscilloscope: raw WebGL screen running the existing GLSL, CSS graphite bezel, HTML chapter keys and cleanroom switch. `evaluateByIndex` writes one result so the old X4000 warning is gone. Old 3D console files stay until phase 2.
- 2026-12-27: Phase 2 done. Deleted the 3D console, cartridges, and three.js shader wrapper. DUT buttons now swap a 2D card under the scope: SVG line art for four artifacts, and front/back GLB renders of the NFC PCB with a CSS flip. Home page no longer imports `three` or `@react-three/*`.
- 2026-12-28: Phase 3 done. The user approved the "from silicon to signal" intro prototype on `/intro-lab`.
- 2026-12-28: Phase 4 done. The intro plays once per session on whichever page a visitor opens first. On the home page its trace lands on the scope and unfolds into the 13.56 MHz S11 curve; on other pages it settles under the header. Replay power-on is in the footer. Removed `/intro-lab`.
- 2026-12-28: Phase 5 done. The user kept the scope above the name on phones. Reduced motion freezes the scope and skips the intro. Home page First Load JS is 120 kB (119 kB at 65d0a1c), and three.js loads only in the intro chunks. The GLB transfers in about 190 KB gzipped, so it needs no compression. Scope and intro shaders now compile in parallel, which removed the long main-thread stalls at startup.
- 2026-12-28: Phase 6 done. Removed leftover 3D console wording, fixed typos, and matched the thesis title and date to the thesis itself. Project links to the bench now keep the chosen device. Both PDFs open and download. Formspree reports that form `xpwgkqkp` does not exist, so the contact form's error now offers a prefilled email.
- 2026-12-28: Phase 7 done. The production build passed and Vercel built a preview of the branch. The preview required a Vercel login, so the render checks ran on a local production build. The user approved merging into master.
