'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { machine } from './machineStore';
import { MILESTONES, PROJECTS } from './story';

/**
 * "One thread": a single fixed canvas behind the Home story.
 *
 * Every point sits at a fixed place `u` (0..1) along ONE unbroken thread. Each
 * scene is just a different curve for that thread, evaluated in the vertex shader,
 * so nothing is computed per particle in JavaScript and tens of thousands of
 * points are cheap. Scroll blends the thread from one curve to the next, head first:
 *
 *   0 tangle   1 one spun thread   2 warp (three bands)   3 weave (timeline)
 *   4 swatches (case studies)   5 cloth with the logo woven in
 *
 * JavaScript only sets a handful of uniforms per frame and pins HTML labels to a
 * few anchor points using the same layout maths as the shader.
 */

const STAGES = 6;

// cloth layout, shared by the shader (injected below) and the label anchors
const WC = 3.2; // cloth width
const HC = 4.0; // cloth height
const NW = 36; // warp threads (12 per band)
const NR = 44; // weft rows
const GAP = 0.24; // space between the three bands in the warp scene
const SW = 1.4; // swatch width
const SH = 0.84; // swatch height
const SX = 0.82; // swatch column offset
const SY = 1.08; // swatch row pitch
const N_SWATCH = 8;

const fl = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`);

const VERT = /* glsl */ `
  #define TAU 6.2831853
  #define PI 3.14159265
  const float WC = ${fl(WC)};
  const float HC = ${fl(HC)};
  const float NW = ${fl(NW)};
  const float NR = ${fl(NR)};
  const float GAP = ${fl(GAP)};
  const float SW = ${fl(SW)};
  const float SH = ${fl(SH)};
  const float SX = ${fl(SX)};
  const float SY = ${fl(SY)};

  attribute float aU;
  attribute vec4 aSeed;
  uniform int uA;
  uniform int uB;
  uniform float uMix;
  uniform float uTime;
  uniform float uGrow;
  uniform float uDrag;
  uniform float uSize;
  uniform float uScalePx;
  uniform float uMaxPx;
  uniform float uSpot;
  uniform float uCols;
  uniform float uLogoOn;
  uniform float uDark;
  uniform float uW[6];
  uniform vec3 uPluck;
  uniform vec3 uPointer;
  uniform vec4 uRip[4];
  uniform sampler2D uLogo;
  uniform vec3 uC0;
  uniform vec3 uC1;
  uniform vec3 uC2;
  uniform vec3 uHi;
  varying vec3 vColor;
  varying float vAlpha;

  // extra brightness and size a scene asks for at this point
  float gLift;

  // 0: one long thread, hopelessly tangled
  vec3 tangle(float u) {
    float a = u * TAU;
    float t = uTime;
    return vec3(
      1.9 * sin(7.0 * a + 0.30 * t) * cos(3.0 * a) + 0.5 * sin(23.0 * a + 0.2 * t),
      1.15 * sin(11.0 * a + 1.0) * cos(2.0 * a + 0.2 * t) + 0.4 * cos(31.0 * a),
      0.9 * sin(5.0 * a + 0.15 * t) * sin(13.0 * a)
    );
  }

  // 1: pulled straight and spun into a two-ply thread
  vec3 spun(float u, vec4 sd) {
    float y = (u - 0.5) * 7.5;
    float ang = u * TAU * 90.0 + uTime * 1.4 + step(0.5, sd.x) * PI;
    float r = 0.07 + 0.025 * sin(u * 60.0);
    float sway = sin(y * 0.8 + uTime * 0.9) * 0.1;
    return vec3(cos(ang) * r + sway + (sd.y - 0.5) * 0.03, y, sin(ang) * r + (sd.z - 0.5) * 0.03);
  }

  // vertical threads; the thread runs up one and down the next, so it stays one line
  vec3 warpAt(float q, float gap, out float j, out float v) {
    float f = clamp(q, 0.0, 0.99999) * NW;
    j = floor(f);
    v = fract(f);
    float vv = mod(j, 2.0) < 0.5 ? v : 1.0 - v;
    float x = (j / (NW - 1.0) - 0.5) * WC + (floor(j / 12.0) - 1.0) * gap;
    return vec3(x, (vv - 0.5) * HC, 0.0);
  }

  // 2: the warp, in three bands (one per service). A band can be plucked like a string.
  vec3 warp(float u) {
    float j; float v;
    vec3 p = warpAt(u, GAP, j, v);
    float band = floor(j / 12.0);
    float amp = band < 0.5 ? uPluck.x : band < 1.5 ? uPluck.y : uPluck.z;
    p.z += sin(v * PI) * sin(uTime * 13.0 + j) * 0.14 * amp;
    gLift += amp * 0.5;
    return p;
  }

  // 3 and 5: woven cloth. First half of the thread is warp, second half is weft.
  // Weft rows above the "fell" are still wound on the shuttle, which rides the last row.
  vec3 cloth(float u, vec4 sd, float grow) {
    float j; float v;
    if (u < 0.5) {
      vec3 p = warpAt(u * 2.0, 0.0, j, v);
      float rowf = (p.y / HC + 0.5) * (NR - 1.0);
      float woven = step(p.y, (grow - 0.5) * HC);
      p.z = 0.035 * cos(PI * j) * cos(PI * rowf) * woven;
      return p;
    }
    float f = clamp((u - 0.5) * 2.0, 0.0, 0.99999) * NR;
    float r = floor(f);
    float w = fract(f);
    float ww = mod(r, 2.0) < 0.5 ? w : 1.0 - w;
    if (r / NR > grow) {
      gLift += 1.0;
      float sx = sin(uTime * 2.4) * WC * 0.5;
      return vec3(sx + (sd.y - 0.5) * 0.16, (grow - 0.5) * HC + (sd.z - 0.5) * 0.05, 0.1);
    }
    float x = (ww - 0.5) * WC;
    float xf = (x / WC + 0.5) * (NW - 1.0);
    return vec3(x, (r / (NR - 1.0) - 0.5) * HC, -0.035 * cos(PI * r) * cos(PI * xf));
  }

  // 4: eight swatches, one per case study, each with its own weave
  vec3 swatches(float u) {
    float f = clamp(u, 0.0, 0.99999) * 8.0;
    float k = floor(f);
    float q = fract(f);
    float rows = 8.0 / uCols;
    vec2 c = vec2((mod(k, uCols) - (uCols - 1.0) * 0.5) * 2.0 * SX, ((rows - 1.0) * 0.5 - floor(k / uCols)) * SY);
    vec2 l;
    if (q < 0.5) {
      float g = q * 2.0 * 16.0;
      float jj = floor(g);
      float vv = mod(jj, 2.0) < 0.5 ? fract(g) : 1.0 - fract(g);
      l = vec2((jj / 15.0 - 0.5) * SW, (vv - 0.5) * SH);
    } else {
      float g = (q - 0.5) * 2.0 * 10.0;
      float rr = floor(g);
      float ww = mod(rr, 2.0) < 0.5 ? fract(g) : 1.0 - fract(g);
      l = vec2((ww - 0.5) * SW, (rr / 9.0 - 0.5) * SH);
    }
    float on = 1.0 - step(0.5, abs(k - uSpot));
    float z = 0.04 * sin(l.x * (9.0 + k * 3.0)) * sin(l.y * (11.0 + k * 2.0)) + on * 0.3;
    gLift += on * 0.8;
    return vec3(c + l * (1.0 + on * 0.06), z);
  }

  // 5: the finished cloth, with the logo raised out of the weave
  vec3 mark(float u, vec4 sd) {
    vec3 p = cloth(u, sd, 1.0);
    vec2 uv = vec2(p.x / 2.7 + 0.5, p.y / 2.7 + 0.5);
    float m = texture2D(uLogo, uv).r * uLogoOn;
    m *= step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    p.z += m * 0.22;
    gLift += m * 1.6;
    return p;
  }

  vec3 scene(int s, float u, vec4 sd) {
    if (s == 0) return tangle(u);
    if (s == 1) return spun(u, sd);
    if (s == 2) return warp(u);
    if (s == 3) return cloth(u, sd, uGrow);
    if (s == 4) return swatches(u);
    return mark(u, sd);
  }

  void main() {
    gLift = 0.0;
    vec3 A = scene(uA, aU, aSeed);
    float liftA = gLift;
    gLift = 0.0;
    vec3 B = scene(uB, aU, aSeed);
    float liftB = gLift;

    // the head of the thread changes first, so you see it travel
    float t = clamp(uMix * 1.6 - aU * 0.6, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 p = mix(A, B, t);
    float lift = mix(liftA, liftB, t);

    // slack in the middle of a change
    float bell = 4.0 * t * (1.0 - t);
    p += vec3(
      sin(aU * 140.0 + uTime * 0.7),
      sin(aU * 90.0 - uTime * 0.6),
      sin(aU * 60.0 + uTime * 0.5)
    ) * bell * 0.22;

    // weight: the thread trails the scroll
    p.y += uDrag * (0.2 + 0.8 * aSeed.x);

    // a finger under the cloth
    vec2 d = p.xy - uPointer.xy;
    float bulge = exp(-dot(d, d) * 2.6) * uPointer.z;
    p.z += bulge * 0.42;
    lift += bulge * 0.9;

    // ripples from taps
    for (int i = 0; i < 4; i++) {
      float age = uTime - uRip[i].z;
      if (age > 0.0 && age < 3.5) {
        vec2 rd = p.xy - uRip[i].xy;
        float l = length(rd) + 1e-4;
        float w = exp(-pow(l - age * 2.6, 2.0) * 2.2) * uRip[i].w * exp(-age * 1.1);
        p.z += w * 0.5;
        p.xy += rd / l * w * 0.12;
        lift += w * 1.2;
      }
    }

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float px = uSize * (1.0 + lift * 0.55) * (0.8 + 0.4 * aSeed.w) * uScalePx / max(0.5, -mv.z);
    gl_PointSize = clamp(px, 1.0, uMaxPx);

    vec3 c = aU < 0.3333 ? uC0 : aU < 0.6666 ? uC1 : uC2;
    c = mix(c, uHi, clamp(lift * 0.45, 0.0, 0.85));
    vColor = c;
    // points smaller than a pixel fade out instead of flickering
    vAlpha = clamp(px * px, 0.15, 1.0) * (uDark > 0.5 ? 0.55 + 0.3 * clamp(lift, 0.0, 1.0) : 0.92);
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float d = dot(c, c);
    if (d > 1.0) discard;
    float a = smoothstep(1.0, 0.25, d) * vAlpha;
    gl_FragColor = vec4(vColor, a);
  }
`;

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

/** The logo as a white-on-black mask the cloth can read, so the mark is woven in. */
function logoMask(src: string): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const S = 256;
        const ar = (img.naturalWidth || 1024) / (img.naturalHeight || 718);
        const cv = document.createElement('canvas');
        cv.width = S;
        cv.height = S;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(null);
        // contain the image, then crop to the drawn pixels so the mark fills the mask
        const w = ar >= 1 ? S : S * ar;
        const h = ar >= 1 ? S / ar : S;
        ctx.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
        const d = ctx.getImageData(0, 0, S, S);
        let x0 = S, x1 = 0, y0 = S, y1 = 0;
        for (let i = 0; i < S * S; i++) {
          const o = i * 4;
          const on = d.data[o + 3] > 140 && d.data[o] + d.data[o + 1] + d.data[o + 2] < 660;
          d.data[o] = d.data[o + 1] = d.data[o + 2] = on ? 255 : 0;
          d.data[o + 3] = 255;
          if (on) {
            const x = i % S, y = (i / S) | 0;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
        if (x1 <= x0 || y1 <= y0) return resolve(null);
        ctx.putImageData(d, 0, 0);
        const out = document.createElement('canvas');
        out.width = S;
        out.height = S;
        const octx = out.getContext('2d');
        if (!octx) return resolve(null);
        octx.fillStyle = '#000';
        octx.fillRect(0, 0, S, S);
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        const k = (S * 0.92) / Math.max(bw, bh);
        octx.drawImage(cv, x0, y0, bw, bh, (S - bw * k) / 2, (S - bh * k) / 2, bw * k, bh * k);
        const tex = new THREE.CanvasTexture(out);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        resolve(tex);
      } catch {
        resolve(null);
      }
    };
    img.src = src;
  });
}

/**
 * Where the thread sits for each scene, worked out from the live viewport so every
 * scene fills the screen on a phone, a laptop or a resized window alike.
 * Returns [scaleX, scaleY, x, y, tiltBack, turn] in world units and radians.
 */
function place(scene: number, vw: number, vh: number, portrait: boolean, cols: number): number[] {
  switch (scene) {
    case 0: // the tangle sprawls across the screen
      return [(vw * 0.43) / 2.4, (vh * (portrait ? 0.2 : 0.27)) / 1.5, 0, vh * 0.12, 0, 0];
    case 1: // one thread, top to bottom
      return [1.3, (vh * 1.15) / 7.5, portrait ? vw * 0.24 : 0, 0, 0, 0];
    case 2: // the warp is strung edge to edge
      return [(vw * 0.86) / (WC + 2 * GAP), (vh * 0.56) / HC, 0, -vh * 0.05, 0, 0];
    case 3: // the cloth, seen from low down
      return [(vw * (portrait ? 0.94 : 0.62)) / WC, (vh * 0.7) / HC, portrait ? 0 : vw * 0.14, -vh * 0.04, -0.5, portrait ? 0.06 : 0.16];
    case 4: {
      const gw = (cols - 1) * 2 * SX + SW;
      const gh = (8 / cols - 1) * SY + SH;
      const u = Math.min((vw * 0.88) / gw, (vh * 0.54) / gh);
      return [u, u, 0, -vh * 0.03, -0.1, 0];
    }
    default: {
      const u = Math.min(vw * 0.86, vh * 0.5) / 2.9;
      return [u, u, 0, vh * 0.14, -0.6, 0];
    }
  }
}

function Thread({ small, reduced, isDark }: { small: boolean; reduced: boolean; isDark: boolean }) {
  const group = useRef<THREE.Group>(null);
  const { invalidate, viewport, camera } = useThree();
  const N = small ? 10000 : 24000;

  const { geo, mat } = useMemo(() => {
    // deterministic scatter
    let seed = 11;
    const rnd = () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const u = new Float32Array(N);
    const sd = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      u[i] = (i + rnd()) / N;
      sd[i * 4] = rnd();
      sd[i * 4 + 1] = rnd();
      sd[i * 4 + 2] = rnd();
      sd[i * 4 + 3] = rnd();
    }
    const geo = new THREE.BufferGeometry();
    // three reads the draw count from "position"; the real positions come from the shader
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aU', new THREE.BufferAttribute(u, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(sd, 4));

    const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    black.needsUpdate = true;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uA: { value: 0 },
        uB: { value: 1 },
        uMix: { value: 0 },
        uTime: { value: 0 },
        uGrow: { value: 0 },
        uDrag: { value: 0 },
        uSize: { value: 0.02 },
        uScalePx: { value: 1000 },
        uMaxPx: { value: small ? 18 : 36 },
        uSpot: { value: 0 },
        uCols: { value: 2 },
        uLogoOn: { value: 0 },
        uDark: { value: 0 },
        uW: { value: [1, 0, 0, 0, 0, 0] },
        uPluck: { value: new THREE.Vector3() },
        uPointer: { value: new THREE.Vector3() },
        uRip: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -99, 0)) },
        uLogo: { value: black as THREE.Texture },
        uC0: { value: new THREE.Color() },
        uC1: { value: new THREE.Color() },
        uC2: { value: new THREE.Color() },
        uHi: { value: new THREE.Color() },
      },
    });
    return { geo, mat };
  }, [N, small]);

  // theme: glowing thread on dark, inked thread on light
  useEffect(() => {
    const un = mat.uniforms;
    un.uDark.value = isDark ? 1 : 0;
    if (isDark) {
      un.uC0.value.set('#2f8fd8');
      un.uC1.value.set('#4cc3f7');
      un.uC2.value.set('#34d399');
      un.uHi.value.set('#ecfeff');
      mat.blending = THREE.AdditiveBlending;
    } else {
      un.uC0.value.set('#125e8a');
      un.uC1.value.set('#197bbd');
      un.uC2.value.set('#0e9f6e');
      un.uHi.value.set('#0b2f47');
      mat.blending = THREE.NormalBlending;
    }
    mat.needsUpdate = true;
    invalidate();
  }, [isDark, mat, invalidate]);

  useEffect(() => {
    let alive = true;
    logoMask('/images/dp.svg').then((tex) => {
      if (!alive || !tex) return;
      mat.uniforms.uLogo.value = tex;
      mat.uniforms.uLogoOn.value = 1;
      invalidate();
    });
    return () => {
      alive = false;
    };
  }, [mat, invalidate]);

  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat]
  );

  const target = useRef(0);
  const raw = useRef(0); // scroll position in scene units, before the hold/change shaping
  const stage = useRef(0);
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0, active: false, a: 0 });
  const taps = useRef<{ x: number; y: number }[]>([]);
  const ripIdx = useRef(0);
  const pluck = useRef([0, 0, 0]);
  const time = useRef(0);
  const timer = useRef<number | null>(null);
  const scrollPos = useRef({ y: 0, prev: 0, vel: 0 });
  const tilt = useRef({ b0: 0, g0: 0, has: false });
  const vec = useMemo(() => new THREE.Vector3(), []);
  const vec2 = useMemo(() => new THREE.Vector3(), []);
  const inv = useMemo(() => new THREE.Matrix4(), []);

  // scroll -> continuous stage value from the [data-stage] sections; pointer, touch and tilt input
  useEffect(() => {
    let raf = 0;
    const compute = () => {
      raf = 0;
      const track = document.querySelector<HTMLElement>('[data-story]');
      if (!track) return;
      const r = track.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      // each scene holds, then changes into the next; the last one gets extra room at the end
      const x = clamp01(-r.top / span) * (STAGES - 1 + 0.5);
      const i = Math.min(Math.floor(x), STAGES - 1);
      const s = i >= STAGES - 1 ? STAGES - 1 : i + clamp01((x - i - 0.3) / 0.55);
      raw.current = x;
      target.current = s;
      machine.setStage(Math.round(s));
      invalidate();
    };
    const onScroll = () => {
      scrollPos.current.y = window.scrollY;
      if (!raf) raf = requestAnimationFrame(compute);
    };
    scrollPos.current.y = scrollPos.current.prev = window.scrollY;

    const ndc = (e: { clientX: number; clientY: number }) => ({
      x: (e.clientX / window.innerWidth) * 2 - 1,
      y: -((e.clientY / window.innerHeight) * 2 - 1),
    });
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const p = ndc(e);
      pointer.current.x = p.x;
      pointer.current.y = p.y;
      pointer.current.active = true;
      invalidate();
    };
    const onLeave = () => {
      pointer.current.active = false;
      invalidate();
    };
    // a click or tap (not a scroll) drops a ripple into the thread
    const onClick = (e: MouseEvent) => {
      taps.current.push(ndc(e));
      invalidate();
    };
    // phones: tilting the device turns the form (where the browser allows it without a prompt)
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      const tl = tilt.current;
      if (!tl.has) {
        tl.has = true;
        tl.b0 = e.beta;
        tl.g0 = e.gamma;
      }
      tl.b0 += (e.beta - tl.b0) * 0.01;
      tl.g0 += (e.gamma - tl.g0) * 0.01;
      pointer.current.x = Math.max(-1, Math.min(1, (e.gamma - tl.g0) / 22));
      pointer.current.y = Math.max(-1, Math.min(1, -(e.beta - tl.b0) / 22));
      invalidate();
    };

    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    if (!reduced) {
      window.addEventListener('click', onClick, { passive: true });
      if (!small) {
        window.addEventListener('pointermove', onMove, { passive: true });
        document.documentElement.addEventListener('pointerleave', onLeave);
      }
      const needsPrompt =
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === 'function';
      if (small && !needsPrompt) window.addEventListener('deviceorientation', onTilt, { passive: true });
    }
    const unsub = machine.subscribe(() => invalidate());
    const onVis = () => {
      if (document.hidden && timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
      } else invalidate();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('click', onClick);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('deviceorientation', onTilt);
      document.removeEventListener('visibilitychange', onVis);
      unsub();
      if (raf) cancelAnimationFrame(raf);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [invalidate, small, reduced]);

  useFrame((state, rawDt) => {
    const g = group.current;
    if (!g) return;
    const un = mat.uniforms;
    const dt = Math.min(rawDt, 0.05);
    if (!reduced) time.current += dt;
    const t = time.current;

    // easing uses real elapsed time so slow or throttled frames still settle on time
    const k = 1 - Math.exp(-Math.min(rawDt, 0.25) * 4.5);
    const ds = target.current - stage.current;
    stage.current += ds * k;
    const s = Math.min(Math.max(stage.current, 0), STAGES - 1);
    const a = Math.min(Math.floor(s), STAGES - 2);
    const fRaw = s - a;
    const f = ease(fRaw);

    const W = [0, 1, 2, 3, 4, 5].map((i) => Math.max(0, 1 - Math.abs(s - i) * 1.5));
    // the cloth is woven as you scroll through its chapter
    const grow = clamp01((raw.current - 2.55) / 1.25);

    // pluck the band whose label is hovered or focused
    const hov = machine.hover;
    let moving = false;
    for (let b = 0; b < 3; b++) {
      const goal = hov === b ? 1 : 0;
      pluck.current[b] += (goal - pluck.current[b]) * k;
      if (Math.abs(goal - pluck.current[b]) > 0.004) moving = true;
    }
    if (hov >= 0) moving = true;

    // case study in the spotlight
    if (W[4] > 0.5) {
      machine.setSpot(machine.spotLock >= 0 ? machine.spotLock : Math.floor(t / 2.6) % N_SWATCH);
    }

    const pt = pointer.current;
    pt.sx += (pt.x - pt.sx) * k;
    pt.sy += (pt.y - pt.sy) * k;
    pt.a += ((pt.active ? 1 : 0) - pt.a) * k;

    // placement, from the live viewport
    const vw = viewport.width, vh = viewport.height;
    const portrait = vw < vh * 0.85;
    const cols = portrait ? 2 : 4;
    const pa = place(a, vw, vh, portrait, cols), pb = place(a + 1, vw, vh, portrait, cols);
    const lerp = (i: number) => pa[i] + (pb[i] - pa[i]) * f;
    const sx = lerp(0), sy = lerp(1);
    const scale = Math.min(sx, sy);
    // the camera follows the fell up the cloth while it is being woven
    const follow = W[3] * (0.5 - grow) * HC * 0.18 * sy;
    g.position.set(lerp(2), lerp(3) + follow, 0);
    g.scale.set(sx, sy, (sx + sy) / 2);
    g.rotation.x = lerp(4) - pt.sy * (small ? 0.2 : 0.08);
    g.rotation.y = lerp(5) + pt.sx * (small ? 0.35 : 0.16);
    g.updateMatrixWorld();
    inv.copy(g.matrixWorld).invert();

    // a ray from the camera through a screen point, met with the cloth plane (local z = 0)
    let hitX = 0, hitY = 0;
    const hit = (nx: number, ny: number) => {
      vec.set(0, 0, 8.5).applyMatrix4(inv);
      vec2.set((nx * viewport.width) / 2, (ny * viewport.height) / 2, 0).applyMatrix4(inv).sub(vec);
      if (Math.abs(vec2.z) < 1e-4) return false;
      const tp = -vec.z / vec2.z;
      if (tp <= 0) return false;
      hitX = vec.x + vec2.x * tp;
      hitY = vec.y + vec2.y * tp;
      return Math.abs(hitX) < 12 && Math.abs(hitY) < 12;
    };
    if (!small && pt.a > 0.01 && hit(pt.sx, pt.sy)) un.uPointer.value.set(hitX, hitY, pt.a);
    else un.uPointer.value.z = 0;

    while (taps.current.length) {
      const tap = taps.current.shift()!;
      if (hit(tap.x, tap.y)) {
        (un.uRip.value as THREE.Vector4[])[ripIdx.current % 4].set(hitX, hitY, t, 1);
        ripIdx.current++;
      }
    }
    const rippling = (un.uRip.value as THREE.Vector4[]).some((r) => t - r.z < 3.5);

    // scroll inertia, in screens per second
    const sp = scrollPos.current;
    const rawVel = reduced ? 0 : (sp.y - sp.prev) / Math.max(rawDt, 0.008) / Math.max(1, state.size.height);
    sp.prev = sp.y;
    sp.vel += (Math.max(-4, Math.min(4, rawVel)) - sp.vel) * Math.min(1, k * 2.2);

    const persp = camera as THREE.PerspectiveCamera;
    un.uScalePx.value = (state.size.height * state.viewport.dpr) / (2 * Math.tan((persp.fov * Math.PI) / 360));
    un.uSize.value = (portrait ? 0.03 : 0.026) * Math.min(scale, 1.15);
    un.uCols.value = cols;
    un.uA.value = a;
    un.uB.value = a + 1;
    un.uMix.value = fRaw;
    un.uTime.value = t;
    un.uGrow.value = grow;
    un.uDrag.value = (sp.vel * 0.22 * (1 - W[3]) * (1 - W[5])) / Math.max(sy, 0.2);
    un.uSpot.value = machine.spot;
    un.uW.value = W;
    un.uPluck.value.set(pluck.current[0], pluck.current[1], pluck.current[2]);

    // ---- floating labels: project each anchor with the same layout maths as the shader ----
    const Wpx = state.size.width, Hpx = state.size.height;
    const put = (key: string, lx: number, ly: number, lz: number, alpha: number, dy = 0) => {
      const el = machine.labels.get(key);
      if (!el) return;
      if (alpha < 0.03) {
        if (el.style.visibility !== 'hidden') {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
        }
        return;
      }
      vec.set(lx, ly, lz).applyMatrix4(g.matrixWorld).project(camera);
      const half = el.offsetWidth / 2 + 8;
      const px = Math.max(half, Math.min(Wpx - half, (vec.x * 0.5 + 0.5) * Wpx));
      const py = (-vec.y * 0.5 + 0.5) * Hpx + dy;
      el.style.visibility = 'visible';
      el.style.opacity = alpha.toFixed(2);
      el.style.pointerEvents = alpha > 0.5 ? 'auto' : 'none';
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
    };
    // the three bands
    for (let b = 0; b < 3; b++) {
      const x = ((12 * b + 5.5) / (NW - 1) - 0.5) * WC + (b - 1) * GAP;
      put(`e${b}`, x, -HC / 2, 0, W[2], b === 1 ? 54 : 22);
    }
    // milestones are tags on the edge of the cloth, appearing as the weave reaches them
    for (let m = 0; m < MILESTONES.length; m++) {
      const fr = 0.06 + (m / (MILESTONES.length - 1)) * 0.86;
      const shown = clamp01((grow - fr + 0.06) / 0.08);
      put(`m${m}`, 0, (fr - 0.5) * HC, 0.05, W[3] * shown);
    }
    // one label under each swatch
    for (let p = 0; p < PROJECTS.length; p++) {
      const cx = ((p % cols) - (cols - 1) / 2) * 2 * SX;
      const cy = ((8 / cols - 1) / 2 - Math.floor(p / cols)) * SY;
      put(`p${p}`, cx, cy - SH / 2, p === machine.spot ? 0.3 : 0, W[4], 14);
    }

    // captions: one statement per scene, cross-fading in place
    for (let c = 0; c < STAGES; c++) {
      const el = machine.labels.get(`c${c}`);
      if (!el) continue;
      const dist = stage.current - c;
      const alpha = clamp01(1 - Math.abs(dist) * 2.3);
      if (alpha < 0.02) {
        if (el.style.visibility !== 'hidden') {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
        }
        continue;
      }
      el.style.visibility = 'visible';
      el.style.opacity = alpha.toFixed(2);
      el.style.transform = `translate3d(0, ${(-dist * 46).toFixed(1)}px, 0)`;
    }

    // keep rendering only while something is changing
    const settling =
      Math.abs(ds) > 0.002 ||
      moving ||
      rippling ||
      Math.abs(pt.x - pt.sx) > 0.002 ||
      Math.abs(pt.y - pt.sy) > 0.002 ||
      (pt.a > 0.005 && pt.a < 0.995) ||
      Math.abs(sp.vel) > 0.01;
    if (settling) invalidate();
    else if (!reduced && !timer.current && !document.hidden) {
      // ambient motion at ~30fps instead of 60
      timer.current = window.setTimeout(() => {
        timer.current = null;
        invalidate();
      }, 33);
    }
  });

  return (
    <group ref={group}>
      <points geometry={geo} material={mat} frustumCulled={false} />
    </group>
  );
}

function useDarkMode() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const read = () => setIsDark(el.classList.contains('dark'));
    read();
    const mo = new MutationObserver(read);
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  return isDark;
}

export default function MachineCanvas() {
  const [env, setEnv] = useState<{ small: boolean; reduced: boolean } | null>(null);
  const [ok, setOk] = useState(true);
  const isDark = useDarkMode();

  useEffect(() => {
    setEnv({
      small: window.matchMedia('(max-width: 767px)').matches,
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }, []);

  if (!ok || !env) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <Canvas
        camera={{ position: [0, 0, 8.5], fov: 42 }}
        dpr={[1, env.small ? 1.25 : 1.5]}
        gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
        frameloop="demand"
        onError={() => setOk(false)}
      >
        <Thread small={env.small} reduced={env.reduced} isDark={isDark} />
      </Canvas>
    </div>
  );
}
