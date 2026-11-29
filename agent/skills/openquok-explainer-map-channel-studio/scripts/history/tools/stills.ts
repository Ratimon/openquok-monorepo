// Still QA before any render: bun tools/stills.ts <comp[,comp…]> <seconds[,seconds…]> [--clean]
//   e.g. TMPDIR=… nice -n 19 bun tools/stills.ts m50,m50-v 9,30
// Renders each composition at each scene second into out/stills/<comp>-<s>.jpg with the same GL as the final render,
// prints the time per still and every browser error (a missing font or asset shows up here).
import { mkdirSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const ROOT = new URL("..", import.meta.url).pathname;
const [compsArg, secsArg] = Bun.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!compsArg || !secsArg) throw new Error("usage: bun tools/stills.ts m50,m50-v 9,30 [--clean]");
const comps = compsArg.split(",");
const secs = secsArg.split(",").map(Number);
const inputProps = { clean: Bun.argv.includes("--clean") };
const chromiumOptions = { gl: "angle" as const };
const dir = ROOT + "out/stills/";
mkdirSync(dir, { recursive: true });
const t0 = performance.now();
const serveUrl = await bundle({ entryPoint: ROOT + "src/index.ts", publicDir: ROOT + "public" });
console.log(`bundle ${((performance.now() - t0) / 1000).toFixed(1)}s`);
const errors = new Set<string>();
const onBrowserLog = (l: { type: string; text: string }) => {
  if (l.type === "error") errors.add(l.text.split("\n").slice(0, 8).join(" | ").slice(0, 800));
};
for (const id of comps) {
  const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions });
  for (const s of secs) {
    const t = performance.now();
    const output = `${dir}${id}-${s}.jpg`;
    const frame = Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps));
    await renderStill({ serveUrl, composition, frame, output, inputProps, onBrowserLog, imageFormat: "jpeg", jpegQuality: 90, chromiumOptions, timeoutInMilliseconds: 120_000 });
    console.log(`${output} ${((performance.now() - t) / 1000).toFixed(1)}s`);
  }
}
if (errors.size) console.log(`BROWSER ERRORS:\n  ${[...errors].join("\n  ")}`);
console.log("stills done");
