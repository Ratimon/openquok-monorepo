// Cover.reference.tsx (openquok-explainer-map-channel-studio): clip covers for your channel, three layouts of our own.
// Copy into your Remotion project as src/covers/Cover.tsx, then in src/Root.tsx add
//   import { CoverComps } from "./covers/Cover";   and   <CoverComps />   inside the Root fragment.
// scripts/cover.ts renders the three sizes (cover-9x16 1080x1920, cover-16x9 1280x720, cover-1x1 1080x1080) with the
// skin from your STYLE-CARD.md (Design DNA ```json skin block) as `custom`. The fonts named in the skin must be loaded
// by your project (the same font loader your clips use); the frame waits up to 8 s for them.
// Art: put a text-free picture under public/ (a clean frame of your clip, a free-licence photo, or image-model art) and
// pass its path as `art`. Headline: "|" forces a line break, **word** marks the one keyword; under 10 words, end
// with "?" or a paradox, no full stop after headline text.
import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Img, staticFile, useVideoConfig } from "remotion";
import { Composition } from "remotion";
import { createContext, useContext } from "react";

// ---------------------------------------------------------------- skin (the Design DNA json skin block)
type Role = "a1" | "a2" | "a3" | "a4" | "muted" | "key" | "keyText" | "ink" | "glass" | "text";
export type Skin = {
  id?: string;
  colors: Record<Role, string>;
  font: { label: string; cap: string };
  badge: "hex" | "circle" | "square" | "diamond" | "shield" | "ticket";
  sticker: { border: string; width: number; shadow?: boolean };
  round?: number;
};
type SkinApi = Skin & { light: boolean; fl: string; fc: string };
const DEFAULT_SKIN: Skin = {
  id: "fact",
  colors: { a1: "#8B5CF6", a2: "#22CBEE", a3: "#F0468E", a4: "#A6E03A", muted: "#94A3B8", key: "#6EF2D0", keyText: "#05201B", ink: "#070B10", glass: "rgba(7,11,16,0.66)", text: "#F7FAFC" },
  font: { label: "Chakra Petch", cap: "IBM Plex Sans Thai" },
  badge: "hex",
  sticker: { border: "#FFFFFF", width: 1, shadow: true },
  round: 1,
};
const FONT = (family: string) => `"${family}", "Sukhumvit Set", "Thonburi", sans-serif`;
const SkinCtx = createContext<Skin>(DEFAULT_SKIN);
const SkinProvider = SkinCtx.Provider;
function useSkin(): SkinApi {
  const s = useContext(SkinCtx);
  const n = parseInt(s.colors.text.slice(1, 7), 16);
  const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 128;
  return { ...s, light, fl: FONT(s.font.label), fc: FONT(s.font.cap) };
}
const SKIN = (_id: string) => DEFAULT_SKIN;
/** "#RRGGBB" at opacity a as rgba(); other colour strings pass through unchanged. */
function alpha(hex: string, a: number) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
/** A 16-direction text-shadow ring (outlined text). */
const textRing = (c: string, r: number) => Array.from({ length: 16 }, (_, i) => `${(Math.cos((i * Math.PI) / 8) * r).toFixed(1)}px ${(Math.sin((i * Math.PI) / 8) * r).toFixed(1)}px 0 ${c}`).join(", ");
/** SVG path of the skin's badge shape in a size x size box. */
function badgePath(shape: Skin["badge"], size: number): string {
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


export type CoverTemplate = "band" | "stack" | "badge";
export type CoverAspect = "9:16" | "16:9" | "1:1";
export type CoverProps = {
  /** Text-free artwork under public/ (e.g. "covers/m33.png"); 9:16 art works for all three sizes (subject in the middle third). */
  art: string;
  /** Optional 16:9 artwork for the wide cover (else `art` is centre-cropped). */
  artWide?: string;
  /** Thai hook, under 10 words, ends with "?" or a paradox. "|" = line break, **word** = keyword. */
  headline: string;
  /** The one big number, e.g. "588 mm" or "B.E. 2380". */
  number: string;
  /** Our series tag. */
  tag: string;
  template: CoverTemplate;
  /** Skin id from src/kit/skins.ts. */
  skin?: string;
  /** A full skin (Design DNA STYLE-CARD json block); wins over `skin`. */
  custom?: Skin;
  /** Layout family; defaults to the composition's shape. */
  aspect?: CoverAspect;
  /** Data source + date, drawn small (house rule: source on screen). */
  source?: string;
};

export function Cover(p: CoverProps) {
  return (
    <SkinProvider value={p.custom ?? SKIN(p.skin ?? "fact")}>
      <CoverBody {...p} />
    </SkinProvider>
  );
}

// ---------------------------------------------------------------- colour helpers
const rgb = (hex: string) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
/** Relative luminance 0..1 (sRGB). */
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** Yellow-ish fills are out: no dark text on yellow boxes (that is the reference channel's look). */
const yellowish = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return false;
  const s = l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn);
  const h = mx === r ? ((g - b) / (mx - mn) + 6) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
  return h * 60 >= 36 && h * 60 <= 70 && s > 0.45 && l > 0.42;
};
const DARK_TEXT = "#14161B";
/** White or near-black, whichever reads better on `bg`. */
const onColor = (bg: string) => (contrast(bg, "#FFFFFF") >= contrast(bg, DARK_TEXT) ? "#FFFFFF" : DARK_TEXT);
const solid = (hex: string) => /^#[0-9a-f]{6}$/i.test(hex);

/** Cover colour roles: dark (scrims), band (+ its text), accent (number fill + its text), glow (tag text), rim (sticker edge). */
type Pal = { dark: string; band: string; bandText: string; accent: string; accentText: string; glow: string; rim: string };
/** The cover's colour roles from the skin (no yellow fills; the accent stands off both the band and the dark scrim). */
function palette(sk: SkinApi): Pal {
  const dark = sk.light ? sk.colors.text : sk.colors.ink;
  const fills = [sk.colors.a1, sk.colors.a2, sk.colors.a3, sk.colors.a4].filter((c) => solid(c) && !yellowish(c));
  const band = fills.find((c) => lum(c) < 0.45) ?? fills[0] ?? "#3D5A80";
  const accents = [sk.colors.key, sk.colors.a3, sk.colors.a2, sk.colors.a4, sk.colors.a1].filter((c) => solid(c) && !yellowish(c));
  // the accent must stand off the band (band pill) and off the dark scrim (stack/badge)
  const accent = accents.find((c) => contrast(c, band) >= 1.8 && contrast(c, dark) >= 2.4) ?? accents.find((c) => contrast(c, dark) >= 2.4) ?? "#FFFFFF";
  const glow = solid(sk.colors.key) && contrast(sk.colors.key, dark) >= 3 ? sk.colors.key : "#FFFFFF";
  return { dark, band, bandText: onColor(band), accent, accentText: onColor(accent), glow, rim: solid(sk.sticker.border) ? sk.sticker.border : "#FFFFFF" };
}

// ---------------------------------------------------------------- text helpers
/** Headline lines: "|" splits; otherwise split on spaces into `n` lines of balanced length. */
function lines(headline: string, n: number): string[] {
  if (headline.includes("|")) return headline.split("|").map((s) => s.trim()).filter(Boolean);
  const words = headline.trim().split(/\s+/);
  if (n <= 1 || words.length <= 1) return [words.join(" ")];
  const len = (s: string) => s.replace(/\*\*/g, "").length;
  const total = len(words.join(" "));
  const out: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    const left = n - out.length;
    if (cur.length && left > 1 && len([...cur, w].join(" ")) > total / n + 2) {
      out.push(cur.join(" "));
      cur = [];
    }
    cur.push(w);
  }
  out.push(cur.join(" "));
  return out;
}

/** A line with **keyword** drawn as a marker stroke in `mark` (text colour stays, so contrast never drops). */
function Rich({ s, mark }: { s: string; mark: string }) {
  return (
    <>
      {s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part, i) =>
        part.startsWith("**") ? (
          <span key={i} style={{ backgroundImage: `linear-gradient(transparent 64%, ${alpha(mark, 0.9)} 64%, ${alpha(mark, 0.9)} 92%, transparent 92%)`, padding: "0 0.06em" }}>
            {part.slice(2, -2)}
          </span>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

/** The number split into its numeric token and the words before / after it ("B.E. 2380" -> pre "B.E.", value "2380"). */
function splitNumber(n: string) {
  const t = n.trim().split(/\s+/);
  const i = Math.max(0, t.findIndex((x) => /\d/.test(x)));
  return { pre: t.slice(0, i).join(" "), value: t[i] ?? n, post: t.slice(i + 1).join(" ") };
}

/**
 * A safe box at (x, y, w, h): its content is laid out at full size, measured, and scaled down to fit (never up). The
 * anchor (ax, ay) is the content point pinned to the same point of the box (0.5, 0.5 = centred).
 */
function Fit({ x, y, w, h, ax = 0.5, ay = 0.5, children }: { x: number; y: number; w: number; h: number; ax?: number; ay?: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [f, setF] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const next = Math.min(1, w / Math.max(1, el.offsetWidth), h / Math.max(1, el.offsetHeight));
    if (Math.abs(next - f) > 0.002) setF(next);
  });
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
      <div ref={ref} style={{ position: "absolute", left: ax * w, top: ay * h, width: "max-content", transform: `translate(${-ax * 100}%, ${-ay * 100}%) scale(${f})`, transformOrigin: `${ax * 100}% ${ay * 100}%` }}>
        {children}
      </div>
    </div>
  );
}

/** Holds the frame until the skin's two font families are in document.fonts (src/kit/fonts adds each face once loaded). */
function useFontsReady(families: string[]) {
  const [ready, setReady] = useState(typeof document === "undefined");
  const [handle] = useState(() => delayRender("cover fonts"));
  useLayoutEffect(() => {
    let stop = false;
    const t0 = Date.now();
    const has = (fam: string) => [...document.fonts].some((f) => f.family.replace(/["']/g, "") === fam && f.status === "loaded");
    const poll = () => {
      if (stop) return;
      if (families.every(has) || Date.now() - t0 > 8000) setReady(true);
      else setTimeout(poll, 30);
    };
    poll();
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    // two frames after the text mounts, so every Fit has measured and re-rendered
    if (ready) requestAnimationFrame(() => requestAnimationFrame(() => continueRender(handle)));
  }, [ready, handle]);
  return ready;
}

// ---------------------------------------------------------------- body
function CoverBody(p: CoverProps) {
  const sk = useSkin();
  const { width: W, height: H } = useVideoConfig();
  const aspect: CoverAspect = p.aspect ?? (H > W * 1.2 ? "9:16" : W > H * 1.2 ? "16:9" : "1:1");
  const ready = useFontsReady([sk.font.label, sk.font.cap]);
  const pal = palette(sk);
  const S = Math.min(W, H);
  const wide = aspect === "16:9";
  const art = wide && p.artWide ? p.artWide : p.art;
  const g: Geo = { W, H, S, aspect, sk, pal };
  return (
    <AbsoluteFill style={{ background: pal.dark, overflow: "hidden" }}>
      <Img src={staticFile(art)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 46%" }} />
      {ready && p.template === "band" && <Band g={g} p={p} />}
      {ready && p.template === "stack" && <Stack g={g} p={p} />}
      {ready && p.template === "badge" && <Medallion g={g} p={p} />}
    </AbsoluteFill>
  );
}
type Geo = { W: number; H: number; S: number; aspect: CoverAspect; sk: SkinApi; pal: Pal };

/** Tiny source line (data + date), always on a soft dark pill so it reads on any art. */
function Source({ g, text, x, y, align = "left" }: { g: Geo; text?: string; x: number; y: number; align?: "left" | "right" | "center" }) {
  if (!text) return null;
  const fs = Math.max(13, g.S * 0.02);
  const tx = align === "left" ? "0" : align === "right" ? "-100%" : "-50%";
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${tx}, -50%)`, maxWidth: g.W * 0.86, fontFamily: g.sk.fc, fontWeight: 400, fontSize: fs, lineHeight: 1.25, color: "rgba(255,255,255,0.9)", background: alpha(g.pal.dark, 0.55), borderRadius: fs, padding: `${fs * 0.15}px ${fs * 0.6}px ${fs * 0.25}px`, whiteSpace: "normal" }}>
      {text}
    </div>
  );
}

// ---------------------------------------------------------------- band
function Band({ g, p }: { g: Geo; p: CoverProps }) {
  const { W, H, S, sk, pal, aspect } = g;
  const bandH = H * (aspect === "16:9" ? 0.36 : 0.3);
  const pillH = S * (aspect === "16:9" ? 0.17 : 0.15);
  const hl = lines(p.headline, 2);
  const fs = S * (aspect === "16:9" ? 0.12 : 0.115);
  const n = splitNumber(p.number);
  const edge = Math.max(4, S * 0.009);
  const rib = S * (aspect === "16:9" ? 0.34 : 0.3); // leg of the corner triangle the ribbon cuts
  const ribH = S * 0.078;
  return (
    <>
      {/* band + a soft shadow under its edge so it lifts off any art */}
      <div style={{ position: "absolute", left: 0, top: bandH, width: W, height: S * 0.14, background: `linear-gradient(${alpha(pal.dark, 0.38)}, transparent)` }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: bandH, background: pal.band, borderBottom: `${edge}px solid ${pal.accent}` }} />
      <Fit x={W * 0.06} y={H * 0.035} w={W * 0.88} h={bandH - H * 0.035 - pillH * 0.62}>
        <div style={{ textAlign: "center", fontFamily: sk.fc, fontWeight: 900, fontSize: fs, lineHeight: 1.22, color: pal.bandText }}>
          {hl.map((l, i) => (
            <div key={i} style={{ whiteSpace: "nowrap" }}>
              <Rich s={l} mark={pal.accent} />
            </div>
          ))}
        </div>
      </Fit>
      {/* the number pill straddles the band edge */}
      <Fit x={W * 0.08} y={bandH + edge / 2 - pillH / 2 - S * 0.02} w={W * 0.84} h={pillH + S * 0.04}>
        <div style={{ display: "flex", alignItems: "baseline", gap: pillH * 0.16, height: pillH, padding: `0 ${pillH * 0.48}px`, boxSizing: "border-box", alignContent: "center", background: pal.accent, color: pal.accentText, borderRadius: pillH, border: `${Math.max(4, S * 0.008) * sk.sticker.width}px solid ${pal.rim}`, boxShadow: `0 ${S * 0.012}px ${S * 0.03}px rgba(0,0,0,0.38)`, fontFamily: sk.fl, fontWeight: 900, lineHeight: `${pillH * 0.92}px` }}>
          {n.pre && <span style={{ fontSize: pillH * 0.34 }}>{n.pre}</span>}
          <span style={{ fontSize: pillH * 0.66, fontVariantNumeric: "tabular-nums" }}>{n.value}</span>
          {n.post && <span style={{ fontSize: pillH * 0.34 }}>{n.post}</span>}
        </div>
      </Fit>
      {/* series tag: a ribbon across the bottom-right corner */}
      <div style={{ position: "absolute", left: W - rib / 2, top: H - rib / 2, width: rib * 2.2, height: ribH, transform: "translate(-50%, -50%) rotate(-45deg)", background: pal.dark, borderTop: `${Math.max(2, S * 0.004)}px solid ${pal.accent}`, borderBottom: `${Math.max(2, S * 0.004)}px solid ${pal.accent}`, boxShadow: "0 6px 18px rgba(0,0,0,0.4)" }} />
      <div style={{ position: "absolute", left: W - rib / 2, top: H - rib / 2, transform: "translate(-50%, -50%) rotate(-45deg)" }}>
        <Fit x={-rib * 0.62} y={-ribH / 2} w={rib * 1.24} h={ribH * 0.8}>
          <div style={{ fontFamily: sk.fl, fontWeight: 700, fontSize: ribH * 0.56, lineHeight: 1.2, color: pal.glow, whiteSpace: "nowrap", letterSpacing: ribH * 0.02 }}>{p.tag}</div>
        </Fit>
      </div>
      <Source g={g} text={p.source} x={W * 0.035} y={H - S * 0.04} />
    </>
  );
}

// ---------------------------------------------------------------- stack
function Stack({ g, p }: { g: Geo; p: CoverProps }) {
  const { W, H, S, sk, pal, aspect } = g;
  const wide = aspect === "16:9";
  const hl = lines(p.headline, wide ? 2 : 3);
  const fs = S * (wide ? 0.15 : 0.13);
  const box = wide ? { x: W * 0.05, y: H * 0.47, w: W * 0.6, h: H * 0.38 } : aspect === "1:1" ? { x: W * 0.06, y: H * 0.6, w: W * 0.6, h: H * 0.28 } : { x: W * 0.06, y: H * 0.655, w: W * 0.88, h: H * 0.235 };
  const bs = S * (wide ? 0.4 : aspect === "1:1" ? 0.3 : 0.3);
  const bc = wide ? { x: W * 0.83, y: H * 0.62 } : aspect === "1:1" ? { x: W * 0.8, y: H * 0.72 } : { x: W * 0.76, y: H * 0.56 };
  const n = splitNumber(p.number);
  const ring = textRing(alpha(pal.dark, 0.9), Math.max(2, fs * 0.035));
  const capH = S * 0.066;
  return (
    <>
      {/* dark-to-clear scrim from the bottom, plus a light one top-right behind the capsule */}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to top, ${alpha(pal.dark, 0.96)} 0%, ${alpha(pal.dark, 0.86)} ${wide ? 30 : 24}%, ${alpha(pal.dark, 0)} ${wide ? 72 : 56}%)` }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: W * 0.6, height: S * 0.3, background: `radial-gradient(ellipse at 100% 0%, ${alpha(pal.dark, 0.35)}, transparent 70%)` }} />
      <div style={{ position: "absolute", left: box.x, top: box.y - S * 0.035, width: S * 0.13, height: Math.max(5, S * 0.012), background: pal.accent, borderRadius: S }} />
      <Fit x={box.x} y={box.y} w={box.w} h={box.h} ax={0} ay={0.5}>
        <div style={{ fontFamily: sk.fc, fontWeight: 900, fontSize: fs, lineHeight: 1.16, color: "#FFFFFF", textShadow: `${ring}, 0 ${S * 0.01}px ${S * 0.03}px rgba(0,0,0,0.5)` }}>
          {hl.map((l, i) => (
            <div key={i} style={{ whiteSpace: "nowrap" }}>
              <Rich s={l} mark={pal.accent} />
            </div>
          ))}
        </div>
      </Fit>
      {/* the number on the skin's badge shape, tilted a little */}
      <div style={{ position: "absolute", left: bc.x - bs / 2, top: bc.y - bs / 2, width: bs, height: bs, transform: "rotate(-6deg)", filter: `drop-shadow(0 ${S * 0.012}px ${S * 0.025}px rgba(0,0,0,0.45))` }}>
        <svg width={bs} height={bs} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <path d={badgePath(sk.badge, bs)} fill={pal.accent} stroke={pal.rim} strokeWidth={Math.max(4, bs * 0.035)} strokeLinejoin="round" />
        </svg>
        <Fit x={bs * 0.14} y={bs * 0.2} w={bs * 0.72} h={bs * 0.6}>
          <div style={{ textAlign: "center", fontFamily: sk.fl, fontWeight: 900, color: pal.accentText, lineHeight: 1 }}>
            {n.pre && <div style={{ fontSize: bs * 0.13, marginBottom: bs * 0.02 }}>{n.pre}</div>}
            <div style={{ fontSize: bs * 0.34, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{n.value}</div>
            {n.post && <div style={{ fontSize: bs * 0.14, marginTop: bs * 0.03, whiteSpace: "nowrap" }}>{n.post}</div>}
          </div>
        </Fit>
      </div>
      {/* series tag capsule, top-right */}
      <Fit x={W * 0.3} y={S * 0.035} w={W * 0.66} h={capH} ax={1} ay={0}>
        <div style={{ display: "flex", alignItems: "center", gap: capH * 0.25, height: capH, padding: `0 ${capH * 0.42}px 0 ${capH * 0.3}px`, background: alpha(pal.dark, 0.82), border: `${Math.max(2, S * 0.003)}px solid ${alpha(pal.accent, 0.9)}`, borderRadius: capH }}>
          <div style={{ width: capH * 0.32, height: capH * 0.32, borderRadius: "50%", background: pal.accent }} />
          <div style={{ fontFamily: sk.fl, fontWeight: 700, fontSize: capH * 0.5, lineHeight: 1.1, color: "#FFFFFF", whiteSpace: "nowrap" }}>{p.tag}</div>
        </div>
      </Fit>
      <Source g={g} text={p.source} x={box.x} y={H - S * 0.035} />
    </>
  );
}

// ---------------------------------------------------------------- badge (medallion)
function Medallion({ g, p }: { g: Geo; p: CoverProps }) {
  const { W, H, S, sk, pal, aspect } = g;
  const wide = aspect === "16:9";
  const [a, ...rest] = lines(p.headline, 2);
  const b = rest.join(" ");
  const ms = S * (wide ? 0.46 : aspect === "1:1" ? 0.32 : 0.36);
  const mc = wide ? { x: W / 2, y: H * 0.6 } : aspect === "1:1" ? { x: W / 2, y: H * 0.6 } : { x: W / 2, y: H * 0.665 };
  const stripH = S * (wide ? 0.085 : 0.066);
  const fs = S * (wide ? 0.12 : 0.11);
  const ring = textRing(alpha(pal.dark, 0.92), Math.max(2, fs * 0.04));
  const text = (s: string, align: "left" | "right" | "center") => (
    <div style={{ textAlign: align, fontFamily: sk.fc, fontWeight: 900, fontSize: fs, lineHeight: 1.18, color: "#FFFFFF", whiteSpace: "nowrap", textShadow: `${ring}, 0 ${S * 0.01}px ${S * 0.03}px rgba(0,0,0,0.5)` }}>
      <Rich s={s} mark={pal.accent} />
    </div>
  );
  const n = splitNumber(p.number);
  const gap = S * 0.03;
  // headline halves: above / below the medallion (tall and square), left / right of it (wide)
  const boxA = wide ? { x: W * 0.03, y: mc.y - ms * 0.42, w: mc.x - ms / 2 - gap - W * 0.03, h: ms * 0.84, ax: 1 } : { x: W * 0.06, y: H * 0.045, w: W * 0.88, h: H * (aspect === "1:1" ? 0.2 : 0.17), ax: 0.5 };
  const boxB = wide ? { x: mc.x + ms / 2 + gap, y: mc.y - ms * 0.42, w: W * 0.97 - (mc.x + ms / 2 + gap), h: ms * 0.84, ax: 0 } : { x: W * 0.06, y: mc.y + ms / 2 + S * 0.025, w: W * 0.88, h: H - stripH - (mc.y + ms / 2 + S * 0.025) - S * 0.07, ax: 0.5 };
  return (
    <>
      {/* scrims: top for the first half (tall/square), a low band behind medallion + halves, the bottom strip */}
      {!wide && <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H * 0.34, background: `linear-gradient(${alpha(pal.dark, 0.88)} 0%, ${alpha(pal.dark, 0.6)} 45%, transparent)` }} />}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to top, ${alpha(pal.dark, 0.95)} 0%, ${alpha(pal.dark, 0.7)} ${wide ? 40 : 22}%, transparent ${wide ? 70 : 44}%)` }} />
      <Fit x={boxA.x} y={boxA.y} w={boxA.w} h={boxA.h} ax={boxA.ax}>
        {text(a, wide ? "right" : "center")}
      </Fit>
      {b && (
        <Fit x={boxB.x} y={boxB.y} w={boxB.w} h={boxB.h} ax={boxB.ax}>
          {text(b, wide ? "left" : "center")}
        </Fit>
      )}
      {/* the medallion: rim, accent disc, dashed inner ring, the number */}
      <div style={{ position: "absolute", left: mc.x - ms / 2, top: mc.y - ms / 2, width: ms, height: ms, filter: `drop-shadow(0 ${S * 0.014}px ${S * 0.03}px rgba(0,0,0,0.5))` }}>
        <svg width={ms} height={ms} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <circle cx={ms / 2} cy={ms / 2} r={ms / 2} fill={pal.rim} />
          <circle cx={ms / 2} cy={ms / 2} r={ms * 0.46} fill={pal.accent} />
          <circle cx={ms / 2} cy={ms / 2} r={ms * 0.405} fill="none" stroke={alpha(pal.accentText, 0.55)} strokeWidth={Math.max(2, ms * 0.012)} strokeDasharray={`${ms * 0.03} ${ms * 0.025}`} />
        </svg>
        <Fit x={ms * 0.17} y={ms * 0.2} w={ms * 0.66} h={ms * 0.6}>
          <div style={{ textAlign: "center", fontFamily: sk.fl, fontWeight: 900, color: pal.accentText, lineHeight: 1 }}>
            {n.pre && <div style={{ fontSize: ms * 0.12, marginBottom: ms * 0.02 }}>{n.pre}</div>}
            <div style={{ fontSize: ms * 0.3, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{n.value}</div>
            {n.post && <div style={{ fontSize: ms * 0.13, marginTop: ms * 0.03, whiteSpace: "nowrap" }}>{n.post}</div>}
          </div>
        </Fit>
      </div>
      {/* series tag along the bottom edge */}
      <div style={{ position: "absolute", left: 0, top: H - stripH, width: W, height: stripH, background: pal.dark, borderTop: `${Math.max(3, S * 0.005)}px solid ${pal.accent}` }} />
      <Fit x={W * 0.1} y={H - stripH} w={W * 0.8} h={stripH * 0.86}>
        <div style={{ display: "flex", alignItems: "center", gap: stripH * 0.35, fontFamily: sk.fl, fontWeight: 700, fontSize: stripH * 0.5, lineHeight: 1.2, color: pal.glow, whiteSpace: "nowrap", letterSpacing: stripH * 0.03 }}>
          <span style={{ width: stripH * 0.9, height: Math.max(2, stripH * 0.06), background: pal.accent }} />
          {p.tag}
          <span style={{ width: stripH * 0.9, height: Math.max(2, stripH * 0.06), background: pal.accent }} />
        </div>
      </Fit>
      <Source g={g} text={p.source} x={W / 2} y={H - stripH - S * 0.03} align="center" />
    </>
  );
}

// ---------------------------------------------------------------- compositions
/** The example cover (covers/m33) as the default props, so the comps open in the studio. */
const DEF: CoverProps = {
  art: "covers/example.png",
  headline: "Rank 2 is not Chiang Mai | So**which province?**",
  number: "2.6M people",
  tag: "1-min map",
  template: "band",
  skin: "fact",
  source: "Population registry 31 Dec 2025 · Dept. of Provincial Administration",
};

export const COVER_SIZES = [
  { id: "cover-9x16", width: 1080, height: 1920, aspect: "9:16" },
  { id: "cover-16x9", width: 1280, height: 720, aspect: "16:9" },
  { id: "cover-1x1", width: 1080, height: 1080, aspect: "1:1" },
] as const;

export const CoverComps = () => (
  <>
    {COVER_SIZES.map((s) => (
      <Composition key={s.id} id={s.id} component={Cover} defaultProps={{ ...DEF, aspect: s.aspect }} width={s.width} height={s.height} fps={30} durationInFrames={1} />
    ))}
  </>
);
