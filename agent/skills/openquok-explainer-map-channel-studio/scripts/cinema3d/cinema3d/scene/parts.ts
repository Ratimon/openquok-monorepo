// Mesh building blocks for the unit models (metres, +z = bow / front, +y = up). Every vertex carries the attributes
// the unit shader reads (world.tsx):
//   color     linear albedo
//   aKind     0 plain, 1 oar (rowed by the shader), 2 cloth (sail, banner), 3 metal (shiny), 4 side paint (the unit's
//             paint colour), 5 crew, 6 turret (trained by the unit's aim angle, painted), 7 marker (side colour, lit)
//   aPivot    xyz + w: oar thole pin + side (kind 1), turret centre (kind 6)
//   aSailUV   u across, v down from the yard (trireme sail; 0 elsewhere)
import * as THREE from "three";

export type Part = { pos: number[]; nrm: number[]; col: number[]; kind: number[]; piv: number[]; suv: number[]; idx: number[] };
export const part = (): Part => ({ pos: [], nrm: [], col: [], kind: [], piv: [], suv: [], idx: [] });

/** One vertex with all attributes; returns its index. */
export function vert(p: Part, x: number, y: number, z: number, n: THREE.Vector3, c: number[], kind: number, piv = [0, 0, 0, 0], suv = [0, 0]) {
  p.pos.push(x, y, z);
  p.nrm.push(n.x, n.y, n.z);
  p.col.push(...c);
  p.kind.push(kind);
  p.piv.push(...piv);
  p.suv.push(...suv);
  return p.pos.length / 3 - 1;
}

const FACES: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [
  [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)],
  [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)],
  [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)],
  [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0)],
  [new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)],
  [new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)],
];
/** Box of size s at centre c, rotated about x by `rx` (radians) and then about y by `ry`. */
export function box(p: Part, c: [number, number, number], s: [number, number, number], col: number[], kind: number, rx = 0, piv?: number[], ry = 0) {
  const m = new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeRotationX(rx)).setPosition(...c);
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const size = new THREE.Vector3(...s);
  for (const [n, a, b] of FACES) {
    const base: number[] = [];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = n.clone().multiply(size).multiplyScalar(0.5);
      v.add(a.clone().multiply(size).multiplyScalar(0.5 * i)).add(b.clone().multiply(size).multiplyScalar(0.5 * j));
      v.applyMatrix4(m);
      base.push(vert(p, v.x, v.y, v.z, n.clone().applyMatrix3(nm).normalize(), col, kind, piv));
    }
    p.idx.push(base[0], base[1], base[2], base[0], base[2], base[3]);
  }
}

/** Upright prism (cylinder with `sides` faces and a top cap): centre of the base c, radius, height, an optional rake
 *  (top shifted toward -z by `rake` metres, like a raked funnel or mast). */
export function prism(p: Part, c: [number, number, number], r: number, h: number, col: number[], kind: number, sides = 8, rake = 0, piv?: number[], rTop = r) {
  const ring = (y: number, rr: number, dz: number) =>
    Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return [c[0] + Math.cos(a) * rr, c[1] + y, c[2] + Math.sin(a) * rr - dz] as const;
    });
  const lo = ring(0, r, 0), hi = ring(h, rTop, rake);
  for (let k = 0; k < sides; k++) {
    const a = (((k + 0.5) / sides) * Math.PI * 2);
    const n = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const q = [lo[k], lo[(k + 1) % sides], hi[(k + 1) % sides], hi[k]].map((v) => vert(p, v[0], v[1], v[2], n, col, kind, piv));
    p.idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const up = new THREE.Vector3(0, 1, 0);
  const centre = vert(p, c[0], c[1] + h, c[2] - rake, up, col, kind, piv);
  const top = hi.map((v) => vert(p, v[0], v[1], v[2], up, col, kind, piv));
  for (let k = 0; k < sides; k++) p.idx.push(centre, top[(k + 1) % sides], top[k]);
}

/** Linear colour from an sRGB hex (THREE.Color converts to the linear working space). */
export const srgb = (hex: string) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
/** White: the shader replaces it with the unit's paint (kind 4, 6) or side colour (kind 7). */
export const PAINT = [1, 1, 1];

/** BufferGeometry with every unit attribute; `smooth` = vertex count of a lofted part at the start whose normals are
 *  recomputed (boxes and prisms keep their flat normals). */
export function finish(p: Part, smooth = 0): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(p.nrm, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(p.col, 3));
  g.setAttribute("aKind", new THREE.Float32BufferAttribute(p.kind, 1));
  g.setAttribute("aPivot", new THREE.Float32BufferAttribute(p.piv, 4));
  g.setAttribute("aSailUV", new THREE.Float32BufferAttribute(p.suv, 2));
  g.setIndex(p.idx);
  if (smooth > 0) {
    const only = new THREE.BufferGeometry();
    only.setAttribute("position", g.getAttribute("position"));
    only.setIndex(p.idx.filter((_, i) => p.idx[i - (i % 3)] < smooth && p.idx[i - (i % 3) + 1] < smooth && p.idx[i - (i % 3) + 2] < smooth));
    only.computeVertexNormals();
    const hn = only.getAttribute("normal");
    const n = g.getAttribute("normal") as THREE.BufferAttribute;
    for (let i = 0; i < smooth; i++) n.setXYZ(i, hn.getX(i), hn.getY(i), hn.getZ(i));
  }
  g.computeBoundingSphere();
  return g;
}
