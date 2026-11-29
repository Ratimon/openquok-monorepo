// Re-resolve epoch labels from assets/_archived/m52/m52-dataset.ts into existing public/geo/m52.json
// (geometry/runs unchanged). Run: bun tools/bake/m52-sync-text.ts
import { readFileSync, writeFileSync } from "node:fs";
import { EPOCHS, POLITIES, ZONES, type PolityId } from "../../assets/_archived/m52/m52-dataset";

const ROOT = new URL("../..", import.meta.url).pathname;
const PIDS = Object.keys(POLITIES) as PolityId[];

type Resolved = {
  ce: number;
  be: number;
  approx: boolean;
  event: string;
  own: number[];
  over: number[];
  seats: Record<string, [number, number, string]>;
  names: Record<string, string>;
  src: string[];
  note?: string;
};

const geo = JSON.parse(readFileSync(ROOT + "public/geo/m52.json", "utf8")) as {
  epochs: Resolved[];
  zones: { id: string; th?: string; label?: string; km2: number }[];
  checked?: string;
};

let own: Record<string, PolityId | null> = {};
let over: Record<string, PolityId | null> = {};
let seats: Record<string, [number, number, string]> = {};
const resolved: Resolved[] = [];

for (const e of EPOCHS) {
  own = { ...own, ...e.own };
  over = { ...over, ...e.over };
  seats = { ...seats, ...e.seat };
  const ownIdx = ZONES.map((z) => (own[z.id] ? PIDS.indexOf(own[z.id]!) : -1));
  const overIdx = ZONES.map((z) => (over[z.id] && over[z.id] !== own[z.id] ? PIDS.indexOf(over[z.id]!) : -1));
  const present = new Set([...ownIdx, ...overIdx].filter((p) => p >= 0).map((p) => PIDS[p]));
  const liveSeats = Object.fromEntries(Object.entries(seats).filter(([p]) => present.has(p as PolityId)));
  const names = Object.fromEntries(
    PIDS.map((p) => {
      const by = POLITIES[p].byEpoch ?? {};
      const key = Object.keys(by)
        .map(Number)
        .filter((y) => y <= e.ce)
        .sort((a, b) => b - a)[0];
      return [p, key === undefined ? POLITIES[p].en : by[key]];
    }),
  );
  resolved.push({
    ce: e.ce,
    be: e.be,
    approx: e.approx,
    event: e.event,
    own: ownIdx,
    over: overIdx,
    seats: liveSeats,
    names,
    src: e.src,
    note: e.note,
  });
}

for (let i = 0; i < resolved.length; i++) {
  const a = resolved[i];
  const b = geo.epochs[i];
  if (!b || a.ce !== b.ce) throw new Error(`m52-sync: epoch ${i} ce mismatch ${a.ce} vs ${b?.ce}`);
  if (JSON.stringify(a.own) !== JSON.stringify(b.own) || JSON.stringify(a.over) !== JSON.stringify(b.over)) {
    throw new Error(`m52-sync: epoch ${a.ce} polity indices changed — run full bun tools/bake/m52.ts`);
  }
}

geo.checked = "31 Oct 2026";
geo.zones = geo.zones.map((z, i) => ({ id: z.id, label: ZONES[i].label, km2: z.km2 }));
geo.epochs = resolved;

writeFileSync(ROOT + "public/geo/m52.json", JSON.stringify(geo));
console.log("updated public/geo/m52.json text fields");