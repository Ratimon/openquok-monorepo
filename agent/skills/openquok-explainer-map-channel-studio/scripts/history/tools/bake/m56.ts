// m56 Strategy-board epic (Three Kingdoms war board): the middle Yangtze in the winter of 208 (Battle of Red Cliffs) on a
// board-game map. Layers:
// - Natural Earth 10m land, rivers and lakes (public domain), clipped to the board box.
// - Board "province tiles": Voronoi cells around the seats of Later-Han commanderies (modern-city coordinates from
//   Wikipedia; list in src/kit/m56-research.md), clipped to land in the scene. Cells are a game abstraction, not
//   historical boundaries: the scene labels them "board zones are approximate". Edges are wobbled by a smooth position
//   field so neighbouring cells still share every vertex. Each edge records the two cells it separates, so the scene
//   can draw faction borders (owners differ) thicker than inner borders.
// - Campaign routes; the river legs follow the Natural Earth Yangtze line, the Red Cliffs (Chibi City candidate site)
//   and Wulin points are snapped to it (south and north bank).
// - public/geo/m56-relief.jpg: hypsometric tint x hillshade from Terrain Tiles (SRTM / GMTED2010 / ETOPO1, AWS Open
//   Data), on the scene's eqc(111.5, 30.5) lattice so it lines up with the vector layers.
import { blur, demGrid, hillshade, lines, ne, polys, ramp, round, writeJson, writePng, type BBox, type Pt } from "../lib";

const BB: BBox = [99, 19.5, 124, 41.5];
const LAT0 = 30.5;
const C = Math.cos((LAT0 * Math.PI) / 180);

// ---------------------------------------------------------------- base layers
const land = polys((await ne("ne_10m_land")).features.map((f) => f.geometry), BB, 0.015, 0.02);
const RIVERS: Record<string, number> = { "Chang Jiang": 1, Yangtze: 1, Jinsha: 1, Huang: 1, Han: 2, Huai: 2, Xiang: 2, Gan: 2, Yuan: 3, Min: 3, Jialing: 3, Wei: 3, Xi: 2, Hong: 3, Fen: 3, Wu: 3 };
const rv = (await ne("ne_10m_rivers_lake_centerlines")).features.filter((f) => String(f.properties.name) in RIVERS);
const rivers = rv
  .map((f) => ({ n: String(f.properties.name), w: RIVERS[String(f.properties.name)], l: lines([f.geometry], BB, 0.01, 0.15) }))
  .filter((r) => r.l.length);
const LAKES = ["Dongting Hu", "Poyang Hu", "Tai Hu", "Chao Hu", "Hongze Hu"];
const lakes = polys((await ne("ne_10m_lakes")).features.filter((f) => LAKES.includes(String(f.properties.name))).map((f) => f.geometry), BB, 0.01);

// ---------------------------------------------------------------- board tiles
// id, board label ("" = unlabelled), seat lon/lat. Grouping by initial owner lives in the scene.
const SEEDS: [id: string, label: string, ll: Pt][] = [
  // north (Cao Cao in 208)
  ["xu", "Xuchang", [113.82, 34.03]], ["ye", "", [114.32, 36.32]], ["luo", "Luoyang", [112.45, 34.62]], ["chg", "Chang'an", [108.94, 34.34]],
  ["tai", "", [112.55, 37.87]], ["ji", "", [116.4, 39.9]], ["zs", "", [115.0, 38.5]], ["py", "", [116.4, 37.2]], ["lz", "", [118.3, 36.8]],
  ["xp", "", [117.95, 34.3]], ["sc", "", [116.78, 32.57]], ["rn", "", [114.4, 33.0]], ["wan", "", [112.53, 33.0]], ["cl", "", [114.6, 34.7]],
  ["sd", "", [113.1, 36.2]], ["hd", "", [111.0, 35.1]], ["gl", "", [119.4, 32.6]], ["xh", "", [111.2, 38.9]], ["ly", "", [118.4, 35.1]],
  ["hf", "", [117.27, 31.86]], ["bh", "", [116.9, 38.3]], ["lj", "", [116.57, 30.63]], ["yy", "", [114.07, 32.13]],
  // Jing (Liu Biao's heir Liu Cong until he surrendered in 208)
  ["xy", "Xiangyang", [112.14, 32.04]], ["jl", "Jiangling", [112.19, 30.35]], ["wl", "", [111.7, 29.0]], ["cs", "Changsha", [113.0, 28.2]],
  ["ll", "", [111.6, 26.4]], ["gy", "", [113.0, 25.8]],
  // Jiangxia (Liu Qi + Liu Bei)
  ["xk", "Xiakou", [114.27, 30.57]],
  // Sun Quan
  ["wu", "", [120.6, 31.3]], ["kj", "", [120.58, 30.0]], ["dy", "", [118.75, 31.1]], ["yz", "", [115.86, 28.68]], ["cha", "", [116.0, 29.7]],
  ["ja", "", [118.3, 27.0]], ["lh", "", [121.0, 28.8]], ["lul", "", [114.99, 27.1]],
  // other warlords: Yi (Liu Zhang), Hanzhong (Zhang Lu), Liang, Jiao (Shi Xie), Liaodong (Gongsun)
  ["cd", "Sichuan", [104.07, 30.67]], ["ba", "", [106.55, 29.56]], ["nz", "", [103.8, 25.5]], ["yx", "", [102.27, 27.9]], ["bd", "", [109.5, 31.0]],
  ["zk", "", [107.2, 26.6]], ["hz", "Hanzhong", [107.03, 33.07]], ["ts", "", [105.7, 34.6]], ["jc", "", [103.8, 36.06]], ["ad", "", [106.3, 36.0]],
  ["ww", "", [101.8, 38.3]], ["pyu", "", [113.26, 23.13]], ["cw", "", [111.3, 23.48]], ["jz", "", [105.85, 21.03]], ["yl", "", [109.6, 23.4]],
  ["hp", "", [109.2, 21.7]], ["ld", "", [122.6, 40.4]],
  // beyond the Han world (no faction): Qiang plateau, south-west hills, the steppe
  ["q1", "", [99.6, 34.5]], ["q2", "", [100.2, 30.5]], ["q3", "", [100.3, 23.4]], ["n1", "", [109.0, 40.9]], ["n2", "", [118.3, 41.2]],
  ["q4", "", [101.3, 40.6]], ["tw", "", [121.0, 23.7]],
];

// plane coords (x = lon cos(lat0), y = lat) so cells are isotropic on the projected board
type V = [number, number];
const toP = ([lon, lat]: Pt): V => [lon * C, lat];
const toLL = ([x, y]: V): Pt => [x / C, y];
const sp = SEEDS.map((s) => toP(s[2]));
const [bx0, by0] = toP([BB[0], BB[1]]), [bx1, by1] = toP([BB[2], BB[3]]);

// Sutherland-Hodgman against half-planes, tracking which neighbour made each edge (edge i runs poly[i] -> poly[i+1])
type Cell = { p: V[]; n: number[] };
function clip(c: Cell, a: V, b: V, j: number): Cell {
  // keep points closer to a than to b
  const m: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: V = [b[0] - a[0], b[1] - a[1]];
  const f = (p: V) => (p[0] - m[0]) * d[0] + (p[1] - m[1]) * d[1];
  const out: V[] = [], nb: number[] = [];
  const N = c.p.length;
  for (let i = 0; i < N; i++) {
    const P = c.p[i], Q = c.p[(i + 1) % N], fp = f(P), fq = f(Q);
    if (fp <= 0) {
      out.push(P);
      if (fq > 0) {
        const k = fp / (fp - fq);
        nb.push(c.n[i]);
        out.push([P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k]);
        nb.push(j);
      } else nb.push(c.n[i]);
    } else if (fq <= 0) {
      const k = fp / (fp - fq);
      out.push([P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k]);
      nb.push(c.n[i]);
    }
  }
  return { p: out, n: nb };
}
const cells: Cell[] = sp.map((a, i) => {
  let c: Cell = { p: [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]], n: [-1, -1, -1, -1] };
  sp.forEach((b, j) => {
    if (j !== i) c = clip(c, a, b, j);
  });
  return c;
});

// smooth wobble field (plane units = degrees of latitude); depends on position only, so shared edges stay shared
const field = ([x, y]: V): V => [
  0.16 * Math.sin(y * 1.9 + 0.7) + 0.09 * Math.sin(x * 3.1 + y * 1.3) + 0.05 * Math.sin(x * 7.3 - y * 5.1),
  0.16 * Math.sin(x * 1.7 + 2.1) + 0.09 * Math.sin(y * 2.9 - x * 1.1) + 0.05 * Math.sin(y * 6.7 + x * 4.9),
];
const onFrame = ([x, y]: V) => Math.abs(x - bx0) < 1e-6 || Math.abs(x - bx1) < 1e-6 || Math.abs(y - by0) < 1e-6 || Math.abs(y - by1) < 1e-6;
const warp = (p: V): V => {
  if (onFrame(p)) return p;
  const w = field(p);
  return [p[0] + w[0], p[1] + w[1]];
};
/** Subdivide edge A->B into steps (same points whichever way it is walked) and warp them; excludes B. */
const edgePts = (A: V, B: V): V[] => {
  const n = Math.max(2, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.12));
  const frame = onFrame(A) && onFrame(B) && (Math.abs(A[0] - B[0]) < 1e-6 || Math.abs(A[1] - B[1]) < 1e-6);
  return Array.from({ length: n }, (_, k) => {
    const p: V = [A[0] + ((B[0] - A[0]) * k) / n, A[1] + ((B[1] - A[1]) * k) / n];
    return frame ? p : warp(p);
  });
};
const llr = (p: V): Pt => round(toLL(p));
const cellPolys = cells.map((c) => {
  const ring: Pt[] = c.p.flatMap((P, i) => edgePts(P, c.p[(i + 1) % c.p.length]).map(llr));
  ring.push(ring[0]);
  return ring;
});
// edges between cells (each stored once, i < j) and nothing for the frame
const edges: { a: number; b: number; l: Pt[] }[] = [];
cells.forEach((c, i) =>
  c.p.forEach((P, k) => {
    const j = c.n[k];
    if (j > i) {
      const Q = c.p[(k + 1) % c.p.length];
      edges.push({ a: i, b: j, l: [...edgePts(P, Q), warp(Q)].map(llr) });
    }
  }),
);
const centroid = (c: Cell): Pt => {
  let a = 0, x = 0, y = 0;
  c.p.forEach((P, i) => {
    const Q = c.p[(i + 1) % c.p.length], k = P[0] * Q[1] - Q[0] * P[1];
    a += k; x += (P[0] + Q[0]) * k; y += (P[1] + Q[1]) * k;
  });
  return round(toLL([x / (3 * a), y / (3 * a)]));
};

// ---------------------------------------------------------------- Yangtze routes
// NE splits the river into "Chang Jiang" and "Yangtze" pieces with ~0.01 deg gaps: walk downstream from the
// westernmost piece, joining whichever piece starts (or ends) within 0.03 deg of the current mouth
const pieces = (await ne("ne_10m_rivers_lake_centerlines")).features
  .filter((f) => ["Chang Jiang", "Yangtze"].includes(String(f.properties.name)))
  .flatMap((f) => lines([f.geometry], BB, 0.004, 0));
const gap = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
let yz: Pt[] = pieces.splice(pieces.findIndex((l) => l === pieces.reduce((a, b) => (Math.min(b[0][0], b[b.length - 1][0]) < Math.min(a[0][0], a[a.length - 1][0]) ? b : a))), 1)[0];
if (yz[0][0] > yz[yz.length - 1][0]) yz = [...yz].reverse();
for (;;) {
  const end = yz[yz.length - 1];
  const i = pieces.findIndex((l) => gap(l[0], end) < 0.03 || gap(l[l.length - 1], end) < 0.03);
  if (i < 0) break;
  const l = pieces.splice(i, 1)[0];
  yz = [...yz, ...(gap(l[0], end) < 0.03 ? l : [...l].reverse())];
}
const near = (p: Pt) => {
  let bi = 0, bd = Infinity;
  yz.forEach((q, i) => {
    const d = Math.hypot((q[0] - p[0]) * C, q[1] - p[1]);
    if (d < bd) { bd = d; bi = i; }
  });
  return { i: bi, d: bd };
};
const along = (a: Pt, b: Pt): Pt[] => {
  const ia = near(a).i, ib = near(b).i;
  const seg = ia <= ib ? yz.slice(ia, ib + 1) : yz.slice(ib, ia + 1).reverse();
  return seg.map(round);
};
// Chibi City candidate site (Wikipedia "Battle of Red Cliffs", location section): south bank; Wulin opposite
const cb = near([113.64, 29.89]);
const P0 = yz[cb.i], P1 = yz[Math.min(yz.length - 1, cb.i + 1)];
let nx = -(P1[1] - P0[1]), ny = (P1[0] - P0[0]) * C;
const nl = Math.hypot(nx, ny);
nx /= nl; ny /= nl;
if (ny > 0) { nx = -nx; ny = -ny; } // point south
const OFF = 0.07;
const chibi: Pt = round([P0[0] + (nx * OFF) / C, P0[1] + ny * OFF]);
const wulin: Pt = round([P0[0] - (nx * OFF) / C, P0[1] - ny * OFF]);
const jlRiver = yz[near([112.19, 30.35]).i], xkRiver = yz[near([114.27, 30.57]).i], chaRiver = yz[near([116.0, 29.7]).i];
for (const [n, p] of [["Jiangling", [112.19, 30.35]], ["Xiakou", [114.27, 30.57]], ["Chaisang", [116.0, 29.7]], ["Chibi", [113.64, 29.89]]] as [string, Pt][]) {
  const d = near(p).d;
  if (d > 0.25) throw new Error(`${n} is ${d.toFixed(2)} deg from the NE Yangtze line`);
}
const routes = {
  caoMarch: [[113.82, 34.03], [113.2, 33.55], [112.53, 33.0], [112.3, 32.5], [112.14, 32.04], [111.85, 31.4], [111.79, 30.82], [112.05, 30.5], jlRiver] as Pt[],
  caoRiver: [...along(jlRiver, P0), wulin],
  sunRiver: [[116.0, 29.7], ...along(chaRiver, P0), chibi],
  liuRiver: [[114.27, 30.57], ...along(xkRiver, P0), chibi],
  // Huarong road: from Wulin north-west through the marshes to Huarong (approximate), Jiangling, then north
  retreat: [wulin, [113.25, 30.05], [112.85, 30.05], [112.5, 30.25], [112.19, 30.35], [112.05, 30.9], [112.14, 32.04], [112.53, 33.0], [113.82, 34.03]] as Pt[],
};

// ---------------------------------------------------------------- relief
const dem = await demGrid(BB, 7, 2400, LAT0);
const hs = hillshade(blur(dem, 1), 315, 40, 3.2);
const tint = ramp([[0, "#C7C68A"], [200, "#BFC07E"], [700, "#D2C08A"], [1600, "#BE9B67"], [3000, "#9C7C5C"], [4300, "#B9AB98"], [5200, "#F1ECE2"]]);
const sea = ramp([[-4000, "#1E4E63"], [-200, "#2A6A80"], [-40, "#3A8296"], [0, "#4B93A4"]]);
const flat = Math.cos((50 * Math.PI) / 180);
await writePng("m56-relief.jpg", dem.w, dem.h, (i, j) => {
  const k = j * dem.w + i, e = dem.e[k];
  if (e <= 0) {
    const c = sea(e);
    return [c[0], c[1], c[2], 255];
  }
  const c = tint(e);
  const s = Math.max(0.5, Math.min(1.12, 0.92 + (hs[k] - flat) * 0.95));
  return [Math.min(255, Math.round(c[0] * s)), Math.min(255, Math.round(c[1] * s)), Math.min(255, Math.round(c[2] * s)), 255];
});

console.log(`land ${land.length}, rivers ${rivers.map((r) => r.n).join(",")}, lakes ${lakes.length}, cells ${cells.length}, edges ${edges.length}`);
console.log(`chibi ${chibi} wulin ${wulin} river legs ${routes.caoRiver.length}/${routes.sunRiver.length}/${routes.liuRiver.length}`);
if (cells.some((c) => c.p.length < 3)) throw new Error("degenerate cell");

await writeJson("m56.json", {
  bbox: BB,
  lat0: LAT0,
  land,
  lakes,
  rivers: rivers.map((r) => ({ n: r.n, w: r.w, l: r.l })),
  cells: SEEDS.map(([id, label, ll], i) => ({ id, label, ll, c: centroid(cells[i]), poly: cellPolys[i] })),
  edges: edges.map((e) => ({ a: SEEDS[e.a][0], b: SEEDS[e.b][0], l: e.l })),
  routes,
  chibi,
  wulin,
});
