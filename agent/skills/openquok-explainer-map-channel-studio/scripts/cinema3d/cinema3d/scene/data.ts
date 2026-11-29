// Browser side of the bake: loads public/cinema3d/<id>/ once per render tab and turns it into three.js textures.
// World frame = board.ts frameOf: kilometres, x east, z = -north, y up; heights in the textures are display metres.
import { staticFile } from "remotion";
import * as THREE from "three";
import { dataDir, type BBox, type UnitKind, type VoTiming, type WarshipSpec } from "../board";

export type FieldMeta = { nx: number; ny: number; x0: number; x1: number; n0: number; n1: number; sdScale: number; box: BBox };
export type Unit = { x: number; y: number; z: number; hd: number; v: number; side: number; model: number; group: number; ph: number; rate: number; tint: number; sail: number; aim: number; scale: number; sink: number };
export type Data = {
  meta: { sun: { az: number; el: number }; close: FieldMeta; wide: FieldMeta; hMax: number };
  close: { h: THREE.DataTexture; aux: THREE.DataTexture; hData: Uint16Array };
  wide: { h: THREE.DataTexture; aux: THREE.DataTexture; col: THREE.DataTexture; hData: Uint16Array };
  models: { kind: UnitKind; spec?: WarshipSpec }[];
  units: Unit[];
  anchors: Record<string, { x: number; y: number; z: number }>;
  /** [kind, x, y, z, t0, life, size, seed]: 0 flash, 1 gun smoke, 2 splash, 3 smoke column */
  particles: number[][];
  wind: [number, number];
  trees: Float32Array; // x, y, z, size, shade per tree
  vo: VoTiming | null;
  credits: { screen: string; description: string[] } | null;
};

const get = async (dir: string, f: string) => {
  const r = await fetch(staticFile(dir + f));
  if (!r.ok) throw new Error(`${dir}${f}: HTTP ${r.status} (run bun cinema3d/bake.ts and units.ts first)`);
  return r;
};
function tex(data: ArrayBufferView, w: number, h: number, half: boolean) {
  const t = half
    ? new THREE.DataTexture(data as Uint16Array, w, h, THREE.RedFormat, THREE.HalfFloatType)
    : new THREE.DataTexture(data as Uint8Array, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

const cache = new Map<string, Promise<Data>>();
export function loadData(id: string): Promise<Data> {
  const hit = cache.get(id);
  if (hit) return hit;
  const dir = dataDir(id);
  const p = (async () => {
    const meta = await (await get(dir, "terrain.json")).json();
    const u = await (await get(dir, "units.json")).json();
    const [ch, ca, wh, wa, wc, tr] = await Promise.all(["close_h.bin", "close_aux.bin", "wide_h.bin", "wide_aux.bin", "wide_col.bin", "trees.bin"].map(async (f) => (await get(dir, f)).arrayBuffer()));
    // optional until voice.ts / bake.ts ran: captions fall back to the storyboard beats
    const vo = await fetch(staticFile(dir + "vo.json")).then((r) => (r.ok ? r.json() : null), () => null);
    const credits = await fetch(staticFile(dir + "credits.json")).then((r) => (r.ok ? r.json() : null), () => null);
    const C = meta.close as FieldMeta, W = meta.wide as FieldMeta;
    const chD = new Uint16Array(ch), whD = new Uint16Array(wh);
    const col = tex(new Uint8Array(wc), W.nx, W.ny, false);
    col.colorSpace = THREE.SRGBColorSpace;
    return {
      meta,
      close: { h: tex(chD, C.nx, C.ny, true), aux: tex(new Uint8Array(ca), C.nx, C.ny, false), hData: chD },
      wide: { h: tex(whD, W.nx, W.ny, true), aux: tex(new Uint8Array(wa), W.nx, W.ny, false), col, hData: whD },
      models: u.models,
      units: u.units,
      anchors: u.anchors,
      particles: u.particles,
      wind: u.wind,
      trees: new Float32Array(tr),
      vo,
      credits,
    } satisfies Data;
  })();
  cache.set(id, p);
  return p;
}

/** Display height (km) at a world point, from the CPU copy of the height textures (labels, camera clearance). */
export function heightAt(d: Data, x: number, z: number): number {
  const n = -z;
  for (const [f, hd] of [[d.meta.close, d.close.hData], [d.meta.wide, d.wide.hData]] as const) {
    const fx = ((x - f.x0) / (f.x1 - f.x0)) * f.nx - 0.5, fy = ((n - f.n0) / (f.n1 - f.n0)) * f.ny - 0.5;
    if (fx < 0 || fy < 0 || fx >= f.nx - 1 || fy >= f.ny - 1) continue;
    const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
    const h = (a: number, b: number) => THREE.DataUtils.fromHalfFloat(hd[(j + b) * f.nx + i + a]);
    return Math.max(0, ((h(0, 0) * (1 - tx) + h(1, 0) * tx) * (1 - ty) + (h(0, 1) * (1 - tx) + h(1, 1) * tx) * ty) / 1000);
  }
  return 0;
}
