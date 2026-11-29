// Wikimedia Commons photo fetcher (the collage styles and any real-photo insert): search by keyword or near a point, keep only free licences, download a
// size-limited copy and write the credits. Never use Google Images, stock sites or scraped photos.
//   bun commons.ts search "<keyword>" [--limit 8] [--take 3] [--width 1600] [--out photos]
//   bun commons.ts geo <lat> <lon> [--radius 5000] [--limit 8] [--take 3] [--width 1600] [--out photos]
// Allowed: public domain (PD-*), CC0, CC BY, CC BY-SA (any version). Rejected: NC, ND, GFDL-only, any unknown or
// missing licence, "fair use" / non-free, missing author for CC BY / BY-SA, non-photo files (SVG, PDF, video), and
// files Commons marks with personality rights or trademark restrictions (people as the subject, logos).
// Writes into --out: <slug>.jpg, photos.json (one entry per photo, with the on-screen credit), ATTRIBUTION.md
// (append), commons-log.json (every candidate with accept / reject and the reason).
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const API = "https://commons.wikimedia.org/w/api.php";
// Wikimedia asks every client to identify itself (https://meta.wikimedia.org/wiki/User-Agent_policy)
const UA = "openquok-documentary-animation-documentary-studio/1.0 (Agent Skill; https://www.openquok.com)";

type Meta = Record<string, { value: string } | undefined>;
type Page = { pageid: number; title: string; imageinfo?: { url: string; thumburl?: string; thumbwidth?: number; thumbheight?: number; descriptionurl: string; mime: string; extmetadata?: Meta }[] };
export type Photo = {
  slug: string; file: string; title: string; page: string; author: string; license: string; licenseUrl: string;
  kind: "pd" | "cc0" | "by" | "by-sa"; credit: string; width: number; height: number; description: string; date: string;
};

const strip = (html = "") =>
  html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

/** Licence decision from Commons extmetadata. */
export function licence(m: Meta): { ok: true; kind: Photo["kind"]; name: string; url: string } | { ok: false; reason: string } {
  const code = (m.License?.value ?? "").toLowerCase();
  const name = strip(m.LicenseShortName?.value);
  const url = strip(m.LicenseUrl?.value);
  const all = `${code} ${name} ${strip(m.UsageTerms?.value)}`.toLowerCase();
  if (m.NonFree?.value === "true" || /fair use|non-free|nonfree/.test(all)) return { ok: false, reason: "non-free / fair use" };
  if (/(^|[^a-z])(nc|nd)([^a-z]|$)|noncommercial|non-commercial|noderiv/.test(all)) return { ok: false, reason: `NC/ND licence (${name || code})` };
  if (/^(pd|public domain)|^pd-|^cc-pd/.test(code) || /^public domain/i.test(name)) return { ok: true, kind: "pd", name: name || "Public domain", url };
  if (/^cc0|cc-zero/.test(code) || /^cc0/i.test(name)) return { ok: true, kind: "cc0", name: name || "CC0", url };
  if (/^cc-by-sa-[\d.]+/.test(code)) return { ok: true, kind: "by-sa", name: name || code.toUpperCase(), url };
  if (/^cc-by-[\d.]+/.test(code)) return { ok: true, kind: "by", name: name || code.toUpperCase(), url };
  return { ok: false, reason: code || name ? `licence not allowed (${name || code})` : "no licence data" };
}

async function query(params: Record<string, string>): Promise<Page[]> {
  const u = new URL(API);
  for (const [k, v] of Object.entries({ action: "query", format: "json", formatversion: "2", prop: "imageinfo", iiprop: "url|mime|extmetadata", ...params })) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { "User-Agent": UA } });
  if (r.status === 429) throw new Error("Commons API 429: stop and try again later (no retry loop)");
  if (!r.ok) throw new Error(`Commons API ${r.status}`);
  const j = (await r.json()) as { query?: { pages?: Page[] } };
  return j.query?.pages ?? [];
}

// ASCII-safe slug from the title + the Commons page id, so names never collide
const slugify = (s: string, id: number) => `${s.replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "").normalize("NFKD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 48) || "commons"}-${id}`;

export async function fetchPhotos(o: { mode: "search"; q: string } | { mode: "geo"; lat: number; lon: number; radius: number }, opts: { limit: number; take: number; width: number; out: string }) {
  const base = { iiurlwidth: String(opts.width) };
  const pages =
    o.mode === "search"
      ? await query({ ...base, generator: "search", gsrsearch: `${o.q} filetype:bitmap`, gsrnamespace: "6", gsrlimit: String(opts.limit) })
      : await query({ ...base, generator: "geosearch", ggscoord: `${o.lat}|${o.lon}`, ggsradius: String(o.radius), ggsnamespace: "6", ggslimit: String(opts.limit) });
  mkdirSync(opts.out, { recursive: true });
  const log: { title: string; decision: string; reason: string }[] = [];
  const kept: Photo[] = [];
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    const m = ii.extmetadata ?? {};
    const reject = (reason: string) => log.push({ title: p.title, decision: "reject", reason });
    if (!/^image\/(jpeg|png|webp)$/.test(ii.mime)) { reject(`not a photo (${ii.mime})`); continue; }
    const restr = strip(m.Restrictions?.value).toLowerCase();
    if (/personality|trademark|insignia/.test(restr)) { reject(`restricted (${restr})`); continue; }
    const lic = licence(m);
    if (!lic.ok) { reject(lic.reason); continue; }
    // Artist is free text on Commons ("This photo was taken by X. Feel free to ..."): keep the name part
    let artist = strip(m.Artist?.value);
    const by = artist.match(/(?:taken|photographed|photo) by ([^.,;]+)/i);
    if (by) artist = by[1].trim();
    if (artist.length > 48) artist = artist.slice(0, 48).replace(/\s+\S*$/, "") + "…";
    const author = artist || (lic.kind === "pd" || lic.kind === "cc0" ? "Unknown" : "");
    if (!author) { reject("CC licence without an author to credit"); continue; }
    if (kept.length >= opts.take) { log.push({ title: p.title, decision: "skip", reason: "enough photos" }); continue; }
    const slug = slugify(p.title, p.pageid);
    const src = ii.thumburl ?? ii.url;
    const r = await fetch(src, { headers: { "User-Agent": UA } });
    if (!r.ok) { reject(`download ${r.status}`); continue; }
    const file = `${slug}.jpg`;
    await Bun.write(join(opts.out, file), await r.arrayBuffer());
    const photo: Photo = {
      slug, file, title: p.title.replace(/^File:/, ""), page: ii.descriptionurl, author: author.slice(0, 80), license: lic.name, licenseUrl: lic.url, kind: lic.kind,
      credit: `Photo: ${author.slice(0, 60)} · ${lic.name} · Wikimedia Commons`,
      width: ii.thumbwidth ?? 0, height: ii.thumbheight ?? 0, description: strip(m.ImageDescription?.value).slice(0, 240), date: strip(m.DateTimeOriginal?.value).slice(0, 40),
    };
    kept.push(photo);
    log.push({ title: p.title, decision: "accept", reason: lic.name });
  }
  // photos.json: merge by slug
  const pj = join(opts.out, "photos.json");
  const prev: Photo[] = (await Bun.file(pj).exists()) ? await Bun.file(pj).json() : [];
  const merged = [...prev.filter((x) => !kept.some((k) => k.slug === x.slug)), ...kept];
  await Bun.write(pj, JSON.stringify(merged, null, 2) + "\n");
  // ATTRIBUTION.md: append one block per new photo
  const am = join(opts.out, "ATTRIBUTION.md");
  const head = (await Bun.file(am).exists()) ? await Bun.file(am).text() : "# Photo credits (Wikimedia Commons)\n\nEvery photo below is shown with its credit line on screen and listed in the video description.\n";
  const blocks = kept
    .filter((k) => !head.includes(k.page))
    .map(
      (k) => `\n## ${k.title}\n- File page: ${k.page}\n- Author: ${k.author}\n- Licence: ${k.license}${k.licenseUrl ? ` (${k.licenseUrl})` : ""}\n- On-screen credit: ${k.credit}\n${k.kind === "by-sa" ? "- CC BY-SA: cropping, colour grading or filters make an adaptation; keep the licence link above in the description and say the photo was cropped / graded.\n" : ""}${k.kind === "by" ? "- CC BY: credit the author and link the licence; say if the photo was changed.\n" : ""}`,
    );
  await Bun.write(am, head + blocks.join(""));
  const lj = join(opts.out, "commons-log.json");
  const prevLog = (await Bun.file(lj).exists()) ? await Bun.file(lj).json() : [];
  await Bun.write(lj, JSON.stringify([...prevLog, { at: new Date().toISOString(), query: o, results: log }], null, 2) + "\n");
  return { kept, log };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const flag = (n: string, d: string) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : d; };
  const opts = { limit: Number(flag("--limit", "8")), take: Number(flag("--take", "3")), width: Number(flag("--width", "1600")), out: flag("--out", "photos") };
  const radius = Number(flag("--radius", "5000"));
  const [cmd, a, b] = args;
  let res;
  if (cmd === "search" && a) res = await fetchPhotos({ mode: "search", q: a }, opts);
  else if (cmd === "geo" && a && b) res = await fetchPhotos({ mode: "geo", lat: Number(a), lon: Number(b), radius }, opts);
  else {
    console.error('usage: bun commons.ts search "<keyword>" | geo <lat> <lon> [--radius m] [--limit n] [--take n] [--width px] [--out dir]');
    process.exit(2);
  }
  for (const l of res.log) console.log(`${l.decision.padEnd(7)} ${l.title}  (${l.reason})`);
  console.log(`${res.kept.length} photo(s) saved to ${opts.out}`);
}
