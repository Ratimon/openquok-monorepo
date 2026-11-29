// Shared map components: raster placement, tilt plane, labels, attribution, paper grain.
import type { GeoProjection } from "d3-geo";
import React, { useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { F } from "./fonts";
import { tiltDefaults, type LL, type TiltOpts } from "./core";

/** Data credits (shown on every clip). */
export const CREDIT = {
  ne: "Map: Natural Earth (public domain)",
  dem: "Elevation: SRTM / GMTED2010 / ETOPO1 via Terrain Tiles (AWS Open Data)",
};

/** SVG <image> that holds the frame until the bitmap has loaded. */
export function SvgImage(props: React.SVGProps<SVGImageElement> & { href: string }) {
  const [h] = useState(() => delayRender(`image ${props.href}`));
  return (
    <image
      preserveAspectRatio="none"
      {...props}
      onLoad={() => continueRender(h)}
      onError={() => cancelRender(new Error(`failed to load ${props.href}`))}
    />
  );
}

/** A plate carree raster (public/geo/<file>) over bbox, placed in eqc() plane coords. */
export function GeoRaster({ proj, bbox, file, ...rest }: { proj: GeoProjection; bbox: [number, number, number, number]; file: string } & Omit<React.SVGProps<SVGImageElement>, "href" | "bbox">) {
  const a = proj([bbox[0], bbox[3]]) ?? [0, 0], b = proj([bbox[2], bbox[1]]) ?? [0, 0];
  return <SvgImage href={staticFile(`geo/${file}`)} x={a[0]} y={a[1]} width={b[0] - a[0]} height={b[1] - a[1]} {...rest} />;
}

/** Leans its children back in 3D (top recedes). Pair with llScreen(..., tiltOpts) for overlay labels. */
export function TiltPlane({ tilt, W, H, opts, children }: { tilt: number; W: number; H: number; opts?: TiltOpts; children: React.ReactNode }) {
  const { persp, oy } = tiltDefaults(W, H, opts);
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: `${W / 2}px ${oy}px`, transform: `perspective(${persp}px) rotateX(${tilt}deg)` }}>
      {children}
    </div>
  );
}

/**
 * Plane SVG for map layers. Children use planeTransform(cam, W, H) as usual. Content is clipped to the
 * frame plus an overscan margin (bigger when tilted, since the receding top shows more ground), which keeps
 * Chrome's composited layer bounded: unclipped giant layers inside a 3D transform drop later overlays.
 */
export function PlaneSvg({ W, H, tilt = 0, children, style }: { W: number; H: number; tilt?: number; children: React.ReactNode; style?: React.CSSProperties }) {
  const mx = tilt > 0 ? W * 0.7 : 0, top = tilt > 0 ? H * 1.3 : 0, bottom = tilt > 0 ? H * 0.15 : 0;
  return (
    <svg width={W + 2 * mx} height={H + top + bottom} style={{ position: "absolute", left: -mx, top: -top, overflow: "hidden", ...style }}>
      <g transform={`translate(${mx} ${top})`}>{children}</g>
    </svg>
  );
}

/** Two-line place label (Thai over English), centred on (x, y) screen px. */
export function MapLabel({
  x, y, th, en, size = 34, color = "#fff", halo = "rgba(0,0,0,0.6)", haloW = 6, font = F("Inter"), weight = 600, enFont, enSize, op = 1, scale = 1, anchor = "center", enColor, letter = 0,
}: {
  x: number; y: number; th?: string; en?: string; size?: number; color?: string; halo?: string; haloW?: number; font?: string; weight?: number;
  enFont?: string; enSize?: number; op?: number; scale?: number; anchor?: "center" | "left" | "right"; enColor?: string; letter?: number;
}) {
  const tx = anchor === "center" ? "-50%" : anchor === "left" ? "0%" : "-100%";
  const stroke = haloW > 0 ? { WebkitTextStroke: `${haloW}px ${halo}`, paintOrder: "stroke fill" as const } : {};
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, transform: `translate(${tx}, -50%) scale(${scale})`, transformOrigin: anchor === "center" ? "50% 50%" : anchor === "left" ? "0% 50%" : "100% 50%",
        opacity: op, textAlign: anchor === "center" ? "center" : anchor, whiteSpace: "nowrap", lineHeight: 1.15, pointerEvents: "none",
      }}
    >
      {th && <div style={{ fontFamily: font, fontSize: size, fontWeight: weight, color, letterSpacing: letter, ...stroke }}>{th}</div>}
      {en && (
        <div style={{ fontFamily: enFont ?? font, fontSize: enSize ?? size * 0.5, fontWeight: Math.min(weight, 600), color: enColor ?? color, opacity: 0.85, letterSpacing: Math.max(letter, 1.5), textTransform: "uppercase", ...(haloW > 0 ? { WebkitTextStroke: `${haloW * 0.6}px ${halo}`, paintOrder: "stroke fill" as const } : {}) }}>
          {en}
        </div>
      )}
    </div>
  );
}

/** Small data-credit line (bottom-right unless `left`). */
export function Attribution({ text, color = "rgba(255,255,255,0.75)", font = F("Source Sans 3"), size = 17, left = false, bottom = 18, side = 26 }: { text: string; color?: string; font?: string; size?: number; left?: boolean; bottom?: number; side?: number }) {
  return (
    <div style={{ position: "absolute", bottom, [left ? "left" : "right"]: side, fontFamily: font, fontSize: size, color, letterSpacing: 0.2, whiteSpace: "nowrap" }}>
      {text}
    </div>
  );
}

/** Static paper/print grain overlay (feTurbulence). Static on purpose: animated grain eats bitrate. */
export function Grain({ W, H, opacity = 0.18, freq = 0.9, seed = 3, blend = "multiply", octaves = 2 }: { W: number; H: number; opacity?: number; freq?: number; seed?: number; blend?: React.CSSProperties["mixBlendMode"]; octaves?: number }) {
  const id = `grain-${seed}-${Math.round(freq * 100)}`;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, mixBlendMode: blend, opacity, pointerEvents: "none" }}>
      <filter id={id} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={octaves} seed={seed} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={W} height={H} filter={`url(#${id})`} />
    </svg>
  );
}

/** Graticule lines every `step` degrees as a GeoJSON MultiLineString (for pathOf(proj)). */
export function graticule(step: number, [w, s, e, n]: [number, number, number, number] = [-180, -80, 180, 80]) {
  const lines: LL[][] = [];
  for (let lon = Math.ceil(w / step) * step; lon <= e; lon += step) lines.push(Array.from({ length: 41 }, (_, i) => [lon, s + ((n - s) * i) / 40] as LL));
  for (let lat = Math.ceil(s / step) * step; lat <= n; lat += step) lines.push(Array.from({ length: 81 }, (_, i) => [w + ((e - w) * i) / 80, lat] as LL));
  return { type: "MultiLineString" as const, coordinates: lines };
}
