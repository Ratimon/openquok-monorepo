// m60 History HUD Map: a long-form history channel look. A NASA satellite globe graded warm and
// aged (umber to parchment, paper grain) carries period-coloured realm washes that spread like ink inside a hand-inked
// border, occupied ground as ink blots that grow and recede with the story, brush-edged army arrows with banner badges,
// map icons as engraved seals (crossed swords, siege lock, camp, fire, banner, win) and place labels; lacquer-and-gold
// HUD panels frame it: a chapter seal with chapter beads (top left), an era counter with dual calendar (top right),
// chapter title cards, a re-hook card, centred word-timed captions, and an inset stage, a framed painting where a small
// set and the m58 chibi cast act the moment, tied to its map pin by a leader line. The look is a theme
// (src/kit/m60-hud.tsx M60_THEMES): "heritage" by default, the first "neon" night-ops look with
// `--props '{"m60Theme":"neon"}'`. Kings are named in the narration
// only; the stage shows soldiers, officers, porters and townspeople.
// One Episode (src/kit/m60-episode.ts) drives everything: the Short is SHORT (this file's comps m60 / m60-v), the
// long cut LONG renders in chunks through src/kit/m60-entry.tsx + tools/m60-long.ts. Story + sources:
// src/kit/m60-script.ts, src/kit/m60-research.md; geometry tools/bake/m60.ts; voice: the skill's voice-over steps (AGENTS.md section 10).
import { geoPath } from "d3-geo";
import { createContext, useContext } from "react";
import { AbsoluteFill } from "remotion";
import geo from "../../public/geo/m60.json";
import { ease, easeOut, useT, type LL, type P2 } from "../kit/core";
import { useClean } from "../kit/clean";
import { captions, timeline, type Episode, type Timeline } from "../kit/m60-episode";
import { ApproxTag, Brackets, Captions, ChapterTab, Credits, EraBoard, Grain, HeadCard, M60_THEMES, M60Theme, NumChip, ReHook, sideOf, SourceCard, span, StageFrame, themeFromProps, TitleCard, useM60 } from "../kit/m60-hud";
import { ArmyArrow, MapDefs, MapIcon, PlaceLabel, Realm, Zones } from "../kit/m60-map";
import { SHORT } from "../kit/m60-script";
import { STAGE_W, StageView } from "../kit/m60-stage";
import { SkinProvider } from "../kit/skin";
import { SKIN } from "../kit/skins";
import { SAT_CREDIT, SatGlobe, satCam, satProj, satXY, type SatKey } from "../kit/satellite";
import { CREDIT } from "../kit/ui";
import type { StyleMeta } from "./types";

/** The episode a composition plays (m60 / m60-v: the Short; the long entry provides LONG). */
export const EpisodeCtx = createContext<Episode>(SHORT);
const TL = new Map<string, Timeline>();
const tlOf = (ep: Episode) => TL.get(ep.id) ?? (TL.set(ep.id, timeline(ep)), TL.get(ep.id)!);
const short = tlOf(SHORT);

export const meta: StyleMeta = {
  id: "m60",
  nameEn: "History HUD Map",
  desc: "Warm aged satellite with lacquer-and-gold HUD: period realm washes, ink-blot occupation, brush army arrows, seal icons, chapter beads, era counter, title cards, and a gold-framed inset stage where chibi cast act the moment. Built for 10–15 minute chaptered long forms.",
  niches: ["Thai history", "Wars and major battles", "10+ minute chaptered long cuts", "World history"],
  palette: (({ c }) => [c.space, c.siam, c.burma, c.accent, c.seal, c.text])(M60_THEMES.heritage),
  story: "The Nine Armies war (BE 2328): Burmese armies advance on several routes; Siam meets them sector by sector, from grass plains to Thalang.",
  credits: [SAT_CREDIT.bmng, "Map: Natural Earth (public domain) · 1783 borders: historical-basemaps by A. Ourednik (GPL-3.0)", "Borders, army routes, and occupied zones approximate · Data: see m60-research.md"],
  poster: Math.round((short.T(SHORT.stages[0].at) + 2.2) * 30),
  seconds: Math.ceil(short.seconds * 10) / 10,
  tag: "New: history map",
};

const mp = (p: unknown) => ({ type: "MultiPolygon" as const, coordinates: p as LL[][][] });
const REALMS = Object.fromEntries(Object.entries(geo.realms).map(([k, v]) => [k, mp(v)]));
const LAND = mp(geo.land);
const RIVERS = { type: "MultiLineString" as const, coordinates: geo.rivers as LL[][] };
/** Realm fill opacity by role and theme: the two sides carry colour; neighbours, vassals and lands not yet taken are a
 *  dashed slate. Heritage washes are denser (flat period colour, no glow to carry them). */
const ROLE_OP = { neon: { siam: 0.14, burma: 0.17, neutral: 0.05 }, heritage: { siam: 0.34, burma: 0.36, neutral: 0.14 } } as const;

export const Scene = () => {
  const th = themeFromProps();
  return (
    <M60Theme.Provider value={th}>
      <Board />
    </M60Theme.Provider>
  );
};

function Board() {
  const th = useM60();
  const { c } = th;
  const ep = useContext(EpisodeCtx);
  const tl = tlOf(ep);
  const { T } = tl;
  const { t, W, H: Hh, portrait } = useT();
  const clean = useClean();
  const u = portrait ? 1 : 0.8;
  // open-ended windows end far past the clip (finite: ease() of Infinity is NaN, which SVG reads as opacity 1)
  const end = (c?: string) => (c ? T(c) : 1e6);

  // ---- camera: focus sits below the stage window (9:16) or left of it (16:9)
  const keys: SatKey[] = ep.cams.map((c, i) => ({ t: T(c.at), at: c.ll, span: portrait ? c.span : c.span * 0.82, d: i ? (c.d ?? 2.2) : 0.01, fly: c.fly, dy: portrait ? 0.09 : 0 }));
  const v = satCam(keys, t, W, Hh);
  if (!portrait) v.cx = W * 0.36;
  const proj = satProj(v);
  const path = geoPath(proj);
  const S = (ll: LL): P2 => satXY(v, ll) ?? [-999, -999];
  const pxKm = v.R / 6371;

  // ---- what is on
  const stage = ep.stages.find((s) => t >= T(s.at) && t < T(s.out));
  const stageK = stage ? span(t, T(stage.at), T(stage.out), 0.45) : 0;
  let ch = -1;
  ep.chapters.forEach((c, i) => t >= T(c.at) - 0.4 && (ch = i));
  const chap = ch >= 0 ? ep.chapters[ch] : null;
  let ei = 0;
  ep.era.forEach((e, i) => t >= T(e.at) && (ei = i));
  const era = ep.era[ei];
  const eraA = T(era.at);
  const caps = captions(tl, portrait ? 26 : 44);

  const realmE = (emph?: string) => (emph ? span(t, T(emph), T(emph) + 2.4, 0.4) : 0);
  const zoneCircles = (side: "siam" | "burma") =>
    ep.zones
      .filter((z) => z.side === side)
      .map((z) => {
        const g = ease(t, T(z.at), T(z.at) + 1.6, easeOut) * (1 - ease(t, end(z.out), end(z.out) + 1.6));
        const [x, y] = S(z.ll);
        return [x, y, z.km * pxKm * g] as [number, number, number];
      });

  // ---- layout
  const stageBox = portrait ? { x: 336, y: 334, w: 700, h: 394 } : { x: 1196, y: 176, w: 664, h: 374 };
  const capY = portrait ? 1430 : 912;
  const hookK = span(t, 0, T(ep.hook.out), 0.4);
  const cardOn = hookK > 0 || ep.chapters.some((c) => t >= T(c.at) && t < T(c.at) + (c.card ?? 3.4));
  const roleStyle = (role: "siam" | "burma" | "neutral") =>
    role === "neutral" ? { fill: c.neutral, edge: c.neutralEdge, op: ROLE_OP[th.id].neutral, dashed: true } : { ...sideOf(th, role), op: ROLE_OP[th.id][role] };
  // each realm's screen centre and reach, so the heritage wash can spread from its middle
  const realmAt = (id: string): [number, number, number] => {
    const [[x0, y0], [x1, y1]] = path.bounds(REALMS[id]);
    const [cx, cy] = path.centroid(REALMS[id]);
    return [cx, cy, Math.hypot(Math.max(cx - x0, x1 - cx), Math.max(cy - y0, y1 - cy))];
  };
  const heads = ep.heads.map((h, i) => ({ ...h, a: T(h.at), b: ep.heads[i + 1] ? T(ep.heads[i + 1].at) + 0.3 : end(undefined) }));

  return (
    <AbsoluteFill style={{ background: c.space, overflow: "hidden" }}>
      <SkinProvider value={{ ...SKIN(th.glow ? "midnight" : "paper"), id: `m60-${th.id}`, ...th.sat }}>
        <SatGlobe W={W} H={Hh} view={v} patches={["m60-mainland", "thailand", "m41-phuket"]} space={c.space} glow={th.sat.rim} />
      </SkinProvider>
      <Grain op={0.55} />
      <svg width={W} height={Hh} style={{ position: "absolute", inset: 0 }}>
        <MapDefs />
        <path d={path(LAND) ?? ""} fill="none" stroke={th.glow ? "#9FC3CF" : c.border} strokeOpacity={th.glow ? 0.22 : 0.5} strokeWidth={th.glow ? 1.2 : 1.4} filter={th.glow ? undefined : "url(#m60-rough)"} />
        <path d={path(RIVERS) ?? ""} fill="none" stroke={th.glow ? "#6FB6D8" : "#3E5A63"} strokeOpacity={th.glow ? 0.45 : 0.6} strokeWidth={1.6} />
        {ep.realms.map((r, i) => {
          const s = roleStyle(r.as ?? (r.id === "siam" || r.id === "burma" ? r.id : "neutral"));
          return <Realm key={i} d={path(REALMS[r.id]) ?? ""} fill={s.fill} edge={s.edge} k={span(t, T(r.at), end(r.out), 0.8)} emph={realmE(r.emph)} op={s.op} dashed={s.dashed} at={realmAt(r.id)} />;
        })}
        <Zones clip={path(REALMS.siam) ?? ""} circles={zoneCircles("burma")} color={c.burma} edge={c.burmaHi} />
        {ep.armies.map((a) => {
          const p = ease(t, T(a.at), T(a.at) + (a.d ?? 2.4), easeOut);
          const back = a.out ? ease(t, T(a.out), T(a.out) + 1.4) : 0;
          const s = sideOf(th, a.side);
          return <ArmyArrow key={a.id} pts={a.route.map(S)} p={p} color={s.fill} edge={s.edge} badge={a.badge} u={u} retreat={back} />;
        })}
        {ep.icons.map((ic, i) => {
          const [x, y] = S(ic.ll);
          return <MapIcon key={i} kind={ic.kind} x={x} y={y} k={span(t, T(ic.at), end(ic.out), 0.3)} t={t} u={u} color={ic.side ? sideOf(th, ic.side).fill : c.hot} />;
        })}
      </svg>
      {ep.labels.map((l, i) => {
        const [x, y] = S(l.ll);
        const color = l.side === "siam" ? c.siamHi : l.side === "burma" ? c.burmaHi : c.text;
        return <PlaceLabel key={i} x={x} y={y} label={l.label} u={u} k={span(t, T(l.at), end(l.out), 0.3)} big={l.big} dot={l.dot ?? !l.big} left={l.left} color={color} />;
      })}
      {ep.chips.map((chip, i) => {
        const [x, y] = chip.ll ? S(chip.ll) : [W / 2, portrait ? Hh * 0.62 : Hh * 0.5];
        return <NumChip key={i} x={x} y={y} u={u} k={span(t, T(chip.at), end(chip.out), 0.3) * Math.min(1, (t - T(chip.at)) / 1.2 + 0.001)} value={chip.value} prefix={chip.prefix} unit={chip.unit} color={chip.side ? sideOf(th, chip.side).fill : c.accent} note={chip.note} />;
      })}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(ellipse 85% 75% at 50% 50%, rgba(0,0,0,0) 55%, ${th.vignette} 100%)` }} />

      {stage && (
        <StageFrame {...stageBox} u={u} k={stageK} label={stage.label} pin={S(stage.pin)} t={t}>
          <div style={{ transform: `scale(${stageBox.w / STAGE_W})`, transformOrigin: "0 0" }}>
            <StageView id={stage.scene} t={t - T(stage.at)} />
          </div>
        </StageFrame>
      )}

      {!clean && (
        <>
          <Brackets W={W} H={Hh} m={portrait ? 28 : 24} len={portrait ? 70 : 56} />
          {chap && <ChapterTab x={portrait ? 44 : 40} y={portrait ? 60 : 40} u={u} n={chap.n} total={ep.chaptersTotal} title={chap.title} k={ease(t, T(chap.at) - 0.4, T(chap.at))} pulse={span(t, T(chap.at), T(chap.at) + 1.6, 0.3)} />}
          <EraBoard x={portrait ? 44 : 40} y={portrait ? 56 : 36} u={u} from={ei ? ep.era[ei - 1].be : era.be} to={era.be} k={ease(t, eraA, eraA + 1.1)} month={era.month} flash={span(t, eraA, eraA + 1.3, 0.3)} />
          {hookK > 0 && <TitleCard x={portrait ? 44 : 40} y={portrait ? 300 : 200} w={portrait ? 990 : 1100} u={u * 1.08} t={t} a={0.05} b={T(ep.hook.out)} kicker={ep.hook.kicker} title={ep.hook.title} era={`BE ${ep.era[0].be}`} />}
          {ep.chapters.map((c) => {
            const a = T(c.at);
            return <TitleCard key={c.n} x={portrait ? 44 : 40} y={portrait ? 300 : 200} w={portrait ? 990 : 1100} u={u} t={t} a={a} b={a + (c.card ?? 3.4)} kicker={c.kicker} title={c.title} era={c.era} n={c.n} />;
          })}
          {!cardOn &&
            heads.map((h, i) => (
              <HeadCard key={i} x={portrait ? 44 : 40} y={portrait ? 176 : 118} w={portrait ? 990 : 1060} u={u} t={t} a={h.a} b={h.b} kicker={h.kicker} title={h.title} color={h.side ? sideOf(th, h.side).fill : c.accent} />
            ))}
          {ep.sources.map((s, i) => (
            <SourceCard key={i} x={portrait ? 44 : 40} y={portrait ? 760 : 586} w={portrait ? 560 : 520} u={u} t={t} a={T(s.at)} b={T(s.out)} title={s.title} src={s.src} />
          ))}
          {ep.rehooks.map((r, i) => (
            <ReHook key={i} cx={portrait ? W / 2 : W * 0.36} y={portrait ? 420 : 300} w={portrait ? 960 : 1100} u={u} t={t} a={T(r.at)} b={T(r.out)} kicker={r.kicker} line={r.line} />
          ))}
          <Captions caps={caps} t={t} cx={W / 2} y={capY} w={portrait ? 980 : 1600} u={u} />
          <ApproxTag x={portrait ? 44 : 40} y={portrait ? Hh - 196 : Hh - 104} u={u} text="Borders and army routes are approximate" k={0.9} />
          <Credits lines={meta.credits} x={portrait ? 44 : 40} y={portrait ? Hh - 150 : Hh - 66} u={portrait ? 1 : 0.85} w={W - 88} />
        </>
      )}
    </AbsoluteFill>
  );
}
