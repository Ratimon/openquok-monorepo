// m04 border timelapse (EmperorTigerstar-like): flat country colours, thin dark borders, year counter and
// timeline bar. Story: Europe 1914 to 1923, four empires break into new states.
import { geoAzimuthalEqualArea, geoPath } from "d3-geo";
import type React from "react";
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m04.json";
import { backOut, camAt, ease, lerp, lin, planeTransform, toScreen, useT, win, type CamKey, type LL, type P2 } from "../kit/core";
import { F } from "../kit/fonts";
import { Credits } from "../kit/slice-a";
import { CREDIT } from "../kit/ui";
import type { StyleMeta } from "./types";

export const meta: StyleMeta = {
  id: "m04",
  nameEn: "Border Timelapse",
  desc: "Flat country colours with crisp borders, a running year counter, and borders that change over time. Good for packing many historical events into one clip.",
  niches: ["World history", "Past wars and world politics", "Geopolitics", "Education"],
  palette: ["#A9C7D9", "#6E7F8D", "#E8C547", "#5FA55A", "#C97B4A", "#C8453A", "#1F2328"],
  story: "Europe in 1914 had four great empires. After World War I they split into new states. By 1923 all four empires were gone from the map.",
  credits: ["Historical borders: historical-basemaps by A. Ourednik (GPL-3.0)", "Map: Natural Earth (public domain)"],
  poster: 360,
};

const SEA = "#A9C7D9";
const INK = "#1F2328";
const FONT = F("Barlow Condensed");
const proj = geoAzimuthalEqualArea().rotate([-18, -50]).scale(1000).translate([0, 0]).precision(0.2);
const path = geoPath(proj).digits(1);
const P = (ll: LL) => proj(ll) as P2;

const COL: Record<string, string> = {
  GER: "#6E7F8D", AUH: "#E8C547", RUS: "#5FA55A", SOV: "#C8453A", OTT: "#C97B4A", TUR: "#D9925A", GBR: "#E58FAA", IRL: "#3FA36B",
  France: "#3E6FB0", ITA: "#86C9A8", Spain: "#F2B134", Portugal: "#4FA3A5", Switzerland: "#D64550", Belgium: "#F28C55", Netherlands: "#F5A65B",
  Luxembourg: "#B78BD8", Denmark: "#C25B56", Norway: "#9CC8E0", Sweden: "#4D7EC2", Iceland: "#C9C9C9", Serbia: "#9E6BB5", Montenegro: "#D3A6E0",
  Romania: "#F4A261", Bulgaria: "#8AB17D", Greece: "#5DADE2", Albania: "#E76F51", Poland: "#F28482", Czechoslovakia: "#2A9D8F", AUT: "#F6DC7A",
  HUN: "#D9A441", Yugoslavia: "#9E6BB5", Finland: "#BFD7EA", Estonia: "#5C8DD6", Latvia: "#B56576", Lithuania: "#E9C46A", Ukraine: "#FFD166",
  Georgia: "#A3B18A", Armenia: "#CB997E", Azerbaijan: "#90BE6D", Danzig: "#D0D0D0",
};
const OTHER = "#DAD3C3";
const col = (id: string) => COL[id] ?? OTHER;

type Layer = { id: string; d: string }[];
const layer = (l: { id: string; p: unknown }[]): Layer => l.map((e) => ({ id: e.id, d: path({ type: "MultiPolygon", coordinates: e.p as LL[][][] }) ?? "" }));
const L1914 = layer(geo.y1914), L1920 = layer(geo.y1920), L1923 = layer(geo.y1923);

// when each entity of the next snapshot appears (seconds); unlisted entities switch silently at the layer start
const POP1920: Record<string, number> = {
  Finland: 5.5, Estonia: 5.75, Latvia: 5.95, Lithuania: 6.15, Poland: 6.45, Czechoslovakia: 6.8, AUT: 7.1, HUN: 7.3, Yugoslavia: 7.6, Romania: 7.9,
  GER: 8.1, France: 8.15, ITA: 8.25, RUS: 8.4, Ukraine: 8.45, Georgia: 8.5, Armenia: 8.55, Azerbaijan: 8.6, Greece: 8.75, OTT: 8.85, Bulgaria: 8.85,
};
const POP1923: Record<string, number> = { SOV: 10.0, Poland: 10.35, Lithuania: 10.35, Danzig: 10.35, IRL: 10.7, Greece: 11.5, TUR: 11.5 };
const START1920 = 5.4, START1923 = 9.8;

/** Year shown on the counter at time t. */
function yearAt(t: number) {
  if (t < 1.6) return 1914;
  if (t < 5.2) return lerp(1914, 1918, lin(t, 1.6, 5.2));
  if (t < 9.4) return lerp(1918, 1920, lin(t, 5.2, 9.4));
  return lerp(1920, 1923, lin(t, 9.4, 12.2));
}

const EMPIRES: { id: string; label: string; end: number; endYear: number; at: LL }[] = [
  { id: "RUS", label: "Russian Empire", end: 4.3, endYear: 1917, at: [39, 53] },
  { id: "GER", label: "German Empire", end: 5.2, endYear: 1918, at: [10.6, 51.4] },
  { id: "AUH", label: "Austria-Hungary", end: 5.45, endYear: 1918, at: [18.2, 47.6] },
  { id: "OTT", label: "Ottoman Empire", end: 11.3, endYear: 1922, at: [33.5, 39.2] },
];
const NEW: { label: string; sub?: string; at: LL; t: number; out?: number }[] = [
  { label: "Finland", at: [25.5, 61.6], t: 5.5 },
  { label: "Estonia", at: [25.8, 58.75], t: 5.75 },
  { label: "Latvia", at: [25.3, 56.85], t: 5.95 },
  { label: "Lithuania", at: [23.9, 55.35], t: 6.15 },
  { label: "Poland", at: [20.2, 52.3], t: 6.45 },
  { label: "Czechoslovakia", at: [17.3, 49.45], t: 6.8 },
  { label: "Austria", at: [14.2, 47.45], t: 7.1 },
  { label: "Hungary", at: [19.4, 47.05], t: 7.3 },
  { label: "Kingdom of SCS", sub: "Serb-Croat-Slovene", at: [19.2, 44.0], t: 7.6 },
  { label: "Ukraine", at: [32.5, 49.0], t: 8.45, out: 10.0 },
  { label: "USSR", sub: "1922", at: [38, 52.6], t: 10.0 },
  { label: "Irish Free State", sub: "1922", at: [-7.2, 53.3], t: 10.7 },
  { label: "Turkey", sub: "Republic 1923", at: [33.5, 39.2], t: 11.5 },
];

function Layer({ l, t, start, pops, flash }: { l: Layer; t: number; start: number; pops?: Record<string, number>; flash: boolean }) {
  if (t < start) return null;
  return (
    <g>
      {l.map((e) => {
        const a = pops?.[e.id] ?? start;
        const k = ease(t, a, a + 0.25);
        if (k <= 0) return null;
        return <path key={e.id} d={e.d} fill={col(e.id)} opacity={k} />;
      })}
      {flash &&
        l.map((e) => {
          const a = pops?.[e.id];
          if (a === undefined) return null;
          const k = ease(t, a, a + 0.15) * (1 - ease(t, a + 0.25, a + 0.9));
          return k > 0 ? <path key={e.id + "f"} d={e.d} fill="#fff" fillOpacity={0.45 * k} stroke="#fff" strokeWidth={5} strokeOpacity={k} vectorEffect="non-scaling-stroke" /> : null;
        })}
    </g>
  );
}

const borderOf = (l: Layer) => l.map((e) => e.d).join("");
const B1914 = borderOf(L1914), B1920 = borderOf(L1920), B1923 = borderOf(L1923);

export const Scene = () => {
  const { t, W, H, portrait } = useT();
  const KEYS: CamKey[] = portrait
    ? [{ t: 0, at: [17.5, 49], span: 33 }, { t: 0.1, at: [17.5, 48.6], span: 32, d: 14.5 }]
    : [{ t: 0, at: [17.5, 50.2], span: 29 }, { t: 0.1, at: [18.5, 49.6], span: 27.5, d: 14.5 }];
  const cam = camAt(KEYS, t, proj, W, H);
  const S = (ll: LL) => toScreen(cam, P(ll), W, H);
  const year = yearAt(t);
  const yInt = Math.floor(year + 1e-6);
  const done1920 = t > 9.3, done1923 = t > 12.0;
  const borders = t < START1920 ? B1914 : t < START1923 ? (done1920 ? B1920 : B1914 + B1920) : done1923 ? B1923 : B1920 + B1923;
  const alive = EMPIRES.filter((e) => t < e.end).length;
  const labelScale = portrait ? 0.82 : 1;
  // keep labels on screen in the narrow 9:16 frame (half-widths are approximate)
  const clampX = (x: number, half: number) => Math.min(W - half - 24, Math.max(half + 24, x));

  return (
    <AbsoluteFill style={{ background: SEA, overflow: "hidden" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={planeTransform(cam, W, H)}>
          {!done1920 && L1914.map((e) => <path key={e.id} d={e.d} fill={col(e.id)} />)}
          {!done1923 && <Layer l={L1920} t={t} start={START1920} pops={POP1920} flash={false} />}
          <Layer l={L1923} t={t} start={START1923} pops={POP1923} flash={false} />
          <path d={borders} fill="none" stroke={INK} strokeWidth={1} strokeOpacity={0.8} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {!done1923 && <Layer l={L1920} t={t} start={START1920} pops={POP1920} flash />}
          <Layer l={L1923} t={t} start={START1923} pops={POP1923} flash />
          {/* 1914-1918: the empires pulse while the war runs */}
          {t > 1.6 && t < 5.6 &&
            L1914.filter((e) => EMPIRES.some((m) => m.id === e.id)).map((e) => (
              <path key={e.id + "w"} d={e.d} fill="none" stroke="#7A1010" strokeWidth={3} strokeOpacity={(0.35 + 0.35 * Math.sin(t * 6)) * win(t, 1.6, 5.6)} vectorEffect="non-scaling-stroke" />
            ))}
        </g>
      </svg>

      {/* empire labels (1914) */}
      {EMPIRES.map((e) => {
        const op = Math.min(1, 1 - ease(t, e.end - 0.1, e.end + 0.4));
        if (op <= 0) return null;
        const [x0, y] = S(e.at);
        const x = clampX(x0, 190 * labelScale);
        return (
          <div key={e.id} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${labelScale})`, textAlign: "center", opacity: op, whiteSpace: "nowrap" }}>
            <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 36, color: INK, WebkitTextStroke: "6px rgba(255,255,255,0.75)", paintOrder: "stroke fill" }}>{e.label}</div>
          </div>
        );
      })}

      {/* new states pop in */}
      {NEW.map((n) => {
        const k = ease(t, n.t, n.t + 0.45, backOut);
        const op = Math.min(1, k * 2) * (n.out ? 1 - ease(t, n.out - 0.2, n.out + 0.2) : 1);
        if (k <= 0 || op <= 0) return null;
        const [x0, y] = S(n.at);
        const big = n.label.includes("USSR") || n.label.includes("Turkey");
        const x = clampX(x0, (big ? 150 : 110) * labelScale);
        return (
          <div key={n.label} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${k * labelScale})`, textAlign: "center", opacity: op, whiteSpace: "nowrap" }}>
            <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: big ? 34 : 22, color: INK, WebkitTextStroke: "5px rgba(255,255,255,0.8)", paintOrder: "stroke fill", lineHeight: 1.15 }}>{n.label}</div>
            {n.sub && <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: big ? 15 : 12, letterSpacing: 1.5, color: INK, textTransform: "uppercase", WebkitTextStroke: "3px rgba(255,255,255,0.7)", paintOrder: "stroke fill" }}>{n.sub}</div>}
          </div>
        );
      })}

      {/* year counter + timeline */}
      {(() => {
        const w = portrait ? 860 : 520;
        const left = portrait ? (W - w) / 2 : 56;
        const top = portrait ? 120 : 48;
        const p = (year - 1914) / 9;
        return (
          <div style={{ position: "absolute", left, top, width: w, background: "rgba(255,255,255,0.92)", border: `3px solid ${INK}`, padding: "14px 24px 18px", boxShadow: "6px 6px 0 rgba(31,35,40,0.25)" }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
              <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: portrait ? 120 : 104, lineHeight: 1, color: INK, fontVariantNumeric: "tabular-nums" }}>{yInt}</div>
              <div style={{ fontFamily: FONT, fontSize: 22, color: INK, textAlign: "right", lineHeight: 1.3 }}>
                CE<br />
                <span style={{ fontWeight: 600, color: t > 1.6 && t < 5.3 ? "#A4161A" : INK }}>{t > 1.6 && t < 5.3 ? "World War I" : t >= 5.3 ? "After the war" : "Before the war"}</span>
              </div>
            </div>
            <svg width={w - 48} height={34} style={{ display: "block", marginTop: 8 }}>
              <line x1={6} x2={w - 54} y1={12} y2={12} stroke={INK} strokeWidth={3} />
              <rect x={6} y={6} width={(4 / 9) * (w - 60)} height={12} fill="#A4161A" opacity={0.85} />
              {Array.from({ length: 10 }, (_, i) => (
                <g key={i}>
                  <line x1={6 + (i / 9) * (w - 60)} x2={6 + (i / 9) * (w - 60)} y1={4} y2={20} stroke={INK} strokeWidth={2} />
                  {i % 3 === 0 && <text x={6 + (i / 9) * (w - 60)} y={33} fontFamily={FONT} fontSize={13} textAnchor="middle" fill={INK}>{1914 + i}</text>}
                </g>
              ))}
              <circle cx={6 + p * (w - 60)} cy={12} r={9} fill="#fff" stroke={INK} strokeWidth={3} />
            </svg>
          </div>
        );
      })()}

      {/* empire tally */}
      {(() => {
        const w = portrait ? 860 : 410;
        const style: React.CSSProperties = portrait ? { left: (W - w) / 2, top: 1530 } : { right: 56, top: 48 };
        return (
          <div style={{ position: "absolute", ...style, width: w, background: "rgba(255,255,255,0.92)", border: `3px solid ${INK}`, padding: "12px 20px 14px", boxShadow: "6px 6px 0 rgba(31,35,40,0.25)", }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: FONT, fontWeight: 700, fontSize: 22, color: INK }}>
              <span>Empires still standing</span>
              <span style={{ fontFamily: FONT, fontSize: 40, color: alive ? INK : "#A4161A" }}>{alive}</span>
            </div>
            <div style={{ display: portrait ? "grid" : "block", gridTemplateColumns: "1fr 1fr", columnGap: 18 }}>
              {EMPIRES.map((e) => {
                const k = ease(t, e.end, e.end + 0.35);
                return (
                  <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, position: "relative", opacity: 1 - 0.45 * k }}>
                    <div style={{ width: 22, height: 22, background: col(e.id), border: `2px solid ${INK}` }} />
                    <div style={{ fontFamily: FONT, fontSize: 20, color: INK, flex: 1, whiteSpace: "nowrap" }}>{e.label}</div>
                    <div style={{ fontFamily: FONT, fontSize: 18, fontWeight: 700, color: "#A4161A", opacity: k }}>{e.endYear}</div>
                    <div style={{ position: "absolute", left: 30, top: "52%", height: 3, width: `${k * 62}%`, background: "#A4161A" }} />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {(
        [
          [0.0, 3.0, "In 1914 Europe had four great empires"],
          [3.0, 5.6, "Then World War I arrived"],
          [5.6, 9.7, "When it ended the empires split into new states"],
          [9.7, 12.4, "1922: the USSR. 1923: the Republic of Turkey"],
          [12.4, 15.2, "In nine years all four empires vanished from the map"],
        ] as [number, number, string][]
      ).map(([a, b, s]) => {
        const op = win(t, a, b, 0.25);
        if (op <= 0) return null;
        return (
          <div key={a} style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 90 : 70, textAlign: "center", opacity: op }}>
            <span style={{ display: "inline-block", background: INK, color: "#fff", fontFamily: FONT, fontWeight: 600, fontSize: portrait ? 42 : 44, padding: "10px 30px 14px", lineHeight: 1.3, transform: `translateY(${(1 - ease(t, a, a + 0.3)) * 14}px)` }}>{s}</span>
          </div>
        );
      })}
      <Credits credits={meta.credits} portrait={portrait} color="rgba(31,35,40,0.8)" />
    </AbsoluteFill>
  );
};
