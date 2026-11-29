// Unit models built in code (metres, +z = bow / front): the trireme (trireme.ts), a parametric steel warship
// (WarshipSpec in board.ts), an army block and a map marker. One model = one instanced draw call in world.tsx.
// WARSHIP_PRESETS are generic class silhouettes (length, beam, funnels, turrets from public class data), not exact
// ships: label them Illustration on screen.
import * as THREE from "three";
import type { UnitKind, WarshipSpec } from "../board";
import { PAINT, box, finish, part, prism, srgb, vert } from "./parts";
import { triremeGeometry } from "./trireme";

export const WARSHIP_PRESETS: Record<string, WarshipSpec> = {
  // coastal defence ship, about 77 m (Thonburi class, Kawasaki 1938): two twin heavy-gun turrets fore and aft, one short
  // funnel, tall tower bridge with a tripod foremast behind it, pole mainmast aft
  "coastal-defence": {
    length: 77,
    beam: 14.4,
    freeboard: 3.4,
    funnels: [{ z: -0.06, h: 5.2, r: 1.8 }],
    turrets: [
      { z: 0.5, guns: 2, len: 10, size: 6.4 },
      { z: -0.56, guns: 2, len: 10, size: 6.4, aft: true },
    ],
    houses: [
      { z0: -0.32, z1: 0.3, w: 0.62, h: 2.6 },
      { z0: 0.12, z1: 0.3, w: 0.38, h: 8.5 },
    ],
    masts: [{ z: 0.06, h: 20, tripod: true }, { z: -0.38, h: 11 }],
    forecastle: { len: 0.3, h: 1.0 },
  },
  // torpedo boat, about 68 m (Trad class, CRDA 1937): low and slim, one large funnel, three single light guns, torpedo
  // tubes on the centreline, two masts
  "torpedo-boat": {
    length: 68,
    beam: 6.4,
    freeboard: 2.2,
    funnels: [{ z: 0.06, h: 4.8, r: 1.3 }],
    turrets: [
      { z: 0.64, guns: 1, len: 3.6, size: 2.2 },
      { z: -0.24, guns: 2, len: 4.2, size: 1.8, aft: true },
      { z: -0.46, guns: 2, len: 4.2, size: 1.8, aft: true },
      { z: -0.72, guns: 1, len: 3.6, size: 2.2, aft: true },
    ],
    houses: [{ z0: 0.26, z1: 0.46, w: 0.62, h: 2.8 }, { z0: -0.06, z1: 0.2, w: 0.5, h: 1.3 }],
    masts: [{ z: 0.36, h: 11 }, { z: -0.56, h: 7 }],
    forecastle: { len: 0.38, h: 1.1 },
  },
  // light cruiser, about 181 m (Duguay-Trouin class): two funnels, four twin turrets as superfiring pairs fore and aft,
  // tripod foremast, pole mainmast
  "light-cruiser": {
    length: 181,
    beam: 17.2,
    freeboard: 5.2,
    funnels: [{ z: 0.1, h: 12, r: 2.8 }, { z: -0.12, h: 12, r: 2.8 }],
    turrets: [
      { z: 0.68, guns: 2, len: 10, size: 6.2 },
      { z: 0.54, guns: 2, len: 10, size: 6.2, deck: 1 },
      { z: -0.5, guns: 2, len: 10, size: 6.2, aft: true, deck: 1 },
      { z: -0.64, guns: 2, len: 10, size: 6.2, aft: true },
    ],
    houses: [
      { z0: -0.38, z1: 0.46, w: 0.5, h: 2.8 },
      { z0: 0.3, z1: 0.46, w: 0.36, h: 7.5 },
      { z0: -0.42, z1: -0.3, w: 0.3, h: 4 },
    ],
    masts: [{ z: 0.34, h: 26, tripod: true }, { z: -0.36, h: 18 }],
    forecastle: { len: 0.42, h: 2.2 },
  },
  // colonial aviso (sloop), about 104 m (Bougainville class): two funnels, single guns (two superfiring fore, one aft),
  // two masts
  "aviso-colonial": {
    length: 104,
    beam: 12.7,
    freeboard: 4,
    funnels: [{ z: 0.08, h: 7, r: 1.9 }, { z: -0.12, h: 7, r: 1.9 }],
    turrets: [
      { z: 0.62, guns: 1, len: 7, size: 3.6 },
      { z: 0.5, guns: 1, len: 7, size: 3.6, deck: 1 },
      { z: -0.64, guns: 1, len: 7, size: 3.6, aft: true },
    ],
    houses: [
      { z0: -0.42, z1: 0.42, w: 0.6, h: 2.6 },
      { z0: 0.26, z1: 0.42, w: 0.42, h: 5.5 },
    ],
    masts: [{ z: 0.3, h: 17 }, { z: -0.32, h: 13 }],
    forecastle: { len: 0.36, h: 1.6 },
  },
  // aviso (sloop), about 75 m (Arras class): one tall funnel, single guns fore and aft of a midships island
  aviso: {
    length: 75,
    beam: 8.7,
    freeboard: 3.1,
    funnels: [{ z: -0.02, h: 7, r: 1.4 }],
    turrets: [
      { z: 0.56, guns: 1, len: 5.5, size: 3 },
      { z: -0.58, guns: 1, len: 5.5, size: 3, aft: true },
    ],
    houses: [
      { z0: -0.3, z1: 0.3, w: 0.56, h: 2.3 },
      { z0: 0.16, z1: 0.3, w: 0.4, h: 4.6 },
    ],
    masts: [{ z: 0.24, h: 14 }, { z: -0.4, h: 9 }],
    forecastle: { len: 0.3, h: 1.3 },
  },
  // twin-funnel aviso, about 78 m (Marne class, 1916): two funnels, four single guns, two masts
  "aviso-twin": {
    length: 78,
    beam: 8.9,
    freeboard: 3.0,
    funnels: [{ z: 0.08, h: 6, r: 1.1 }, { z: -0.08, h: 6, r: 1.1 }],
    turrets: [
      { z: 0.62, guns: 1, len: 4.6, size: 2.6 },
      { z: 0.3, guns: 1, len: 4.6, size: 2.6 },
      { z: -0.36, guns: 1, len: 4.6, size: 2.6, aft: true },
      { z: -0.66, guns: 1, len: 4.6, size: 2.6, aft: true },
    ],
    houses: [
      { z0: -0.26, z1: 0.24, w: 0.55, h: 2.3 },
      { z0: 0.14, z1: 0.24, w: 0.4, h: 4.4 },
    ],
    masts: [{ z: 0.36, h: 14 }, { z: -0.46, h: 10 }],
    forecastle: { len: 0.3, h: 1.2 },
  },
};

const BOTTOM = srgb("#4A2420"); // antifouling below the waterline
const BOOT = srgb("#1C1D1F"); // boot-top band at the waterline
const DECK = srgb("#55524A");
const DARK = srgb("#202224");
const STEEL = srgb("#3A3D40");
const BOAT = srgb("#C9C5BA");

/** A steel warship from its spec (metres). Hull = lofted rings (smooth normals), the rest = boxes and prisms. */
export function warshipGeometry(s: WarshipSpec): THREE.BufferGeometry {
  const p = part();
  const L = s.length / 2, B = s.beam / 2, D = Math.max(1.6, s.beam * 0.32), F = s.freeboard;
  const fc = s.forecastle;
  const smooth = (a: number, b: number, x: number) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  const halfWidth = (u: number) => (u >= 0 ? B * Math.pow(Math.max(0, 1 - Math.pow(u, 2.1)), 0.62) : B * Math.pow(Math.max(0, 1 - Math.pow(-u, 4.5)), 0.42)) + 0.05;
  const keel = (u: number) => -D * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 5 : 8)), 0.5);
  const deckAt = (u: number) => F + 0.035 * s.length * Math.pow(smooth(0.55, 1, u), 2) + (fc ? fc.h * smooth(1 - 2 * fc.len - 0.01, 1 - 2 * fc.len + 0.01, u) : 0);
  // hull rings
  const NS = 48, NR = 7;
  for (let k = 0; k <= NS; k++) {
    const u = -1 + (2 * k) / NS;
    const z = u * L * 0.995, w = halfWidth(u), kb = keel(u), t = deckAt(u);
    for (let r = -NR; r <= NR; r++) {
      const phi = (Math.abs(r) / NR) * (Math.PI / 2);
      const x = Math.sign(r) * w * Math.pow(Math.sin(phi), 0.55);
      const y = kb + (t - kb) * Math.pow(1 - Math.cos(phi), 0.75);
      const col = y < -0.25 ? BOTTOM : y < 0.45 ? BOOT : PAINT;
      vert(p, x, y, z, new THREE.Vector3(0, 1, 0), col, y < 0.45 ? 0 : 4);
    }
  }
  const per = 2 * NR + 1;
  for (let k = 0; k < NS; k++)
    for (let r = 0; r < 2 * NR; r++) {
      const a = k * per + r, b = a + 1, c = (k + 1) * per + r + 1, d = (k + 1) * per + r;
      p.idx.push(a, c, d, a, b, c);
    }
  const smoothVerts = (NS + 1) * per;
  // deck
  const up = new THREE.Vector3(0, 1, 0);
  for (let k = 1; k < NS - 1; k++) {
    const u0 = -1 + (2 * k) / NS, u1 = -1 + (2 * (k + 1)) / NS;
    const q = [
      vert(p, -halfWidth(u0) * 0.97, deckAt(u0) - 0.05, u0 * L, up, DECK, 0),
      vert(p, halfWidth(u0) * 0.97, deckAt(u0) - 0.05, u0 * L, up, DECK, 0),
      vert(p, halfWidth(u1) * 0.97, deckAt(u1) - 0.05, u1 * L, up, DECK, 0),
      vert(p, -halfWidth(u1) * 0.97, deckAt(u1) - 0.05, u1 * L, up, DECK, 0),
    ];
    p.idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  // superstructure: stacked houses (each starts on the deck or on a lower house it overlaps)
  const top = (z: number) => {
    let y = deckAt(z / L);
    for (const h of s.houses) if (z >= h.z0 * L && z <= h.z1 * L) y = Math.max(y, deckAt(((h.z0 + h.z1) / 2)) + h.h);
    return y;
  };
  const placed: { z0: number; z1: number; y1: number }[] = [];
  for (const h of s.houses) {
    const zc = ((h.z0 + h.z1) / 2) * L, len = (h.z1 - h.z0) * L;
    const base = Math.max(deckAt((h.z0 + h.z1) / 2), ...placed.filter((q) => q.z0 <= h.z1 && q.z1 >= h.z0 && q.y1 < deckAt((h.z0 + h.z1) / 2) + h.h).map((q) => q.y1));
    const width = Math.min(h.w * s.beam, 2 * halfWidth(Math.max(h.z0, h.z1, 0)) * 0.94, 2 * halfWidth(Math.min(h.z0, 0)) * 0.94);
    const hh = deckAt((h.z0 + h.z1) / 2) + h.h - base;
    if (hh <= 0.2) continue;
    box(p, [0, base + hh / 2, zc], [width, hh, len], PAINT, 4);
    box(p, [0, base + hh + 0.08, zc], [width + 0.3, 0.16, len + 0.3], DARK, 0);
    // a band of dark windows on tall houses (bridge)
    if (h.h > 3.5) box(p, [0, base + hh - 0.9, zc + len / 2 + 0.02], [width * 0.9, 0.55, 0.06], DARK, 0);
    placed.push({ z0: h.z0, z1: h.z1, y1: base + hh });
  }
  // funnels (raked, black cap) and a pair of boats beside the first one
  s.funnels.forEach((f, i) => {
    const z = f.z * L, y = top(z);
    prism(p, [0, y, z], f.r, f.h, PAINT, 4, 10, f.h * 0.08);
    prism(p, [0, y + f.h - 0.05, z - f.h * 0.08], f.r * 1.02, 0.9, DARK, 0, 10, 0.07);
    if (i === 0)
      for (const side of [-1, 1]) box(p, [side * (halfWidth(f.z) * 0.62), y + 1.0, z - f.r * 2.2], [Math.min(2.2, s.beam * 0.16), 0.9, Math.min(8, s.length * 0.07)], BOAT, 0);
  });
  // turrets / shielded guns: every vertex carries the turret centre (aPivot.xyz) and its rest bearing (aPivot.w):
  // the shader trains them all to the unit's aim angle, or leaves them at rest (fore 0, aft 180 degrees)
  for (const t of s.turrets) {
    const z = t.z * L, y = deckAt(t.z) + (t.deck ?? 0) * 2.6;
    const rest = t.aft ? Math.PI : 0;
    const piv = [0, y, z, rest];
    if (t.deck) prism(p, [0, deckAt(t.z), z], t.size * 0.55, (t.deck ?? 0) * 2.6, PAINT, 4, 12);
    prism(p, [0, y, z], t.size * 0.55, 0.6, PAINT, 6, 12, 0, piv);
    box(p, [0, y + 0.6 + t.size * 0.24, z], [t.size, t.size * 0.48, t.size * 1.3], PAINT, 6, 0, piv);
    for (let g = 0; g < t.guns; g++) {
      const gx = (g - (t.guns - 1) / 2) * Math.min(t.size * 0.32, 1.3);
      box(p, [gx, y + 0.6 + t.size * 0.24, z + t.size * 0.62 + t.len / 2], [Math.max(0.3, t.size * 0.08), Math.max(0.3, t.size * 0.08), t.len], STEEL, 6, -0.04, piv);
    }
  }
  // masts (tripods get two raked legs) with a yard
  for (const m of s.masts) {
    const z = m.z * L, y = top(z);
    prism(p, [0, y, z], Math.max(0.18, m.h * 0.018), m.h, DARK, 0, 6, m.h * 0.04, undefined, Math.max(0.1, m.h * 0.01));
    if (m.tripod) for (const side of [-1, 1]) box(p, [side * m.h * 0.08, y + m.h * 0.38, z - m.h * 0.12], [0.35, m.h * 0.8, 0.35], DARK, 0, 0.32, undefined, side * 0.28);
    box(p, [0, y + m.h * 0.82, z - m.h * 0.035], [Math.min(s.beam * 0.75, m.h * 0.55), 0.22, 0.22], DARK, 0);
  }
  return finish(p, smoothVerts);
}

/** Army block (a wargame-style block of troops): a painted base in the side colour, figures in rows and a banner. */
export function armyGeometry(): THREE.BufferGeometry {
  const p = part();
  const W = 64, Dp = 32;
  box(p, [0, 1.2, 0], [W, 2.4, Dp], PAINT, 4);
  box(p, [0, 2.45, 0], [W + 0.6, 0.12, Dp + 0.6], DARK, 0);
  const skin = srgb("#8C6A4E");
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 14; c++) {
      const x = (c - 6.5) * 4.2, z = (2 - r) * 5.4;
      box(p, [x, 3.4, z], [1.6, 1.9, 1.1], PAINT, 4);
      box(p, [x, 4.6, z], [0.8, 0.6, 0.8], skin, 5);
    }
  box(p, [-W / 2 + 4, 10, Dp / 2 - 3], [0.35, 15, 0.35], DARK, 0);
  box(p, [-W / 2 + 4 + 4.2, 15, Dp / 2 - 3], [8, 4.6, 0.12], PAINT, 4);
  return finish(p);
}

/** Map marker: a tall pin in the side colour (lit, readable from far away). */
export function markerGeometry(): THREE.BufferGeometry {
  const p = part();
  prism(p, [0, 0, 0], 0.4, 34, PAINT, 7, 10, 0, undefined, 6);
  prism(p, [0, 34, 0], 6, 8, PAINT, 7, 10, 0, undefined, 0.3);
  return finish(p);
}

export function modelGeometry(m: { kind: UnitKind; spec?: WarshipSpec }): THREE.BufferGeometry {
  if (m.kind === "trireme") return triremeGeometry();
  if (m.kind === "warship") return warshipGeometry(m.spec!);
  if (m.kind === "army") return armyGeometry();
  return markerGeometry();
}

/** Hull length (m) of a model, for wakes and the camera notes. */
export const modelLength = (m: { kind: UnitKind; spec?: WarshipSpec }) => (m.kind === "warship" ? m.spec!.length : m.kind === "trireme" ? 37 : 60);

