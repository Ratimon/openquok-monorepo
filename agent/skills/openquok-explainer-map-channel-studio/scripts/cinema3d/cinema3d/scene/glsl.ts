// Shared GLSL of the cinema3d world. World units are kilometres (x east, z = -north, y up); every material uses the
// logarithmic depth buffer (one flight spans 60 m to 1,000 km) and the same atmosphere, so land, sea, units, trees and
// fx fade into the sky identically.
export const COMMON = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyCol;
uniform vec3 uGroundCol;
uniform float uFogDensity;
uniform float uFogH;
uniform samplerCube uEnv;
uniform float uTime;
uniform sampler2D uCH;
uniform sampler2D uCA;
uniform vec4 uCBox; // x0, x1, n0, n1 of the close field (km)
uniform vec2 uCSize;
uniform sampler2D uWH;
uniform sampler2D uWA;
uniform vec4 uWBox;
uniform vec2 uWSize;
uniform sampler2D uShipShadow;
uniform mat4 uShadowMat;
uniform float uShadowOn;

vec2 boxUV(vec4 box, vec2 xn) { return (xn - box.xz) / (box.yw - box.xz); }
bool inside01(vec2 uv) { return all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0))); }

/** Display height (km) and aux texel of the finest field covering a point (xn = east, north km). */
float fieldH(vec2 xn) {
  vec2 uc = boxUV(uCBox, xn);
  if (inside01(uc)) return texture2D(uCH, uc).r * 0.001;
  vec2 uw = boxUV(uWBox, xn);
  return inside01(uw) ? texture2D(uWH, uw).r * 0.001 : -3.0;
}
vec4 fieldA(vec2 xn) {
  vec2 uc = boxUV(uCBox, xn);
  if (inside01(uc)) return texture2D(uCA, uc);
  vec2 uw = boxUV(uWBox, xn);
  return inside01(uw) ? texture2D(uWA, uw) : vec4(1.0, 1.0, 0.0, 0.0);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return s;
}

/** Sky radiance around the horizon in the azimuth of a view ray (from the Sky env cube), capped so the sun's halo
 *  does not turn the haze white. */
vec3 horizonSky(vec3 rd, float lod) {
  vec3 c = textureLod(uEnv, normalize(vec3(rd.x, 0.06 + 0.25 * max(rd.y, 0.0), rd.z)), lod).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return c * min(1.0, 0.9 / max(l, 1e-4));
}
/** Optical depth factor of an exponential layer (scale height H) along the ray from the camera to wp. */
float layerDepth(float h0, float h1, float H) {
  float dh = h1 - h0;
  return abs(dh) > 1e-3 ? H * (exp(-h0 / H) - exp(-h1 / H)) / dh : exp(-h0 / H);
}
/** Two-layer atmosphere: low haze (uFogH, uFogDensity, horizon-sky colour) and a thin blue Rayleigh layer (8 km),
 *  which gives the view from orbit its blue veil and far ridges their blue tint. */
vec3 applyFog(vec3 col, vec3 wp) {
  vec3 d = wp - cameraPosition;
  float dist = length(d);
  vec3 rd = d / max(dist, 1e-6);
  float h0 = max(cameraPosition.y, 0.0), h1 = max(wp.y, 0.0);
  float fh = 1.0 - exp(-uFogDensity * dist * max(layerDepth(h0, h1, uFogH), 0.0));
  float fr = 1.0 - exp(-0.011 * dist * max(layerDepth(h0, h1, 8.0), 0.0));
  float sunward = pow(max(dot(rd, uSunDir), 0.0), 6.0);
  vec3 hazeCol = horizonSky(rd, 3.0) * 0.95 + uSunCol * sunward * 0.05;
  vec3 blue = textureLod(uEnv, normalize(vec3(rd.x, 0.45, rd.z)), 4.0).rgb * 0.85;
  col = mix(col, blue, fr * 0.8);
  return mix(col, hazeCol, fh);
}

/** Ship shadow map (sun's view of the fleet), 3x3 PCF; 1 = lit. */
float shipShadow(vec3 wp) {
  if (uShadowOn < 0.5) return 1.0;
  vec4 c = uShadowMat * vec4(wp, 1.0);
  vec3 s = c.xyz / c.w * 0.5 + 0.5;
  if (!inside01(s.xy)) return 1.0;
  float lit = 0.0;
  vec2 px = vec2(1.0 / 4096.0);
  for (int i = -1; i <= 1; i++)
    for (int j = -1; j <= 1; j++) {
      float d = texture2D(uShipShadow, s.xy + vec2(float(i), float(j)) * px * 1.5).r;
      lit += s.z - 0.0004 > d ? 0.0 : 1.0;
    }
  return lit / 9.0;
}
`;

export const LOGDEPTH_VS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
`;
export const LOGDEPTH_FS = /* glsl */ `
#include <logdepthbuf_pars_fragment>
`;
