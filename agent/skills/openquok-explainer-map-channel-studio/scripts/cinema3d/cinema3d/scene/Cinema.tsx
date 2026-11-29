// The m49 composition: one continuous flight over real terrain with units, labels and the narration caption, in both
// formats from one storyboard. Register in src/Root.tsx:
//   import kochang from "../storyboards/kochang.json";
//   import { CinemaCompositions } from "../cinema3d/scene/Cinema";
//   <CinemaCompositions boards={[kochang as unknown as Storyboard]} />     -> <id> (1920x1080) and <id>-v (1080x1920)
// Data comes from public/cinema3d/<id>/ (bake.ts, units.ts, voice.ts); render with cinema3d/render.ts.
import { ThreeCanvas } from "@remotion/three";
import { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Composition, cancelRender, continueRender, delayRender } from "remotion";
import * as THREE from "three";
import { frameOf, validate, when, type LL, type Storyboard, type When } from "../board";
import { applyCam, camAt } from "./camera";
import { FPS, useClip } from "./core";
import { heightAt, loadData, type Data } from "./data";
import { Caption, Credits, Pin, PlaceName, ProjectorProvider, RouteArrow, TitleCard, UnitTag, type Projector } from "./overlay";
import { World } from "./world";

function useData(id: string) {
  const [d, setD] = useState<Data | null>(null);
  const [h] = useState(() => delayRender(`cinema3d data ${id}`, { timeoutInMilliseconds: 120_000 }));
  useEffect(() => {
    loadData(id)
      .then((x) => {
        setD(x);
        continueRender(h);
      })
      .catch((e) => cancelRender(e));
  }, [id, h]);
  return d;
}

export const Cinema = ({ board: b }: { board: Storyboard }) => {
  const { t, frame, width, height, aspect, portrait } = useClip();
  const d = useData(b.id);
  const F = useMemo(() => frameOf(b.origin), [b.origin]);
  const cam = camAt(b.camera, F, t, portrait);
  const projector = useMemo<Projector>(() => {
    const c = new THREE.PerspectiveCamera();
    applyCam(c, cam, aspect);
    const v = new THREE.Vector3();
    return {
      width,
      height,
      portrait,
      t,
      k: Math.min(width, height) / 1080,
      project: (p) => {
        (Array.isArray(p) ? v.set(...p) : v.copy(p)).project(c);
        return [((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height, v.z < 1 && v.z > -1];
      },
    };
  }, [cam.pos.x, cam.pos.y, cam.pos.z, cam.target.x, cam.target.y, cam.target.z, cam.fov, width, height, t]);
  if (!d) return <AbsoluteFill style={{ background: "#0d0b09" }} />;
  const at = (ll: LL, lift = 0.002): [number, number, number] => {
    const [x, , z] = F.world(ll[0], ll[1]);
    return [x, heightAt(d, x, z) + lift, z];
  };
  // a tag on a unit group follows the group: mean position of its units at time t
  const groupAt = (name: string): [number, number, number] => {
    const gi = b.units.findIndex((g) => g.name === name);
    const list = d.units.filter((u) => u.group === gi);
    if (!list.length) return d.anchors[name] ? [d.anchors[name].x, d.anchors[name].y, d.anchors[name].z] : [0, 0, 0];
    let x = 0, z = 0, y = 0;
    for (const u of list) {
      const th = (u.hd * Math.PI) / 180;
      x += u.x + (Math.sin(th) * u.v * t) / 1000;
      z += u.z - (Math.cos(th) * u.v * t) / 1000;
      y = Math.max(y, u.y);
    }
    return [x / list.length, y + 0.03, z / list.length]; // 30 m up: the anchor dot sits above the masts, not on the hull
  };
  const T = (w: When) => when(w, b, d.vo);
  const side = (id: string) => b.sides.find((s) => s.id === id)!;
  const lines = b.narration.lines;
  const beats = lines.map((l, i) => {
    const placed = d.vo?.lines.find((p) => p.id === l.id);
    return placed ? { t: placed.start - 0.05, end: placed.end + 0.25, text: l.cap } : { t: l.at, end: lines[i + 1]?.at ?? b.seconds, text: l.cap };
  });
  const credit = [d.credits?.screen, ...(b.credits ?? [])].filter(Boolean).join(" · ");
  return (
    <AbsoluteFill style={{ background: "#0d0b09" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0 }}>
        <World d={d} b={b} cam={cam} t={t} frame={frame} aspect={aspect} />
      </ThreeCanvas>
      <ProjectorProvider value={projector}>
        {b.labels.map((l, i) => {
          if (l.type === "route") return <RouteArrow key={i} path={l.path.map((p) => at(p, 0.004))} color={side(l.side).color} t0={T(l.t0)} t1={T(l.t1)} draw={l.draw} />;
          if (l.type === "place") return <PlaceName key={i} at={at(l.at, l.lift ?? 0.06)} text={l.text} t0={T(l.t0)} t1={T(l.t1)} size={portrait ? l.sizeP ?? 44 : l.size ?? 50} />;
          if (l.type === "pin") return <Pin key={i} at={at(l.at)} text={l.text} t0={T(l.t0)} t1={T(l.t1)} side={l.side} stem={portrait ? l.stemP ?? l.stem : l.stem} />;
          return <UnitTag key={i} at={l.unit ? groupAt(l.unit) : at(l.at!, 0.004)} text={l.text} sub={l.sub} color={side(l.side).color} t0={T(l.t0)} t1={T(l.t1)} d={l.d} dP={l.dP} />;
        })}
        <TitleCard title={b.title} era={b.era} chip={b.chip} t1={T(b.narration.lines[1]?.id ? `@${b.narration.lines[1].id}` : 4) + 0.6} />
        {credit ? <Credits t0={T(b.creditsAt ?? b.seconds - 3.2)} text={credit} /> : null}
        <Caption beats={beats} size={portrait ? 46 : 42} />
      </ProjectorProvider>
    </AbsoluteFill>
  );
};

/** Both formats of every storyboard: <id> 1920x1080 and <id>-v 1080x1920. */
export function CinemaCompositions({ boards }: { boards: Storyboard[] }) {
  return (
    <>
      {boards.map(validate).flatMap((b) => [
        <Composition key={b.id} id={b.id} component={Cinema} width={1920} height={1080} fps={FPS} durationInFrames={Math.round(b.seconds * FPS)} defaultProps={{ board: b }} />,
        <Composition key={`${b.id}-v`} id={`${b.id}-v`} component={Cinema} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(b.seconds * FPS)} defaultProps={{ board: b }} />,
      ])}
    </>
  );
}
