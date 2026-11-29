// Still QA before any render:  bun cinema3d/stills.ts <storyboard.json> [1,5,9,13] [--gl=angle] [--wait-idle] [--tag=v1]
// Renders the given seconds of both formats (<id> and <id>-v) with the same GL as the final render into
// out/cinema3d/<id>/stills/<tag>/<comp>-<s>.jpg, prints the time per still and any browser or shader error.
import { mkdirSync } from "node:fs";
import { renderStill, selectComposition, type ChromiumOptions } from "@remotion/renderer";
import { flag, loadBoard, makeBundle, outDir, waitIdle } from "./lib";

const b = await loadBoard(Bun.argv[2]);
const secs = (Bun.argv[3] && !Bun.argv[3].startsWith("--") ? Bun.argv[3] : "1,5,9,13").split(",").map(Number);
const gl = flag("gl", "angle") as ChromiumOptions["gl"];
const comps = (flag("comps") ?? `${b.id},${b.id}-v`).split(",");
const dir = `${outDir(b.id)}stills/${flag("tag", "stills")}/`;
mkdirSync(dir, { recursive: true });
if (Bun.argv.includes("--wait-idle")) await waitIdle("stills");
const tb = performance.now();
const serveUrl = await makeBundle();
console.log(`bundle ${((performance.now() - tb) / 1000).toFixed(1)}s`);
const errors = new Set<string>();
const onBrowserLog = (l: { type: string; text: string }) => {
  if (l.type === "error" || /Shader Error|WebGLProgram|THREE\.|ERROR/.test(l.text)) errors.add(l.text.split("\n").slice(0, 12).join(" | ").slice(0, 1600));
};
for (const id of comps) {
  const composition = await selectComposition({ serveUrl, id, chromiumOptions: { gl } });
  for (const s of secs) {
    const t0 = performance.now();
    const out = `${dir}${id}-${s.toFixed(1)}.jpg`;
    await renderStill({ serveUrl, composition, onBrowserLog, frame: Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps)), output: out, imageFormat: "jpeg", jpegQuality: 90, chromiumOptions: { gl }, timeoutInMilliseconds: 180_000 });
    console.log(`${out} ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  }
}
if (errors.size) console.log(`BROWSER ERRORS:\n  ${[...errors].join("\n  ")}`);
console.log("stills done");
