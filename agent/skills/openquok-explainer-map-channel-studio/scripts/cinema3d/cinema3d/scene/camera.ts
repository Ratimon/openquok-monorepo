// One continuous camera flight through the storyboard's keys (board.ts Key). Keys join with a monotone cubic (no
// overshoot, no stop at each key); the distance interpolates in log space so a 900 km to 0.3 km push-in feels even.
// 9:16 keys may override dist / pitch / fov / heading in `p`.
import * as THREE from "three";
import type { Frame, Key } from "../board";

export type Cam = { pos: THREE.Vector3; target: THREE.Vector3; fov: number; near: number; far: number };

/** Fritsch-Carlson monotone cubic through (xs, ys), evaluated at x. */
function monotone(xs: number[], ys: number[], x: number) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  const d = xs.slice(1).map((v, i) => (ys[i + 1] - ys[i]) / (v - xs[i]));
  const m = ys.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) m[i] = m[i + 1] = 0;
    else {
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) (m[i] = (3 * a * d[i]) / Math.sqrt(s)), (m[i + 1] = (3 * b * d[i]) / Math.sqrt(s));
    }
  }
  let i = 0;
  while (x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i], k = (x - xs[i]) / h;
  const h00 = 2 * k ** 3 - 3 * k ** 2 + 1, h10 = k ** 3 - 2 * k ** 2 + k, h01 = -2 * k ** 3 + 3 * k ** 2, h11 = k ** 3 - k ** 2;
  return h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1];
}

export function camAt(keys: Key[], f: Frame, t: number, portrait: boolean): Cam {
  const xs = keys.map((k) => k.t);
  const tgt = keys.map((k) => f.world(k.lon, k.lat, k.alt ?? 0));
  const pick = (ys: number[]) => monotone(xs, ys, t);
  const pv = (k: Key, name: "dist" | "pitch" | "fov" | "heading") => (portrait ? k.p?.[name] ?? k[name] : k[name]);
  const dist = Math.exp(pick(keys.map((k) => Math.log(pv(k, "dist")))));
  const heading = (pick(keys.map((k) => pv(k, "heading"))) * Math.PI) / 180;
  const pitch = (pick(keys.map((k) => pv(k, "pitch"))) * Math.PI) / 180;
  const fov = pick(keys.map((k) => pv(k, "fov")));
  // view direction: compass heading (east = sin, north = cos; world z = -north), pitched down
  const dir = new THREE.Vector3(Math.sin(heading) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(heading) * Math.cos(pitch));
  const target = new THREE.Vector3(pick(tgt.map((p) => p[0])), pick(tgt.map((p) => p[1])), pick(tgt.map((p) => p[2])));
  const pos = target.clone().addScaledVector(dir, -dist);
  const alt = Math.max(pos.y, 0.005);
  return { pos, target, fov, near: Math.max(0.0008, alt * 0.02), far: Math.max(3000, dist * 20) };
}

export function applyCam(cam: THREE.PerspectiveCamera, s: Cam, aspect: number) {
  cam.position.copy(s.pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(s.target);
  cam.fov = s.fov;
  cam.aspect = aspect;
  cam.near = s.near;
  cam.far = s.far;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}
