// Satellite Shorts kit (m28-m32): a WebGL orthographic globe textured with our baked NASA imagery (tools/lib-sat.ts),
// a d3 orthographic projection that matches it pixel for pixel for SVG overlays, a globe-to-street camera, and the
// on-map devices of the format drawn in code in our own identity ("Satellite Fact"): violet / rose / cyan / lime fills
// with tinted glow outlines, dark-glass label chips, sticker tokens, a dark tear-off calendar, a distance line with a
// clock, a non-graphic impact, hexagon step badges and a caption with a mint keyword marker.
import { geoDistance, geoInterpolate, geoOrthographic, geoPath, type GeoPermissibleObjects, type GeoProjection } from "d3-geo";
import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { backOut, clamp01, ease, easeOut, lerp, rand, type LL, type P2 } from "./core";
import { F } from "./fonts";
import { alpha, useSkin, type SkinApi } from "./skin";
import { useClean } from "./clean";

export { SAT_PATCHES, type BBox } from "./sat-patches";
import { SAT_PATCHES } from "./sat-patches";
import { SvgImage } from "./ui";

/** Imagery credits for satellite clips. */
export const SAT_CREDIT = {
  bmng: "Satellite imagery: NASA Blue Marble Next Generation via NASA GIBS (public domain)",
  weld: "Close-range satellite: Landsat Global WELD (NASA / USGS, public domain)",
  sea: "Sea depth: ETOPO1 / GEBCO via Terrain Tiles (AWS Open Data) · Coastline: © OpenStreetMap contributors (ODbL)",
};

// ---------------------------------------------------------------- identity
/** "Satellite Fact" palette. No red/orange fills and no yellow keyword: our look, not the channels we studied. */
export const SF = {
  violet: "#8B5CF6",
  rose: "#F0468E",
  cyan: "#22CBEE",
  lime: "#A6E03A",
  slate: "#94A3B8",
  mint: "#6EF2D0",
  ink: "#070B10",
  glass: "rgba(7,11,16,0.66)",
  white: "#F7FAFC",
};
/** Light tint of a fill colour (outline and glow). */
export const tint = (hex: string, k = 0.55) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return `rgb(${c.join(",")})`;
};
export const FONT_LABEL = F("Barlow Condensed");
export const FONT_CAP = F("IBM Plex Sans");

// ---------------------------------------------------------------- camera
/** Globe view: centre lon/lat (deg), sphere radius R (px), screen centre, zoom-blur amount 0..1. */
export type View = { lon: number; lat: number; R: number; cx: number; cy: number; blur: number };
/**
 * Camera key. `span` = degrees of latitude across the frame's shorter side at the centre (~127 = whole globe with a
 * margin). `fly` pulls back mid-move in proportion to the distance; `whoosh` adds zoom blur during the move.
 * `dy` shifts the globe centre down (fraction of H) so a caption has room.
 */
export type SatKey = { t: number; at: LL; span: number; d?: number; ease?: (x: number) => number; fly?: boolean; whoosh?: boolean; dy?: number };

export function satCam(keys: SatKey[], t: number, W: number, H: number): View {
  const m = Math.min(W, H);
  const Rof = (span: number) => m / ((span * Math.PI) / 180);
  let cur: View = { lon: keys[0].at[0], lat: keys[0].at[1], R: Rof(keys[0].span), cx: W / 2, cy: H / 2 + (keys[0].dy ?? 0) * H, blur: 0 };
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t < k.t) break;
    const d = k.d ?? 1.6;
    const e = ease(t, k.t, k.t + d, k.ease);
    const at = geoInterpolate([cur.lon, cur.lat], k.at)(e) as LL;
    const dist = (geoDistance([cur.lon, cur.lat], k.at) * 180) / Math.PI;
    const R0 = cur.R, R1 = Rof(k.span);
    let logR = lerp(Math.log(R0), Math.log(R1), e);
    if (k.fly) {
      // pull back so the hop never crosses more than ~1.2 view widths at full zoom
      const viewDeg = Math.min(127, (m / Math.min(R0, R1)) * (180 / Math.PI));
      logR -= Math.max(0, Math.log(1 + dist / viewDeg) * 0.9) * 4 * e * (1 - e);
    }
    // zoom-blur: a short whoosh at the fastest part of the move (e is 0 before the key and 1 after, so this is 0
    // outside the move)
    const speed = 0.6 * (4 * e * (1 - e)) ** 6;
    cur = {
      lon: at[0], lat: at[1], R: Math.exp(logR), cx: W / 2, cy: lerp(cur.cy, H / 2 + (k.dy ?? 0) * H, e),
      blur: k.whoosh ? Math.max(cur.blur * (1 - e), speed) : cur.blur * (1 - e),
    };
  }
  return cur;
}

/** d3 projection matching the WebGL globe for this view. */
export const satProj = (v: View): GeoProjection => geoOrthographic().rotate([-v.lon, -v.lat]).scale(v.R).translate([v.cx, v.cy]).clipAngle(90).precision(0.4);

/** Screen point of lon/lat, or null on the far side. */
export function satXY(v: View, ll: LL): P2 | null {
  if (geoDistance(ll, [v.lon, v.lat]) > Math.PI / 2 - 0.01) return null;
  const p = satProj(v)(ll);
  return p ? [p[0], p[1]] : null;
}

// ---------------------------------------------------------------- WebGL globe
const VS = `#version 300 es
in vec2 a; out vec2 vp; void main(){ vp = a; gl_Position = vec4(a, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 u_res; uniform vec2 u_c; uniform float u_R; uniform vec2 u_ll0; uniform float u_blur; uniform float u_dark;
uniform sampler2D u_world;
uniform sampler2D u_p0; uniform sampler2D u_p1; uniform sampler2D u_p2; uniform sampler2D u_p3;
uniform vec4 u_b0; uniform vec4 u_b1; uniform vec4 u_b2; uniform vec4 u_b3; uniform int u_np;
uniform vec3 u_space; uniform vec3 u_glow; uniform int u_grade; uniform vec3 u_ga; uniform vec3 u_gb;
// map looks (src/kit/skin.tsx Base): land / elevation / depth rasters next to the imagery, look colours, time, px scale
uniform int u_base;
uniform sampler2D u_lw; uniform sampler2D u_l0; uniform sampler2D u_l1; uniform sampler2D u_l2; uniform sampler2D u_l3;
uniform vec4 u_lhas;
uniform vec3 u_land; uniform vec3 u_land2; uniform vec3 u_sea; uniform vec3 u_sea2; uniform vec3 u_edge; uniform vec3 u_inkc;
uniform float u_time; uniform float u_px;
in vec2 vp; out vec4 o;
const float PI = 3.141592653589793;
const vec3 LUM = vec3(0.299, 0.587, 0.114);
vec3 patchMix(vec3 col, sampler2D tex, vec4 b, vec2 ll, vec2 dx, vec2 dy) {
  vec2 uv = vec2((ll.x - b.x) / (b.z - b.x), (b.w - ll.y) / (b.w - b.y));
  float e = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  if (e <= 0.0) return col;
  float f = smoothstep(0.0, 0.035, e);
  vec2 s = vec2(1.0 / (b.z - b.x), -1.0 / (b.w - b.y));
  return mix(col, textureGrad(tex, uv, dx * s, dy * s).rgb, f);
}
// skin grades: 0 natural, 1 night, 2 duotone, 3 paper tint, 4 vivid relief, 5 mono + accent
vec3 grade(vec3 c) {
  float l = dot(c, LUM);
  if (u_grade == 1) return mix(u_ga, u_gb, clamp(pow(l * 1.5, 1.15), 0.0, 1.0));
  if (u_grade == 2) return mix(u_ga, u_gb, smoothstep(0.03, 0.72, l));
  if (u_grade == 3) return mix(u_ga, u_gb, clamp(0.22 + 1.15 * l, 0.0, 1.0)) + 0.22 * (c - vec3(l));
  if (u_grade == 4) { vec3 v = mix(vec3(l), c, 1.55); return clamp((v - 0.45) * 1.3 + 0.47, 0.0, 1.0); }
  if (u_grade == 5) return mix(u_ga, u_gb, clamp(l * 1.25, 0.0, 1.0));
  return c;
}
// ---- sampling with an analytic footprint: k screen px around ll (dx, dy in world uv; gx, gy in degrees)
struct G { vec2 dx; vec2 dy; vec2 gx; vec2 gy; };
G foot(vec2 ll, float k, float z) {
  float d = degrees(1.0 / u_R) * k / max(z, 0.15);
  float cl = max(cos(radians(ll.y)), 0.05);
  G g; g.dx = vec2(d / cl / 360.0, 0.0); g.dy = vec2(0.0, d / 180.0); g.gx = vec2(d / cl, 0.0); g.gy = vec2(0.0, -d);
  return g;
}
vec2 wuv(vec2 ll) { return vec2(ll.x / 360.0 + 0.5, (90.0 - ll.y) / 180.0); }
vec3 satAt(vec2 ll, G g) {
  vec3 c = textureGrad(u_world, wuv(ll), g.dx, g.dy).rgb;
  if (u_np > 0) c = patchMix(c, u_p0, u_b0, ll, g.gx, g.gy);
  if (u_np > 1) c = patchMix(c, u_p1, u_b1, ll, g.gx, g.gy);
  if (u_np > 2) c = patchMix(c, u_p2, u_b2, ll, g.gx, g.gy);
  if (u_np > 3) c = patchMix(c, u_p3, u_b3, ll, g.gx, g.gy);
  return c;
}
// r = land 0..1, g = sqrt(elevation / 6000 m), b = sqrt(depth / 6000 m)
vec3 lookAt(vec2 ll, G g) {
  vec3 c = textureGrad(u_lw, wuv(ll), g.dx, g.dy).rgb;
  if (u_lhas.x > 0.5) c = patchMix(c, u_l0, u_b0, ll, g.gx, g.gy);
  if (u_lhas.y > 0.5) c = patchMix(c, u_l1, u_b1, ll, g.gx, g.gy);
  if (u_lhas.z > 0.5) c = patchMix(c, u_l2, u_b2, ll, g.gx, g.gy);
  if (u_lhas.w > 0.5) c = patchMix(c, u_l3, u_b3, ll, g.gx, g.gy);
  return c;
}
// hillshade from the elevation channel, light from the north-west; s = step in screen px, k = strength
float hill(vec2 ll, float s, float k, float z) {
  G g = foot(ll, s, z);
  float d = degrees(1.0 / u_R) * s / max(z, 0.15), cl = max(cos(radians(ll.y)), 0.05);
  float eW = lookAt(ll - vec2(d / cl, 0.0), g).g, eE = lookAt(ll + vec2(d / cl, 0.0), g).g;
  float eS = lookAt(ll - vec2(0.0, d), g).g, eN = lookAt(ll + vec2(0.0, d), g).g;
  return clamp(0.5 + k * ((eE - eW) + (eS - eN)), 0.0, 1.0);
}
// ll moved by a screen offset (px; +x right, +y down)
vec2 shift(vec2 ll, vec2 px, float z) {
  float d = degrees(1.0 / u_R) / max(z, 0.15), cl = max(cos(radians(ll.y)), 0.05);
  return ll + vec2(px.x * d / cl, -px.y * d);
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
mat2 rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
// band of width w px centred on the coast (d = signed px distance, + on land)
float line(float d, float w) { return 1.0 - smoothstep(w * 0.5 - 0.7, w * 0.5 + 0.7, abs(d)); }
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return m[q.x + q.y * 4] / 16.0;
}
// cloud fbm in degrees; octaves finer than ~4 px fade out
float clouds(vec2 p, float pd) {
  float v = 0.0, a = 0.5, f = 1.0, wsum = 0.0;
  for (int i = 0; i < 5; i++) {
    float wl = 1.0 / f, w = a * smoothstep(4.0 * pd, 9.0 * pd, wl);
    v += w * vnoise(p * f + float(i) * 17.3); wsum += a; f *= 2.03; a *= 0.5;
  }
  return v / wsum;
}
// low-poly facet colour for a triangle grid of cell size s degrees
vec3 facet(vec2 ll, float s, float z) {
  float c0 = max(cos(u_ll0.y), 0.2);
  vec2 p = vec2(ll.x * c0, ll.y) / s, b = floor(p), f = p - b;
  bool up = f.x + f.y > 1.0;
  vec2 A = up ? b + vec2(1.0, 0.0) : b, B = up ? b + vec2(0.0, 1.0) : b + vec2(1.0, 0.0), C = up ? b + vec2(1.0, 1.0) : b + vec2(0.0, 1.0);
  vec2 cen = (A + B + C) / 3.0;
  vec2 cl = vec2(cen.x * s / c0, cen.y * s);
  G g = foot(cl, s * u_R / degrees(1.0) * 0.35, z);
  vec3 L = lookAt(cl, g);
  float eA = lookAt(vec2(A.x * s / c0, A.y * s), g).g, eB = lookAt(vec2(B.x * s / c0, B.y * s), g).g, eC = lookAt(vec2(C.x * s / c0, C.y * s), g).g;
  float k = L.r > 0.5 ? 9.0 : -3.0;
  vec3 n = normalize(cross(vec3(B - A, k * (eB - eA)), vec3(C - A, k * (eC - eA))));
  if (n.z < 0.0) n = -n;
  float sh = 0.62 + 0.55 * dot(n, normalize(vec3(-0.55, 0.55, 0.62))) - 0.3;
  vec3 c;
  if (L.r > 0.5) {
    // own palette by height (lowland green > meadow > sand > clay > snow), nudged by how green the imagery is
    float e = L.g;
    c = e < 0.3 ? mix(u_land, vec3(0.5, 0.69, 0.41), smoothstep(0.12, 0.3, e)) : e < 0.55 ? mix(vec3(0.5, 0.69, 0.41), vec3(0.9, 0.76, 0.48), smoothstep(0.3, 0.55, e)) : e < 0.8 ? mix(vec3(0.9, 0.76, 0.48), u_land2, smoothstep(0.55, 0.8, e)) : vec3(0.96, 0.95, 0.92);
    vec3 sc = satAt(cl, g);
    c = mix(c, c * (0.85 + 0.5 * (sc.g - 0.5 * (sc.r + sc.b))), 0.6);
  } else c = mix(u_sea, u_sea2, smoothstep(0.02, 0.6, L.b));
  float ed = up ? min(min(1.0 - f.x, 1.0 - f.y), abs(f.x + f.y - 1.0)) : min(min(f.x, f.y), abs(f.x + f.y - 1.0));
  float jit = 0.86 + 0.28 * hash(b * 1.7 + (up ? 0.5 : 0.0) + s);
  return c * clamp(sh + 0.5, 0.55, 1.3) * jit * (1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.025, ed)));
}
// ---- the map looks: 1 pastel, 2 vivid, 3 clay, 4 kawaii, 5 crayon, 6 low-poly, 7 pixel, 8 comic, 9 glass dashboard,
// 10 cloud flyover, 11 felt, 12 contour line, 13 field-notebook paper (m44)
vec3 lookColor(vec2 ll, float z, vec2 frag) {
  G g = foot(ll, 1.0, z);
  vec3 T = lookAt(ll, g);
  float L = T.r, ge = T.g, dp = T.b;
  float dpx = (L - 0.5) / max(fwidth(L), 1e-4);
  float aa = clamp(0.5 + dpx / 1.2, 0.0, 1.0);
  vec2 sp = frag / u_px;
  if (u_base == 1) {
    float h = hill(ll, 1.5, 5.0, z);
    vec3 land = mix(u_land, u_land2, smoothstep(0.2, 0.6, ge)) * (0.94 + 0.12 * h);
    float Lb = lookAt(ll, foot(ll, 16.0, z)).r;
    vec3 sea = mix(u_sea, u_sea2, smoothstep(0.02, 0.5, dp));
    sea = mix(sea, mix(u_sea, vec3(1.0), 0.45), 0.5 * Lb);
    return mix(mix(sea, land, aa), u_edge, line(dpx, 2.4 * u_px));
  }
  if (u_base == 2) {
    vec3 c0 = satAt(ll, g); float l = dot(c0, LUM);
    vec3 v = clamp((mix(vec3(l), c0, 1.85) - 0.5) * 1.18 + 0.55, 0.0, 1.0);
    v = mix(v, vec3(0.97), 0.85 * smoothstep(0.64, 0.8, ge));
    float Lb = lookAt(ll, foot(ll, 14.0, z)).r;
    vec3 sea = mix(u_sea, u_sea2, smoothstep(0.03, 0.62, dp)) * (0.88 + 0.5 * clamp(l - 0.12, 0.0, 0.3));
    sea = mix(sea, u_sea * 1.15 + 0.08, 0.35 * Lb);
    return mix(sea, v, aa);
  }
  if (u_base == 3) {
    float h = hill(ll, 3.0, 16.0, z);
    vec3 land = mix(u_land, u_land2, smoothstep(0.2, 0.6, ge)) * (0.7 + 0.56 * h);
    float Lb = lookAt(ll, foot(ll, 10.0, z)).r;
    land *= mix(0.86, 1.0, smoothstep(0.55, 0.95, Lb));
    float sh = lookAt(shift(ll, vec2(-8.0, -8.0) * u_px, z), foot(ll, 7.0, z)).r;
    vec3 sea = mix(u_sea, u_sea2, smoothstep(0.03, 0.6, dp)) * (1.0 - 0.34 * sh);
    vec3 c = mix(sea, land, aa);
    return mix(c, u_edge, line(dpx - 1.6 * u_px, 2.2 * u_px) * 0.75);
  }
  if (u_base == 4) {
    vec3 land = mix(u_land, u_land2, step(0.45, ge) * 0.85);
    vec2 fl = fract((sp + vec2(floor(sp.y / 36.0) * 18.0, 0.0)) / 36.0) - 0.5;
    land = mix(land, u_land2, 0.8 * (1.0 - smoothstep(0.1, 0.13, length(fl))));
    vec2 f = fract(sp / 26.0) - 0.5;
    vec3 sea = mix(u_sea, u_sea2, 1.0 - smoothstep(0.25, 0.29, length(f)));
    float Lb = lookAt(ll, foot(ll, 16.0, z)).r;
    float shd = lookAt(shift(ll, vec2(-5.0, -7.0) * u_px, z), foot(ll, 16.0, z)).r;
    sea *= 1.0 - 0.16 * smoothstep(0.08, 0.3, shd);
    vec3 c = mix(sea, u_edge, smoothstep(0.1, 0.16, Lb));
    c = mix(c, u_inkc, 0.35 * (1.0 - smoothstep(0.03, 0.09, abs(Lb - 0.1))) * (1.0 - L));
    return mix(c, land, aa);
  }
  if (u_base == 5) {
    float st = vnoise(rot(0.52) * sp * vec2(0.55, 0.045)) * 0.6 + vnoise(sp * 0.7) * 0.4;
    float cov = smoothstep(0.25, 0.75, st);
    vec3 land = mix(u_land, u_land2, smoothstep(0.25, 0.6, ge));
    vec3 sea = mix(u_sea, u_sea2, smoothstep(0.03, 0.6, dp));
    vec3 c = mix(u_space, mix(sea, land, aa), 0.5 + 0.42 * cov);
    float wob = (vnoise(sp * 0.07) - 0.5) * 3.5 * u_px;
    c = mix(c, u_edge, line(dpx + wob, 2.2 * u_px) * (0.55 + 0.45 * vnoise(sp * 0.9)));
    return c * (0.95 + 0.07 * vnoise(sp * 1.7));
  }
  if (u_base == 6) {
    float s = degrees(1.0 / u_R) * 88.0 * u_px, lv = log2(s), s0 = exp2(floor(lv)), tk = smoothstep(0.42, 0.58, fract(lv));
    if (tk <= 0.0) return facet(ll, s0, z);
    if (tk >= 1.0) return facet(ll, 2.0 * s0, z);
    return mix(facet(ll, s0, z), facet(ll, 2.0 * s0, z), tk);
  }
  if (u_base == 7) {
    G gb = foot(ll, 12.0 * u_px, z);
    vec3 Tb = lookAt(ll, gb); vec3 c0 = satAt(ll, gb);
    float dth = (bayer4(floor(frag / (12.0 * u_px))) - 0.5) * 0.14;
    float Lw = lookAt(ll, foot(ll, 22.0 * u_px, z)).r;
    if (Tb.r < 0.5) {
      if (Lw > 0.18) return u_edge;
      float d = Tb.b + dth;
      return d < 0.16 ? mix(u_sea, vec3(1.0), 0.22) : d < 0.4 ? u_sea : u_sea2;
    }
    float e = Tb.g + dth, veg = c0.g - 0.5 * (c0.r + c0.b) + dth * 0.3;
    if (e > 0.8) return vec3(0.95, 0.96, 0.98);
    if (e > 0.56) return vec3(0.54, 0.5, 0.45);
    float lum = dot(c0, LUM) + dth * 0.25;
    if (veg > 0.01) return lum < 0.2 || e > 0.3 ? u_land2 : u_land;
    return vec3(0.79, 0.66, 0.42);
  }
  if (u_base == 8) {
    float h = hill(ll, 1.5, 6.0, z);
    vec3 land = mix(u_land, u_land2, step(0.42, ge));
    vec2 f = fract(rot(0.35) * sp / 11.0) - 0.5; float r = length(f);
    float tl = clamp((0.6 - h) * 1.8, 0.0, 1.0) * 0.5;
    land = mix(land, land * 0.6, 1.0 - smoothstep(tl - 0.04, tl + 0.04, r));
    float ts = (0.22 + 0.5 * smoothstep(0.02, 0.6, dp)) * 0.5;
    vec3 sea = mix(u_sea, u_sea2, 1.0 - smoothstep(ts - 0.04, ts + 0.04, r));
    return mix(mix(sea, land, aa), u_inkc, line(dpx, 4.5 * u_px));
  }
  if (u_base == 9) {
    float h = hill(ll, 1.5, 5.0, z);
    vec3 land = mix(u_land, u_land2, smoothstep(0.2, 0.6, ge)) * (0.8 + 0.45 * h);
    vec3 sea = mix(u_sea, u_sea2, smoothstep(0.02, 0.6, dp));
    vec3 c = mix(sea, land, aa);
    float sd = degrees(1.0 / u_R) * 90.0;
    float st = sd < 0.3 ? 0.25 : sd < 1.5 ? 1.0 : sd < 6.0 ? 5.0 : 15.0;
    vec2 gd = abs(fract(ll / st + 0.5) - 0.5) * st / max(fwidth(ll), vec2(1e-6));
    c += u_edge * 0.09 * (1.0 - smoothstep(0.5, 1.3, min(gd.x, gd.y)));
    float Lb = lookAt(ll, foot(ll, 12.0, z)).r;
    c += u_edge * 0.16 * Lb * (1.0 - L);
    return mix(c, u_edge, line(dpx, 1.5 * u_px) * 0.85);
  }
  if (u_base == 10) {
    vec3 c0 = satAt(ll, g); float l = dot(c0, LUM);
    vec3 v = mix(vec3(l), c0, 1.15);
    v *= mix(1.0, 0.62 + 0.78 * hill(ll, 2.0, 7.0, z), L);
    float pd = degrees(1.0 / u_R) / max(z, 0.15);
    vec2 cp = vec2(ll.x * cos(radians(ll.y)), ll.y) * 0.9 + vec2(u_time * 0.025, 0.0);
    float cv = clouds(cp, pd * 0.9);
    float cs = clouds(cp + vec2(0.22, -0.18), pd * 0.9);
    v *= 1.0 - 0.3 * smoothstep(0.58, 0.74, cs);
    v = mix(v, vec3(0.9 + 0.1 * cv), 0.9 * smoothstep(0.58, 0.76, cv));
    return mix(v, vec3(0.74, 0.84, 0.95), (1.0 - z) * 0.4);
  }
  if (u_base == 11) {
    float fib = vnoise(sp * 0.9) * 0.5 + vnoise(sp * 2.3) * 0.3 + vnoise(rot(1.0) * sp * vec2(4.0, 0.4)) * 0.2;
    float fz = (vnoise(sp * 0.35) - 0.5) * 3.0 * u_px;
    float a = clamp(0.5 + (dpx + fz) / 1.2, 0.0, 1.0);
    vec3 land = ge > 0.55 ? u_land2 * 0.82 : ge > 0.3 ? u_land2 : u_land;
    vec3 sea = dp > 0.3 ? u_sea2 : u_sea;
    vec3 c = mix(sea, land, a) * (0.85 + 0.24 * fib);
    float Lb = lookAt(ll, foot(ll, 12.0, z)).r;
    float band = smoothstep(0.55, 0.6, Lb) * (1.0 - smoothstep(0.66, 0.71, Lb)) * step(0.5, L);
    return mix(c, u_edge, band * step(0.45, fract((sp.x + sp.y) / 14.0)) * 0.95);
  }
  if (u_base == 13) {
    // field-notebook paper (style m44): cream land, muted teal sea, a faint 5 mm notebook grid, paper grain, thin
    // grey-brown coast and a soft paper vignette
    float h = hill(ll, 2.0, 4.0, z);
    vec3 land = mix(u_land, u_land2, smoothstep(0.25, 0.65, ge)) * (0.95 + 0.08 * h);
    vec3 sea = mix(u_sea, u_sea2, smoothstep(0.03, 0.6, dp));
    vec3 c = mix(sea, land, aa);
    vec2 gp = abs(fract(sp / 38.0 + 0.5) - 0.5) * 38.0;
    c = mix(c, u_inkc, 0.07 * (1.0 - smoothstep(0.4, 1.1, min(gp.x, gp.y))));
    c *= 0.96 + 0.06 * vnoise(sp * 0.8) + 0.03 * vnoise(sp * 0.06);
    c = mix(c, u_edge, line(dpx, 1.8 * u_px) * 0.8);
    vec2 q = frag / u_res - 0.5;
    return c * (1.0 - 0.22 * dot(q, q));
  }
  // 12 contour line
  float e = ge * ge * 6000.0, fe = max(fwidth(e), 0.01);
  vec3 c = mix(u_sea, mix(u_land2, u_land, 0.6), aa);
  float Lb = lookAt(ll, foot(ll, 26.0, z)).r;
  float wl = abs(fract(Lb * 5.0) - 0.5) * 2.0;
  c = mix(c, u_inkc, 0.3 * (1.0 - L) * (1.0 - smoothstep(0.0, 0.16, wl)) * smoothstep(0.03, 0.15, Lb));
  float d2 = abs(fract(e / 200.0 + 0.5) - 0.5) * 200.0 / fe, d10 = abs(fract(e / 1000.0 + 0.5) - 0.5) * 1000.0 / fe;
  float cl = ((1.0 - smoothstep(0.35, 1.0, d2)) * 0.4 + (1.0 - smoothstep(0.5, 1.4, d10)) * 0.5) * aa * step(40.0, e) * (1.0 - smoothstep(60.0, 150.0, fe));
  c = mix(c, u_inkc, clamp(cl, 0.0, 0.9));
  return mix(c, u_inkc, line(dpx, 1.9 * u_px));
}
vec4 shade(vec2 frag) {
  vec2 q = (frag - u_c) / u_R; q.y = -q.y;
  float r2 = dot(q, q);
  if (r2 > 1.0) {
    float d = (sqrt(r2) - 1.0) * u_R;
    float g = exp(-d / max(6.0, u_R * 0.05));
    vec2 sp = frag / u_res - 0.5;
    vec3 bg = u_space * (1.0 - (u_base == 0 ? 0.6 : 0.25) * dot(sp, sp));
    return vec4(bg + u_glow * g * 0.55, 0.0);
  }
  float z = sqrt(1.0 - r2);
  float cl = cos(u_ll0.y), sl = sin(u_ll0.y);
  float x0 = z * cl - q.y * sl, z0 = q.y * cl + z * sl, y0 = q.x;
  float lon = degrees(atan(y0, x0) + u_ll0.x);
  lon = mod(lon + 180.0, 360.0) - 180.0;
  float lat = degrees(asin(clamp(z0, -1.0, 1.0)));
  vec2 ll = vec2(lon, lat);
  vec3 col;
  if (u_base == 0) {
    // world texture with a seam-safe gradient at the antimeridian
    vec2 uv = vec2(lon / 360.0 + 0.5, (90.0 - lat) / 180.0);
    vec2 uv2 = vec2(fract(lon / 360.0 + 1.0), uv.y);
    vec2 dx = dFdx(uv), dy = dFdy(uv), dx2 = dFdx(uv2), dy2 = dFdy(uv2);
    if (abs(dx2.x) < abs(dx.x)) dx.x = dx2.x;
    if (abs(dy2.x) < abs(dy.x)) dy.x = dy2.x;
    col = textureGrad(u_world, uv, dx, dy).rgb;
    vec2 gx = vec2(dx.x * 360.0, -dx.y * 180.0), gy = vec2(dy.x * 360.0, -dy.y * 180.0);
    if (u_np > 0) col = patchMix(col, u_p0, u_b0, ll, gx, gy);
    if (u_np > 1) col = patchMix(col, u_p1, u_b1, ll, gx, gy);
    if (u_np > 2) col = patchMix(col, u_p2, u_b2, ll, gx, gy);
    if (u_np > 3) col = patchMix(col, u_p3, u_b3, ll, gx, gy);
    col = grade(col);
  } else col = lookColor(ll, z, frag);
  col *= u_dark;
  // limb: slight darkening plus a thin atmosphere rim (soft on the flat looks)
  bool deep = u_base == 0 || u_base == 2 || u_base == 6 || u_base == 10;
  col *= mix(deep ? 0.72 : 0.93, 1.0, smoothstep(0.0, 0.55, z));
  col += u_glow * pow(1.0 - z, 4.0) * (deep ? 0.45 : 0.25);
  return vec4(col, 1.0);
}
void main() {
  vec2 frag = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  // pixel look: one sample per 10 px block (scaled with the frame)
  if (u_base == 7) { float B = 12.0 * u_px; frag = (floor(frag / B) + 0.5) * B; }
  vec3 acc = vec3(0.0);
  if (u_blur > 0.002) {
    vec2 c = u_res * 0.5;
    for (int k = 0; k < 12; k++) {
      float s = 1.0 - u_blur * 0.22 * float(k) / 11.0;
      acc += shade(c + (frag - c) * s).rgb;
    }
    acc /= 12.0;
  } else acc = shade(frag).rgb;
  o = vec4(acc, 1.0);
}`;

type GLState = { gl: WebGL2RenderingContext; prog: WebGLProgram; tex: Map<string, WebGLTexture>; loc: (n: string) => WebGLUniformLocation | null };
const glCache = new WeakMap<HTMLCanvasElement, GLState>();

function setup(canvas: HTMLCanvasElement): GLState {
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, alpha: false });
  if (!gl) throw new Error("WebGL2 unavailable (render with --gl=angle)");
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const locs = new Map<string, WebGLUniformLocation | null>();
  const loc = (n: string) => {
    if (!locs.has(n)) locs.set(n, gl.getUniformLocation(prog, n));
    return locs.get(n)!;
  };
  return { gl, prog, tex: new Map(), loc };
}

function upload(st: GLState, name: string, img: HTMLImageElement) {
  const { gl } = st;
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, name === "world" ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const ext = gl.getExtension("EXT_texture_filter_anisotropic");
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  st.tex.set(name, tex);
}

const BASES = { satellite: 0, pastel: 1, vivid: 2, clay: 3, kawaii: 4, crayon: 5, lowpoly: 6, pixel: 7, comic: 8, glass: 9, cloud: 10, felt: 11, contour: 12, notebook: 13 } as const;
const GRADES = { natural: 0, night: 1, duotone: 2, paper: 3, relief: 4, mono: 5 } as const;

/** Loads public/sat/<file> into texture `key`; a missing optional file resolves false instead of failing the render. */
async function load(st: GLState, key: string, file: string, optional: boolean) {
  const img = new Image();
  img.src = staticFile(`sat/${file}`);
  try {
    await img.decode();
  } catch (e) {
    if (optional) return false;
    throw e;
  }
  upload(st, key, img);
  return true;
}

/**
 * Full-frame satellite globe. `patches` (coarse to fine, max 4) are SAT_PATCHES names drawn over the world texture
 * inside their bbox. `dark` scales the imagery (1 = as baked). The skin picks the rendering: the NASA imagery with a
 * colour grade, or one of the map looks drawn from the baked land / elevation / depth rasters (<name>.look.jpg).
 */
export function SatGlobe({ W, H, view, patches = [], dark: darkIn = 1, space: spaceIn, glow: glowIn }: { W: number; H: number; view: View; patches?: string[]; dark?: number; space?: string; glow?: string }) {
  const sk = useSkin();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const look = sk.base !== "satellite";
  const dark = darkIn * sk.dark;
  const space = spaceIn ?? (look ? sk.map.space : sk.id === "fact" ? "#05080D" : sk.colors.ink);
  const glow = glowIn ?? (look ? sk.map.edge : sk.id === "fact" ? "#5FE3CF" : sk.colors.key);
  const ref = useRef<HTMLCanvasElement>(null);
  const [has, setHas] = useState<boolean[] | null>(null);
  const [handle] = useState(() => delayRender("satellite textures"));
  const names = ["world", ...patches];
  useLayoutEffect(() => {
    const canvas = ref.current!;
    if (glCache.has(canvas)) return;
    const st = setup(canvas);
    glCache.set(canvas, st);
    Promise.all([
      ...names.map((n) => load(st, n, `${n}.jpg`, false)),
      // look rasters: the world one is required, a patch without one falls back to the world raster
      ...(look ? names.map((n) => load(st, `${n}.look`, `${n}.look.jpg`, n !== "world")) : []),
    ])
      .then((ok) => setHas(ok.slice(names.length + 1)))
      .catch((e) => cancelRender(e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const st = canvas && glCache.get(canvas);
    if (!st || !has) return;
    const { gl, loc } = st;
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
    gl.viewport(0, 0, W, H);
    gl.uniform2f(loc("u_res"), W, H);
    gl.uniform2f(loc("u_c"), view.cx, view.cy);
    gl.uniform1f(loc("u_R"), view.R);
    gl.uniform2f(loc("u_ll0"), (view.lon * Math.PI) / 180, (view.lat * Math.PI) / 180);
    gl.uniform1f(loc("u_blur"), clamp01(view.blur));
    gl.uniform1f(loc("u_dark"), dark);
    gl.uniform3f(loc("u_space"), ...rgb(space));
    gl.uniform3f(loc("u_glow"), ...rgb(glow));
    gl.uniform1i(loc("u_grade"), GRADES[sk.grade]);
    gl.uniform3f(loc("u_ga"), ...rgb(sk.gradeA));
    gl.uniform3f(loc("u_gb"), ...rgb(sk.gradeB));
    gl.uniform1i(loc("u_base"), BASES[sk.base]);
    gl.uniform3f(loc("u_land"), ...rgb(sk.map.land));
    gl.uniform3f(loc("u_land2"), ...rgb(sk.map.land2));
    gl.uniform3f(loc("u_sea"), ...rgb(sk.map.sea));
    gl.uniform3f(loc("u_sea2"), ...rgb(sk.map.sea2));
    gl.uniform3f(loc("u_edge"), ...rgb(sk.map.edge));
    gl.uniform3f(loc("u_inkc"), ...rgb(sk.map.ink));
    gl.uniform1f(loc("u_time"), frame / fps);
    gl.uniform1f(loc("u_px"), Math.min(W, H) / 1080);
    const bind = (unit: number, key: string, name: string) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, st.tex.get(key)!);
      gl.uniform1i(loc(name), unit);
    };
    bind(0, "world", "u_world");
    if (look) bind(5, "world.look", "u_lw");
    else gl.uniform1i(loc("u_lw"), 0);
    patches.slice(0, 4).forEach((p, i) => {
      bind(1 + i, p, `u_p${i}`);
      gl.uniform4f(loc(`u_b${i}`), ...SAT_PATCHES[p]);
      if (look && has[i]) bind(6 + i, `${p}.look`, `u_l${i}`);
      else gl.uniform1i(loc(`u_l${i}`), 0);
    });
    // unused samplers still need a valid unit
    for (let i = patches.length; i < 4; i++) {
      gl.uniform1i(loc(`u_p${i}`), 0);
      gl.uniform1i(loc(`u_l${i}`), 0);
    }
    gl.uniform1i(loc("u_np"), Math.min(4, patches.length));
    const hv = [0, 1, 2, 3].map((i) => (look && i < patches.length && has[i] ? 1 : 0));
    gl.uniform4f(loc("u_lhas"), hv[0], hv[1], hv[2], hv[3]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.finish();
    continueRender(handle);
  });
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: W, height: H }} />;
}

/** Soft vignette + subtle grade over the globe (keeps overlays readable); light looks scale it down. */
export function Vignette({ strength = 0.55 }: { strength?: number }) {
  const sk = useSkin();
  const s = strength * sk.vignette;
  if (s <= 0) return null;
  return <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(ellipse 75% 65% at 50% 45%, rgba(0,0,0,0) 55%, rgba(3,6,10,${s}) 100%)` }} />;
}

// ---------------------------------------------------------------- overlays
/** SVG layer filling the frame, with the shared glow filters. Children draw in screen px. */
export function Overlay({ W, H, children }: { W: number; H: number; children: React.ReactNode }) {
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <filter id="sf-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="sf-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id="sf-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.45" />
        </filter>
        {/* map looks: wobbly hand-drawn edge, and felt fibres with a fuzzy edge */}
        <filter id="sf-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="sf-felt" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="saturate" values="0" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="arithmetic" k1="0.55" k2="0.72" k3="0" k4="0" result="t" />
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="1" seed="2" result="d" />
          <feDisplacementMap in="t" in2="d" scale="3.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      {children}
    </svg>
  );
}

/** Screen bbox of SVG path data (absolute M/L coordinates, as geoPath writes them). */
function pathBox(d: string): [number, number, number, number] | null {
  const n = d.match(/-?\d+(\.\d+)?/g);
  if (!n || n.length < 4) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    const x = +n[i], y = +n[i + 1];
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}

/**
 * Country/region fill in the active map look. Satellite skins: translucent colour so the imagery shows through, a
 * tinted outline that draws in, and an outer glow. Other looks: pastel flat, the place's own flag (`flag` = a
 * lipis/flag-icons code in public/flags), extruded clay, sticker, crayon hatch, facet, pixel, comic halftone, frosted
 * glass, felt with stitches, or one accent line. `k` = 0..1 reveal, `fill` = emphasis (0.3 muted .. 0.5 strong).
 */
export function Region({ d, color: colorIn, k = 1, fill = 0.5, pulse = 0, width = 3, flag }: { d: string; color: string; k?: number; fill?: number; pulse?: number; width?: number; flag?: string }) {
  const sk = useSkin();
  const id = useId().replace(/:/g, "");
  const color = sk.c(colorIn);
  if (k <= 0 || !d) return null;
  const draw = clamp01(k / 0.6), fk = clamp01((k - 0.35) / 0.65);
  const t = tint(color);
  const strong = clamp01(fill * 1.8);
  const drawn = (stroke: string, w: number, extra: React.SVGProps<SVGPathElement> = {}) => (
    <path d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinejoin="round" pathLength={1} strokeDasharray={`${draw} 1`} {...extra} />
  );
  switch (sk.region) {
    case "pastel":
      return (
        <g>
          <path d={d} fill={color} fillOpacity={0.88 * strong * fk} filter="url(#sf-shadow)" />
          {drawn("#FFFFFF", width + 1)}
        </g>
      );
    case "flag": {
      const b = flag ? pathBox(d) : null;
      return (
        <g>
          {b ? (
            <>
              <clipPath id={`fc${id}`}>
                <path d={d} />
              </clipPath>
              <g clipPath={`url(#fc${id})`} opacity={0.78 * fk}>
                <SvgImage href={staticFile(`flags/${flag}.svg`)} x={b[0]} y={b[1]} width={b[2] - b[0]} height={b[3] - b[1]} preserveAspectRatio="xMidYMid slice" />
              </g>
            </>
          ) : (
            <path d={d} fill={color} fillOpacity={0.7 * strong * fk} />
          )}
          {drawn("#FFFFFF", width * 1.2)}
        </g>
      );
    }
    case "clay": {
      const depth = 20 * fk;
      const b = pathBox(d);
      return (
        <g>
          <path d={d} fill="#000" opacity={0.32 * fk} transform={`translate(12 ${depth + 14})`} filter="url(#sf-glow)" />
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={d} fill={shadeHex(color, -0.22 - 0.02 * (10 - i))} opacity={fk} transform={`translate(0 ${(depth * (10 - i)) / 10})`} />
          ))}
          <path d={d} fill={tint(color, 0.12)} opacity={Math.max(fk, 0.0001)} fillOpacity={0.75 + 0.25 * strong} />
          {b && (
            <>
              <radialGradient id={`sp${id}`} gradientUnits="userSpaceOnUse" cx={b[0] + (b[2] - b[0]) * 0.3} cy={b[1] + (b[3] - b[1]) * 0.25} r={Math.max(b[2] - b[0], b[3] - b[1]) * 0.6}>
                <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.7} />
                <stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.18} />
                <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </radialGradient>
              <path d={d} fill={`url(#sp${id})`} opacity={fk} />
            </>
          )}
          <path d={d} fill="none" stroke={shadeHex(color, -0.35)} strokeWidth={1.5} opacity={0.5 * fk} />
          {drawn(alpha("#FFFFFF", 0.85), 2.4)}
        </g>
      );
    }
    case "sticker":
      return (
        <g>
          <path d={d} fill="none" stroke={alpha(sk.map.ink, 0.55)} strokeWidth={12 * sk.sticker.width + 5} strokeLinejoin="round" opacity={fk} filter={sk.sticker.shadow ? "url(#sf-shadow)" : undefined} />
          <path d={d} fill={sk.sticker.border} stroke={sk.sticker.border} strokeWidth={12 * sk.sticker.width} strokeLinejoin="round" opacity={fk} />
          <path d={d} fill={color} fillOpacity={(0.55 + 0.4 * strong) * fk} />
          {drawn(shadeHex(color, -0.25), 2)}
        </g>
      );
    case "crayon":
      return (
        <g filter="url(#sf-rough)">
          <pattern id={`h${id}`} width={9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <rect width={9} height={9} fill={color} opacity={0.22} />
            <line x1={2} y1={0} x2={2} y2={9} stroke={color} strokeWidth={4.5} opacity={0.8} />
          </pattern>
          <path d={d} fill={`url(#h${id})`} opacity={(0.5 + 0.5 * strong) * fk} />
          {drawn(shadeHex(color, -0.35), 3.2, { strokeLinecap: "round" })}
        </g>
      );
    case "facet":
      return (
        <g>
          <path d={d} fill={color} fillOpacity={0.62 * strong * fk} />
          {drawn(shadeHex(color, -0.3), 3)}
          {drawn(alpha("#FFFFFF", 0.5), 1)}
        </g>
      );
    case "pixel":
      return (
        <g shapeRendering="crispEdges">
          <path d={d} fill={color} fillOpacity={0.78 * strong * fk} />
          <path d={d} fill="none" stroke={shadeHex(color, -0.45)} strokeWidth={6} strokeLinejoin="miter" opacity={draw} />
        </g>
      );
    case "comic":
      return (
        <g>
          <pattern id={`d${id}`} width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
            <rect width={12} height={12} fill={color} />
            <circle cx={6} cy={6} r={2.6} fill={shadeHex(color, -0.35)} />
          </pattern>
          <path d={d} fill={`url(#d${id})`} opacity={(0.55 + 0.45 * strong) * fk} />
          {drawn(sk.map.ink, 5)}
        </g>
      );
    case "glass":
      return (
        <g>
          <path d={d} fill={color} fillOpacity={0.2 * strong * fk + 0.06} />
          <path d={d} fill="none" stroke={color} strokeWidth={width * 3.5} strokeOpacity={(0.5 + 0.3 * pulse) * fk} filter="url(#sf-glow)" />
          {drawn(color, 2.2)}
          {drawn(alpha("#FFFFFF", 0.45), 0.8)}
        </g>
      );
    case "felt":
      return (
        <g>
          <path d={d} fill={color} opacity={(0.6 + 0.4 * strong) * fk} filter="url(#sf-felt)" />
          <path d={d} fill="none" stroke={sk.map.edge} strokeWidth={3} strokeDasharray="9 7" strokeLinecap="round" opacity={0.9 * draw} transform="translate(0 0)" />
        </g>
      );
    case "line":
      return (
        <g>
          <pattern id={`l${id}`} width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={8} stroke={color} strokeWidth={1.4} />
          </pattern>
          <path d={d} fill={`url(#l${id})`} opacity={0.55 * strong * fk} />
          {drawn(color, 2.6)}
        </g>
      );
    default:
      return (
        <g>
          <path d={d} fill={color} fillOpacity={fill * fk} />
          <path d={d} fill="none" stroke={color} strokeWidth={width * 4} strokeOpacity={(0.55 + 0.3 * pulse) * fk} filter="url(#sf-glow)" strokeLinejoin="round" />
          {drawn(t, width)}
        </g>
      );
  }
}

/** Path data for GeoJSON (lon/lat) through the view's projection. */
export const satPath = (v: View) => {
  const p = geoPath(satProj(v)).digits(1);
  return (o: GeoPermissibleObjects) => p(o) ?? "";
};
/** Baked MultiPolygon coordinates -> GeoJSON. */
export const mpoly = (p: unknown) => ({ type: "MultiPolygon" as const, coordinates: p as LL[][][] });

/** A solid outline around HTML text: 16 text shadows of radius r px. */
export const textRing = (c: string, r: number) => Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * r).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * r).toFixed(1)}px 0 ${c}`).join(", ");
/** Text halo for text floating on the map: dark soft shadow, a light ring on light looks, an ink ring for outline captions. */
export const halo = (sk: SkinApi, size: number) =>
  sk.caption === "outline" ? textRing(sk.colors.ink, Math.max(3, size * 0.06)) : sk.light ? textRing(alpha(sk.map.space, 0.95), Math.max(2.5, size * 0.04)) : "0 4px 18px rgba(0,0,0,0.65), 0 0 2px rgba(0,0,0,0.8)";

/**
 * Scale factor that keeps a node inside `maxW` px: measures the node's unscaled width after each render (fonts are
 * loaded before the first frame) and returns 1 when it already fits. Use on cards centred on the frame.
 */
export function useFit(maxW: number): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [f, setF] = useState(1);
  useLayoutEffect(() => {
    const w = ref.current?.offsetWidth ?? 0;
    const next = w > maxW ? maxW / w : 1;
    if (Math.abs(next - f) > 0.001) setF(next);
  });
  return [ref, f];
}

/** Container style of a label chip / card in the skin's chip style. */
export function chipBox(sk: SkinApi, color: string, size: number): React.CSSProperties {
  const r = size * 0.28 * sk.round;
  switch (sk.chip) {
    case "pill":
      return { background: sk.colors.glass, borderRadius: size, boxShadow: "0 6px 16px rgba(40,60,90,0.18)", border: `2px solid ${alpha("#FFFFFF", 0.9)}` };
    case "sticker":
      return { background: sk.colors.glass, borderRadius: r * 1.4, border: `${4 * sk.sticker.width}px solid ${sk.sticker.border}`, boxShadow: sk.sticker.shadow ? "0 6px 14px rgba(0,0,0,0.25)" : "none" };
    case "comic":
      return { background: sk.colors.glass, borderRadius: 6, border: `4px solid ${sk.map.ink}`, boxShadow: `6px 6px 0 ${sk.map.ink}` };
    case "frost":
      return { background: sk.colors.glass, borderRadius: r, border: `1px solid ${alpha("#FFFFFF", 0.35)}`, boxShadow: "0 10px 30px rgba(0,0,0,0.35)", backdropFilter: "blur(14px) saturate(1.4)", WebkitBackdropFilter: "blur(14px) saturate(1.4)" };
    case "felt":
      return { background: sk.colors.glass, borderRadius: r * 1.2, outline: `2px dashed ${sk.map.edge}`, outlineOffset: -7, boxShadow: "0 6px 14px rgba(0,0,0,0.35)" };
    case "line":
      return { background: sk.colors.glass, borderRadius: 2, border: `2px solid ${sk.map.ink}` };
    case "pixel":
      return { background: sk.colors.glass, borderRadius: 0, border: `4px solid ${sk.colors.text}`, boxShadow: `5px 5px 0 ${alpha("#000000", 0.6)}` };
    case "paper":
      return { background: sk.colors.glass, borderRadius: 8, border: `2px solid ${sk.map.edge}`, boxShadow: "3px 4px 0 rgba(0,0,0,0.18)", rotate: "-1.2deg" };
    default:
      return { background: sk.colors.glass, borderRadius: r, boxShadow: "0 6px 18px rgba(0,0,0,0.35)", border: `2px solid ${tint(color, 0.35)}` };
  }
}

/** Label chip with a colour stripe (Thai first line, optional small second line), in the skin's chip style. */
export function Chip({ x, y, th, sub, color: colorIn = SF.violet, size = 44, k = 1, anchor = "center" }: { x: number; y: number; th: string; sub?: string; color?: string; size?: number; k?: number; anchor?: "center" | "left" | "right" }) {
  const sk = useSkin();
  const color = sk.c(colorIn);
  if (k <= 0) return null;
  const s = backOut(clamp01(k));
  const tx = anchor === "center" ? "-50%" : anchor === "left" ? "0%" : "-100%";
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${tx}, -50%) scale(${s})`, transformOrigin: "50% 50%", opacity: clamp01(k * 2), whiteSpace: "nowrap", pointerEvents: "none" }}>
      <div style={{ display: "flex", alignItems: "stretch", overflow: sk.chip === "felt" || sk.chip === "comic" ? "visible" : "hidden", ...chipBox(sk, color, size) }}>
        <div style={{ width: size * 0.22, background: color }} />
        <div style={{ padding: `${size * 0.1}px ${size * 0.38}px ${size * 0.14}px ${size * 0.3}px`, textAlign: "left" }}>
          <div style={{ fontFamily: sk.fl, fontWeight: 700, fontSize: size, lineHeight: 1.15, color: sk.colors.text }}>{th}</div>
          {sub && <div style={{ fontFamily: sk.fl, fontWeight: 400, fontSize: size * 0.46, lineHeight: 1.1, color: sk.light ? shadeHex(color, -0.35) : tint(color, 0.6), letterSpacing: 1 }}>{sub}</div>}
        </div>
      </div>
    </div>
  );
}

/** Big number / headline floating on the map (white, soft shadow). */
export function BigText({ x, y, text, size = 96, color: colorIn = SF.white, k = 1, sub }: { x: number; y: number; text: string; size?: number; color?: string; k?: number; sub?: string }) {
  const sk = useSkin();
  const color = sk.c(colorIn);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${lerp(0.7, 1, backOut(clamp01(k)))})`, opacity: clamp01(k * 2), textAlign: "center", whiteSpace: "nowrap", pointerEvents: "none" }}>
      <div style={{ fontFamily: sk.fl, fontWeight: 700, fontSize: size, lineHeight: 1, color, textShadow: halo(sk, size), fontVariantNumeric: "tabular-nums" }}>{text}</div>
      {sub && <div style={{ fontFamily: sk.fc, fontWeight: 700, fontSize: size * 0.32, color: sk.colors.text, marginTop: size * 0.08, textShadow: sk.light || sk.caption === "outline" ? halo(sk, size * 0.32) : "0 2px 10px rgba(0,0,0,0.8)" }}>{sub}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- caption
/**
 * Bottom caption: one short line on dark glass; **word** = keyword on a mint marker. Lines are [start s, end s, text];
 * each pops in fast (0.15 s) to keep pace with the cut. Portrait sits above the Shorts/Reels UI (~72 % of H).
 */
function CaptionBody({ t, lines, W, H, portrait, y }: { t: number; lines: [number, number, string][]; W: number; H: number; portrait: boolean; y?: number }) {
  const sk = useSkin();
  const cur = lines.find(([a, b]) => t >= a && t < b);
  if (!cur) return null;
  const [a, b, s] = cur;
  const k = Math.min(ease(t, a, a + 0.15, easeOut), 1 - ease(t, b - 0.1, b));
  const size = portrait ? 54 : 46;
  const parts = s.split(/(\*\*[^*]+\*\*)/).filter(Boolean);
  const box = captionBox(sk, portrait);
  return (
    <div style={{ position: "absolute", left: 0, width: W, top: y ?? (portrait ? H * 0.72 : H * 0.84), display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ maxWidth: W * (portrait ? 0.9 : 0.7), transform: `translateY(${(1 - k) * 14}px) scale(${lerp(0.94, 1, k)}) rotate(${sk.caption === "tape" ? -1.2 : 0}deg)`, opacity: k, textAlign: "center", ...box.wrap }}>
        <span style={{ fontFamily: sk.fc, fontWeight: 700, fontSize: size, lineHeight: 1.32, ...box.text }}>
          {parts.map((p, i) =>
            p.startsWith("**") ? (
              <span key={i} style={{ whiteSpace: "nowrap", ...box.key }}>
                {p.slice(2, -2)}
              </span>
            ) : (
              <React.Fragment key={i}>{p}</React.Fragment>
            ),
          )}
        </span>
        {sk.caption === "bubble" && <div style={{ position: "absolute", left: "50%", bottom: -18, marginLeft: -16, width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `20px solid ${box.tail}` }} />}
      </div>
    </div>
  );
}

/** A solid outline around HTML text made of 16 text shadows of radius r px. */
const ring = (c: string, r: number) => Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * r).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * r).toFixed(1)}px 0 ${c}`).join(", ");

/** Wrapper, text and keyword styles of the skin's caption box (glass, bar, outline, tape, underline, bubble). */
export function captionBox(sk: SkinApi, portrait: boolean): { wrap: React.CSSProperties; text: React.CSSProperties; key: React.CSSProperties; tail: string } {
  const pad = portrait ? "12px 28px 16px" : "10px 26px 14px";
  const r = 20 * sk.round;
  const keyPill: React.CSSProperties = { background: sk.colors.key, color: sk.colors.keyText, borderRadius: 10 * sk.round, padding: "0 12px", margin: "0 4px" };
  switch (sk.caption) {
    case "bar":
      return { wrap: { background: alpha(sk.colors.ink, 0.92), borderLeft: `12px solid ${sk.colors.a1}`, borderRadius: 4 * sk.round, padding: pad, boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }, text: { color: sk.colors.text }, key: { color: sk.colors.key, margin: "0 4px" }, tail: "transparent" };
    case "outline":
      return { wrap: { padding: pad }, text: { color: sk.colors.text, textShadow: ring(alpha(sk.colors.ink, 0.95), 5) }, key: { color: sk.colors.key, margin: "0 4px" }, tail: "transparent" };
    case "tape":
      return { wrap: { background: "#F3EEDF", borderRadius: 3, padding: pad, boxShadow: "0 6px 16px rgba(0,0,0,0.35)", borderTop: `6px dashed ${alpha(sk.colors.a1, 0.35)}` }, text: { color: "#1F2328" }, key: { background: alpha(sk.colors.key, 0.85), color: sk.colors.keyText, padding: "0 10px", margin: "0 4px" }, tail: "transparent" };
    case "underline":
      return { wrap: { background: alpha(sk.colors.ink, 0.55), borderRadius: r, padding: pad }, text: { color: sk.colors.text }, key: { color: sk.colors.text, borderBottom: `7px solid ${sk.colors.key}`, margin: "0 4px" }, tail: "transparent" };
    case "bubble":
      return { wrap: { position: "relative", background: "#FFFFFF", borderRadius: 34 * sk.round, padding: pad, boxShadow: "0 8px 24px rgba(0,0,0,0.35)", border: `4px solid ${sk.colors.a1}` }, text: { color: "#111827" }, key: { ...keyPill, background: sk.colors.a1, color: "#FFFFFF" }, tail: sk.colors.a1 };
    default:
      return { wrap: { background: sk.colors.glass, borderRadius: r, padding: pad, boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }, text: { color: sk.colors.text }, key: keyPill, tail: "transparent" };
  }
}

/** Opening hook: two big lines centred high on screen, question mark pulses. */
function HookBody({ t, a, b, lines, W, H, portrait }: { t: number; a: number; b: number; lines: string[]; W: number; H: number; portrait: boolean }) {
  const sk = useSkin();
  const k = Math.min(ease(t, a, a + 0.25, easeOut), 1 - ease(t, b - 0.2, b));
  if (k <= 0) return null;
  if (sk.caption === "outline")
    return (
      <div style={{ position: "absolute", left: W * 0.04, width: W * 0.92, top: portrait ? H * 0.25 : H * 0.05, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 20}px) scale(${lerp(0.9, 1, k)})`, pointerEvents: "none" }}>
        {lines.map((l, i) => (
          <div key={i} style={{ whiteSpace: "nowrap", fontFamily: sk.fc, fontWeight: 800, fontSize: (portrait ? 74 : 64) * (i === lines.length - 1 ? 1.08 : 1), lineHeight: 1.2, color: i === lines.length - 1 ? sk.colors.key : sk.colors.text, textShadow: `${textRing(sk.colors.ink, portrait ? 6 : 5)}, 0 10px 24px rgba(0,0,0,0.45)` }}>
            {l}
          </div>
        ))}
      </div>
    );
  return (
    <div style={{ position: "absolute", left: W * 0.06, width: W * 0.88, top: portrait ? H * 0.27 : H * 0.05, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 20}px)`, pointerEvents: "none" }}>
      {lines.map((l, i) => (
        <div key={i}>
          <div style={{ display: "inline-block", whiteSpace: "nowrap", margin: "6px 0", padding: portrait ? "6px 26px 12px" : "4px 22px 10px", background: i === lines.length - 1 ? sk.colors.key : sk.caption === "bubble" || sk.caption === "tape" ? "#FFFFFF" : sk.colors.glass, color: i === lines.length - 1 ? sk.colors.keyText : sk.caption === "bubble" || sk.caption === "tape" ? "#111827" : sk.colors.text, borderRadius: 18 * sk.round, fontFamily: sk.fc, fontWeight: 700, fontSize: (portrait ? 62 : 56) * (i === lines.length - 1 ? 1.15 : 1), lineHeight: 1.25, boxShadow: sk.light ? "0 8px 20px rgba(40,60,90,0.2)" : "0 10px 30px rgba(0,0,0,0.4)", ...(sk.chip === "comic" ? { border: `4px solid ${sk.map.ink}`, boxShadow: `6px 6px 0 ${sk.map.ink}` } : {}) }}>
            {l}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- step badge
/** Hexagon numeral badge for reasons / turning points ("1", "2"…) with a short label. */
export function StepBadge({ x, y, n, label, k = 1, color: colorIn = SF.violet, size = 120 }: { x: number; y: number; n: string; label?: string; k?: number; color?: string; size?: number }) {
  const sk = useSkin();
  const color = sk.c(colorIn);
  if (k <= 0) return null;
  const s = backOut(clamp01(k));
  const r = size / 2;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${s}) rotate(${(1 - s) * -20}deg)`, display: "flex", alignItems: "center", gap: 16, opacity: clamp01(k * 2), pointerEvents: "none" }}>
      <svg width={size} height={size} style={{ overflow: "visible", filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.45))" }}>
        <path d={badgePath(sk.badge, size)} fill={color} stroke={tint(color, 0.6)} strokeWidth={5} strokeLinejoin="round" />
        <text x={r} y={r + size * 0.17} textAnchor="middle" fontFamily={sk.fl} fontWeight={700} fontSize={size * 0.52} fill={sk.colors.text}>{n}</text>
      </svg>
      {label && <div style={{ fontFamily: sk.fc, fontWeight: 700, fontSize: size * 0.36, color: sk.colors.text, background: sk.colors.glass, padding: "6px 18px 10px", borderRadius: 14 * sk.round, whiteSpace: "nowrap" }}>{label}</div>}
    </div>
  );
}

/** Badge outline in a size x size box for the skin's badge shape (hex, circle, square, diamond, shield, ticket). */
export function badgePath(shape: SkinApi["badge"], size: number): string {
  const r = size / 2, q = size * 0.04;
  const poly = (pts: [number, number][]) => "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
  switch (shape) {
    case "circle":
      return `M${r} ${q} A${r - q} ${r - q} 0 1 1 ${r - 0.01} ${q} Z`;
    case "square": {
      const c = size * 0.2;
      return `M${q + c} ${q} H${size - q - c} Q${size - q} ${q} ${size - q} ${q + c} V${size - q - c} Q${size - q} ${size - q} ${size - q - c} ${size - q} H${q + c} Q${q} ${size - q} ${q} ${size - q - c} V${q + c} Q${q} ${q} ${q + c} ${q} Z`;
    }
    case "diamond":
      return poly([[r, q], [size - q, r], [r, size - q], [q, r]]);
    case "shield":
      return `M${q} ${size * 0.14} Q${r} ${-size * 0.04} ${size - q} ${size * 0.14} V${size * 0.52} Q${size - q} ${size * 0.84} ${r} ${size - q} Q${q} ${size * 0.84} ${q} ${size * 0.52} Z`;
    case "ticket": {
      const n = size * 0.13;
      return `M${q} ${size * 0.16} H${size - q} V${r - n} A${n} ${n} 0 0 0 ${size - q} ${r + n} V${size * 0.84} H${q} V${r + n} A${n} ${n} 0 0 0 ${q} ${r - n} Z`;
    }
    default:
      return poly(Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i + Math.PI / 6; return [r + Math.cos(a) * r * 0.96, r + Math.sin(a) * r * 0.96] as [number, number]; }));
  }
}

// ---------------------------------------------------------------- calendar
const MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/**
 * Dark tear-off calendar. Pages tear from day `from` to `day` between a and a + 0.12 s per page, then a mint check
 * badge stamps on. Our design: graphite card, violet header, perforated binding.
 */
export function DateCard({ x, y, t, a, day, month, year, from, out, size = 1, color: colorIn = SF.violet }: { x: number; y: number; t: number; a: number; day: number; month: number; year: number; from?: number; out?: number; size?: number; color?: string }) {
  const sk = useSkin();
  const color = sk.c(colorIn);
  const kin = ease(t, a, a + 0.3, backOut);
  const kout = out ? 1 - ease(t, out, out + 0.3) : 1;
  const k = Math.min(kin, kout);
  if (k <= 0) return null;
  const pages = from !== undefined ? day - from : 0;
  const per = 0.12;
  const tearT = a + 0.35;
  const torn = pages > 0 ? Math.min(pages, Math.floor(Math.max(0, t - tearT) / per)) : 0;
  const top = pages > 0 ? from! + torn : day;
  const tearing = pages > 0 && t >= tearT && torn < pages;
  const tk = tearing ? (t - tearT - torn * per) / per : 0;
  const done = pages > 0 ? tearT + pages * per : a + 0.3;
  const check = ease(t, done + 0.1, done + 0.35, backOut);
  const w = 210 * size, hh = 236 * size;
  const page = (d: number, style: React.CSSProperties = {}) => (
    <div style={{ position: "absolute", left: 0, top: 46 * size, width: w, height: hh - 46 * size, background: "#1B2129", borderRadius: `0 0 ${18 * size}px ${18 * size}px`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", ...style }}>
      <div style={{ fontFamily: sk.fl, fontWeight: 700, fontSize: 108 * size, lineHeight: 0.95, color: SF.white, fontVariantNumeric: "tabular-nums" }}>{d}</div>
      <div style={{ fontFamily: sk.fl, fontWeight: 400, fontSize: 26 * size, color: tint(color, 0.55), letterSpacing: 3 }}>{year}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: hh, transform: `translate(-50%, -50%) scale(${k}) rotate(${(1 - k) * 8 - 3}deg)`, filter: "drop-shadow(0 10px 18px rgba(0,0,0,0.5))", perspective: 600 }}>
      {tearing && page(top + 1)}
      {page(top, tearing ? { transformOrigin: "50% 0%", transform: `rotateX(${tk * 95}deg) translateY(${tk * 30}px)`, opacity: 1 - tk * 0.8 } : {})}
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: 50 * size, background: color, borderRadius: `${18 * size}px ${18 * size}px 0 0`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: sk.fc, fontWeight: 700, fontSize: 28 * size, color: SF.white }}>{MONTH_EN[month - 1]}</div>
      </div>
      {[0.28, 0.72].map((p) => (
        <div key={p} style={{ position: "absolute", left: w * p - 9 * size, top: -10 * size, width: 18 * size, height: 26 * size, borderRadius: 9 * size, background: "#D7DEE7", border: `3px solid #0B0F14` }} />
      ))}
      {check > 0 && (
        <div style={{ position: "absolute", right: -22 * size, top: -22 * size, width: 62 * size, height: 62 * size, borderRadius: "50%", background: sk.colors.key, transform: `scale(${check})`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 10px rgba(0,0,0,0.4)" }}>
          <svg width={34 * size} height={34 * size} viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke={sk.colors.keyText} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- tokens
export type TokenKind = "soldier" | "civilian" | "tank" | "missile" | "ship" | "plane" | "pin" | "flag";
/**
 * Sticker token drawn in code: flat shapes with a white die-cut border and a drop shadow. `color` = side/uniform
 * colour, `face` = 1 right / -1 left, `k` = pop-in 0..1, `bob` = walk bob phase (seconds; 0 = still).
 */
export function Token({ kind, x, y, size = 90, color: colorIn = SF.violet, face = 1, k = 1, bob = 0, flash = 0, label }: { kind: TokenKind; x: number; y: number; size?: number; color?: string; face?: 1 | -1; k?: number; bob?: number; flash?: number; label?: string }) {
  const sk = useSkin();
  const color = sk.c(colorIn);
  if (k <= 0) return null;
  const s = backOut(clamp01(k)) * (size / 100);
  const dy = bob ? -Math.abs(Math.sin(bob * 9)) * 6 : 0;
  const dark = shadeHex(color, -0.35);
  const body = TOKEN_SHAPES[kind](color, dark);
  return (
    <g transform={`translate(${x} ${y + dy}) scale(${s * face} ${s})`} opacity={clamp01(k * 3)}>
      <g filter={sk.sticker.shadow ? "url(#sf-shadow)" : undefined}>
        <g stroke={sk.sticker.border} strokeWidth={9 * sk.sticker.width} strokeLinejoin="round" fill={sk.sticker.border}>{body}</g>
      </g>
      <g>{body}</g>
      {flash > 0 && <Spark x={kind === "ship" ? 54 : kind === "tank" ? 70 : 40} y={kind === "ship" ? -8 : kind === "tank" ? -36 : -40} k={flash} size={0.8} />}
      {label && (
        <text x={0} y={30} transform={`scale(${face} 1)`} textAnchor="middle" fontFamily={sk.fl} fontWeight={700} fontSize={22} fill="#fff" stroke="#000" strokeWidth={4} paintOrder="stroke">{label}</text>
      )}
    </g>
  );
}

/** Darken (k < 0) or lighten (k > 0) a #RRGGBB colour. */
export function shadeHex(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k));
  return `rgb(${c.join(",")})`;
}

const SKIN = "#F2C7A5";
// Shapes in a 100-unit box: origin at the token's feet (bottom centre), facing right.
const TOKEN_SHAPES: Record<TokenKind, (c: string, dark: string) => React.ReactNode> = {
  soldier: (c, dark) => (
    <>
      <rect x={26} y={-62} width={6} height={44} rx={3} fill="#2B2F36" transform="rotate(18 29 -40)" />
      <ellipse cx={-10} cy={-3} rx={11} ry={6} fill="#2B2F36" />
      <ellipse cx={12} cy={-3} rx={11} ry={6} fill="#2B2F36" />
      <rect x={-22} y={-46} width={44} height={42} rx={14} fill={c} />
      <rect x={-22} y={-26} width={44} height={6} fill={dark} />
      <circle cx={0} cy={-64} r={22} fill={SKIN} />
      <circle cx={8} cy={-63} r={3.2} fill="#1A1D22" />
      <circle cx={-3} cy={-63} r={3.2} fill="#1A1D22" />
      <circle cx={13} cy={-55} r={3.5} fill="#F59AA6" opacity={0.7} />
      <path d="M-26 -68 A26 24 0 0 1 26 -68 L30 -64 L-30 -64 Z" fill={dark} />
      <path d="M-24 -70 A24 22 0 0 1 24 -70 Z" fill={c} />
    </>
  ),
  civilian: (c, dark) => (
    <>
      <ellipse cx={-9} cy={-3} rx={10} ry={6} fill="#3A3F47" />
      <ellipse cx={11} cy={-3} rx={10} ry={6} fill="#3A3F47" />
      <path d="M-20 -6 L-16 -44 Q0 -52 16 -44 L20 -6 Z" fill={c} />
      <circle cx={0} cy={-62} r={20} fill={SKIN} />
      <path d="M-21 -64 Q-18 -86 2 -84 Q20 -84 21 -66 Q10 -76 -4 -72 Q-14 -70 -21 -64 Z" fill={dark} />
      <circle cx={8} cy={-60} r={3} fill="#1A1D22" />
      <circle cx={-3} cy={-60} r={3} fill="#1A1D22" />
    </>
  ),
  tank: (c, dark) => (
    <>
      <rect x={-46} y={-22} width={92} height={22} rx={11} fill="#2B2F36" />
      {[-32, -12, 8, 28].map((cx) => <circle key={cx} cx={cx} cy={-11} r={6} fill="#5A616B" />)}
      <path d="M-44 -24 L-36 -42 L38 -42 L46 -24 Z" fill={c} />
      <path d="M-18 -42 Q-16 -60 4 -60 Q22 -60 24 -42 Z" fill={dark} />
      <rect x={18} y={-56} width={46} height={7} rx={3} fill={dark} />
    </>
  ),
  missile: (c, dark) => (
    <>
      <path d="M-46 -14 Q-60 -8 -46 -2 Z" fill="#FFD9A8" opacity={0.9} />
      <rect x={-42} y={-15} width={70} height={14} rx={7} fill={c} />
      <path d="M28 -15 Q50 -8 28 -1 Z" fill={dark} />
      <path d="M-40 -15 L-50 -26 L-30 -15 Z M-40 -1 L-50 10 L-30 -1 Z" fill={dark} />
    </>
  ),
  ship: (c, dark) => (
    <>
      <path d="M-70 -2 L58 -2 L72 -18 L-74 -18 Z" fill="#5B6573" />
      <rect x={-70} y={-12} width={140} height={4} fill={c} />
      <rect x={-34} y={-34} width={44} height={16} rx={3} fill="#7A8594" />
      <rect x={-18} y={-50} width={18} height={16} rx={3} fill="#8C97A6" />
      <rect x={18} y={-27} width={26} height={9} rx={2} fill="#7A8594" />
      <rect x={40} y={-26} width={22} height={4} rx={2} fill={dark} />
      <rect x={-62} y={-27} width={22} height={9} rx={2} fill="#7A8594" />
    </>
  ),
  plane: (c, dark) => (
    <>
      <path d="M-50 -30 L44 -30 Q58 -30 58 -24 Q58 -18 44 -18 L-50 -18 Z" fill={c} />
      <path d="M-4 -26 L-28 -62 L-14 -62 L22 -26 Z" fill={dark} />
      <path d="M-4 -22 L-28 14 L-14 14 L22 -22 Z" fill={dark} />
      <path d="M-50 -28 L-60 -46 L-50 -46 L-38 -28 Z" fill={dark} />
    </>
  ),
  flag: (c, dark) => (
    <>
      <rect x={-4} y={-92} width={7} height={92} rx={3} fill="#4B5563" />
      <path d="M3 -90 Q20 -98 36 -90 T70 -90 L70 -56 Q54 -64 36 -56 T3 -56 Z" fill={c} stroke={dark} strokeWidth={2} />
      <ellipse cx={0} cy={-2} rx={14} ry={5} fill="#4B5563" />
    </>
  ),
  pin: (c, dark) => (
    <>
      <path d="M0 0 C-6 -14 -26 -30 -26 -50 A26 26 0 0 1 26 -50 C26 -30 6 -14 0 0 Z" fill={c} />
      <circle cx={0} cy={-50} r={11} fill="#fff" />
      <circle cx={0} cy={-50} r={6} fill={dark} />
    </>
  ),
};

/** Clash spark (our design: 8 white/mint rays + ring), k = 0..1 burst. */
export function Spark({ x, y, k, size = 1 }: { x: number; y: number; k: number; size?: number }) {
  const sk = useSkin();
  if (k <= 0 || k >= 1) return null;
  const r = 40 * size * easeOut(k);
  return (
    <g transform={`translate(${x} ${y})`} opacity={1 - k * k}>
      <circle r={r * 0.9} fill="none" stroke={sk.colors.key} strokeWidth={4 * size} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (Math.PI / 4) * i + 0.2;
        return <line key={i} x1={Math.cos(a) * r * 0.35} y1={Math.sin(a) * r * 0.35} x2={Math.cos(a) * r * 1.25} y2={Math.sin(a) * r * 1.25} stroke="#fff" strokeWidth={5 * size} strokeLinecap="round" />;
      })}
      <circle r={r * 0.3} fill="#fff" />
    </g>
  );
}

/**
 * Non-graphic impact: a white flash, expanding shock rings and a soft rising smoke column (no fire, no debris).
 * k = seconds since the impact. `scale` in px.
 */
export function Impact({ x, y, k, scale = 1, rings = 3, smoke = true }: { x: number; y: number; k: number; scale?: number; rings?: number; smoke?: boolean }) {
  if (k <= 0) return null;
  const flash = Math.max(0, 1 - k / 0.6);
  return (
    <g transform={`translate(${x} ${y})`}>
      {flash > 0 && <circle r={160 * scale * (0.6 + 0.4 * easeOut(Math.min(1, k / 0.3)))} fill="#fff" opacity={flash * 0.85} filter="url(#sf-glow)" />}
      {Array.from({ length: rings }, (_, i) => {
        const kk = (k - i * 0.35) / 2.2;
        if (kk <= 0 || kk >= 1) return null;
        return <circle key={i} r={60 * scale + 300 * scale * easeOut(kk)} fill="none" stroke="#fff" strokeWidth={6 * scale * (1 - kk)} opacity={(1 - kk) * 0.85} />;
      })}
      {smoke &&
        Array.from({ length: 9 }, (_, i) => {
          const kk = clamp01((k - 0.3 - i * 0.08) / 3);
          if (kk <= 0) return null;
          const rr = (26 + rand(i) * 26) * scale * (0.6 + kk);
          return <circle key={`s${i}`} cx={(rand(i + 7) - 0.5) * 70 * scale} cy={-kk * (90 + i * 22) * scale} r={rr} fill="#D9DEE5" opacity={0.55 * (1 - kk * 0.6)} filter="url(#sf-soft)" />;
        })}
    </g>
  );
}

// ---------------------------------------------------------------- lines
/** Great-circle polyline as screen points (front hemisphere only), drawn to fraction p. */
export function gcScreen(v: View, a: LL, b: LL, p = 1, n = 96): P2[] {
  const f = geoInterpolate(a, b);
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * p;
    const s = satXY(v, f(u) as LL);
    if (s) out.push(s);
  }
  return out;
}

/** Distance line between two places: dashed glowing great circle, travelling plane, km chip, clock + hours. */
export function DistanceLine({ v, a, b, p, km, hours, plane = true, color: colorIn = SF.mint, kmK = 1, clockK = 1, portrait }: { v: View; a: LL; b: LL; p: number; km: number; hours?: number; plane?: boolean; color?: string; kmK?: number; clockK?: number; portrait: boolean }) {
  const sk = useSkin();
  const color = sk.c(colorIn);
  const pts = gcScreen(v, a, b, clamp01(p));
  const d = pts.length > 1 ? "M" + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L") : "";
  const head = pts[pts.length - 1], prev = pts[Math.max(0, pts.length - 3)];
  const ang = head && prev ? (Math.atan2(head[1] - prev[1], head[0] - prev[0]) * 180) / Math.PI : 0;
  const mid = gcScreen(v, a, b, 0.5).pop();
  return (
    <g>
      {sk.arrow === "bold" ? (
        <>
          <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={22} strokeLinecap="round" filter="url(#sf-shadow)" />
          <path d={d} fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d={d} fill="none" stroke={color} strokeWidth={14} strokeOpacity={0.35} filter={sk.arrow === "hand" ? "url(#sf-rough)" : "url(#sf-glow)"} />
          <path d={d} fill="none" stroke={color} strokeWidth={6} strokeDasharray={sk.arrow === "pixel" ? "14 8" : "18 12"} strokeLinecap={sk.arrow === "pixel" ? "square" : "round"} filter={sk.arrow === "hand" ? "url(#sf-rough)" : undefined} />
        </>
      )}
      {plane && head && p > 0.02 && p < 0.995 && (
        <g transform={`translate(${head[0]} ${head[1]}) rotate(${ang})`}>
          <g transform="scale(0.75) translate(0 24)">
            <g stroke="#fff" strokeWidth={9} strokeLinejoin="round" fill="#fff">{TOKEN_SHAPES.plane(SF.white, "#3B4452")}</g>
            {TOKEN_SHAPES.plane(SF.white, "#3B4452")}
          </g>
        </g>
      )}
      {mid && kmK > 0 && (
        <foreignObject x={mid[0] - 220} y={mid[1] - (portrait ? 130 : 110)} width={440} height={100} style={{ overflow: "visible" }}>
          <div style={{ display: "flex", justifyContent: "center", transform: `scale(${backOut(clamp01(kmK))})` }}>
            <div style={{ background: sk.colors.glass, border: `2px solid ${color}`, borderRadius: 16 * sk.round, padding: "4px 20px 8px", fontFamily: sk.fl, fontWeight: 700, fontSize: 52, color: sk.colors.text, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              {Math.round(km * clamp01(p)).toLocaleString("en-US")} <span style={{ fontSize: 30, color }}>km</span>
            </div>
          </div>
        </foreignObject>
      )}
      {hours !== undefined && head && clockK > 0 && <Clock x={head[0] + 70} y={head[1] + 70} hours={hours * clamp01(p)} k={clockK} />}
    </g>
  );
}

/** Analog clock icon whose hands sweep `hours`, with an hours counter. */
export function Clock({ x, y, hours, k = 1, size = 1 }: { x: number; y: number; hours: number; k?: number; size?: number }) {
  const sk = useSkin();
  if (k <= 0) return null;
  const s = backOut(clamp01(k)) * size;
  const ha = hours * 30 - 90, ma = hours * 360 - 90;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={38} fill="#fff" stroke={SF.ink} strokeWidth={5} filter="url(#sf-shadow)" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1={Math.cos((i * Math.PI) / 6) * 28} y1={Math.sin((i * Math.PI) / 6) * 28} x2={Math.cos((i * Math.PI) / 6) * 33} y2={Math.sin((i * Math.PI) / 6) * 33} stroke={SF.ink} strokeWidth={3} />
      ))}
      <line x1={0} y1={0} x2={Math.cos((ha * Math.PI) / 180) * 18} y2={Math.sin((ha * Math.PI) / 180) * 18} stroke={SF.ink} strokeWidth={6} strokeLinecap="round" />
      <line x1={0} y1={0} x2={Math.cos((ma * Math.PI) / 180) * 28} y2={Math.sin((ma * Math.PI) / 180) * 28} stroke={sk.colors.a1} strokeWidth={4} strokeLinecap="round" />
      <circle r={4} fill={SF.ink} />
      <g transform="translate(50 12)">
        <text x={0} y={0} fontFamily={sk.fl} fontWeight={700} fontSize={40} fill="#fff" stroke="#000" strokeWidth={6} paintOrder="stroke">
          {hours.toFixed(1)} <tspan fontSize={26}>hr</tspan>
        </text>
      </g>
    </g>
  );
}

/** Curved callout arrow (mint, dashed tail, solid head) from a to b, bending by `bend` px, drawn to p. */
export function CurveArrow({ a, b, p, bend = 80, color: colorIn = SF.mint }: { a: P2; b: P2; p: number; bend?: number; color?: string }) {
  const sk = useSkin();
  const color = sk.c(colorIn);
  if (p <= 0) return null;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const c: P2 = [mx - (dy / L) * bend, my + (dx / L) * bend];
  const at = (u: number): P2 => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
  const q = clamp01(p);
  const pts = Array.from({ length: 33 }, (_, i) => at((i / 32) * q));
  const tip = pts[pts.length - 1], back = pts[Math.max(0, pts.length - 3)];
  const ang = Math.atan2(tip[1] - back[1], tip[0] - back[0]);
  const hl = 26;
  const head = q > 0.85 ? `M${tip[0]} ${tip[1]} L${tip[0] - Math.cos(ang - 0.45) * hl} ${tip[1] - Math.sin(ang - 0.45) * hl} L${tip[0] - Math.cos(ang + 0.45) * hl} ${tip[1] - Math.sin(ang + 0.45) * hl} Z` : "";
  const line = "M" + pts.map((s) => `${s[0].toFixed(1)} ${s[1].toFixed(1)}`).join("L");
  if (sk.arrow !== "dash") {
    const w = sk.arrow === "bold" ? 16 : 7, H2 = sk.arrow === "bold" ? 46 : 26;
    const bigHead = q > 0.85 ? `M${tip[0] + Math.cos(ang) * 6} ${tip[1] + Math.sin(ang) * 6} L${tip[0] - Math.cos(ang - 0.55) * H2} ${tip[1] - Math.sin(ang - 0.55) * H2} L${tip[0] - Math.cos(ang + 0.55) * H2} ${tip[1] - Math.sin(ang + 0.55) * H2} Z` : "";
    return (
      <g filter={sk.arrow === "hand" ? "url(#sf-rough)" : "url(#sf-shadow)"} shapeRendering={sk.arrow === "pixel" ? "crispEdges" : undefined}>
        {sk.arrow === "bold" && <path d={line} fill="none" stroke="#FFFFFF" strokeWidth={w + 8} strokeLinecap="round" />}
        {sk.arrow === "bold" && bigHead && <path d={bigHead} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={8} strokeLinejoin="round" />}
        <path d={line} fill="none" stroke={color} strokeWidth={w} strokeLinecap={sk.arrow === "pixel" ? "square" : "round"} strokeDasharray={sk.arrow === "pixel" ? "12 6" : undefined} />
        {bigHead && <path d={bigHead} fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" />}
      </g>
    );
  }
  return (
    <g filter="url(#sf-shadow)">
      <circle cx={a[0]} cy={a[1]} r={8} fill={color} />
      <path d={line} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray="2 14" />
      {head && <path d={head} fill={color} stroke={color} strokeWidth={4} strokeLinejoin="round" />}
    </g>
  );
}

/** Pulsing ring marker (a city or a beach). */
export function Ring({ x, y, t, k = 1, color: colorIn = SF.mint, r = 26 }: { x: number; y: number; t: number; k?: number; color?: string; r?: number }) {
  const sk = useSkin();
  const color = sk.c(colorIn);
  if (k <= 0) return null;
  const ph = (t * 0.9) % 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${backOut(clamp01(k))})`}>
      <circle r={r + ph * r * 1.6} fill="none" stroke={color} strokeWidth={4} opacity={1 - ph} />
      <circle r={r * 0.45} fill={color} stroke={sk.sticker.border} strokeWidth={4} />
    </g>
  );
}

/** Credits for satellite clips: small, bottom, stacked in portrait. */
function SatCreditsBody({ lines: base, W, portrait, bottom = 14 }: { lines: string[]; W: number; portrait: boolean; bottom?: number }) {
  const sk = useSkin();
  // the flag look fills countries with lipis/flag-icons artwork: its licence line joins the credits
  const FLAG = "Flags: lipis/flag-icons (MIT)";
  const lines = sk.region === "flag" && !base.some((l) => l.includes("flag-icons")) ? [...base, FLAG] : base;
  return (
    <div style={{ position: "absolute", bottom, right: 22, maxWidth: W - 44, textAlign: "right", fontFamily: F("Source Sans 3"), fontSize: portrait ? 15 : 15, lineHeight: 1.35, color: sk.light ? alpha(sk.colors.text, 0.7) : "rgba(255,255,255,0.62)", textShadow: sk.light ? `0 0 3px ${sk.map.space}` : "0 1px 3px rgba(0,0,0,0.9)", pointerEvents: "none" }}>
      {portrait ? lines.map((l) => <div key={l}>{l}</div>) : lines.join(" · ")}
    </div>
  );
}

/** Drifting sea fog (soft white banks), k = 0..1 density. */
export function Fog({ W, H, t, k }: { W: number; H: number; t: number; k: number }) {
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: k }}>
      {Array.from({ length: 7 }, (_, i) => {
        const x = ((rand(i) * 1.4 - 0.2 + t * (0.012 + rand(i + 3) * 0.02)) % 1.4) - 0.2;
        const y = 0.1 + rand(i + 9) * 0.8;
        const w = W * (0.6 + rand(i + 5) * 0.6), h = H * (0.12 + rand(i + 2) * 0.12);
        return <div key={i} style={{ position: "absolute", left: x * W - w / 2, top: y * H - h / 2, width: w, height: h, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(235,240,245,0.55), rgba(235,240,245,0))" }} />;
      })}
    </div>
  );
}

/** Caption; steps aside in a clean cover-art frame (see kit/clean.ts). */
export function Caption(props: Parameters<typeof CaptionBody>[0]) {
  return useClean() ? null : <CaptionBody {...props} />;
}

/** Hook; steps aside in a clean cover-art frame (see kit/clean.ts). */
export function Hook(props: Parameters<typeof HookBody>[0]) {
  return useClean() ? null : <HookBody {...props} />;
}

/** SatCredits; steps aside in a clean cover-art frame (see kit/clean.ts). */
export function SatCredits(props: Parameters<typeof SatCreditsBody>[0]) {
  return useClean() ? null : <SatCreditsBody {...props} />;
}
