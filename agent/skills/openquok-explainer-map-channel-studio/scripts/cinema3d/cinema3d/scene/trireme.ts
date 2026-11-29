// A trireme built in code (metres, +z = bow, +y = up): lofted hull with a rising stern (aphlaston) and bow post,
// outriggers (parexeiresia), bronze ram at the waterline, deck, mast, yard, a brailed sail that the vertex shader
// sets per ship, 170 oars in three banks (31 thranites, 27 zygites, 27 thalamites per side) and a row of marines.
// Proportions after the Olympias reconstruction (J. S. Morrison, J. F. Coates, N. B. Rankov, The Athenian Trireme,
// 2nd ed. 2000):
// about 37 m long, 5.5 m over the outriggers, about 1 m draught.
// Vertex attributes (parts.ts): aKind 0 wood, 1 oar, 2 sail, 3 bronze, 4 side paint, 5 marine; aPivot = oar thole pin
// xyz + side; aSailUV = u across, v down from the yard.
import * as THREE from "three";
import { PAINT, box, finish, part, srgb, vert, type Part } from "./parts";

const LEN = 18.5; // half length

const halfWidth = (u: number) => 2.45 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.55) + 0.06;
const keel = (u: number) => -1.05 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 3))) - 0.05;
const sheer = (u: number) => {
  const s = (a: number, b: number, x: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  return 1.9 + 2.2 * Math.pow(s(0.62, 1, -u), 2.2) + 0.9 * Math.pow(s(0.78, 1, u), 2);
};
export const hullTop = (z: number) => sheer(z / LEN);
export const hullHalfWidth = (z: number) => halfWidth(z / LEN);

const PITCH = srgb("#18120D");
const WOOD = srgb("#3A2A1C");
const DECK = srgb("#6B5234");
const OAR = srgb("#9C7A52");
const BRONZE = srgb("#A8743A");
const LINEN = srgb("#E6DCC6");


function hull(p: Part) {
  const NS = 44, NR = 8;
  const rings: number[][] = [];
  for (let s = 0; s <= NS; s++) {
    const u = -1 + (2 * s) / NS;
    const z = u * LEN * 0.985;
    const w = halfWidth(u), b = keel(u), t = sheer(u);
    const ring: number[] = [];
    for (let k = -NR; k <= NR; k++) {
      const phi = (Math.abs(k) / NR) * (Math.PI / 2);
      const x = Math.sign(k) * w * Math.pow(Math.sin(phi), 0.75);
      const y = b + (t - b) * Math.pow(1 - Math.cos(phi), 0.62);
      const col = y < 0.25 ? PITCH : y > t - 0.5 ? PAINT : WOOD;
      ring.push(vert(p, x, y, z, new THREE.Vector3(0, 1, 0), col, y > t - 0.5 ? 4 : 0));
    }
    rings.push(ring);
  }
  for (let s = 0; s < NS; s++)
    for (let k = 0; k < 2 * NR; k++) {
      const a = rings[s][k], b = rings[s][k + 1], c = rings[s + 1][k + 1], d = rings[s + 1][k];
      p.idx.push(a, c, d, a, b, c);
    }
  // deck between the gunwales
  for (let s = 4; s < NS - 4; s++) {
    const u0 = -1 + (2 * s) / NS, u1 = -1 + (2 * (s + 1)) / NS;
    const up = new THREE.Vector3(0, 1, 0);
    const q = [
      vert(p, -halfWidth(u0) * 0.92, sheer(u0) - 0.12, u0 * LEN, up, DECK, 0),
      vert(p, halfWidth(u0) * 0.92, sheer(u0) - 0.12, u0 * LEN, up, DECK, 0),
      vert(p, halfWidth(u1) * 0.92, sheer(u1) - 0.12, u1 * LEN, up, DECK, 0),
      vert(p, -halfWidth(u1) * 0.92, sheer(u1) - 0.12, u1 * LEN, up, DECK, 0),
    ];
    p.idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
}

function fittings(p: Part) {
  // outriggers along both sides (the thranite oars work through them)
  for (const side of [-1, 1])
    for (let z = -11; z < 12; z += 2) {
      const w = halfWidth((z + 1) / LEN);
      box(p, [side * (w + 0.32), sheer((z + 1) / LEN) - 0.32, z + 1], [0.62, 0.42, 2.02], PAINT, 4);
    }
  // bronze ram (three-finned, simplified) and the proembolion above it
  box(p, [0, 0.12, LEN + 0.9], [0.55, 0.5, 2.2], BRONZE, 3);
  box(p, [0, 0.12, LEN + 2.0], [0.3, 0.3, 0.5], BRONZE, 3);
  box(p, [0, 1.05, LEN + 0.2], [0.3, 0.3, 1.0], BRONZE, 3);
  // bow post and the curling stern ornament (aphlaston)
  box(p, [0, sheer(0.97) + 0.2, LEN * 0.97], [0.22, 1.1, 0.35], WOOD, 0, -0.25);
  for (let k = 0; k < 9; k++) {
    const a = (k / 8) * 2.2;
    const r = 1.5;
    const z = -LEN * 0.985 - Math.sin(a) * r * 0.55, y = sheer(-0.985) - 0.3 + (1 - Math.cos(a)) * r * 0.9;
    box(p, [0, y, z + k * 0.15], [0.28 - k * 0.015, 0.5, 0.5], k > 6 ? PAINT : WOOD, k > 6 ? 4 : 0, a);
  }
  // steering oars at the stern quarters
  for (const side of [-1, 1]) box(p, [side * 1.3, 0.9, -LEN + 3.2], [0.14, 0.14, 4.4], OAR, 0, -0.55);
  // mast, yard and the brailed-up sail roll
  box(p, [0, sheer(0.05) + 4.4, 1.0], [0.3, 9.0, 0.3], WOOD, 0);
  box(p, [0, sheer(0.05) + 8.7, 1.15], [12.4, 0.22, 0.22], WOOD, 0);
  box(p, [0, sheer(0.05) + 8.45, 1.2], [11.2, 0.55, 0.55], LINEN, 2);
  // marines and archers on deck (bronze shields, coloured cloaks)
  const tones = [srgb("#8A5A2B"), srgb("#6E1E18"), srgb("#D8CFC0"), srgb("#2D3B5A"), srgb("#8A5A2B")];
  for (let k = 0; k < 12; k++) {
    const z = -9 + k * 1.6;
    box(p, [(k % 2 ? 0.45 : -0.45), sheer(z / LEN) + 0.55, z], [0.45, 1.4, 0.4], tones[k % tones.length], 5);
  }
}

/** The sail cloth below the yard; the vertex shader drops it to the ship's sail height and adds the billow. */
function sail(p: Part) {
  const NU = 10, NV = 8, yard = sheer(0.05) + 8.5;
  const g: number[][] = [];
  for (let j = 0; j <= NV; j++) {
    const row: number[] = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU, v = j / NV;
      row.push(vert(p, (u - 0.5) * 10.6, yard, 1.25, new THREE.Vector3(0, 0, 1), LINEN, 2, [0, 0, 0, 0], [u, Math.max(v, 0.0001)]));
    }
    g.push(row);
  }
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], d = g[j + 1][i];
      p.idx.push(a, b, c, a, c, d);
    }
}

/** 170 oars: thin crossed shafts and a blade; every vertex carries its thole pin so the shader can row it. */
function oars(p: Part) {
  const banks = [
    { n: 31, z0: -10.6, z1: 11.4, out: 0.62, dy: -0.32, len: 4.1, down: 0.42 },
    { n: 27, z0: -9.4, z1: 10.2, out: 0.05, dy: -0.85, len: 3.6, down: 0.33 },
    { n: 27, z0: -9.0, z1: 9.6, out: -0.12, dy: -1.35, len: 2.9, down: 0.2 },
  ];
  for (const side of [-1, 1])
    for (const b of banks)
      for (let k = 0; k < b.n; k++) {
        const z = b.z0 + ((b.z1 - b.z0) * k) / (b.n - 1);
        const u = z / LEN;
        const piv = [side * (halfWidth(u) + b.out), sheer(u) + b.dy, z];
        const dir = new THREE.Vector3(side * Math.cos(b.down), -Math.sin(b.down), 0);
        const tip = new THREE.Vector3(...piv).addScaledVector(dir, b.len);
        const pv = [...piv, side];
        const shaft = (wv: THREE.Vector3, n: THREE.Vector3, w: number, c0: THREE.Vector3, c1: THREE.Vector3) => {
          const q = [c0.clone().addScaledVector(wv, -w), c0.clone().addScaledVector(wv, w), c1.clone().addScaledVector(wv, w), c1.clone().addScaledVector(wv, -w)].map((v) =>
            vert(p, v.x, v.y, v.z, n, OAR, 1, pv),
          );
          p.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        };
        const p0 = new THREE.Vector3(...piv);
        const bladeStart = tip.clone().addScaledVector(dir, -0.75);
        shaft(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), side * -b.down), 0.045, p0, tip);
        shaft(new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), side * -b.down), new THREE.Vector3(0, 0, 1), 0.045, p0, tip);
        shaft(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), side * -b.down), 0.11, bladeStart, tip);
      }
}

export function triremeGeometry(): THREE.BufferGeometry {
  const p = part();
  hull(p);
  fittings(p);
  sail(p);
  oars(p);
  // the lofted hull (45 rings x 17 vertices) gets smooth normals; boxes keep their flat normals
  return finish(p, 45 * 17);
}
