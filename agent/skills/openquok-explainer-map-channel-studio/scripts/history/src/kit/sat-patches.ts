// Baked detail rasters (public/sat/<name>.jpg, lon/lat grid over the bbox) for the satellite globe. tools/bake/sat.ts
// bakes them and checks that its JOBS match these boxes. Append new patches at the end (one line each).
export type BBox = [west: number, south: number, east: number, north: number];

export const SAT_PATCHES: Record<string, BBox> = {
  japan: [126, 28, 147, 46],
  hiroshima: [131.75, 33.95, 133.05, 34.75],
  kurils: [138, 40, 166, 58],
  shumshu: [155.3, 50.15, 157.3, 51.25],
  thailand: [95, 4, 111, 22],
  britain: [-12, 47, 8, 60],
  danzig: [9, 50.5, 26, 57],
  asiapac: [95, -46, 160, 48],
  chaophraya: [98.6, 13.2, 101.6, 17.9],
  rattanakosin: [100.4, 13.66, 100.58, 13.84],
  "m41-prachuap": [98.95, 10.8, 100.25, 12.8],
  "m41-trat": [102.1, 11.4, 103.1, 12.9],
  "m41-phuket": [98.15, 7.65, 98.55, 8.3],
  "m38-north": [98.6, 17.6, 100.4, 18.95],
  "m39-pasak89": [100.72, 14.72, 101.38, 15.22],
  "m39-pasak01": [100.72, 14.72, 101.38, 15.22],
  bangkok: [100.4, 13.45, 101.15, 14.0],
  // pacing templates (tools/pacing/bake-t1.ts, bake-t2.ts)
  "pacing-gulf": [99.2, 12.6, 100.9, 14.1],
  "pacing-samut": [99.65, 12.95, 100.3, 13.8],
  "pacing-ayutthaya": [100.2, 13.75, 100.95, 14.65],
  // m58 Suez isthmus close-ups (tools/bake/m58.ts --sat)
  "m58-suez": [29.0, 28.6, 35.0, 32.6],
  // m60 mainland Southeast Asia (tools/bake/m60.ts --sat)
  "m60-mainland": [86, 2, 114, 30],
};
