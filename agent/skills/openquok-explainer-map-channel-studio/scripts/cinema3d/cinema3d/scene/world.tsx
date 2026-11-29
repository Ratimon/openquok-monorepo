// The 3D world of a cinema3d clip: nested real terrain (instanced tiles sampling the baked height fields), a sea shader
// (normal-mapped waves, Fresnel sky reflection, GGX sun glint, depth colour, shore foam), the three.js Sky and its
// environment cube, the instanced units (one draw call per model: triremes rowing, warships with trained turrets, army
// blocks, markers), wakes, unit shadows on the water, trees, battle fx (muzzle flashes, gun smoke, shell splashes,
// smoke columns) and the post chain (bloom on the glint and the flashes, ACES tone mapping, grade).
// Every animated value is a function of `t`, so any frame renders alone (Remotion renders frames in parallel tabs).
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { lookOf, type Storyboard } from "../board";
import { applyCam, type Cam } from "./camera";
import type { Data, FieldMeta } from "./data";
import { COMMON, LOGDEPTH_FS, LOGDEPTH_VS } from "./glsl";
import { modelGeometry, modelLength } from "./units3d";

/** Land and water palettes per look preset (linear RGB). */
const PALETTE = {
  ancient: { dry: [0.34, 0.28, 0.16], soil: [0.27, 0.16, 0.09], rock: [0.42, 0.39, 0.34], scrub: [0.07, 0.085, 0.035], forest: [0.035, 0.05, 0.022], sand: [0.5, 0.44, 0.31], deep: [0.006, 0.028, 0.052], mid: [0.008, 0.048, 0.064], shal: [0.05, 0.16, 0.14], tree: [[0.035, 0.05, 0.022], [0.085, 0.09, 0.04]] },
  natural: { dry: [0.25, 0.24, 0.13], soil: [0.24, 0.15, 0.09], rock: [0.4, 0.38, 0.34], scrub: [0.06, 0.09, 0.035], forest: [0.03, 0.055, 0.022], sand: [0.52, 0.46, 0.33], deep: [0.005, 0.03, 0.055], mid: [0.008, 0.05, 0.066], shal: [0.04, 0.16, 0.15], tree: [[0.03, 0.05, 0.02], [0.07, 0.09, 0.035]] },
  tropical: { dry: [0.13, 0.17, 0.06], soil: [0.28, 0.13, 0.06], rock: [0.33, 0.32, 0.29], scrub: [0.045, 0.085, 0.03], forest: [0.018, 0.045, 0.016], sand: [0.66, 0.6, 0.46], deep: [0.004, 0.03, 0.05], mid: [0.006, 0.055, 0.06], shal: [0.04, 0.2, 0.16], tree: [[0.016, 0.04, 0.014], [0.05, 0.085, 0.03]] },
} as const;

type Uni<T> = { value: T };
/** Uniforms shared by every material of the world (one object, so a value set once reaches all shaders). */
type U = Record<
  "uSunDir" | "uSunCol" | "uSkyCol" | "uGroundCol" | "uFogDensity" | "uFogH" | "uEnv" | "uTime" | "uCH" | "uCA" | "uCBox" | "uCSize" | "uWH" | "uWA" | "uWBox" | "uWSize" | "uShipShadow" | "uShadowMat" | "uShadowOn",
  Uni<unknown>
>;
type ShipShadow = { rt: THREE.WebGLRenderTarget; cam: THREE.OrthographicCamera; scene: THREE.Scene } | null;

function sunDir(d: Data) {
  const az = (d.meta.sun.az * Math.PI) / 180, el = (Math.max(d.meta.sun.el, 1) * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}
const v3 = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);

function makeUniforms(d: Data, b: Storyboard): U {
  const L = lookOf(b);
  const box = (f: FieldMeta) => new THREE.Vector4(f.x0, f.x1, f.n0, f.n1);
  return {
    uSunDir: { value: sunDir(d) },
    uSunCol: { value: new THREE.Color(...L.sunColor).multiplyScalar(3.3) },
    uSkyCol: { value: new THREE.Color(...L.skyColor) },
    uGroundCol: { value: new THREE.Color(0.17, 0.12, 0.08) },
    uFogDensity: { value: L.fogDensity },
    uFogH: { value: L.fogHeight },
    uEnv: { value: null },
    uTime: { value: 0 },
    uCH: { value: d.close.h },
    uCA: { value: d.close.aux },
    uCBox: { value: box(d.meta.close) },
    uCSize: { value: new THREE.Vector2(d.meta.close.nx, d.meta.close.ny) },
    uWH: { value: d.wide.h },
    uWA: { value: d.wide.aux },
    uWBox: { value: box(d.meta.wide) },
    uWSize: { value: new THREE.Vector2(d.meta.wide.nx, d.meta.wide.ny) },
    uShipShadow: { value: null },
    uShadowMat: { value: new THREE.Matrix4() },
    uShadowOn: { value: 0 },
  };
}

// ---------------------------------------------------------------- terrain
const TERRAIN_VS = /* glsl */ `
${LOGDEPTH_VS}
${COMMON}
attribute vec2 aTile;
uniform sampler2D uH;
uniform vec4 uBox;
uniform vec2 uSize;
uniform float uTileCells;
uniform float uWide;
varying vec3 vW;
varying vec2 vUV;
void main() {
  vec2 c = min(aTile + position.xy * uTileCells, uSize - 1.0);
  vec2 uv = (c + 0.5) / uSize;
  vec2 xn = uBox.xz + uv * (uBox.yw - uBox.xz);
  float h = texture2D(uH, uv).r * 0.001;
  if (uWide > 0.5) {
    // under the close field the wide mesh sinks below it; the sink ramps in from 0.9 to 1.8 km inside the close box,
    // so the ramp stays hidden under the close mesh (a sink right at the edge opens a crack where the sea shows through)
    vec2 uc = boxUV(uCBox, xn);
    vec2 inner2 = min(xn - uCBox.xz, uCBox.yw - xn);
    float inner = min(inner2.x, inner2.y);
    if (inner > 0.0) h = mix(h, min(h, texture2D(uCH, clamp(uc, 0.0, 1.0)).r * 0.001) - 0.08, smoothstep(0.9, 1.8, inner));
  }
  h -= position.z * 0.35;
  vW = vec3(xn.x, h, -xn.y);
  vUV = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  #include <logdepthbuf_vertex>
}`;
const TERRAIN_FS = /* glsl */ `
${LOGDEPTH_FS}
${COMMON}
uniform sampler2D uH;
uniform sampler2D uA;
uniform sampler2D uCol;
uniform vec2 uSize;
uniform vec2 uCellM;
uniform float uWide;
uniform float uSdScale;
uniform vec3 uDry, uSoil, uRock, uScrub, uForest, uSand;
uniform vec2 uImagery; // Blue Marble weight near the subject, far away
varying vec3 vW;
varying vec2 vUV;
void main() {
  #include <logdepthbuf_fragment>
  vec2 px = 1.0 / uSize;
  float hl = texture2D(uH, vUV - vec2(px.x, 0.0)).r, hr = texture2D(uH, vUV + vec2(px.x, 0.0)).r;
  float hs = texture2D(uH, vUV - vec2(0.0, px.y)).r, hn = texture2D(uH, vUV + vec2(0.0, px.y)).r;
  vec3 n = normalize(vec3(-(hr - hl) / (2.0 * uCellM.x), 1.0, (hn - hs) / (2.0 * uCellM.y)));
  vec4 a = texture2D(uA, vUV);
  float dist = length(vW - cameraPosition);
  vec2 wm = vec2(vW.x, -vW.z) * 1000.0;
  float detail = 1.0 - smoothstep(1.5, 9.0, dist);
  if (detail > 0.0) {
    float b0 = fbm(wm / 22.0), bx = fbm((wm + vec2(1.5, 0.0)) / 22.0), bn = fbm((wm + vec2(0.0, 1.5)) / 22.0);
    n = normalize(n + vec3(-(bx - b0), 0.0, (bn - b0)) * 5.0 * detail);
  }
  float slope = 1.0 - n.y;
  float sd = (a.a * 255.0 - 128.0) * uSdScale;
  float h = texture2D(uH, vUV).r;
  float n1 = fbm(wm / 900.0), n2 = fbm(wm / 120.0), n3 = vnoise(wm / 9.0);
  vec3 col = mix(uDry, uSoil, smoothstep(0.42, 0.78, n1) * 0.6);
  col *= 0.85 + 0.3 * n3;
  float north = max(-n.z, 0.0);
  float veg = clamp(a.b * 1.2 + (n2 - 0.5) * 0.9 + north * 0.4 + 0.05, 0.0, 1.0);
  col = mix(col, mix(uScrub, uForest, smoothstep(0.55, 0.9, veg)), smoothstep(0.2, 0.7, veg) * (1.0 - smoothstep(0.45, 0.8, slope)));
  col = mix(col, uRock * (0.8 + 0.4 * n2), clamp(smoothstep(0.28, 0.58, slope + (n2 - 0.5) * 0.25) + smoothstep(900.0, 1600.0, h) * 0.5, 0.0, 1.0));
  col = mix(col, uSand, (1.0 - smoothstep(4.0, 45.0, sd)) * (1.0 - smoothstep(0.15, 0.35, slope)) * (1.0 - uWide * 0.5));
  // seen from afar the colour leans on NASA Blue Marble (real regional variation); near the subject only by
  // uImagery.x, so a modern city or field pattern does not show in a historical scene. Same rule on both meshes.
  vec2 xn2 = vec2(vW.x, -vW.z);
  vec2 outside = max(max(uCBox.xz - xn2, xn2 - uCBox.yw), 0.0);
  float wbm = mix(mix(uImagery.x, uImagery.y, smoothstep(0.0, 25.0, length(outside))), uImagery.y, smoothstep(80.0, 300.0, dist)) * smoothstep(5.0, 45.0, dist);
  vec3 bm = texture2D(uCol, boxUV(uWBox, xn2)).rgb;
  col = mix(col, bm * vec3(1.0, 0.97, 0.9), wbm);
  float ndl = max(dot(n, uSunDir), 0.0);
  vec3 sky = mix(uGroundCol, uSkyCol, 0.5 + 0.5 * n.y);
  vec3 lit = col * (uSunCol * ndl * a.r + sky * (0.3 + 0.7 * a.g));
  lit *= mix(0.55, 1.0, smoothstep(0.0, 6.0, sd)); // darker wet band at the waterline
  gl_FragColor = vec4(applyFog(lit, vW), 1.0);
}`;

/** A square grid of (N+1)^2 vertices in [0,1]^2 plus a skirt ring (position.z = 1) that hangs down at tile edges. */
function tileGeometry(N: number) {
  const pos: number[] = [];
  const idx: number[] = [];
  const id = (i: number, j: number) => j * (N + 1) + i;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(i / N, j / N, 0);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) idx.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1));
  const ring: number[] = [];
  for (let i = 0; i < N; i++) ring.push(id(i, 0));
  for (let j = 0; j < N; j++) ring.push(id(N, j));
  for (let i = N; i > 0; i--) ring.push(id(i, N));
  for (let j = N; j > 0; j--) ring.push(id(0, j));
  const base = pos.length / 3;
  for (const r of ring) pos.push(pos[r * 3], pos[r * 3 + 1], 1);
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k], c = ring[(k + 1) % ring.length], s0 = base + k, s1 = base + ((k + 1) % ring.length);
    idx.push(a, s0, c, c, s0, s1);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

type Pal = (typeof PALETTE)[keyof typeof PALETTE];
function terrainMesh(u: U, pal: Pal, imagery: [number, number], f: FieldMeta, h: THREE.Texture, aux: THREE.Texture, col: THREE.Texture, wide: boolean, tileCells: number, segs: number) {
  const g = tileGeometry(segs);
  const tiles: number[] = [];
  for (let j = 0; j < f.ny - 1; j += tileCells) for (let i = 0; i < f.nx - 1; i += tileCells) tiles.push(i, j);
  g.setAttribute("aTile", new THREE.InstancedBufferAttribute(new Float32Array(tiles), 2));
  g.instanceCount = tiles.length / 2;
  const m = new THREE.ShaderMaterial({
    vertexShader: TERRAIN_VS,
    fragmentShader: TERRAIN_FS,
    side: THREE.DoubleSide,
    uniforms: {
      ...u,
      uH: { value: h },
      uA: { value: aux },
      uCol: { value: col },
      uBox: { value: new THREE.Vector4(f.x0, f.x1, f.n0, f.n1) },
      uSize: { value: new THREE.Vector2(f.nx, f.ny) },
      uCellM: { value: new THREE.Vector2(((f.x1 - f.x0) / f.nx) * 1000, ((f.n1 - f.n0) / f.ny) * 1000) },
      uTileCells: { value: tileCells },
      uWide: { value: wide ? 1 : 0 },
      uSdScale: { value: f.sdScale * (wide ? 1000 : 1) },
      uDry: { value: v3(pal.dry) },
      uSoil: { value: v3(pal.soil) },
      uRock: { value: v3(pal.rock) },
      uScrub: { value: v3(pal.scrub) },
      uForest: { value: v3(pal.forest) },
      uSand: { value: v3(pal.sand) },
      uImagery: { value: new THREE.Vector2(...imagery) },
    },
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}

// ---------------------------------------------------------------- sea
const WATER_VS = /* glsl */ `
${LOGDEPTH_VS}
varying vec3 vW;
void main() {
  vW = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  #include <logdepthbuf_vertex>
}`;
const WATER_FS = /* glsl */ `
${LOGDEPTH_FS}
${COMMON}
uniform sampler2D uWave;
uniform float uWaveSlope;
uniform vec3 uDeep, uMid, uShal;
varying vec3 vW;
void main() {
  #include <logdepthbuf_fragment>
  vec3 wp = vec3(vW.x, 0.0, vW.z);
  vec3 toCam = cameraPosition - wp;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  vec2 xn = vec2(wp.x, -wp.z);
  bool near = inside01(boxUV(uCBox, xn));
  float depth = max(-fieldH(xn) * 1000.0, 0.0);
  vec4 a = fieldA(xn);
  float sd = (a.a * 255.0 - 128.0) * (near ? 4.0 : 80.0);
  float sunVis = a.r * shipShadow(wp);
  vec2 pm = vec2(wp.x, -wp.z) * 1000.0;
  float t = uTime;
  // four rotated octaves of the tileable slope texture, amplitude modulated by a large noise (no visible tiling)
  float amp = (0.7 + 0.6 * vnoise(pm / 380.0)) * uWaveSlope;
  vec2 g1 = texture2D(uWave, pm / 83.0 + t * vec2(0.004, 0.011)).xy * 2.0 - 1.0;
  vec2 g2 = texture2D(uWave, mat2(0.8, -0.6, 0.6, 0.8) * pm / 31.0 + t * vec2(-0.012, 0.024)).xy * 2.0 - 1.0;
  vec2 g3 = texture2D(uWave, mat2(0.48, 0.88, -0.88, 0.48) * pm / 11.3 + t * vec2(0.035, 0.044)).xy * 2.0 - 1.0;
  vec2 g4 = texture2D(uWave, mat2(-0.39, 0.92, -0.92, -0.39) * pm / 4.1 + t * vec2(-0.06, 0.07)).xy * 2.0 - 1.0;
  vec2 slope = (g1 * 0.3 + mat2(0.8, 0.6, -0.6, 0.8) * g2 * 0.4 + mat2(0.48, -0.88, 0.88, 0.48) * g3 * 0.34 + mat2(-0.39, -0.92, 0.92, -0.39) * g4 * 0.24) * amp;
  slope *= mix(0.45, 1.0, smoothstep(-15.0, -250.0, sd)); // calmer close to the shore
  vec3 N = normalize(vec3(-slope.x, 1.0, slope.y));
  // sub-pixel waves average out with distance: widen the glint lobe instead (wave-slope roughness)
  float rough = mix(0.05, 0.2, smoothstep(0.5, 150.0, dist));
  vec3 L = uSunDir;
  vec3 H = normalize(L + V);
  float NdH = max(dot(N, H), 0.0), NdL = max(dot(N, L), 0.0), NdV = max(dot(N, V), 1e-3);
  float al = rough * rough, a2 = al * al, b2 = pow(min(rough * 3.0, 0.5), 4.0);
  float D = 0.8 * a2 / (3.14159 * pow(NdH * NdH * (a2 - 1.0) + 1.0, 2.0)) + 0.2 * b2 / (3.14159 * pow(NdH * NdH * (b2 - 1.0) + 1.0, 2.0));
  float Fh = 0.02 + 0.98 * pow(1.0 - max(dot(H, V), 0.0), 5.0);
  float k = al * 0.5;
  float G = NdL / (NdL * (1.0 - k) + k) * NdV / (NdV * (1.0 - k) + k);
  vec3 spec = min(uSunCol * D * Fh * G / (4.0 * NdV) * sunVis, vec3(36.0));
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  vec3 refl = min(textureLod(uEnv, R, 1.0 + rough * 6.0).rgb, vec3(5.0));
  float Fv = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
  vec3 body = mix(uDeep, uMid, exp(-depth / 90.0));
  body = mix(body, uShal, exp(-depth / 7.0));
  vec3 Ein = uSunCol * max(uSunDir.y, 0.0) * (0.4 + 0.6 * sunVis) + uSkyCol * 1.4;
  vec3 col = body * Ein * 2.0 * (1.0 - Fv) + refl * Fv + spec;
  if (near) {
    float band = smoothstep(-16.0, -2.0, sd) * (1.0 - smoothstep(-1.0, 2.0, sd));
    float fo = fbm(pm / 7.0 + vec2(t * 0.25, -t * 0.18)) + 0.45 * sin(sd * 0.7 + t * 1.4);
    float foam = band * smoothstep(0.55, 0.95, fo);
    col = mix(col, vec3(0.75) * (uSunCol * 0.22 * sunVis + uSkyCol * 1.1), foam * 0.8);
  }
  gl_FragColor = vec4(applyFog(col, wp), 1.0);
}`;

/** Tileable wave slope texture: a sum of integer-wavenumber sines, RG = slopes. */
function waveTexture() {
  const S = 256;
  const data = new Uint8Array(S * S * 4);
  const waves: [number, number, number, number][] = [];
  let seed = 3;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 110; k++) {
    const ang = 0.35 + (r() - 0.5) * 2.6;
    const f = 1 + Math.floor(Math.pow(r(), 1.6) * 34);
    const kx = Math.round(Math.cos(ang) * f), ky = Math.round(Math.sin(ang) * f);
    if (!kx && !ky) continue;
    waves.push([kx, ky, 1 / Math.pow(Math.hypot(kx, ky), 1.6), r() * Math.PI * 2]);
  }
  const sx = new Float32Array(S * S), sy = new Float32Array(S * S);
  let m = 0;
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      let gx = 0, gy = 0;
      for (const [kx, ky, amp, ph] of waves) {
        const c = Math.cos(((kx * i + ky * j) / S) * Math.PI * 2 + ph) * amp;
        gx += c * kx;
        gy += c * ky;
      }
      sx[j * S + i] = gx;
      sy[j * S + i] = gy;
      m = Math.max(m, Math.abs(gx), Math.abs(gy));
    }
  for (let k = 0; k < S * S; k++) {
    data[k * 4] = Math.round((sx[k] / m) * 127.5 + 127.5);
    data[k * 4 + 1] = Math.round((sy[k] / m) * 127.5 + 127.5);
    data[k * 4 + 2] = 128;
    data[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- units
const UNIT_VS_BODY = /* glsl */ `
attribute vec3 color;
attribute float aKind;
attribute vec4 aPivot;
attribute vec2 aSailUV;
attribute vec4 aShip;   // velocity x, z (km/s), phase, oar strokes per second
attribute vec4 aShip2;  // side, tint, sail set, speed (m/s)
attribute vec4 aShip3;  // aim (radians, + = starboard), aiming (0/1), on land (0/1), sink start (s, < 0 = never)
attribute vec4 aPaint;  // paint (linear rgb), -
attribute vec4 aStripe; // sail stripe (linear rgb), on (0/1)
varying vec3 vW;
varying vec3 vN;
varying vec3 vCol;
varying float vKind;
varying vec2 vSail;
varying vec4 vPaint;
varying vec4 vStripe;
vec3 unitWorld(out vec3 nOut) {
  vec3 p = position, n = normal;
  float ph = aShip.z, rate = aShip.w;
  if (aKind > 0.5 && aKind < 1.5) {
    // oars: sweep and lift about the thole pin
    vec3 piv = aPivot.xyz;
    float side = aPivot.w;
    float cyc = 6.2831853 * (uTime * rate + ph);
    float sweep = rate > 0.0 ? sin(cyc) * 0.4 : 0.0;
    float lift = rate > 0.0 ? (0.5 + 0.5 * cos(cyc)) * 0.17 : -0.04;
    vec3 q = p - piv;
    float b = lift * side;
    mat2 Rb = mat2(cos(b), sin(b), -sin(b), cos(b));
    q.xy = Rb * q.xy;
    n.xy = Rb * n.xy;
    float an = sweep * side;
    mat2 Ra = mat2(cos(an), sin(an), -sin(an), cos(an));
    q.xz = Ra * q.xz;
    n.xz = Ra * n.xz;
    p = piv + q;
  }
  if (aKind > 5.5 && aKind < 6.5) {
    // turrets: built facing the bow, trained to the aim (or left at rest: fore 0, aft 180 degrees)
    float a = aShip3.y > 0.5 ? aShip3.x : aPivot.w;
    vec3 q = p - aPivot.xyz;
    float c = cos(a), s = sin(a);
    q.xz = vec2(q.x * c - q.z * s, q.x * s + q.z * c);
    n.xz = vec2(n.x * c - n.z * s, n.x * s + n.z * c);
    p = aPivot.xyz + q;
  }
  if (aKind > 1.5 && aKind < 2.5 && aSailUV.y > 0.0) {
    float hs = mix(0.24, 1.0, aShip2.z);
    float u = aSailUV.x, v = aSailUV.y;
    p.y = position.y - v * 6.6 * hs;
    float bel = sin(3.14159 * u) * sin(3.14159 * min(v * 1.05, 1.0));
    p.z = position.z + bel * 1.2 * hs;
    n = normalize(vec3((0.5 - u) * 0.9 * hs, 0.25, 1.0));
  }
  if (aShip3.w >= 0.0 && uTime > aShip3.w) {
    // a ship that sank: settles and lists to starboard over about 8 s (metres, before the instance transform)
    float k = clamp((uTime - aShip3.w) / 8.0, 0.0, 1.0);
    float l = -0.32 * k;
    mat2 Rl = mat2(cos(l), sin(l), -sin(l), cos(l));
    p.xy = Rl * p.xy;
    n.xy = Rl * n.xy;
    p.y -= 6.5 * k * k;
  }
  if (aShip3.z < 0.5) {
    // ships pitch, roll and heave a little; land units stand still
    float pitch = sin(uTime * 0.83 + ph * 6.2831) * 0.008, roll = sin(uTime * 0.61 + ph * 4.0) * 0.014;
    mat2 Rp = mat2(cos(pitch), sin(pitch), -sin(pitch), cos(pitch));
    p.yz = Rp * p.yz;
    n.yz = Rp * n.yz;
    mat2 Rr = mat2(cos(roll), sin(roll), -sin(roll), cos(roll));
    p.xy = Rr * p.xy;
    n.xy = Rr * n.xy;
    p.y += sin(uTime * 1.1 + ph * 9.0) * 0.05;
  }
  vec4 wp = instanceMatrix * vec4(p, 1.0);
  wp.xz += aShip.xy * uTime;
  nOut = normalize(mat3(instanceMatrix) * n);
  return wp.xyz;
}`;
const UNIT_VS = /* glsl */ `
${LOGDEPTH_VS}
${COMMON}
${UNIT_VS_BODY}
void main() {
  vec3 n;
  vW = unitWorld(n);
  vN = n;
  vCol = color;
  vKind = aKind;
  vSail = aSailUV;
  vPaint = aPaint;
  vStripe = aStripe;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  #include <logdepthbuf_vertex>
}`;
const UNIT_SHADOW_VS = /* glsl */ `
uniform float uTime;
${UNIT_VS_BODY}
void main() {
  vec3 n;
  vec3 w = unitWorld(n);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const UNIT_FS = /* glsl */ `
${LOGDEPTH_FS}
${COMMON}
varying vec3 vW;
varying vec3 vN;
varying vec3 vCol;
varying float vKind;
varying vec2 vSail;
varying vec4 vPaint;
varying vec4 vStripe;
void main() {
  #include <logdepthbuf_fragment>
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = uSunDir;
  vec3 alb = vCol;
  bool painted = (vKind > 3.5 && vKind < 4.5) || (vKind > 5.5 && vKind < 6.5 && vCol.r > 0.9) || vKind > 6.5;
  if (painted) alb = vPaint.rgb;
  if (vKind > 1.5 && vKind < 2.5) {
    float stripe = step(0.5, fract(vSail.x * 5.0)) * vStripe.w;
    alb = mix(alb, vStripe.rgb, stripe * 0.85);
  }
  float sunVis = fieldA(vec2(vW.x, -vW.z)).r;
  float ndl = dot(N, L);
  vec3 amb = mix(uGroundCol, uSkyCol, 0.5 + 0.5 * N.y);
  vec3 col = alb * (uSunCol * max(ndl, 0.0) * sunVis + amb * 1.1);
  if (vKind > 1.5 && vKind < 2.5) col += alb * uSunCol * max(-ndl, 0.0) * 0.45 * sunVis; // light through cloth
  if (vKind > 6.5) col += alb * 0.6; // markers stay readable in shadow and haze
  bool metal = (vKind > 2.5 && vKind < 3.5) || (vKind > 5.5 && vKind < 6.5 && vCol.r < 0.9);
  float shiny = metal ? 1.0 : vKind > 3.5 ? 0.3 : 0.12;
  vec3 H = normalize(L + V);
  col += uSunCol * pow(max(dot(N, H), 0.0), metal ? 40.0 : 12.0) * shiny * sunVis * 0.6;
  gl_FragColor = vec4(applyFog(col, vW), 1.0);
}`;

// wakes in "trireme metres" (a 37 m hull); each instance is scaled by its hull length / 37
const WAKE_VS = /* glsl */ `
${LOGDEPTH_VS}
${COMMON}
attribute vec4 aShip;
attribute vec4 aShip2;
varying vec3 vW;
varying vec2 vL;
varying vec3 vS;
void main() {
  vec4 wp = instanceMatrix * vec4(position.x, 0.25, position.z, 1.0);
  wp.xz += aShip.xy * uTime;
  vW = wp.xyz;
  vL = position.xz;
  vS = vec3(aShip2.w, aShip.z, aShip.w);
  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}`;
const WAKE_FS = /* glsl */ `
${LOGDEPTH_FS}
${COMMON}
varying vec3 vW;
varying vec2 vL;
varying vec3 vS;
void main() {
  #include <logdepthbuf_fragment>
  float sp = abs(vS.x);
  float zb = 19.0 - vL.y; // metres behind the bow
  float arm = abs(vL.x) - zb * 0.354 - 2.2;
  float wa = 0.9 + zb * 0.03;
  float arms = exp(-arm * arm / (2.0 * wa * wa)) * smoothstep(0.0, 8.0, zb) * exp(-zb / (45.0 + 22.0 * sp));
  float cw = 2.2 + max(zb - 37.0, 0.0) * 0.07;
  float centre = exp(-vL.x * vL.x / (2.0 * cw * cw)) * smoothstep(30.0, 40.0, zb) * exp(-max(zb - 37.0, 0.0) / (40.0 + 18.0 * sp));
  float s = abs(vL.x) - 6.3;
  float stroke = 0.5 + 0.5 * sin(6.2831853 * (uTime * 0.55 + vS.y) - vL.y * 0.05);
  float puddles = exp(-s * s / 3.0) * (1.0 - smoothstep(12.0, 15.0, abs(vL.y))) * stroke * step(0.01, vS.z);
  float nz = fbm(vL * 0.28 + vec2(0.0, uTime * 0.6)) * 1.2;
  float k = min(sp / 3.0, 1.0);
  float foam = clamp((arms * 0.75 + centre * 0.9) * k * smoothstep(0.35, 0.9, nz + 0.25) + puddles * 0.75 * smoothstep(0.3, 0.8, nz), 0.0, 1.0);
  float hx = abs(vL.x) - 2.7;
  float contact = exp(-hx * hx / 1.6) * (1.0 - smoothstep(16.0, 19.0, abs(vL.y)));
  float sunVis = fieldA(vec2(vW.x, -vW.z)).r * shipShadow(vW);
  vec3 lit = vec3(0.9) * (uSunCol * max(uSunDir.y, 0.0) * 1.5 * sunVis + uSkyCol * 1.4);
  float dist = length(cameraPosition - vW);
  float fade = exp(-dist / 18.0);
  float alpha = clamp(foam * 0.7 + contact * 0.3 * (1.0 - foam), 0.0, 1.0) * fade;
  gl_FragColor = vec4(applyFog(lit, vW) * foam * 0.7 * fade, alpha);
}`;

type UnitObjs = { meshes: THREE.InstancedMesh[]; shadowScene: THREE.Scene; wakes: THREE.InstancedMesh | null; bbox: THREE.Box3 | null };
const lin = (hex: string) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
const DEFAULT_PAINT: Record<string, string[]> = { warship: ["#7D8389", "#747A80", "#858A8E"], trireme: [] };
function buildUnits(u: U, d: Data, b: Storyboard): UnitObjs {
  const mat = new THREE.ShaderMaterial({ vertexShader: UNIT_VS, fragmentShader: UNIT_FS, uniforms: u, side: THREE.DoubleSide });
  const shadowMat = new THREE.ShaderMaterial({ vertexShader: UNIT_SHADOW_VS, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }", uniforms: { uTime: u.uTime }, side: THREE.DoubleSide });
  const meshes: THREE.InstancedMesh[] = [];
  const shadowScene = new THREE.Scene();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const moving: { mat: THREE.Matrix4; a1: number[]; a2: number[] }[] = [];
  let bbox: THREE.Box3 | null = null;
  d.models.forEach((model, mi) => {
    const list = d.units.filter((x) => x.model === mi);
    if (!list.length) return;
    const geo = modelGeometry(model);
    const n = list.length;
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    const a1 = new Float32Array(n * 4), a2 = new Float32Array(n * 4), a3 = new Float32Array(n * 4), pa = new Float32Array(n * 4), st = new Float32Array(n * 4);
    const len = modelLength(model);
    list.forEach((x, i) => {
      const side = b.sides[x.side];
      const th = (x.hd * Math.PI) / 180;
      q.setFromAxisAngle(Y, Math.PI - th);
      const s = 0.001 * x.scale;
      m4.compose(new THREE.Vector3(x.x, x.y, x.z), q, new THREE.Vector3(s, s, s));
      mesh.setMatrixAt(i, m4);
      a1.set([(Math.sin(th) * x.v) / 1000, (-Math.cos(th) * x.v) / 1000, x.ph, x.rate], i * 4);
      a2.set([x.side, x.tint, x.sail, x.v], i * 4);
      const land = model.kind === "army" || model.kind === "marker";
      a3.set([(x.aim * Math.PI) / 180, x.aim !== 0 ? 1 : 0, land ? 1 : 0, x.sink], i * 4);
      const paints = side.paint?.length ? side.paint : model.kind === "warship" ? DEFAULT_PAINT.warship : [side.color];
      pa.set([...lin(paints[Math.floor(x.tint * paints.length) % paints.length]), 0], i * 4);
      st.set(side.stripe && x.tint > 0.5 ? [...lin(side.stripe), 1] : [0, 0, 0, 0], i * 4);
      const p = new THREE.Vector3(x.x, x.y, x.z);
      bbox = bbox ? bbox.expandByPoint(p) : new THREE.Box3(p.clone(), p.clone());
      if (!land && Math.abs(x.v) > 0.1) {
        const wm = new THREE.Matrix4().compose(new THREE.Vector3(x.x, 0, x.z), q, new THREE.Vector3(0.001 * (len / 37), 0.001, 0.001 * (len / 37)));
        moving.push({ mat: wm, a1: [...a1.subarray(i * 4, i * 4 + 4)], a2: [...a2.subarray(i * 4, i * 4 + 4)] });
      }
    });
    geo.setAttribute("aShip", new THREE.InstancedBufferAttribute(a1, 4));
    geo.setAttribute("aShip2", new THREE.InstancedBufferAttribute(a2, 4));
    geo.setAttribute("aShip3", new THREE.InstancedBufferAttribute(a3, 4));
    geo.setAttribute("aPaint", new THREE.InstancedBufferAttribute(pa, 4));
    geo.setAttribute("aStripe", new THREE.InstancedBufferAttribute(st, 4));
    mesh.frustumCulled = false;
    meshes.push(mesh);
    const sh = new THREE.InstancedMesh(geo, shadowMat, n);
    sh.instanceMatrix = mesh.instanceMatrix;
    sh.frustumCulled = false;
    shadowScene.add(sh);
  });
  let wakes: THREE.InstancedMesh | null = null;
  if (moving.length) {
    const wg = new THREE.PlaneGeometry(110, 260, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -100);
    const wmat = new THREE.ShaderMaterial({
      vertexShader: WAKE_VS,
      fragmentShader: WAKE_FS,
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    wakes = new THREE.InstancedMesh(wg, wmat, moving.length);
    const w1 = new Float32Array(moving.length * 4), w2 = new Float32Array(moving.length * 4);
    moving.forEach((mv, k) => {
      wakes!.setMatrixAt(k, mv.mat);
      w1.set(mv.a1, k * 4);
      w2.set(mv.a2, k * 4);
    });
    wg.setAttribute("aShip", new THREE.InstancedBufferAttribute(w1, 4));
    wg.setAttribute("aShip2", new THREE.InstancedBufferAttribute(w2, 4));
    wakes.frustumCulled = false;
    wakes.renderOrder = 2;
  }
  return { meshes, shadowScene, wakes, bbox };
}

/** The sun's orthographic view of the units: a depth map the sea and wake shaders read for unit shadows. */
function buildShadow(u: U, f: UnitObjs): ShipShadow {
  if (!f.bbox) return null;
  const rt = new THREE.WebGLRenderTarget(4096, 4096, { depthBuffer: true });
  rt.depthTexture = new THREE.DepthTexture(4096, 4096, THREE.UnsignedIntType);
  const L = (u.uSunDir.value as THREE.Vector3).clone();
  const c = f.bbox.getCenter(new THREE.Vector3());
  const cam = new THREE.OrthographicCamera();
  cam.position.copy(c).addScaledVector(L, 40);
  cam.up.set(0, 1, 0);
  cam.lookAt(c);
  cam.updateMatrixWorld(true);
  const inv = cam.matrixWorldInverse;
  const bb = new THREE.Box3();
  for (const x of [f.bbox.min.x - 0.3, f.bbox.max.x + 0.3]) for (const z of [f.bbox.min.z - 0.3, f.bbox.max.z + 0.3]) for (const y of [f.bbox.min.y, f.bbox.max.y + 0.06]) bb.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(inv));
  cam.left = bb.min.x;
  cam.right = bb.max.x;
  cam.bottom = bb.min.y;
  cam.top = bb.max.y;
  cam.near = -bb.max.z - 0.1;
  cam.far = -bb.min.z + 0.1;
  cam.updateProjectionMatrix();
  (u.uShadowMat.value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  u.uShipShadow.value = rt.depthTexture;
  u.uShadowOn.value = 1;
  return { rt, cam, scene: f.shadowScene };
}

// ---------------------------------------------------------------- trees (clumps on vegetated land near the subject)
const TREE_VS = /* glsl */ `
${LOGDEPTH_VS}
${COMMON}
attribute vec4 aTree;
attribute float aShade;
varying vec3 vW;
varying vec3 vN;
varying float vShade;
void main() {
  // shrink trees to nothing far away (no sub-pixel speckle from orbit)
  float s = aTree.w * (1.0 - smoothstep(6.0, 18.0, length(aTree.xyz - cameraPosition)));
  vec3 p = position * vec3(s, s * 1.15, s);
  vW = aTree.xyz + p + vec3(0.0, s * 0.9, 0.0);
  vN = normalize(position * vec3(1.0, 0.8, 1.0));
  vShade = aShade;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  #include <logdepthbuf_vertex>
}`;
const TREE_FS = /* glsl */ `
${LOGDEPTH_FS}
${COMMON}
uniform vec3 uTreeA, uTreeB;
varying vec3 vW;
varying vec3 vN;
varying float vShade;
void main() {
  #include <logdepthbuf_fragment>
  vec3 N = normalize(vN);
  vec3 alb = mix(uTreeA, uTreeB, vShade) * (0.8 + 0.35 * fbm(vW.xz * 4000.0));
  float sunVis = fieldA(vec2(vW.x, -vW.z)).r;
  vec3 amb = mix(uGroundCol, uSkyCol, 0.5 + 0.5 * N.y);
  vec3 col = alb * (uSunCol * max(dot(N, uSunDir) * 0.8 + 0.2, 0.0) * sunVis + amb * 2.2);
  gl_FragColor = vec4(applyFog(col, vW), 1.0);
}`;
function buildTrees(u: U, d: Data, pal: Pal) {
  const n = d.trees.length / 5;
  if (!n) return null;
  const g = new THREE.InstancedBufferGeometry();
  const ico = new THREE.IcosahedronGeometry(1, 0);
  g.setAttribute("position", ico.getAttribute("position"));
  if (ico.index) g.setIndex(ico.index);
  const t4 = new Float32Array(n * 4), sh = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    t4.set([d.trees[i * 5], d.trees[i * 5 + 1], d.trees[i * 5 + 2], d.trees[i * 5 + 3]], i * 4);
    sh[i] = d.trees[i * 5 + 4];
  }
  g.setAttribute("aTree", new THREE.InstancedBufferAttribute(t4, 4));
  g.setAttribute("aShade", new THREE.InstancedBufferAttribute(sh, 1));
  g.instanceCount = n;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: TREE_VS, fragmentShader: TREE_FS, uniforms: { ...u, uTreeA: { value: v3(pal.tree[0]) }, uTreeB: { value: v3(pal.tree[1]) } } }));
  mesh.frustumCulled = false;
  return mesh;
}

// ---------------------------------------------------------------- battle fx: camera-facing soft sprites
const FX_VS = /* glsl */ `
${LOGDEPTH_VS}
${COMMON}
attribute vec4 aP0; // kind, t0, life, size (km)
attribute vec4 aP1; // x, y, z, seed
uniform vec2 uWind; // km/s (east, -north)
varying vec2 vUv;
varying vec4 vK;    // kind, age 0..1, seed, -
varying vec3 vW;
void main() {
  float age = uTime - aP0.y;
  float a = age / aP0.z;
  vUv = position.xy;
  vK = vec4(aP0.x, a, aP1.w, 0.0);
  if (age < 0.0 || a > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vW = vec3(0.0); return; }
  vec3 c = aP1.xyz;
  vec2 sz = vec2(aP0.w);
  if (aP0.x < 0.5) sz *= 0.6 + 0.8 * a;                                                  // flash
  else if (aP0.x < 1.5) { sz *= 1.0 + 2.5 * sqrt(a); c.xz += uWind * age * 1.5; c.y += 0.006 * age; } // gun smoke
  else if (aP0.x < 2.5) { float h = sin(3.14159 * min(a * 1.25, 1.0)); sz *= vec2(0.45 + 0.5 * a, 0.3 + 3.7 * h); c.y += sz.y * 0.92; } // splash column
  else { sz *= 0.8 + 3.2 * sqrt(a); c.xz += uWind * age * (1.0 + a); c.y += 0.03 * age + sz.y * 0.5; } // smoke column
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = aP0.x > 1.5 && aP0.x < 2.5 ? vec3(0.0, 1.0, 0.0) : vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vW = c + right * position.x * sz.x + up * position.y * sz.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  #include <logdepthbuf_vertex>
}`;
const FX_FS = /* glsl */ `
${LOGDEPTH_FS}
${COMMON}
varying vec2 vUv;
varying vec4 vK;
varying vec3 vW;
void main() {
  #include <logdepthbuf_fragment>
  float r = length(vUv);
  float soft = 1.0 - smoothstep(0.25, 1.0, r);
  float nz = fbm(vUv * 2.5 + vK.z * 17.0 + vK.y * 1.5);
  float a = vK.y;
  float sunVis = fieldA(vec2(vW.x, -vW.z)).r;
  vec3 amb = uSkyCol * 1.5;
  if (vK.x < 0.5) {
    // flash: additive (alpha 0), very bright so bloom picks it up, gone in a few frames
    float e = soft * soft * (1.0 - a) * (1.0 - a);
    gl_FragColor = vec4(vec3(1.0, 0.62, 0.28) * 18.0 * e, 0.0);
  } else if (vK.x < 1.5 || vK.x > 2.5) {
    // smoke: grey (gun smoke) or dark (smoke column), lit by sun and sky, thinning out with age
    float dens = soft * smoothstep(0.15, 0.75, nz + 0.35 * (1.0 - r)) * (1.0 - a) * smoothstep(0.0, 0.06, a);
    vec3 base = vK.x > 2.5 ? vec3(0.045, 0.043, 0.042) : vec3(0.55, 0.54, 0.5);
    vec3 col = base * (uSunCol * 0.3 * sunVis + amb);
    float al = clamp(dens * (vK.x > 2.5 ? 0.8 : 0.32), 0.0, 1.0);
    gl_FragColor = vec4(applyFog(col, vW) * al, al);
  } else {
    // splash: a column of spray, narrow at the water, a ragged crown at the top, falling back as it ages
    float y01 = vUv.y * 0.5 + 0.5;
    float width = mix(0.35, 0.95, pow(y01, 0.7));
    float col01 = (1.0 - smoothstep(width * 0.45, width, abs(vUv.x))) * (1.0 - smoothstep(0.55, 1.0, y01 + (nz - 0.5) * 0.5)) * smoothstep(0.0, 0.06, y01);
    float dens = col01 * smoothstep(0.2, 0.7, nz + 0.3 * (1.0 - y01)) * (1.0 - a * a);
    vec3 col = vec3(0.92) * (uSunCol * 0.4 * sunVis + amb);
    float al = clamp(dens * 0.9, 0.0, 1.0);
    gl_FragColor = vec4(applyFog(col, vW) * al, al);
  }
}`;
function buildFx(u: U, d: Data) {
  const n = d.particles.length;
  if (!n) return null;
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(2, 2);
  g.setAttribute("position", quad.getAttribute("position"));
  g.setIndex(quad.index);
  const p0 = new Float32Array(n * 4), p1 = new Float32Array(n * 4);
  d.particles.forEach(([kind, x, y, z, t0, life, size, seed], i) => {
    p0.set([kind, t0, life, size], i * 4);
    p1.set([x, y, z, seed], i * 4);
  });
  g.setAttribute("aP0", new THREE.InstancedBufferAttribute(p0, 4));
  g.setAttribute("aP1", new THREE.InstancedBufferAttribute(p1, 4));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    vertexShader: FX_VS,
    fragmentShader: FX_FS,
    uniforms: { ...u, uWind: { value: new THREE.Vector2(d.wind[0], d.wind[1]) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

// ---------------------------------------------------------------- post: bloom, tone mapping, grade
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uFrame: { value: 0 }, uAspect: { value: 16 / 9 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uFrame;
uniform float uAspect;
varying vec2 vUv;
float h(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c += (vec3(-0.012, 0.004, 0.02) * (1.0 - l) + vec3(0.02, 0.008, -0.018) * l); // cool shadows, warm highlights
  vec2 q = (vUv - 0.5) * vec2(uAspect > 1.0 ? 1.0 : uAspect, uAspect > 1.0 ? 1.0 / uAspect : 1.0);
  c *= 1.0 - 0.55 * pow(length(q) * 1.25, 2.6);
  c += (h(vUv * 1931.0 + uFrame * 17.0) - 0.5) * 0.018;
  gl_FragColor = vec4(c, 1.0);
}`,
};

function Post({ shadow, frame, bloom, exposure }: { shadow: ShipShadow; frame: number; bloom: number; exposure: number }) {
  const { gl, scene, camera, size } = useThree();
  const chain = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, rt);
    c.setPixelRatio(1);
    c.setSize(size.width, size.height);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), bloom, 0.42, 2.4));
    c.addPass(new OutputPass());
    const grade = new ShaderPass(GradeShader);
    grade.uniforms.uAspect.value = size.width / size.height;
    c.addPass(grade);
    return { c, grade };
  }, [gl, scene, camera, size.width, size.height, bloom]);
  chain.grade.uniforms.uFrame.value = frame;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = exposure;
  useFrame(() => {
    if (shadow) {
      gl.setRenderTarget(shadow.rt);
      gl.clear();
      gl.render(shadow.scene, shadow.cam);
      gl.setRenderTarget(null);
    }
    chain.c.render();
  }, 1);
  return null;
}

// ---------------------------------------------------------------- the world
export function World({ d, b, cam, t, frame, aspect }: { d: Data; b: Storyboard; cam: Cam; t: number; frame: number; aspect: number }) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const look = lookOf(b);
  const w = useMemo(() => {
    const u = makeUniforms(d, b);
    const pal = PALETTE[look.preset];
    const skyU = (s: Sky) => {
      const su = s.material.uniforms;
      su.turbidity.value = look.turbidity;
      su.rayleigh.value = look.rayleigh;
      su.mieCoefficient.value = 0.0035;
      su.mieDirectionalG.value = 0.8;
      su.sunPosition.value.copy(u.uSunDir.value as THREE.Vector3);
      return s;
    };
    // environment cube of the sky (reflections, fog colour)
    const skyScene = new THREE.Scene();
    const envSky = skyU(new Sky());
    envSky.scale.setScalar(100);
    skyScene.add(envSky);
    const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    new THREE.CubeCamera(0.1, 1000, cubeRT).update(gl, skyScene);
    u.uEnv.value = cubeRT.texture;
    const sky = skyU(new Sky());
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    sky.material.depthTest = false;
    const imagery: [number, number] = [look.imageryNear, look.imageryFar];
    const close = terrainMesh(u, pal, imagery, d.meta.close, d.close.h, d.close.aux, d.wide.col, false, 128, 128);
    const wide = terrainMesh(u, pal, imagery, d.meta.wide, d.wide.h, d.wide.aux, d.wide.col, true, 128, 128);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(16000, 16000, 160, 160).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({ vertexShader: WATER_VS, fragmentShader: WATER_FS, uniforms: { ...u, uWave: { value: waveTexture() }, uWaveSlope: { value: look.waveSlope }, uDeep: { value: v3(pal.deep) }, uMid: { value: v3(pal.mid) }, uShal: { value: v3(pal.shal) } } }),
    );
    water.frustumCulled = false;
    const units = buildUnits(u, d, b);
    const shadow = buildShadow(u, units);
    return { u, sky, close, wide, water, units, shadow, trees: buildTrees(u, d, pal), fx: buildFx(u, d) };
  }, [d, b, gl, look.preset, look.turbidity, look.rayleigh, look.imageryNear, look.imageryFar, look.waveSlope]);
  w.u.uTime.value = t;
  applyCam(camera, cam, aspect);
  w.sky.position.copy(cam.pos);
  w.sky.scale.setScalar(cam.far * 0.5);
  return (
    <>
      <primitive object={w.sky} />
      <primitive object={w.wide} />
      <primitive object={w.close} />
      <primitive object={w.water} />
      {w.trees ? <primitive object={w.trees} /> : null}
      {w.units.meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      {w.units.wakes ? <primitive object={w.units.wakes} /> : null}
      {w.fx ? <primitive object={w.fx} /> : null}
      <Post shadow={w.shadow} frame={frame} bloom={look.bloom} exposure={look.exposure} />
    </>
  );
}
