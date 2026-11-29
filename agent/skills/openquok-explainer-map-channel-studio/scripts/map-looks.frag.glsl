// Globe fragment shader with the 12 map looks (u_base 1..12) and the satellite grades (u_base 0). Exported from the
// Explainer map channel studio globe shader. Look rasters: R = land 0..1, G = sqrt(elevation / 6000 m), B = sqrt(depth / 6000 m),
// on the same lon/lat grid as the imagery. See AGENTS.md section 14.0.
#version 300 es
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
}
