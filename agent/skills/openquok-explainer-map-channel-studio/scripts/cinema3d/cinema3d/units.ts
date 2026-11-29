// Units, fx and trees for one storyboard:  bun cinema3d/units.ts <storyboard.json>   (after bake.ts)
// Places every unit group of the storyboard on the baked terrain of the local km frame:
//   at          one unit (count 1), or a block of `count` units in `ranks` rows centred on `at`
//   line        `count` units from A to B in `ranks` ranks, fronts facing `heading` (default: to the right of A->B)
//   path        a column of `count` units streaming along the route, heading along it
// Ships (trireme, warship) need open water around them, army blocks and markers need land; a unit that does not fit
// is moved to the nearest free spot within 300 m or dropped (reported). Every position is a model of the sources:
// the storyboard's labels must say Illustration where a position is a reconstruction.
// Writes public/cinema3d/<id>/units.json (models, units, anchors, fx particles), trees.bin (x, y, z, size, shade) and
// out/cinema3d/<id>/qa/units-map.png (top-down: land, units by side colour, anchors).
import { DataUtils } from "three";
import { existsSync } from "node:fs";
import { dataDir, frameOf, validate, when, type LL, type Storyboard, type UnitGroup, type VoTiming, type WarshipSpec } from "./board";
import { CACHE, ROOT, edt, writePng } from "./geo";
import { WARSHIP_PRESETS } from "./scene/units3d";

const file = Bun.argv[2];
if (!file) throw new Error("usage: bun cinema3d/units.ts <storyboard.json>");
const b = validate((await Bun.file(file).json()) as Storyboard);
const F = frameOf(b.origin);
const DATA = `${ROOT}public/${dataDir(b.id)}`;
const meta = await Bun.file(`${DATA}terrain.json`).json();
// fire, burning and sink times may name narration lines ("@b3"): with vo.json (voice.ts) they follow the placed voice,
// so run units.ts again after voice.ts
const vo = existsSync(`${DATA}vo.json`) ? ((await Bun.file(`${DATA}vo.json`).json()) as VoTiming) : null;
const C = meta.close;
const land = new Float32Array(await Bun.file(`${CACHE}${b.id}/close_land.f32`).arrayBuffer());
const hHalf = new Uint16Array(await Bun.file(`${DATA}close_h.bin`).arrayBuffer());
const aux = new Uint8Array(await Bun.file(`${DATA}close_aux.bin`).arrayBuffer());
const dx = (C.x1 - C.x0) / C.nx, dn = (C.n1 - C.n0) / C.ny;
const seaDist = edt((k) => land[k] < 0.5, C.nx, C.ny); // cells from water to the nearest land
const landDist = edt((k) => land[k] >= 0.5, C.nx, C.ny); // cells from land to the nearest water

const cell = (x: number, n: number) => {
  const i = Math.floor((x - C.x0) / dx), j = Math.floor((n - C.n0) / dn);
  return i < 0 || j < 0 || i >= C.nx || j >= C.ny ? -1 : j * C.nx + i;
};
/** metres of open water around a point (0 on land, Infinity outside the close box = open sea assumed). */
const waterRoom = (x: number, n: number) => {
  const k = cell(x, n);
  return k < 0 ? Infinity : land[k] >= 0.5 ? 0 : seaDist[k] * dx * 1000;
};
const landRoom = (x: number, n: number) => {
  const k = cell(x, n);
  return k < 0 || land[k] < 0.5 ? 0 : landDist[k] * dx * 1000;
};
const heightKm = (x: number, n: number) => {
  const k = cell(x, n);
  return k < 0 ? 0 : Math.max(0, DataUtils.fromHalfFloat(hHalf[k])) / 1000;
};

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const bearing = (a: [number, number], c: [number, number]) => (Math.atan2(c[0] - a[0], c[1] - a[1]) * 180) / Math.PI;

// ---------------------------------------------------------------- models
type Model = { kind: UnitGroup["kind"]; spec?: WarshipSpec; key: string };
const models: Model[] = [];
function modelOf(g: UnitGroup): number {
  let spec: WarshipSpec | undefined;
  if (g.kind === "warship") {
    spec = typeof g.warship === "string" ? WARSHIP_PRESETS[g.warship] : g.warship;
    if (!spec) throw new Error(`unknown warship preset "${g.warship}" (presets: ${Object.keys(WARSHIP_PRESETS).join(", ")})`);
  }
  const key = g.kind === "warship" ? `warship:${JSON.stringify(spec)}` : g.kind;
  const i = models.findIndex((m) => m.key === key);
  if (i >= 0) return i;
  models.push({ kind: g.kind, spec, key });
  return models.length - 1;
}
const SPACING: Record<UnitGroup["kind"], number> = { trireme: 30, warship: 260, army: 70, marker: 120 };
const ROOM: Record<UnitGroup["kind"], number> = { trireme: 45, warship: 60, army: 25, marker: 10 };

// ---------------------------------------------------------------- units
type Unit = { x: number; y: number; z: number; hd: number; v: number; side: number; model: number; group: number; ph: number; rate: number; tint: number; sail: number; aim: number; scale: number; sink: number };
const units: Unit[] = [];
const taken: [number, number, number][] = [];
const dropped: string[] = [];
function place(g: UnitGroup, gi: number, x: number, n: number, hd: number) {
  const ship = g.kind === "trireme" || g.kind === "warship";
  const room = ship ? waterRoom : landRoom;
  const need = ROOM[g.kind];
  const minGap = (g.spacing ?? SPACING[g.kind]) * 0.75 / 1000;
  const free = (px: number, pn: number) => room(px, pn) >= need && !taken.some(([tx, tn, r]) => Math.hypot(tx - px, tn - pn) < Math.max(r, minGap));
  let fx = x, fn = n;
  if (!free(fx, fn)) {
    let found = false;
    for (let r = 0.02; r <= 0.3 && !found; r += 0.02)
      for (let a = 0; a < 16 && !found; a++) {
        const px = x + Math.cos((a / 16) * Math.PI * 2) * r, pn = n + Math.sin((a / 16) * Math.PI * 2) * r;
        if (free(px, pn)) (fx = px), (fn = pn), (found = true);
      }
    if (!found) {
      dropped.push(`${g.name ?? g.kind} at ${F.toLL(x, n).map((v) => v.toFixed(4)).join(",")}`);
      return;
    }
  }
  taken.push([fx, fn, minGap]);
  const side = b.sides.findIndex((s) => s.id === g.side);
  units.push({
    x: +fx.toFixed(5),
    y: ship ? 0 : +heightKm(fx, fn).toFixed(5),
    z: +(-fn).toFixed(5),
    hd: +hd.toFixed(2),
    v: g.speed ?? 0,
    side,
    model: modelOf(g),
    group: gi,
    ph: +rnd().toFixed(3),
    rate: g.kind === "trireme" ? (Math.abs(g.speed ?? 0) > 0.1 ? 0.5 + rnd() * 0.1 : 0.2) : 0,
    tint: +rnd().toFixed(3),
    sail: rnd() < (g.sails ?? 0.5) ? 1 : 0,
    aim: g.aim ?? 0,
    scale: g.scale ?? 1,
    sink: g.sink === undefined ? -1 : +when(g.sink, b, vo).toFixed(3),
  });
}
const P = (ll: LL) => F.toXN(ll[0], ll[1]);
b.units.forEach((g, gi) => {
  const J = g.jitter ?? 0.3;
  const sp = (g.spacing ?? SPACING[g.kind]) / 1000;
  const count = g.count ?? 1;
  if (g.path) {
    const path = g.path.map(P);
    const seg = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
    const total = seg.reduce((a, c) => a + c, 0);
    const at = (s: number) => {
      let i = 0;
      while (i < seg.length - 1 && s > seg[i]) (s -= seg[i]), i++;
      const k = Math.min(1, s / seg[i]);
      const a = path[i], c = path[i + 1];
      return { p: [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k] as [number, number], hd: bearing(a, c), tx: (c[0] - a[0]) / seg[i], tn: (c[1] - a[1]) / seg[i] };
    };
    const width = sp * Math.max(1, g.ranks ?? 1);
    for (let k = 0; k < count; k++) {
      const s = count === 1 ? total : ((k + 0.5) / count) * total + (rnd() - 0.5) * sp * J;
      const { p, hd, tx, tn } = at(Math.max(0, Math.min(total, s)));
      const lat = (rnd() - 0.5) * width * (0.4 + J);
      place(g, gi, p[0] - tn * lat, p[1] + tx * lat, (g.heading ?? hd) + (rnd() - 0.5) * 10 * J);
    }
  } else if (g.line) {
    const A = P(g.line[0]), B = P(g.line[1]);
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const ux = (B[0] - A[0]) / len, un = (B[1] - A[1]) / len;
    const face = g.heading ?? bearing(A, B) + 90;
    const back: [number, number] = [-Math.sin((face * Math.PI) / 180), -Math.cos((face * Math.PI) / 180)];
    const ranks = g.ranks ?? 1;
    const per = Math.max(1, Math.round(count / ranks));
    for (let r = 0; r < ranks; r++)
      for (let k = 0; k < per; k++) {
        const s = per === 1 ? len / 2 : (k / (per - 1)) * len + (rnd() - 0.5) * sp * 0.3 * J;
        const off = r * sp * 1.4 + (rnd() - 0.5) * sp * 0.4 * J;
        place(g, gi, A[0] + ux * s + back[0] * off, A[1] + un * s + back[1] * off, face + (rnd() - 0.5) * 12 * J);
      }
  } else if (g.at) {
    const [cx, cn] = P(g.at);
    const hd = g.heading ?? 0;
    const ranks = Math.max(1, g.ranks ?? 1);
    const cols = Math.ceil(count / ranks);
    const th = (hd * Math.PI) / 180;
    const fwd: [number, number] = [Math.sin(th), Math.cos(th)], right: [number, number] = [Math.cos(th), -Math.sin(th)];
    let k = 0;
    for (let r = 0; r < ranks && k < count; r++)
      for (let c = 0; c < cols && k < count; c++, k++) {
        const a = (c - (cols - 1) / 2) * sp + (rnd() - 0.5) * sp * 0.3 * J;
        const f = -(r - (ranks - 1) / 2) * sp * 1.2 + (rnd() - 0.5) * sp * 0.3 * J;
        place(g, gi, cx + right[0] * a + fwd[0] * f, cn + right[1] * a + fwd[1] * f, hd + (rnd() - 0.5) * 8 * J);
      }
  }
});

// ---------------------------------------------------------------- anchors (group centres) for labels
const anchors: Record<string, { x: number; y: number; z: number }> = {};
b.units.forEach((g, gi) => {
  if (!g.name) return;
  const mine = units.filter((u) => u.group === gi);
  if (!mine.length) return;
  const x = mine.reduce((s, u) => s + u.x, 0) / mine.length, z = mine.reduce((s, u) => s + u.z, 0) / mine.length;
  anchors[g.name] = { x: +x.toFixed(5), y: +(Math.max(...mine.map((u) => u.y)) + 0.012).toFixed(5), z: +z.toFixed(5) };
});

// ---------------------------------------------------------------- fx particles (deterministic, world km)
// kind 0 flash (additive, 0.15 s), 1 gun smoke (grey, grows, drifts), 2 splash (white column), 3 dark smoke column
type Particle = [kind: number, x: number, y: number, z: number, t0: number, life: number, size: number, seed: number];
const parts: Particle[] = [];
const wind: [number, number] = [0.0018, -0.0006]; // km/s drift used by the shader as well (east, -north)
b.units.forEach((g, gi) => {
  const mine = units.filter((u) => u.group === gi);
  const len = g.kind === "warship" ? (typeof g.warship === "string" ? WARSHIP_PRESETS[g.warship!]?.length : g.warship?.length) ?? 80 : 30;
  for (const fw of g.fire ?? []) {
    const t = when(fw, b, vo);
    for (const u of mine) {
      const tt = t + rnd() * 0.5;
      const th = (u.hd * Math.PI) / 180, aim = ((u.hd + u.aim) * Math.PI) / 180;
      const vx = (Math.sin(th) * u.v) / 1000, vz = (-Math.cos(th) * u.v) / 1000;
      // muzzle point: a little ahead of the bow third, trained along the aim, about 6 m up
      const off = (len * 0.25) / 1000;
      const mx = u.x + Math.sin(th) * off + Math.sin(aim) * 0.012 + vx * tt, mz = u.z - Math.cos(th) * off - Math.cos(aim) * 0.012 + vz * tt;
      parts.push([0, mx, u.y + 0.007, mz, tt, 0.16, 0.012 + len * 0.00012, rnd()]);
      for (let s = 0; s < 4; s++) parts.push([1, mx + (rnd() - 0.5) * 0.006, u.y + 0.008, mz + (rnd() - 0.5) * 0.006, tt + s * 0.05, 5 + rnd() * 3, 0.012 + rnd() * 0.01, rnd()]);
    }
  }
  if (g.burning !== undefined) {
    const t0 = when(g.burning, b, vo);
    for (const u of mine)
      for (let s = 0; s < 60; s++) parts.push([3, u.x + (rnd() - 0.5) * 0.008, u.y + 0.014, u.z + (rnd() - 0.5) * 0.008, t0 + s * 0.3, 8 + rnd() * 4, 0.016 + rnd() * 0.012, rnd()]);
  }
});
for (const fx of b.fx ?? []) {
  const [cx, cn] = P(fx.at);
  const spread = (fx.spread ?? 150) / 1000;
  const size = (fx.size ?? (fx.kind === "splash" ? 18 : 30)) / 1000;
  for (const tw of fx.times) {
    const t = when(tw, b, vo);
    for (let k = 0; k < (fx.count ?? (fx.kind === "splash" ? 3 : 1)); k++) {
      const x = cx + (rnd() - 0.5) * 2 * spread, n = cn + (rnd() - 0.5) * 2 * spread;
      const kind = fx.kind === "flash" ? 0 : fx.kind === "splash" ? 2 : 1;
      parts.push([kind, x, kind === 2 ? 0 : heightKm(x, n), -n, t + rnd() * 0.6, kind === 2 ? 2.4 : kind === 0 ? 0.2 : 7, size * (0.7 + rnd() * 0.6), rnd()]);
    }
  }
}

// ---------------------------------------------------------------- trees (clumps on vegetated land near the subject)
const trees: number[] = [];
if (b.trees !== false) {
  const within = b.trees?.within ?? b.close.bbox;
  const density = b.trees?.density ?? 1;
  const [xa, na] = F.toXN(within[0], within[1]), [xb, nb] = F.toXN(within[2], within[3]);
  const vnoise = (x: number, n: number) => 0.5 + 0.25 * Math.sin(x * 9.1 + Math.sin(n * 7.3)) + 0.25 * Math.sin(n * 11.7 + Math.sin(x * 5.9));
  const cap = Math.round(220_000 * density);
  for (let k = 0; k < cap * 12 && trees.length < cap * 5; k++) {
    const x = xa + rnd() * (xb - xa), n = na + rnd() * (nb - na);
    const c = cell(x, n);
    if (c < C.nx || c < 0 || c >= C.nx * (C.ny - 1) || land[c] < 0.5) continue;
    if (landDist[c] * dx * 1000 < 25) continue;
    const h = DataUtils.fromHalfFloat(hHalf[c]);
    const veg = aux[c * 4 + 2] / 255;
    const hx = DataUtils.fromHalfFloat(hHalf[c + 1]) - DataUtils.fromHalfFloat(hHalf[c - 1]);
    const hn = DataUtils.fromHalfFloat(hHalf[c + C.nx]) - DataUtils.fromHalfFloat(hHalf[c - C.nx]);
    const slope = Math.hypot(hx, hn) / (2 * dx * 1000);
    const dens = (0.18 + 0.9 * veg) * vnoise(x, n) * (slope > 0.9 ? 0.2 : 1) * (h > 30 ? 1 : 0.45) * (h > 900 ? 0.4 : 1);
    if (rnd() > dens) continue;
    trees.push(x, h / 1000, -n, 0.0018 + rnd() * 0.0028 * (0.6 + 0.6 * veg), rnd());
  }
}

await Bun.write(
  `${DATA}units.json`,
  JSON.stringify({
    models: models.map(({ kind, spec }) => ({ kind, spec })),
    units,
    anchors,
    wind,
    particles: parts.map((p) => p.map((v) => +v.toFixed(5))),
  }),
);
await Bun.write(`${DATA}trees.bin`, new Float32Array(trees));
const bySide = b.sides.map((s, i) => `${s.id} ${units.filter((u) => u.side === i).length}`).join(", ");
console.log(`units: ${units.length} (${bySide}); models ${models.length}; fx particles ${parts.length}; trees ${trees.length / 5}`);
if (dropped.length) console.warn(`dropped (no room on water/land within 300 m): ${dropped.length}\n  ${dropped.slice(0, 12).join("\n  ")}`);

// top-down diagnostic: land, units (side colours), anchors (red), over the units' extent + margin
{
  const xs = units.map((u) => u.x), ns = units.map((u) => -u.z);
  const pad = 2.5;
  const [x0, x1, n0, n1] = units.length ? [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ns) - pad, Math.max(...ns) + pad] : [C.x0, C.x1, C.n0, C.n1];
  const w = 1400, h = Math.max(200, Math.round((w * (n1 - n0)) / (x1 - x0)));
  const img = new Uint8Array(w * h * 3);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = cell(x0 + ((i + 0.5) / w) * (x1 - x0), n0 + ((j + 0.5) / h) * (n1 - n0));
      img.set(k >= 0 && land[k] >= 0.5 ? [200, 185, 150] : [30, 60, 90], (j * w + i) * 3);
    }
  const hex = (s: string) => [1, 3, 5].map((o) => parseInt(s.slice(o, o + 2), 16));
  const dot = (x: number, n: number, col: number[], r: number) => {
    const ci = Math.round(((x - x0) / (x1 - x0)) * w), cj = Math.round(((n - n0) / (n1 - n0)) * h);
    for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (ci + a >= 0 && ci + a < w && cj + c >= 0 && cj + c < h) img.set(col, ((cj + c) * w + ci + a) * 3);
  };
  for (const u of units) dot(u.x, -u.z, hex(b.sides[u.side].color), 2);
  for (const a of Object.values(anchors)) dot(a.x, -a.z, [255, 40, 40], 4);
  await writePng(`${ROOT}out/cinema3d/${b.id}/qa/units-map.png`, w, h, (i, j) => [img[(j * w + i) * 3], img[(j * w + i) * 3 + 1], img[(j * w + i) * 3 + 2]]);
  console.log(`${ROOT}out/cinema3d/${b.id}/qa/units-map.png`);
}
