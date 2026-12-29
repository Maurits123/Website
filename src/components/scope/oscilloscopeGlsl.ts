export const SCOPE_VERTEX_SHADER = /* glsl */ `
  precision highp float;
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`

export const OSCILLOSCOPE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uMode;
  uniform float uPrevMode;
  uniform float uMix;
  uniform vec2 uPointer;
  uniform float uCleanroom;
  uniform float uHandoff;

  float fastTanh(float v) {
    float c = clamp(v, -8.0, 8.0);
    float e2 = exp(2.0 * c);
    return (e2 - 1.0) / (e2 + 1.0);
  }

  float traceLine(float dy, float width) {
    float ad = abs(dy);
    float core = smoothstep(width, width * 0.15, ad);
    float halo = exp(-ad * 34.0) * 0.36;
    return core + halo;
  }

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  float hiss(float x, float seed, float t) {
    return sin(x * 23.0 + seed * 5.1 + t * 17.0) * 0.5
      + sin(x * 51.0 - seed * 2.3 - t * 29.0) * 0.3
      + sin(x * 97.0 + seed * 9.7 + t * 41.0) * 0.2;
  }

  // Mode 0: DDR5 High-Speed Differential Eye Diagram (AMD / NXP ATE)
  // uHandoff adds noise, jitter, and a closed eye that clear as it falls to 0.
  vec3 evalMode0(vec2 uv, vec2 ptr, float t, vec3 colPrimary, vec3 colSecondary, vec3 colPass) {
    vec2 p = uv * 2.0 - 1.0;
    float phaseShift = (ptr.x - 0.5) * 0.42;
    float vrefShift = (ptr.y - 0.5) * 0.34;
    float noise = uHandoff;
    float clean = 1.0 - noise;
    float eyeOpen = (0.64 - abs(ptr.y - 0.5) * 0.24) * mix(1.0, 0.55, noise);

    float x = p.x * 1.18 + phaseShift;
    float y = p.y - vrefShift * 0.35;

    float accum = 0.0;
    float secAccum = 0.0;

    for (int i = 0; i < 8; i++) {
      float fi = float(i);
      float jitter = sin(t * 2.3 + fi * 1.91) * 0.028 + (fi - 3.5) * 0.014;
      jitter += noise * (fi - 3.5) * 0.07 + noise * 0.12 * sin(t * 7.0 + fi * 3.3);
      float amp = eyeOpen * (0.92 + 0.08 * cos(fi * 2.1 + t * 0.9));
      float isi = 0.055 * sin(x * 6.28318 + fi * 1.2);
      if (noise > 0.0) isi += noise * 0.22 * hiss(x, fi, t);

      float waveA = amp * cos(x * 3.14159 + jitter * 3.14159) + isi;
      float waveB = -amp * cos(x * 3.14159 - jitter * 3.14159) - isi;
      float railHi = amp * (0.96 + 0.05 * sin(x * 3.14159 + fi));
      float railLo = -railHi;
      float edgeRise = amp * fastTanh((x + jitter + 0.5) * 4.2) * fastTanh((0.5 - x + jitter) * 4.2) * 1.38;

      accum += traceLine(y - waveA, 0.017) * 0.42;
      accum += traceLine(y - waveB, 0.017) * 0.42;
      if (i < 3) {
        accum += traceLine(y - railHi, 0.014) * 0.28;
        accum += traceLine(y - railLo, 0.014) * 0.28;
        secAccum += traceLine(y - edgeRise, 0.014) * 0.22;
      }
    }

    float dqs = 0.62 * sin(x * 3.14159 - t * 0.6);
    secAccum += traceLine(y - dqs, 0.012) * 0.38;

    vec2 mp = vec2(x, y);
    float diamond = abs(mp.x) / 0.34 + abs(mp.y) / (eyeOpen * 0.56);
    float maskEdge = smoothstep(0.045, 0.008, abs(diamond - 1.0));
    float maskFill = step(diamond, 1.0) * 0.11;

    vec3 outCol = colPrimary * clamp(accum, 0.0, 1.45);
    outCol += colSecondary * clamp(secAccum, 0.0, 0.9) * clean;
    outCol += colPass * (maskEdge * 0.95 + maskFill) * smoothstep(0.55, 1.0, clean);
    if (noise > 0.0) {
      vec2 cell = floor(uv * vec2(320.0, 200.0));
      float grain = fract(sin(dot(cell, vec2(12.9898, 78.233)) + floor(t * 30.0)) * 43758.5453);
      outCol += colPrimary * step(0.93, grain) * 0.35 * noise;
    }
    return outCol;
  }

  // Mode 1: 13.56 MHz S11 Antenna Return-Loss Dip & Coupled NFC Field (BusinessCardPCB)
  vec3 evalMode1(vec2 uv, vec2 ptr, float t, vec3 colPrimary, vec3 colSecondary, vec3 colPass) {
    float f0 = 0.52 + (ptr.x - 0.5) * 0.32;
    float qWidth = 0.055 + abs(ptr.y - 0.5) * 0.035;
    float dx = (uv.x - f0) / qWidth;

    float dipDepth = 0.68 - abs(ptr.x - 0.5) * 0.18;
    float ripple = 0.014 * sin(uv.x * 38.0 - t * 2.2);
    float s11Curve = 0.82 - dipDepth / (1.0 + dx * dx) + ripple;

    float mainTrace = traceLine(uv.y - s11Curve, 0.016);

    float dash = step(0.45, fract(uv.x * 24.0));
    float threshLine = smoothstep(0.008, 0.001, abs(uv.y - 0.56)) * dash * 0.55;

    vec2 markerPos = vec2(f0, 0.82 - dipDepth);
    float md = abs(uv.x - markerPos.x) * 1.4 + abs(uv.y - markerPos.y);
    float marker = smoothstep(0.038, 0.012, md);

    vec2 fieldCenter = vec2(0.80, 0.73);
    float r = length((uv - fieldCenter) * vec2(1.45, 1.0));
    float rings = 0.0;
    if (r < 0.22) {
      float wave = sin(r * 68.0 - t * 5.2);
      rings = smoothstep(0.65, 0.98, wave) * (1.0 - r / 0.22) * 0.85;
    }

    vec3 outCol = colPrimary * mainTrace * 1.25;
    outCol += colSecondary * (threshLine + rings);
    outCol += colPass * marker * 1.3;
    return outCol;
  }

  // Mode 2: MEMS Acoustic Resonance FFT Spectrogram (Watermelon Lovers Capstone)
  vec3 evalMode2(vec2 uv, vec2 ptr, float t, vec3 colPrimary, vec3 colSecondary, vec3 colPass) {
    vec3 outCol = vec3(0.0);

    if (uv.y >= 0.34) {
      float ny = (uv.y - 0.34) / 0.62;
      float shift = (ptr.x - 0.5) * 0.14;
      float gain = 0.85 + ptr.y * 0.30;

      float m1 = 0.78 * exp(-pow((uv.x - (0.24 + shift)) / 0.055, 2.0));
      float m2 = 0.56 * exp(-pow((uv.x - (0.48 + shift * 0.8)) / 0.070, 2.0));
      float m3 = 0.34 * exp(-pow((uv.x - (0.73 + shift * 0.5)) / 0.085, 2.0));
      float noiseFloor = 0.06 + 0.035 * sin(uv.x * 95.0 + t * 7.0) * cos(uv.x * 41.0 - t * 4.0);

      float fft = clamp((m1 + m2 + m3) * gain + noiseFloor, 0.03, 0.94);
      float barMask = step(ny, fft) * (0.18 + 0.32 * ny);
      float fftEdge = traceLine(ny - fft, 0.022);

      float mlCurve = clamp((m1 * 0.92 + m2 * 0.75 + 0.10) * gain, 0.05, 0.92);
      float mlTrace = traceLine(ny - mlCurve, 0.015);

      outCol += colPrimary * (fftEdge * 1.15 + barMask * 0.55);
      outCol += colSecondary * mlTrace * 0.85;
    } else {
      float wy = uv.y / 0.31;
      float scrollT = t * 0.45 - wy * 1.8;
      float shift = (ptr.x - 0.5) * 0.14 + 0.02 * sin(scrollT * 2.0);
      float e1 = exp(-pow((uv.x - (0.24 + shift)) / 0.065, 2.0));
      float e2 = 0.72 * exp(-pow((uv.x - (0.48 + shift * 0.8)) / 0.08, 2.0));
      float e3 = 0.45 * exp(-pow((uv.x - (0.73 + shift * 0.5)) / 0.09, 2.0));
      float pulse = 0.75 + 0.25 * sin(scrollT * 6.0 + uv.x * 8.0);
      float heat = clamp((e1 + e2 + e3) * pulse, 0.0, 1.0);

      outCol += mix(colSecondary * 0.15, colPrimary * 1.1, pow(heat, 1.35));
      outCol += colPass * smoothstep(0.75, 1.0, heat) * 0.55;
      outCol += colSecondary * smoothstep(0.012, 0.002, abs(uv.y - 0.33)) * 0.7;
    }
    return outCol;
  }

  // Mode 3: 10-Foot TV Tile Focus Matrix & HDMI-CEC Pulse Frame (SofaOS)
  vec3 evalMode3(vec2 uv, vec2 ptr, float t, vec3 colPrimary, vec3 colSecondary, vec3 colPass) {
    vec3 outCol = vec3(0.0);

    if (uv.y >= 0.42) {
      int activeCol = int(clamp(floor(ptr.x * 4.0), 0.0, 3.0));
      int activeRow = ptr.y >= 0.5 ? 1 : 0;

      for (int c = 0; c < 4; c++) {
        for (int r = 0; r < 2; r++) {
          vec2 center = vec2(0.16 + float(c) * 0.226, 0.56 + float(r) * 0.24);
          vec2 halfSize = vec2(0.092, 0.088);
          float d = sdRoundedBox(uv - center, halfSize, 0.018);

          bool isFocused = (c == activeCol && r == activeRow);
          float border = smoothstep(0.010, 0.002, abs(d));
          float fill = smoothstep(0.004, -0.010, d);

          if (isFocused) {
            float pulse = 0.82 + 0.18 * sin(t * 5.0);
            outCol += colPrimary * border * 1.35 * pulse;
            outCol += colPrimary * fill * 0.24;
            float innerBar = smoothstep(
              0.006,
              0.0,
              sdRoundedBox(uv - (center - vec2(0.0, 0.035)), vec2(0.055, 0.010), 0.004)
            );
            outCol += colPass * innerBar * 0.9;
          } else {
            outCol += colSecondary * border * 0.42;
            outCol += colSecondary * fill * 0.06;
          }
        }
      }
    } else {
      float bitIdx = floor(mod(uv.x * 14.0 - t * 1.8, 14.0));
      float subBit = fract(uv.x * 14.0 - t * 1.8);

      float bitVal = mod(floor(abs(sin(bitIdx * 12.9898)) * 43758.5453), 2.0);
      float duty = bitVal > 0.5 ? 0.32 : 0.68;
      float highLevel = smoothstep(duty - 0.03, duty + 0.03, subBit);
      float squareY = mix(0.11, 0.30, highLevel);

      float cecTrace = traceLine(uv.y - squareY, 0.015);
      float edgeRiser = (smoothstep(0.04, 0.0, abs(subBit - duty)) + smoothstep(0.04, 0.0, subBit)) *
                        step(0.10, uv.y) * step(uv.y, 0.31);

      outCol += colPass * (cecTrace * 1.1 + edgeRiser * 0.55);
      outCol += colSecondary * smoothstep(0.010, 0.002, abs(uv.y - 0.40)) * 0.65;
    }
    return outCol;
  }

  // Mode 4: Standing Desert Wave & Harmonic Interference (Orientalism in Dune & JS-Poll)
  vec3 evalMode4(vec2 uv, vec2 ptr, float t, vec3 colPrimary, vec3 colSecondary, vec3 colPass) {
    vec3 outCol = vec3(0.0);

    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      float baseLine = 0.14 + fi * 0.115;
      float freq1 = 5.5 + ptr.x * 5.0 + fi * 0.45;
      float freq2 = 8.2 + ptr.y * 4.5 - fi * 0.3;

      float distToPtr = abs(uv.x - ptr.x);
      float envelope = exp(-distToPtr * 2.4) * 0.085 + 0.032;

      float wave =
        sin(uv.x * freq1 - t * 1.35 + fi * 0.85) * envelope +
        cos(uv.x * freq2 + t * 0.95 - fi * 0.55) * (envelope * 0.65);

      float yCurve = baseLine + wave;
      float ridge = traceLine(uv.y - yCurve, 0.013);

      vec3 ridgeCol = mix(colSecondary, colPrimary, fi / 6.0);
      outCol += ridgeCol * ridge * (0.62 + 0.08 * fi);
    }

    float nodalDist = length((uv - ptr) * vec2(1.45, 1.0));
    float nodalRing = smoothstep(0.012, 0.002, abs(nodalDist - (0.09 + 0.015 * sin(t * 3.0))));
    outCol += colPass * nodalRing * 0.75;

    return outCol;
  }

  vec3 evaluateByIndex(float m, vec2 uv, vec2 ptr, float t, vec3 c1, vec3 c2, vec3 c3) {
    vec3 result = vec3(0.0);
    if (m < 0.5) {
      result = evalMode0(uv, ptr, t, c1, c2, c3);
    } else if (m < 1.5) {
      result = evalMode1(uv, ptr, t, c1, c2, c3);
    } else if (m < 2.5) {
      result = evalMode2(uv, ptr, t, c1, c2, c3);
    } else if (m < 3.5) {
      result = evalMode3(uv, ptr, t, c1, c2, c3);
    } else {
      result = evalMode4(uv, ptr, t, c1, c2, c3);
    }
    return result;
  }

  void main() {
    vec3 bgDay = vec3(0.062, 0.072, 0.084);
    vec3 bgDark = vec3(0.028, 0.035, 0.046);
    vec3 bg = mix(bgDay, bgDark, uCleanroom);

    vec3 colAmber = vec3(0.97, 0.63, 0.07);
    vec3 colOrange = vec3(0.86, 0.36, 0.09);
    vec3 colCyan = vec3(0.22, 0.74, 0.97);
    vec3 colEmerald = vec3(0.16, 0.82, 0.54);

    vec3 colPrimary = mix(colAmber, colAmber * 1.08, uCleanroom);
    vec3 colSecondary = mix(vec3(0.32, 0.78, 0.94), colCyan, uCleanroom);
    vec3 colPass = mix(colEmerald, colOrange * 1.15, uCleanroom * 0.35);

    // Analytical 10x8 oscilloscope graticule (works across all WebGL1 & WebGL2 GPUs)
    vec2 gridUv = fract(vUv * vec2(10.0, 8.0));
    float gx = smoothstep(0.035, 0.005, min(gridUv.x, 1.0 - gridUv.x));
    float gy = smoothstep(0.045, 0.006, min(gridUv.y, 1.0 - gridUv.y));
    float minorGrid = max(gx, gy);

    float centerAxisX = smoothstep(0.005, 0.001, abs(vUv.x - 0.5));
    float centerAxisY = smoothstep(0.006, 0.001, abs(vUv.y - 0.5));
    float subTicksX = smoothstep(0.018, 0.004, abs(vUv.y - 0.5)) * step(0.82, fract(vUv.x * 50.0));
    float subTicksY = smoothstep(0.015, 0.004, abs(vUv.x - 0.5)) * step(0.82, fract(vUv.y * 40.0));

    vec3 graticuleCol = mix(vec3(0.22, 0.26, 0.30), vec3(0.14, 0.24, 0.32), uCleanroom);
    vec3 color = bg;
    color += graticuleCol * minorGrid * 0.32;
    color += graticuleCol * (centerAxisX + centerAxisY + subTicksX + subTicksY) * 0.55;

    // One call site keeps the driver from inlining every mode twice.
    float mixAmount = clamp(uMix, 0.0, 1.0);
    vec3 sig = vec3(0.0);
    for (int i = 0; i < 2; i++) {
      float weight = i == 0 ? mixAmount : 1.0 - mixAmount;
      if (weight > 0.0) {
        float mode = i == 0 ? uMode : uPrevMode;
        sig += weight * evaluateByIndex(mode, vUv, uPointer, uTime, colPrimary, colSecondary, colPass);
      }
    }
    color += sig;

    float cursorV = smoothstep(0.0035, 0.0008, abs(vUv.x - uPointer.x)) * step(0.55, fract(vUv.y * 36.0));
    float cursorH = smoothstep(0.0045, 0.0010, abs(vUv.y - uPointer.y)) * step(0.55, fract(vUv.x * 44.0));
    float probeDot = smoothstep(0.016, 0.005, length((vUv - uPointer) * vec2(1.45, 1.0)));
    color += mix(colOrange, colCyan, uCleanroom) * (cursorV * 0.42 + cursorH * 0.42 + probeDot * 0.95) * (1.0 - uHandoff);

    float scanline = 0.97 + 0.03 * sin(vUv.y * 260.0);
    color *= scanline;

    vec2 vig = vUv * (1.0 - vUv);
    float vigFactor = pow(clamp(vig.x * vig.y * 18.0, 0.0, 1.0), 0.22);
    color *= mix(0.68, 1.0, vigFactor);

    gl_FragColor = vec4(color, 1.0);
  }
`