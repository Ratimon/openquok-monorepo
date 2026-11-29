// Contact sheet of the two renders:  bun cinema3d/sheet.ts <storyboard.json>
// Top: 8 frames of <id>.mp4 (4 x 2, 480x270 each); bottom: the same 8 moments of <id>-v.mp4 (240x427 each), each
// stamped with its second. Writes out/cinema3d/<id>/contact-sheet.jpg.
import { ffmpeg, loadBoard, outDir } from "./lib";

const b = await loadBoard(Bun.argv[2]);
const OUT = outDir(b.id);
const secs = Array.from({ length: 8 }, (_, i) => +(0.5 + (i * (b.seconds - 1)) / 7).toFixed(1));
const inputs: string[] = [];
const cells: string[] = [];
for (const [file, w, h] of [[`${b.id}.mp4`, 480, 270], [`${b.id}-v.mp4`, 240, 427]] as const)
  for (const s of secs) {
    const n = inputs.length / 4;
    inputs.push("-ss", String(s), "-i", OUT + file);
    cells.push(`[${n}:v]trim=end_frame=1,scale=${w}:${h}:flags=lanczos,drawbox=x=0:y=0:w=58:h=26:color=black@0.6:t=fill,drawtext=text='${s.toFixed(1)}s':x=6:y=4:fontsize=17:fontcolor=white[c${n}]`);
  }
const top = secs.map((_, i) => `[c${i}]`).join("") + `xstack=inputs=8:layout=0_0|480_0|960_0|1440_0|0_270|480_270|960_270|1440_270[top]`;
const bottom = secs.map((_, i) => `[c${i + 8}]`).join("") + `hstack=inputs=8[bot]`;
ffmpeg([...inputs, "-filter_complex", `${cells.join(";")};${top};${bottom};[top][bot]vstack=inputs=2[out]`, "-map", "[out]", "-frames:v", "1", "-q:v", "2", `${OUT}contact-sheet.jpg`]);
console.log(`${OUT}contact-sheet.jpg`);
