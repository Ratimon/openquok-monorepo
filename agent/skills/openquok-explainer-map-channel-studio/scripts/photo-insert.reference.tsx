// REFERENCE ONLY: the PhotoInsert kit (5 photo frames) for map explainers. Adapt the imports
// (core easing, SF colours, useSkin) to your project kit; see AGENTS.md section 14.7.
// Real-photo inserts from Wikimedia Commons, usable in any style and any look (frame, pin, tape, type and colours come
// from the active skin). Five variants: PhotoPrint (pinned print near its map point), PhotoLens (round lens growing out
// of a pin), Filmstrip (2-3 photos along a route), SplitPhoto (map one side, photo the other), KenBurns (full-frame
// cutaway that returns to the map). Every variant draws the photo's credit line. Photos and credits come from
// public/photos/photos.json, written by the map skill's scripts/commons.ts (free licences only).
import { Img, staticFile } from "remotion";
import photos from "../../public/photos/photos.json";
import { backOut, clamp01, ease, easeOut, lerp, type P2 } from "./core";
import { SF, shadeHex } from "./satellite";
import { alpha, useSkin, type SkinApi } from "./skin";

export type Photo = { slug: string; file: string; title: string; credit: string; width: number; height: number; license: string; page: string };
/** A downloaded Commons photo by slug (throws on a typo, so a clip never shows a photo without its credit). */
export function photo(slug: string): Photo {
  const p = (photos as Photo[]).find((x) => x.slug === slug);
  if (!p) throw new Error(`no photo ${slug} in public/photos/photos.json (fetch it with scripts/commons.ts)`);
  return p;
}
const src = (p: Photo) => staticFile(`photos/${p.file}`);

/** Frame colours of a print in the active look: paper, ink line, pin, tape. */
function printStyle(sk: SkinApi) {
  const paper = sk.chip === "comic" ? "#FFFFFF" : sk.chip === "pixel" ? sk.colors.text : sk.light ? "#FFFDF8" : "#F7F5EF";
  const edge = sk.chip === "comic" || sk.chip === "line" ? sk.map.ink : alpha("#000000", 0.12);
  return {
    paper,
    edge,
    edgeW: sk.chip === "comic" ? 4 : sk.chip === "pixel" ? 4 : sk.chip === "line" ? 2 : 1,
    radius: sk.chip === "pixel" ? 0 : 4 * Math.min(1.5, sk.round),
    pin: sk.c(SF.rose),
    tape: alpha(sk.colors.key, 0.75),
    ink: "#2B2B2B",
    shadow: sk.chip === "comic" ? `8px 8px 0 ${sk.map.ink}` : sk.chip === "pixel" ? "6px 6px 0 rgba(0,0,0,0.6)" : "0 14px 30px rgba(0,0,0,0.38)",
  };
}

/** The credit line for a photo (always drawn by every variant). */
export function PhotoCredit({ p, size = 15, color, align = "left" }: { p: Photo; size?: number; color?: string; align?: "left" | "center" | "right" }) {
  const sk = useSkin();
  return <div style={{ fontFamily: sk.fc, fontSize: size, lineHeight: 1.3, color: color ?? "rgba(30,30,30,0.72)", textAlign: align, whiteSpace: "normal" }}>{p.credit}</div>;
}

// ---------------------------------------------------------------- (a) pinned print
/**
 * Polaroid-style print pinned near its map point: white paper border, the photo, a hand caption and the credit; a
 * dashed leader to `at` (the place on the map). `k` 0..1 drop-in, `tilt` degrees, `w` print width px.
 */
export function PhotoPrint({ p, x, y, w, k, caption, tilt = -4, at, aspect }: { p: Photo; x: number; y: number; w: number; k: number; caption: string; tilt?: number; at?: P2; aspect?: number }) {
  const sk = useSkin();
  if (k <= 0) return null;
  const st = printStyle(sk);
  const ph = w * (aspect ?? Math.min(1.1, Math.max(0.62, p.height / p.width)));
  const pad = w * 0.05;
  const s = lerp(1.25, 1, easeOut(clamp01(k)));
  const drop = (1 - easeOut(clamp01(k))) * -40;
  return (
    <>
      {at && (
        <svg style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }} width="100%" height="100%">
          <line x1={at[0]} y1={at[1]} x2={x} y2={y} stroke={sk.light ? sk.map.ink : "#FFFFFF"} strokeWidth={3} strokeDasharray="6 8" opacity={0.8 * clamp01(k * 2)} />
          <circle cx={at[0]} cy={at[1]} r={9} fill={st.pin} stroke="#FFFFFF" strokeWidth={3} opacity={clamp01(k * 2)} />
        </svg>
      )}
      <div style={{ position: "absolute", left: x, top: y + drop, width: w, transform: `translate(-50%, -12%) rotate(${tilt * (0.6 + 0.4 * k)}deg) scale(${s})`, opacity: clamp01(k * 2.5), pointerEvents: "none" }}>
        <div style={{ background: st.paper, padding: `${pad}px ${pad}px ${pad * 0.6}px`, borderRadius: st.radius, border: `${st.edgeW}px solid ${st.edge}`, boxShadow: st.shadow }}>
          <Img src={src(p)} style={{ display: "block", width: "100%", height: ph, objectFit: "cover", borderRadius: st.radius * 0.5 }} />
          <div style={{ fontFamily: sk.fc, fontWeight: 700, fontSize: w * 0.065, lineHeight: 1.25, color: st.ink, marginTop: pad * 0.5 }}>{caption}</div>
          <PhotoCredit p={p} size={Math.max(13, w * 0.034)} />
        </div>
        {/* pin (or two tape strips on the paper looks) */}
        {sk.chip === "paper" || sk.chip === "felt" || sk.caption === "tape" ? (
          <>
            <div style={{ position: "absolute", left: -w * 0.04, top: -w * 0.02, width: w * 0.26, height: w * 0.07, background: st.tape, transform: "rotate(-28deg)" }} />
            <div style={{ position: "absolute", right: -w * 0.04, top: -w * 0.02, width: w * 0.26, height: w * 0.07, background: st.tape, transform: "rotate(28deg)" }} />
          </>
        ) : (
          <div style={{ position: "absolute", left: "50%", top: -w * 0.035, width: w * 0.075, height: w * 0.075, marginLeft: -w * 0.0375, borderRadius: "50%", background: `radial-gradient(circle at 35% 35%, #FFFFFF 0%, ${st.pin} 35%, ${shadeHex(st.pin, -0.4)} 100%)`, boxShadow: "0 4px 6px rgba(0,0,0,0.4)" }} />
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- (b) lens out of a pin
/**
 * A round lens that grows out of a map pin at `at` to centre (x, y), radius r: photo inside, a ring in the look's
 * accent, a tapered stem back to the pin, caption + credit pill under it. `k` 0..1 grow.
 */
export function PhotoLens({ p, at, x, y, r, k, caption }: { p: Photo; at: P2; x: number; y: number; r: number; k: number; caption: string }) {
  const sk = useSkin();
  if (k <= 0) return null;
  const e = backOut(clamp01(k));
  const cx = lerp(at[0], x, easeOut(clamp01(k))), cy = lerp(at[1], y, easeOut(clamp01(k)));
  const rr = Math.max(4, r * e);
  const ring = sk.c(SF.cyan);
  const ang = Math.atan2(at[1] - cy, at[0] - cx);
  const side = (s: number) => [cx + Math.cos(ang + s * 1.35) * rr * 0.55, cy + Math.sin(ang + s * 1.35) * rr * 0.55];
  const [l1, l2] = [side(1), side(-1)];
  return (
    <>
      <svg style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }} width="100%" height="100%">
        <path d={`M${l1[0]} ${l1[1]} L${at[0]} ${at[1]} L${l2[0]} ${l2[1]} Z`} fill={ring} opacity={0.85 * clamp01(k * 2)} />
        <circle cx={at[0]} cy={at[1]} r={10} fill={ring} stroke={sk.sticker.border} strokeWidth={4} />
      </svg>
      <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", overflow: "hidden", border: `${Math.max(4, r * 0.06)}px solid ${ring}`, boxShadow: `0 0 0 ${Math.max(3, r * 0.03)}px ${sk.sticker.border}, 0 16px 34px rgba(0,0,0,0.45)`, pointerEvents: "none" }}>
        <Img src={src(p)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${lerp(1.4, 1.08, clamp01(k))})` }} />
      </div>
      <div style={{ position: "absolute", left: cx, top: cy + rr + 14, transform: "translateX(-50%)", opacity: ease(k, 0.6, 1), textAlign: "center", width: r * 2.6, pointerEvents: "none" }}>
        <div style={{ display: "inline-block", fontFamily: sk.fc, fontWeight: 700, fontSize: Math.max(24, r * 0.17), color: sk.colors.text, background: sk.colors.glass, borderRadius: 14 * sk.round, padding: "4px 16px 8px" }}>{caption}</div>
        <div style={{ marginTop: 6, display: "inline-block", background: alpha("#FFFFFF", 0.88), borderRadius: 8, padding: "2px 10px" }}>
          <PhotoCredit p={p} size={Math.max(13, r * 0.075)} align="center" />
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- (c) filmstrip along a route
/**
 * Two or three photos as a film strip near a route: each frame pops in turn and a dotted leader ties it to its stop
 * (`stops[i]`). Strip at (x, y) top-left, frame width fw. Credits are listed under the strip, numbered.
 */
export function Filmstrip({ ps, stops, x, y, fw, k, labels }: { ps: Photo[]; stops: P2[]; x: number; y: number; fw: number; k: number; labels: string[] }) {
  const sk = useSkin();
  if (k <= 0) return null;
  const film = sk.light ? "#2A2622" : "#0E0E10";
  const fh = fw * 0.68, gap = fw * 0.08, padY = fw * 0.12;
  const W = ps.length * fw + (ps.length + 1) * gap;
  const holes = Array.from({ length: Math.ceil(W / (fw * 0.12)) }, (_, i) => i);
  const slide = (1 - easeOut(clamp01(k * 1.5))) * -60;
  return (
    <>
      <svg style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }} width="100%" height="100%">
        {ps.map((_, i) => {
          const kk = ease(k, 0.2 + i * 0.25, 0.45 + i * 0.25);
          const fx = x + gap + i * (fw + gap) + fw / 2, fy = y + padY + fh + slide;
          return kk > 0 ? (
            <g key={i} opacity={kk}>
              <line x1={fx} y1={fy} x2={stops[i][0]} y2={stops[i][1]} stroke={sk.light ? sk.map.ink : "#FFFFFF"} strokeWidth={2.5} strokeDasharray="3 7" />
              <circle cx={stops[i][0]} cy={stops[i][1]} r={10} fill={sk.c(SF.rose)} stroke="#FFFFFF" strokeWidth={3} />
              <text x={stops[i][0]} y={stops[i][1] + 5} textAnchor="middle" fontFamily={sk.fl} fontWeight={700} fontSize={13} fill="#FFFFFF">{i + 1}</text>
            </g>
          ) : null;
        })}
      </svg>
      <div style={{ position: "absolute", left: x, top: y + slide, width: W, opacity: clamp01(k * 3), pointerEvents: "none" }}>
        <div style={{ position: "relative", background: film, height: fh + padY * 2, borderRadius: 6, boxShadow: "0 14px 30px rgba(0,0,0,0.4)" }}>
          {holes.map((i) => (
            <div key={i} style={{ position: "absolute", left: i * fw * 0.12 + fw * 0.03, width: fw * 0.06, height: padY * 0.4, top: padY * 0.3, background: "#F5F1E6", borderRadius: 2, opacity: 0.85 }} />
          ))}
          {holes.map((i) => (
            <div key={`b${i}`} style={{ position: "absolute", left: i * fw * 0.12 + fw * 0.03, width: fw * 0.06, height: padY * 0.4, bottom: padY * 0.3, background: "#F5F1E6", borderRadius: 2, opacity: 0.85 }} />
          ))}
          {ps.map((p, i) => {
            const kk = ease(k, 0.2 + i * 0.25, 0.45 + i * 0.25);
            return (
              <div key={p.slug} style={{ position: "absolute", left: gap + i * (fw + gap), top: padY, width: fw, height: fh, overflow: "hidden", opacity: kk, transform: `scale(${lerp(0.85, 1, kk)})` }}>
                <Img src={src(p)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                <div style={{ position: "absolute", left: 0, bottom: 0, right: 0, background: "linear-gradient(transparent, rgba(0,0,0,0.75))", padding: "18px 10px 6px", fontFamily: sk.fc, fontWeight: 700, fontSize: fw * 0.085, color: "#FFFFFF" }}>
                  {i + 1}. {labels[i]}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 8, background: alpha("#FFFFFF", 0.9), borderRadius: 8, padding: "4px 10px", opacity: ease(k, 0.7, 1) }}>
          {ps.map((p, i) => (
            <div key={p.slug} style={{ display: "flex", gap: 6 }}>
              <span style={{ fontFamily: sk.fl, fontSize: Math.max(13, fw * 0.045), color: "#333" }}>{i + 1}</span>
              <PhotoCredit p={p} size={Math.max(13, fw * 0.045)} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- (d) split screen
/**
 * Map on one side, the photo on the other: in 9:16 the photo panel slides up over the lower half, in 16:9 it slides in
 * over the right half. A divider in the look's accent, a caption bar and the credit. `k` 0..1 in.
 */
export function SplitPhoto({ p, k, caption, W, H, portrait }: { p: Photo; k: number; caption: string; W: number; H: number; portrait: boolean }) {
  const sk = useSkin();
  if (k <= 0) return null;
  const e = easeOut(clamp01(k));
  const box: React.CSSProperties = portrait ? { left: 0, width: W, top: H - H * 0.5 * e, height: H * 0.5 } : { top: 0, height: H, left: W - W * 0.5 * e, width: W * 0.5 };
  const accent = sk.c(SF.cyan);
  return (
    <div style={{ position: "absolute", overflow: "hidden", ...box, boxShadow: "0 0 40px rgba(0,0,0,0.5)", pointerEvents: "none" }}>
      <div style={{ position: "absolute", [portrait ? "top" : "left"]: 0, [portrait ? "left" : "top"]: 0, [portrait ? "width" : "height"]: "100%", [portrait ? "height" : "width"]: 8, background: accent, zIndex: 2 }} />
      <Img src={src(p)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${lerp(1.15, 1.04, e)})` }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: portrait ? "60px 28px 22px" : "80px 30px 24px", background: "linear-gradient(transparent, rgba(0,0,0,0.78))" }}>
        <div style={{ fontFamily: sk.fc, fontWeight: 700, fontSize: portrait ? 46 : 40, lineHeight: 1.25, color: "#FFFFFF" }}>{caption}</div>
        <PhotoCredit p={p} size={portrait ? 17 : 16} color="rgba(255,255,255,0.85)" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- (e) Ken Burns cutaway
/**
 * Full-frame cutaway: the photo opens from a circle at `from` (the place on the map), drifts with a slow zoom and pan
 * between seconds a and b, then closes back into the map. Lower-third caption and credit.
 */
export function KenBurns({ p, t, a, b, from, caption, W, H, portrait, pan = [0.04, -0.03] }: { p: Photo; t: number; a: number; b: number; from: P2; caption: string; W: number; H: number; portrait: boolean; pan?: [number, number] }) {
  const sk = useSkin();
  if (t < a || t > b) return null;
  const open = ease(t, a, a + 0.7), close = 1 - ease(t, b - 0.7, b);
  const k = Math.min(open, close);
  const u = (t - a) / (b - a);
  const R = Math.hypot(Math.max(from[0], W - from[0]), Math.max(from[1], H - from[1])) * k;
  return (
    <div style={{ position: "absolute", inset: 0, clipPath: `circle(${R}px at ${from[0]}px ${from[1]}px)`, pointerEvents: "none" }}>
      <Img src={src(p)} style={{ position: "absolute", inset: 0, width: W, height: H, objectFit: "cover", transform: `scale(${lerp(1.06, 1.22, u)}) translate(${pan[0] * u * 100}%, ${pan[1] * u * 100}%)` }} />
      <div style={{ position: "absolute", left: portrait ? 28 : 60, right: portrait ? 28 : 60, bottom: portrait ? H * 0.2 : 70, opacity: ease(t, a + 0.5, a + 0.9) * close }}>
        <div style={{ display: "inline-block", fontFamily: sk.fc, fontWeight: 700, fontSize: portrait ? 52 : 46, lineHeight: 1.2, color: sk.colors.text, background: sk.colors.glass, borderRadius: 16 * sk.round, padding: "6px 22px 10px", borderLeft: `10px solid ${sk.c(SF.cyan)}` }}>{caption}</div>
        <div style={{ marginTop: 8, display: "inline-block", marginLeft: 8, background: alpha("#000000", 0.55), borderRadius: 8, padding: "2px 12px" }}>
          <PhotoCredit p={p} size={portrait ? 17 : 16} color="rgba(255,255,255,0.9)" />
        </div>
      </div>
    </div>
  );
}
