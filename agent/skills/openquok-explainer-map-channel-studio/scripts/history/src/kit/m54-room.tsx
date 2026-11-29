// m54 room scenes: the camera dives into a map pin and a gilt mirror-frame portal opens on a ROOM where the same cast
// plays the decision (here the Hall of Mirrors at Versailles, side view), then the portal shrinks back into the pin.
// The set is wider than the frame and pans with the procession; chandeliers sit on a nearer layer for parallax.
// No monarch is drawn: the far end of the hall is the dais under a canopy, lost in glare.
import type React from "react";
import { clamp01, lerp } from "./core";
import { C } from "./m54-actors";

/**
 * Portal from a map point into a room: `k` 0 closed (a dot at x, y) > 1 full frame. The room content scales up from
 * the anchor while a gilt frame ring rides the circle's edge.
 */
export function RoomPortal({ x, y, k, W, H, children }: { x: number; y: number; k: number; W: number; H: number; children: React.ReactNode }) {
  if (k <= 0) return null;
  const R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 40;
  const r = lerp(8, R, k * k);
  const sc = lerp(0.3, 1, k);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, clipPath: `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)` }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${x}px ${y}px`, transform: `scale(${sc.toFixed(4)})` }}>{children}</div>
      </div>
      {k < 0.995 && (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <circle cx={x} cy={y} r={r + 9} fill="none" stroke="#7A5418" strokeWidth={22} />
          <circle cx={x} cy={y} r={r + 9} fill="none" stroke={C.gold} strokeWidth={14} />
          <circle cx={x} cy={y} r={r + 9} fill="none" stroke="#FFE7A6" strokeWidth={3} strokeDasharray="4 10" />
        </svg>
      )}
    </div>
  );
}

/** Hall geometry for a frame: floor line, set width and the pan for scene time t. */
export function hallFrame(W: number, H: number, portrait: boolean) {
  const floor = portrait ? H * 0.69 : H * 0.8;
  const unit = portrait ? H / 1920 : H / 1080; // set drawn for a 1080-tall stage; portrait keeps the stage in the upper part
  const setW = portrait ? 2700 : 3100;
  return { floor, unit, setW, top: portrait ? H * 0.14 : 0, stageH: portrait ? H * 0.62 : H };
}

/**
 * Hall of Mirrors, side view. `pan` = screen px the set has scrolled; `glare` 0..1 brightens the dais end. Drawn in
 * screen px; the stage runs from `top` to `floor`, the parquet below.
 */
export function HallOfMirrors({ W, H, t, pan, portrait, glare = 1 }: { W: number; H: number; t: number; pan: number; portrait: boolean; glare?: number }) {
  const { floor, setW, top } = hallFrame(W, H, portrait);
  const bay = portrait ? 300 : 330;
  const archTop = top + (floor - top) * 0.2;
  const archBot = floor - (floor - top) * 0.13;
  const n = Math.ceil(setW / bay) + 1;
  const daisX = setW - (portrait ? 330 : 420) - pan;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="m54-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F2E6CC" />
          <stop offset="1" stopColor="#E3D2AE" />
        </linearGradient>
        <linearGradient id="m54-mirror" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E8F2F4" />
          <stop offset="0.45" stopColor="#B9CFD6" />
          <stop offset="1" stopColor="#D7E6EA" />
        </linearGradient>
        <linearGradient id="m54-marble" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9A4E3C" />
          <stop offset="0.5" stopColor="#7C3A2C" />
          <stop offset="1" stopColor="#A35E48" />
        </linearGradient>
        <linearGradient id="m54-ceiling" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6E8FB3" />
          <stop offset="1" stopColor="#C9D8E4" />
        </linearGradient>
        <radialGradient id="m54-glare" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
          <stop offset="0.35" stopColor="#FFF4CF" stopOpacity={0.95} />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity={0} />
        </radialGradient>
        <pattern id="m54-parquet" width="80" height="40" patternUnits="userSpaceOnUse" patternTransform={`translate(${-pan % 80} 0) skewX(-30)`}>
          <rect width="80" height="40" fill="#9C6A3E" />
          <path d="M0 0 L40 20 L0 40 M40 20 L80 0 M40 20 L80 40" stroke="#6E4524" strokeWidth={2.5} fill="none" />
          <path d="M0 20 L40 0 M40 40 L80 20" stroke="#B8844F" strokeWidth={1.5} fill="none" opacity={0.6} />
        </pattern>
      </defs>
      {/* wall */}
      <rect x={0} y={top} width={W} height={floor - top} fill="url(#m54-wall)" />
      {/* painted vault */}
      <rect x={0} y={top} width={W} height={(floor - top) * 0.13} fill="url(#m54-ceiling)" />
      {Array.from({ length: n }, (_, i) => {
        const x = i * bay - (pan % bay);
        return <ellipse key={`c${i}`} cx={x} cy={top + (floor - top) * 0.065} rx={bay * 0.34} ry={(floor - top) * 0.045} fill="#F3E3B8" opacity={0.55} stroke={C.gold} strokeWidth={4} />;
      })}
      <rect x={0} y={top + (floor - top) * 0.13} width={W} height={12} fill={C.gold} />
      <rect x={0} y={top + (floor - top) * 0.13 + 12} width={W} height={5} fill="#8A6420" />
      {/* bays: marble pilasters, gilt arches, mirror panes */}
      {Array.from({ length: n }, (_, i) => {
        const bx = i * bay - (pan % bay);
        const mx = bx + bay * 0.2, mw = bay * 0.6;
        const ah = (archBot - archTop);
        const glint = ((t * 0.25 + i * 0.37) % 1.6) - 0.3;
        return (
          <g key={i}>
            <rect x={bx - bay * 0.06} y={archTop - 18} width={bay * 0.12} height={archBot - archTop + 30} fill="url(#m54-marble)" stroke="#5A2A1E" strokeWidth={2} />
            <rect x={bx - bay * 0.075} y={archTop - 30} width={bay * 0.15} height={16} fill={C.gold} stroke="#7A5418" strokeWidth={2} />
            <path d={`M${mx} ${archBot} L${mx} ${archTop + mw / 2} A${mw / 2} ${mw / 2} 0 0 1 ${mx + mw} ${archTop + mw / 2} L${mx + mw} ${archBot} Z`} fill="url(#m54-mirror)" stroke={C.gold} strokeWidth={9} />
            {[1, 2].map((c) => (
              <line key={c} x1={mx + (mw * c) / 3} y1={archTop + mw * 0.12} x2={mx + (mw * c) / 3} y2={archBot} stroke="#C9A85A" strokeWidth={2.5} />
            ))}
            {Array.from({ length: 6 }, (_, r) => (
              <line key={r} x1={mx} y1={archTop + mw / 2 + ((ah - mw / 2) * r) / 6} x2={mx + mw} y2={archTop + mw / 2 + ((ah - mw / 2) * r) / 6} stroke="#C9A85A" strokeWidth={2} />
            ))}
            {glint > 0 && glint < 1 && (
              <path d={`M${mx + mw * glint} ${archBot} L${mx + mw * glint + mw * 0.25} ${archTop + mw * 0.6} L${mx + mw * glint + mw * 0.38} ${archTop + mw * 0.6} L${mx + mw * glint + mw * 0.13} ${archBot} Z`} fill="#FFFFFF" opacity={0.35} />
            )}
            {/* silver candelabrum stand between bays */}
            <g transform={`translate(${bx} ${floor})`}>
              <path d="M-16 0 L16 0 L8 -14 L5 -110 L-5 -110 L-8 -14 Z" fill="#D9DDE2" stroke="#7E8792" strokeWidth={2} />
              <path d="M-30 -120 Q0 -100 30 -120" fill="none" stroke="#C7CCD3" strokeWidth={6} />
              {[-30, 0, 30].map((cx) => (
                <g key={cx}>
                  <rect x={cx - 3} y={-150} width={6} height={30} fill="#FBF8F0" />
                  <ellipse cx={cx} cy={-156 + Math.sin(t * 9 + cx) * 1.2} rx={4} ry={8} fill="#FFC75A" />
                </g>
              ))}
            </g>
          </g>
        );
      })}
      {/* dais at the far end: nine steps, canopy, glare (nobody drawn) */}
      <g>
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={daisX + i * 22} y={floor - (i + 1) * 11} width={W} height={12} fill={i % 2 ? "#7A1E28" : "#8E2630"} stroke="#5A1018" strokeWidth={1} />
        ))}
        <path d={`M${daisX + 120} ${top + (floor - top) * 0.2} L${daisX + 420} ${top + (floor - top) * 0.2} L${daisX + 400} ${top + (floor - top) * 0.3} L${daisX + 140} ${top + (floor - top) * 0.3} Z`} fill="#8E2630" stroke={C.gold} strokeWidth={5} />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={daisX + 145 + i * 22} y1={top + (floor - top) * 0.3} x2={daisX + 145 + i * 22} y2={top + (floor - top) * 0.33} stroke={C.gold} strokeWidth={4} />
        ))}
        <ellipse cx={daisX + 270} cy={floor - (floor - top) * 0.36} rx={300} ry={(floor - top) * 0.5} fill="url(#m54-glare)" opacity={glare} />
        {Array.from({ length: 7 }, (_, i) => {
          const a = -Math.PI / 2 + (i - 3) * 0.32 + Math.sin(t * 0.6 + i) * 0.03;
          const cx = daisX + 270, cy = floor - (floor - top) * 0.36;
          return <path key={i} d={`M${cx} ${cy} L${cx + Math.cos(a - 0.05) * 900} ${cy + Math.sin(a - 0.05) * 900} L${cx + Math.cos(a + 0.05) * 900} ${cy + Math.sin(a + 0.05) * 900} Z`} fill="#FFF3C4" opacity={0.18 * glare} />;
        })}
      </g>
      {/* parquet floor with a soft reflection band */}
      <rect x={0} y={floor} width={W} height={H - floor} fill="url(#m54-parquet)" />
      <rect x={0} y={floor} width={W} height={18} fill="#FFFFFF" opacity={0.12} />
      <rect x={0} y={floor} width={W} height={4} fill="#5A3A1E" />
      {portrait && <rect x={0} y={0} width={W} height={top} fill="#2B1418" />}
    </svg>
  );
}

/** Crystal chandeliers on a nearer layer (parallax 1.25 x pan). */
export function Chandeliers({ W, H, t, pan, portrait }: { W: number; H: number; t: number; pan: number; portrait: boolean }) {
  const { floor, top } = hallFrame(W, H, portrait);
  const gap = portrait ? 520 : 620;
  const p = pan * 1.25;
  const n = Math.ceil(W / gap) + 2;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: n }, (_, i) => {
        const x = i * gap - (p % gap) + gap * 0.3;
        const y = top + (floor - top) * 0.3;
        const sw = Math.sin(t * 1.3 + i) * 1.5;
        return (
          <g key={i} transform={`rotate(${sw} ${x} ${top})`}>
            <line x1={x} y1={top} x2={x} y2={y - 40} stroke="#7A5418" strokeWidth={3} />
            <path d={`M${x - 70} ${y} Q${x} ${y + 40} ${x + 70} ${y}`} fill="none" stroke={C.gold} strokeWidth={6} />
            <path d={`M${x - 46} ${y - 30} Q${x} ${y} ${x + 46} ${y - 30}`} fill="none" stroke={C.gold} strokeWidth={5} />
            {[-70, -35, 0, 35, 70].map((dx, j) => (
              <g key={dx}>
                <line x1={x + dx} y1={y + (j === 2 ? 20 : 4)} x2={x + dx} y2={y + 34} stroke="#E8F4F8" strokeWidth={2} />
                <path d={`M${x + dx} ${y + 32} l-5 9 l5 9 l5 -9 Z`} fill="#F2FAFC" stroke="#9BB7C2" strokeWidth={1} />
                <rect x={x + dx - 3} y={y - 22} width={6} height={18} fill="#FBF8F0" />
                <ellipse cx={x + dx} cy={y - 27} rx={4} ry={8 + Math.sin(t * 11 + dx) * 1.2} fill="#FFC75A" />
                <circle cx={x + dx} cy={y - 27} r={16} fill="#FFE9A8" opacity={0.25} />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Busabok pavilion: the gilded pavilion that carried the royal letter, on two poles (screen px; x, y = pole line centre,
 * s = scale, 1 is about 150 px wide; `pole` = half the carrying pole in px). Only the vessel is drawn, never a royal person or emblem.
 */
export function Butsabok({ x, y, s, t, pole }: { x: number; y: number; s: number; t: number; pole: number }) {
  const shim = 0.5 + 0.5 * Math.sin(t * 3);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-pole / s} y={-6} width={(2 * pole) / s} height={12} rx={6} fill="#7A4A2A" stroke={C.ink} strokeWidth={3} />
      <rect x={-70} y={-26} width={140} height={22} fill="#C8402F" stroke={C.ink} strokeWidth={3} />
      <rect x={-60} y={-40} width={120} height={14} fill={C.gold} stroke={C.ink} strokeWidth={3} />
      {[-48, -16, 16, 48].map((px) => (
        <rect key={px} x={px - 4} y={-118} width={8} height={78} fill={C.gold} stroke={C.ink} strokeWidth={2} />
      ))}
      {/* the letter casket inside */}
      <rect x={-22} y={-74} width={44} height={30} rx={4} fill="#F5D777" stroke={C.ink} strokeWidth={2.5} />
      <path d="M-22 -64 L22 -64" stroke="#B5442E" strokeWidth={3} />
      {/* tiered roof */}
      {[0, 1, 2, 3].map((i) => {
        const w = 74 - i * 16, yy = -118 - i * 24;
        return <path key={i} d={`M${-w} ${yy} Q0 ${yy - 30} ${w} ${yy} L${w - 10} ${yy - 8} Q0 ${yy - 36} ${-w + 10} ${yy - 8} Z`} fill={i % 2 ? "#C8402F" : C.gold} stroke={C.ink} strokeWidth={2.5} />;
      })}
      <path d="M0 -214 L-6 -230 L0 -272 L6 -230 Z" fill={C.gold} stroke={C.ink} strokeWidth={2.5} />
      <circle cx={-30} cy={-150} r={5} fill="#FFFFFF" opacity={0.6 * shim} />
    </g>
  );
}

/** Light gold motes drifting in the hall (cheap sparkle). */
export function Motes({ W, H, t, k }: { W: number; H: number; t: number; k: number }) {
  if (k <= 0) return null;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: 26 }, (_, i) => {
        const x = ((i * 397) % W) + Math.sin(t * 0.7 + i) * 20;
        const y = ((i * 211 + t * 30 * (1 + (i % 3))) % H);
        return <circle key={i} cx={x} cy={H - y} r={1.5 + (i % 3)} fill="#FFE9A8" opacity={clamp01(k) * (0.25 + 0.25 * Math.sin(t * 3 + i))} />;
      })}
    </svg>
  );
}
