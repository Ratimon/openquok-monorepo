#!/usr/bin/env bun
// style-draw.ts: the seeded draw behind references/NEW-STYLE.md ("design new directions"). It draws 3 new design directions
// + 1 wildcard for one channel, each from different values on 8 axes, and checks them against the book's own styles.
//
//   bun style-draw.ts --book pov --channel "<channel name>" --niche "<niche>" [--seed <text>] [--out directions.json]
//   bun style-draw.ts --check directions.json             re-run every rule after a hand edit (prints OK or problems)
//   bun style-draw.ts --from directions.json --redraw B,D  new draw for some keys, the others stay
//   bun style-draw.ts --list [axis]                       print the value lists
// Options: --stack svg,three (renderers the project really has; default = the book's own), --meta <dir> (folder with
// the book's design-dna data files; default = this script's folder).
//
// Seed: the channel name + the current time unless --seed is given, so two buyers with the same niche get different
// draws; the output prints the seed and the command that repeats the draw exactly.
// Rules (NEW-STYLE.md anti-duplication rules):
// - the 4 directions never share a value on any axis, and their 4 approaches come from 4 different families when the
//   book's renderer offers 4;
// - at least 2 of the 4 (always the wildcard D) use an approach that none of the book's styles uses;
// - closeness score: same approach = 2 points, same approach family = 1, every other shared axis = 1. Two directions
//   are too close at 3 points. A direction is too close to a book style at 3 points, counted on what the book's data
//   holds for that style (approach, palette logic, head font);
// - palettes: ink on background at least 4.5:1, no orange accent on a navy background, no red fill with a yellow
//   keyword (competitor signatures).
// Runs on macOS, Windows and Linux with Bun; reads only local files; writes only --out.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type Renderer = "svg" | "three" | "glsl" | "blender" | "photo" | "satellite";
export type Voice = "narrator" | "none" | "dialogue";
export type AxisId = "approach" | "palette" | "type" | "grid" | "motion" | "narrator" | "transition" | "caption";
export const AXES: AxisId[] = ["approach", "palette", "type", "grid", "motion", "narrator", "transition", "caption"];

/** One axis value. `label` is shown to the human; `do` tells the agent how to build it. */
export interface Value {
  id: string;
  label: string;
  do: string;
  /** puts words in the picture (never for a textless book) */
  text?: boolean;
  /** only for a textless book (captions without letters) */
  textless?: boolean;
  /** voice modes it works with (default: all) */
  voices?: Voice[];
  /** needs one of these renderers (default: any) */
  needs?: Renderer[];
}

export interface Approach {
  id: string;
  label: string;
  family: string;
  /** how to build it, per renderer that can */
  how: Partial<Record<Renderer, string>>;
  text?: boolean;
  /** false: cannot carry a recurring character cast */
  cast?: false;
}

// ---------------------------------------------------------------------------------------------------------------
// Axis value lists
// ---------------------------------------------------------------------------------------------------------------

export const APPROACHES: Approach[] = [
  { id: "flat-vector", label: "Flat Vector", family: "flat", how: { svg: "flat SVG shapes, no texture, 0 or 2 px outlines" } },
  { id: "editorial-grain", label: "Editorial Grain", family: "flat", how: { svg: "flat shapes + 6-10 % film grain (feTurbulence overlay), shadows drawn as shapes, 4-5 colours" } },
  { id: "bauhaus-geometric", label: "Bauhaus Geometric", family: "flat", how: { svg: "build every figure and prop from circles, half circles, squares and triangles only" } },
  { id: "sticker", label: "Sticker", family: "flat", how: { svg: "every object is a die-cut sticker: 10-14 px white border, small drop shadow, 2-4 deg tilt" } },
  { id: "low-poly", label: "Low Poly", family: "flat", how: { svg: "triangulated facets, 2-3 shade steps per colour", three: "low-poly geometry with flatShading, MeshLambertMaterial", blender: "low-poly mesh, flat shading" } },
  { id: "paper-collage", label: "Paper Collage", family: "craft", how: { svg: "layered cut paper, 2-4 px offset shadows, torn edges (feTurbulence + feDisplacementMap), paper grain", three: "thin paper planes with thickness, soft contact shadows", blender: "paper-craft: solidified planes, paper material with fibre bump" } },
  { id: "cardboard-craft", label: "Cardboard Craft", family: "craft", how: { svg: "corrugated cardboard texture, masking-tape labels, marker outlines", blender: "cardboard material with corrugation bump, tape strips" } },
  { id: "textile", label: "Textile", family: "craft", how: { svg: "stitched dashed outlines, woven pattern fills, felt edges", three: "fabric normal map, fuzzy rim light", blender: "felt or knit material, fuzz from noise bump" } },
  { id: "clay-soft-3d", label: "Clay Soft 3D", family: "craft", how: { three: "rounded geometry, roughness 0.9, fingerprint bump, warm soft light, stepped at 12 fps", blender: "clay material with fingerprint noise, stepped at 12 fps" } },
  { id: "carved-material", label: "Carved Material", family: "craft", how: { three: "carved wood or stone material with chisel-mark normal map", blender: "carved wood, stone or bronze material, chisel marks in the bump" } },
  { id: "print-texture", label: "Print Texture", family: "print", how: { svg: "2-3 inks with multiply blend, halftone dots, 1-2 px misregistration", glsl: "halftone + misregistration shader on the surfaces" } },
  { id: "xerox-zine", label: "Xerox Zine", family: "print", how: { svg: "high-contrast photocopy texture, cut-out letter shapes, staples and tape" } },
  { id: "cyanotype", label: "Cyanotype", family: "print", how: { svg: "Prussian-blue field, white photogram silhouettes, sun-faded edges", glsl: "cyanotype tone map: shadows Prussian blue, lights paper white" } },
  { id: "scratchboard", label: "Scratchboard", family: "print", how: { svg: "black field, white hatched scratch lines (engraving feel), no fills" } },
  { id: "comic-halftone", label: "Comic Halftone", family: "print", how: { svg: "ink outlines, Ben-Day dot fills, speed lines, panel borders" } },
  { id: "mural", label: "Mural", family: "print", how: { svg: "flat ochre and earth fields, no perspective, figures in rows, gold accents; no sacred images" } },
  { id: "stained-glass", label: "Stained Glass", family: "print", how: { svg: "6-8 px dark lead lines, translucent glowing cells", glsl: "Voronoi cells with lead lines", blender: "glass panes in lead frames, backlit" } },
  { id: "line-doodle", label: "Line Doodle", family: "drawn", how: { svg: "one hand-drawn line weight, 2 px line boil, plain ground" } },
  { id: "chalk", label: "Chalk", family: "drawn", how: { svg: "chalk or crayon strokes (feTurbulence mask), dusty board ground", three: "toon shading with a chalk texture" } },
  { id: "painterly", label: "Painterly", family: "drawn", how: { svg: "watercolour wash: feTurbulence + feDisplacementMap edges, pigment pooling at the rims", glsl: "watercolour shader (edge darkening, paper grain)", three: "painterly shader material", blender: "NPR painterly shader or Grease Pencil strokes" } },
  { id: "blueprint", label: "Blueprint", family: "drawn", how: { svg: "grid ground, thin lines, dimension arrows, hatching", three: "EdgesGeometry lines on a grid, no shading", blender: "Freestyle lines + flat blueprint material" } },
  { id: "contour-lines", label: "Contour Lines", family: "drawn", cast: false, how: { svg: "everything drawn with offset iso-lines", glsl: "iso-line shader from height or distance", blender: "contour shader (math nodes on height)" } },
  { id: "ui-mock", label: "UI Mock", family: "screen", text: true, how: { svg: "the world is app UI: windows, notifications, buttons, a cursor" } },
  { id: "ascii-terminal", label: "ASCII Terminal", family: "screen", text: true, how: { svg: "monospace character art, phosphor glow, scanlines" } },
  { id: "glitch", label: "Glitch", family: "screen", how: { svg: "RGB split, slice offsets, block datamosh on the beats", glsl: "RGB split + slice displacement shader" } },
  { id: "pixel", label: "Pixel", family: "screen", how: { svg: "draw on a 160x284 (9:16) or 284x160 (16:9) grid, upscale nearest-neighbour, 16 colours", three: "render at 1/6 size, nearest-neighbour upscale" } },
  { id: "archival-film", label: "Archival Film", family: "screen", how: { svg: "grain, gate weave, vignette, dust, sepia or black and white, intertitle cards", glsl: "film grain, flicker and gate-weave pass" } },
  { id: "neon-glow", label: "Neon Glow", family: "light", how: { svg: "glowing strokes on near-black (stacked blur)", three: "emissive materials + bloom", blender: "emission shaders + bloom" } },
  { id: "silhouette", label: "Silhouette", family: "light", how: { svg: "black silhouettes on a backlit gradient, multiplane depth", blender: "backlit silhouettes, volumetric haze" } },
  { id: "sand-lightbox", label: "Sand Lightbox", family: "light", how: { svg: "grainy sand shapes on a warm light table, shapes morph by wiping", glsl: "sand grain shader on a light-table glow" } },
  { id: "photo-cutout", label: "Photo Cutout", family: "photo", cast: false, how: { photo: "free-licence photos (scripts/commons.ts) or the buyer's own, cut out with a white border, drawn overlays on top" } },
  { id: "satellite-photo", label: "Satellite Photo", family: "photo", cast: false, how: { satellite: "NASA GIBS imagery basemap with drawn overlays" } },
  { id: "kinetic-type", label: "Kinetic Type", family: "type", text: true, cast: false, how: { svg: "type is the picture: words build, scale and stack on the beat" } },
  { id: "infographic", label: "Infographic", family: "diagram", cast: false, how: { svg: "icons, arrows, charts and labels", three: "3D charts and labelled arrows", blender: "labelled diagram objects, arrows, section planes" } },
  { id: "isometric", label: "Isometric", family: "diagram", how: { svg: "30 deg isometric grid, miniature world", three: "orthographic camera at isometric angles", blender: "orthographic camera at isometric angles" } },
  { id: "toon-3d", label: "3D ", family: "3d", how: { three: "MeshToonMaterial with 3 steps + inverted-hull outline", blender: "toon shader + Freestyle outline" } },
  { id: "voxel", label: "Voxel", family: "3d", how: { three: "instanced cubes on a voxel grid", blender: "voxel remesh or instanced cubes" } },
  { id: "photoreal-3d", label: "3D ", family: "3d", how: { three: "PBR materials + HDR environment", blender: "Cycles PBR with CC0 HDRI" } },
  { id: "glossy-toy", label: "Glossy Toy", family: "3d", how: { three: "clearcoat plastic, softbox reflections", blender: "glossy vinyl material, strip lights" } },
  { id: "white-model", label: "White Model", family: "3d", how: { three: "all-white matte materials, strong ambient occlusion, one accent colour", blender: "white clay render, AO, one accent colour" } },
  { id: "x-ray", label: "X Ray", family: "3d", how: { three: "fresnel ghost shells + solid inner parts", glsl: "thermal or x-ray tone map", blender: "translucent shells, inner parts solid, thermal ramp" } },
  { id: "diorama-miniature", label: "Diorama Miniature", family: "3d", how: { three: "miniature set, strong tilt-shift depth of field", blender: "miniature set, tilt-shift depth of field" } },
];

/** Palette logics: the hex values are drawn from a seeded hue inside each logic (makePalette). */
export const PALETTES: (Value & { tone: "light" | "dark" | "mid" })[] = [
  { id: "dark-one-neon", tone: "dark", label: "Dark One Neon", do: "near-black tinted ground, greys for everything, ONE neon accent for the thing to look at" },
  { id: "night-muted", tone: "dark", label: "Night Muted", do: "dark desaturated ground, muted accents, no pure white" },
  { id: "complementary-split", tone: "dark", label: "Complementary Split", do: "deep coloured ground, two accents on the opposite side of the colour wheel" },
  { id: "duotone", tone: "dark", label: "Duotone", do: "everything is a tint or shade of two hues; photos and shapes go through the same duotone map" },
  { id: "pastel-soft", tone: "light", label: "Pastel Soft", do: "light pastel ground, 3 pastel accents, soft dark ink (not black)" },
  { id: "mono-spot", tone: "light", label: "Mono Spot", do: "off-white ground, black ink, grey support, one spot colour" },
  { id: "riso-two-ink", tone: "light", label: "Riso Two Ink", do: "cream paper, two inks; where they overlap they multiply into a third colour" },
  { id: "earth-natural", tone: "light", label: "Earth Natural", do: "kraft, clay, olive, ochre; low saturation, warm" },
  { id: "primary-bold", tone: "light", label: "Primary Bold", do: "near-white ground, three strong colours spaced round the wheel, black ink" },
  { id: "analogous-gradient", tone: "light", label: "Analogous Gradient", do: "colours within 60 deg of one hue; ground is a soft 2-stop gradient" },
  { id: "monochrome-tonal", tone: "light", label: "Monochrome Tonal", do: "one hue in five values; contrast comes from value only" },
  { id: "candy-high-key", tone: "mid", label: "Candy High Key", do: "saturated mid-tone ground (not white), dark ink, white and one contrasting accent" },
];

/** Thai + Latin font pairs; every family is on Google Fonts with the Thai subset (SIL OFL, commercial use OK). */
export const TYPES: (Value & { head: string; body: string })[] = [
  { id: "inter-source", head: "Inter", body: "Source Sans 3", label: "  + ", do: "Inter 700 headlines, Source Sans 3 400/600 body" },
  { id: "prompt-plexlooped", head: "Prompt", body: "IBM Plex Sans Thai Looped", label: " + ", do: "Prompt 800 headlines, IBM Plex Sans Thai Looped 500 body" },
  { id: "chonburi-anuphan", head: "Chonburi", body: "Anuphan", label: " + ", do: "Chonburi 400 (one weight) headlines, Anuphan 500 body" },
  { id: "sriracha-mitr", head: "Sriracha", body: "Mitr", label: " + ", do: "Sriracha 400 (one weight) headlines, Mitr 500 body" },
  { id: "itim-kodchasan", head: "Itim", body: "Kodchasan", label: " + ", do: "Itim 400 (one weight) headlines, Kodchasan 500 body" },
  { id: "chakra-baijamjuree", head: "Chakra Petch", body: "Bai Jamjuree", label: " + ", do: "Chakra Petch 700 headlines, Bai Jamjuree 500 body" },
  { id: "charmonman-pridi", head: "Charmonman", body: "Pridi", label: " + ", do: "Charmonman 700 headlines (large sizes only), Pridi 400 body" },
  { id: "trirong-krub", head: "Trirong", body: "Krub", label: " + ", do: "Trirong 700 headlines, Krub 500 body" },
  { id: "pattaya-k2d", head: "Pattaya", body: "K2D", label: " + ", do: "Pattaya 400 (one weight) headlines, K2D 500 body" },
  { id: "fahkwang-niramit", head: "Fahkwang", body: "Niramit", label: " + ", do: "Fahkwang 600 headlines, Niramit 500 body" },
  { id: "noto-weights", head: "Noto Sans Thai", body: "Noto Sans Thai", label: "Noto Weights", do: "Noto Sans Thai 900 headlines, Noto Sans Thai 400 body; contrast from weight only" },
  { id: "taviraj-athiti", head: "Taviraj", body: "Athiti", label: " + ", do: "Taviraj 600 headlines, Athiti 500 body" },
  { id: "mali-koho", head: "Mali", body: "KoHo", label: " + ", do: "Mali 700 headlines, KoHo 500 body" },
  { id: "thasadith-notoserif", head: "Thasadith", body: "Noto Serif Thai", label: " + ", do: "Thasadith 700 headlines, Noto Serif Thai 400 body" },
  { id: "playpen-maitree", head: "Playpen Sans Thai", body: "Maitree", label: " + ", do: "Playpen Sans Thai 700 headlines, Maitree 400 body" },
  { id: "charm-plex", head: "Charm", body: "IBM Plex Sans Thai", label: "- + ", do: "Charm 700 headlines (large sizes only), IBM Plex Sans Thai 500 body" },
];

export const GRIDS: Value[] = [
  { id: "center-stage", label: "Center Stage", do: "one subject centred, headline band in the top 18 %, caption in the lower third" },
  { id: "split-half", label: "Split Half", do: "two halves (9:16 top/bottom, 16:9 left/right), each side one colour and one idea" },
  { id: "text-column", label: "Text Column", do: "text lives in one third (16:9 left, 9:16 top), picture in the rest" },
  { id: "full-bleed-lower", label: "Full Bleed Lower", do: "full-bleed picture, a lower-third caption bar" },
  { id: "card-stack", label: "Card Stack", do: "content on stacked cards that slide in; 2-3 cards visible" },
  { id: "comic-panels", label: "Comic Panels", do: "2-4 panels per frame with gutters; the panel layout changes per beat" },
  { id: "phone-frame", label: "Phone Frame", do: "content inside a phone or app frame; the world around it stays quiet" },
  { id: "radial-focus", label: "Radial Focus", do: "subject in a circle or iris, labels placed round it" },
  { id: "timeline-rail", label: "Timeline Rail", do: "a rail (vertical in 9:16, horizontal in 16:9) with nodes; the camera travels along it" },
  { id: "big-number", label: "Big Number", do: "one number or word fills 60 % of the frame, a small context line" },
  { id: "letterbox", label: "Letterbox", do: "2.39:1 picture with bars; captions and labels live in the bars" },
  { id: "tabletop", label: "Tabletop", do: "top-down desk or table; objects slide in from the edges" },
  { id: "module-grid", label: " 6 ", do: "2x3 modules; one module lights up per beat" },
  { id: "frame-in-frame", label: "Frame In Frame", do: "a frame, window or TV inside the scene holds the content" },
];

export const MOTIONS: Value[] = [
  { id: "stepped-twos", label: " 2  ", do: "animate on twos (12 fps), hold key poses" },
  { id: "spring-overshoot", label: "Spring Overshoot", do: "everything enters with a spring (about 10 % overshoot) and settles" },
  { id: "slow-drift", label: "Slow Drift", do: "3-5 depth layers drift slowly; the camera is never fully still" },
  { id: "snap-zoom", label: "Snap Zoom", do: "hard cuts + punch-in zooms on the beat words" },
  { id: "line-draw", label: "Line Draw", do: "strokes draw on (stroke-dashoffset), fills follow" },
  { id: "squash-stretch", label: "Squash Stretch", do: "rubber-hose squash and stretch, anticipation before every move" },
  { id: "tick-cadence", label: "Tick Cadence", do: "elements arrive one by one on a steady tick" },
  { id: "mechanical", label: "Mechanical", do: "linear moves with hard stops, conveyor feel" },
  { id: "boil-jitter", label: "Boil Jitter", do: "2-3 px line boil at 8 fps on every hold" },
  { id: "stop-motion", label: " 8 ", do: "8 fps with a tiny random rotation and offset per frame" },
  { id: "morph-flow", label: "Morph Flow", do: "shapes morph into the next shape, almost no cuts" },
  { id: "dolly-3d", label: " 3 ", do: "slow camera dolly or orbit through real 3D space", needs: ["three", "blender", "satellite"] },
];

export const NARRATORS: Value[] = [
  { id: "unseen-narrator", label: "Unseen Narrator", do: "voice only; the captions carry the rhythm", voices: ["narrator"] },
  { id: "corner-host", label: "Corner Host", do: "a small host figure in a corner reacts to every beat" },
  { id: "second-person", label: "Second Person", do: "the viewer is the main character; lines say \"you\"", voices: ["narrator", "none"] },
  { id: "chat-thread", label: "Chat Thread", do: "the story runs as message bubbles", text: true },
  { id: "object-speaks", label: "Object Speaks", do: "the subject speaks in first person", voices: ["narrator", "dialogue"] },
  { id: "field-notes", label: "Field Notes", do: "dated notebook entries appear as handwriting", text: true, voices: ["narrator", "none"] },
  { id: "news-desk", label: "News Desk", do: "anchor framing, name strap, ticker", text: true, voices: ["narrator", "dialogue"] },
  { id: "game-show", label: "Game Show", do: "host, rounds and a scoreboard" },
  { id: "sports-commentary", label: "Sports Commentary", do: "play-by-play over the action, replay of the key moment", voices: ["narrator", "dialogue"] },
  { id: "thought-bubbles", label: "Thought Bubbles", do: "inner monologue as thought bubbles", voices: ["none", "dialogue"] },
  { id: "cctv-found", label: "Cctv Found", do: "found-footage or CCTV framing with a running timestamp", voices: ["narrator", "none"] },
  { id: "letter-diary", label: "Letter Diary", do: "the script is a letter or diary read aloud", voices: ["narrator"] },
  { id: "countdown", label: "Countdown", do: "a timer or countdown drives the clip" },
  { id: "teacher-hand", label: "Teacher Hand", do: "a drawn hand points, writes and moves things", voices: ["narrator", "none"] },
  { id: "documentary-cards", label: "Documentary Cards", do: "documentary name cards for every character or object", text: true, voices: ["narrator", "dialogue"] },
];

export const TRANSITIONS: Value[] = [
  { id: "paper-tear", label: "Paper Tear", do: "the frame tears along a rough edge to reveal the next" },
  { id: "ink-bleed", label: "Ink Bleed", do: "ink blooms from one point and becomes the next scene" },
  { id: "pixel-dissolve", label: "Pixel Dissolve", do: "blocks dissolve in a random order" },
  { id: "iris-shape", label: "Iris Shape", do: "iris in or out in the shape of the next subject" },
  { id: "page-flip", label: "Page Flip", do: "the frame turns like a page" },
  { id: "match-cut", label: "Match Cut", do: "a shape in this scene becomes the same shape in the next" },
  { id: "whip-pan", label: "Whip Pan", do: "fast pan with motion blur, about 0.3 s" },
  { id: "slot-roll", label: "Slot Roll", do: "scenes roll vertically like slot reels and lock" },
  { id: "fold-unfold", label: "Fold Unfold", do: "the frame folds like paper and unfolds as the next" },
  { id: "light-leak", label: "Light Leak", do: "a warm light leak flashes across the cut" },
  { id: "stamp-slam", label: "Stamp Slam", do: "a stamp slams on, the next scene appears under it" },
  { id: "blinds", label: "Blinds", do: "venetian-blind slats flip to the next scene" },
  { id: "scanline-wipe", label: "Scanline Wipe", do: "a bright scan line wipes the frame" },
  { id: "object-wipe", label: "Object Wipe", do: "a prop crosses the frame and wipes to the next" },
  { id: "zoom-through", label: "Zoom Through", do: "zoom through a letter or hole into the next scene", text: true },
  { id: "rewind-scrub", label: "Rewind Scrub", do: "a quick rewind scrub, then play forward into the next" },
];

export const CAPTIONS: Value[] = [
  { id: "karaoke-word", label: "Karaoke Word", do: "word-by-word: the spoken word turns accent colour", text: true },
  { id: "sticker-caption", label: "Sticker Caption", do: "die-cut sticker caption, white border, 2-4 deg tilt", text: true },
  { id: "lower-third-bar", label: "Lower Third Bar", do: "solid bar with an accent stripe on the left", text: true },
  { id: "speech-bubble", label: "Speech Bubble", do: "caption in a bubble that points at the speaker or subject", text: true },
  { id: "marker-tape", label: "Marker Tape", do: "handwritten marker on a strip of masking tape", text: true },
  { id: "keyword-giant", label: "Keyword Giant", do: "one keyword huge, the rest of the line small above it", text: true },
  { id: "typewriter-line", label: "Typewriter Line", do: "monospace line typed out with a caret", text: true },
  { id: "boxed-keyword", label: "Boxed Keyword", do: "2-line block, the keyword boxed in the accent colour", text: true },
  { id: "callout-labels", label: "Callout Labels", do: "captions attached to objects with leader lines", text: true },
  { id: "stamp-words", label: "Stamp Words", do: "the key fact is stamped on, rotated, with ink texture", text: true },
  { id: "ticker-strip", label: "Ticker Strip", do: "a continuous ticker strip; the current phrase stops in the centre", text: true },
  { id: "icon-bubble", label: "Icon Bubble", do: "pictograms in a bubble instead of words", textless: true },
  { id: "ring-arrow", label: "Ring Arrow", do: "a highlight ring and arrow on the thing being named", textless: true },
  { id: "colour-key", label: "Colour Key", do: "each idea owns one colour; objects glow in it when named", textless: true },
  { id: "reaction-stamps", label: "Reaction Stamps", do: "letter-free reaction stamps (check, cross, heart, shock lines)", textless: true },
];

const LISTS: Record<Exclude<AxisId, "approach">, Value[]> = {
  palette: PALETTES, type: TYPES, grid: GRIDS, motion: MOTIONS, narrator: NARRATORS, transition: TRANSITIONS, caption: CAPTIONS,
};

// ---------------------------------------------------------------------------------------------------------------
// Book catalogue: every style of every book, tagged with its rendering approach (":palette" only where the book's
// data files hold no colours). Colours and fonts come from the book's own data file at run time (META).
// ---------------------------------------------------------------------------------------------------------------

export interface Book {
  name: string;
  /** renderers the book's project ships for the picture itself (overlays aside) */
  stack: Renderer[];
  voice: Voice;
  /** recurring character cast: approaches that cannot carry one are skipped */
  cast?: boolean;
  /** no words or numerals inside the picture (multi-language dubbing) */
  textless?: boolean;
  styles: string;
}

export const BOOKS: Record<string, Book> = {
  story: {
    name: "Storytelling 50", stack: ["svg", "photo"], voice: "narrator",
    styles: "s01:flat-vector s02:infographic s03:flat-vector s04:line-doodle s05:line-doodle s06:paper-collage s07:ui-mock s08:infographic s09:kinetic-type s10:infographic s11:infographic s12:photo-cutout s13:infographic s14:painterly s15:comic-halftone s16:infographic s17:infographic s18:painterly s19:flat-vector s20:archival-film s22:photo-cutout s23:photo-cutout s24:kinetic-type s25:print-texture s26:photo-cutout s27:photo-cutout s28:infographic s29:mural s30:ui-mock s31:infographic s32:archival-film s33:photo-cutout s34:comic-halftone s35:clay-soft-3d s36:silhouette s37:isometric s38:archival-film s39:neon-glow s40:kinetic-type s41:photo-cutout s42:paper-collage s43:pixel s44:infographic s45:stained-glass s46:textile s47:flat-vector s48:print-texture s49:flat-vector s50:archival-film s51:paper-collage s52:flat-vector s21:line-doodle:mono-spot",
  },
  map: {
    name: "Story Map 56 Styles", stack: ["svg", "three", "glsl", "photo", "satellite"], voice: "narrator",
    styles: "m01:photoreal-3d m02:line-doodle m03:print-texture m04:flat-vector m05:infographic m06:flat-vector m07:photoreal-3d m08:print-texture m09:blueprint m10:neon-glow m11:print-texture m12:paper-collage m13:neon-glow m14:neon-glow m15:painterly m16:infographic m17:isometric m18:painterly m19:chalk m20:kinetic-type m21:ui-mock m22:flat-vector m23:flat-vector m24:infographic m25:flat-vector m26:flat-vector m27:flat-vector m28:satellite-photo m29:satellite-photo m30:satellite-photo m31:satellite-photo m32:satellite-photo m33:satellite-photo m34:satellite-photo m35:satellite-photo m36:satellite-photo m37:satellite-photo m38:satellite-photo m39:satellite-photo m40:satellite-photo m41:satellite-photo m42:satellite-photo m43:satellite-photo m44:photo-cutout m49:photoreal-3d m50:sticker m51:ui-mock m52:print-texture m53:painterly m54:flat-vector m55:satellite-photo m56:carved-material m57:painterly m58:painterly m59:infographic m60:satellite-photo look-pastel:flat-vector look-flag:flat-vector look-clay:clay-soft-3d look-kawaii:sticker look-crayon:chalk look-lowpoly:low-poly look-pixel:pixel look-comic:comic-halftone look-glass:ui-mock look-cloud:photoreal-3d look-felt:textile look-contour:contour-lines",
  },
  pov: {
    name: "POV Cartoon Shorts", stack: ["svg"], voice: "none", cast: true,
    styles: "p01:flat-vector p02:flat-vector p03:flat-vector p04:line-doodle p05:comic-halftone p06:flat-vector p07:flat-vector p08:flat-vector p09:flat-vector p10:flat-vector p11:flat-vector p12:ui-mock p13:flat-vector p14:flat-vector",
  },
  duo: {
    name: "Duo Toon Shorts", stack: ["svg"], voice: "dialogue", cast: true,
    styles: "d01:flat-vector d02:flat-vector d03:flat-vector d04:flat-vector d05:flat-vector d06:flat-vector d07:flat-vector d08:flat-vector d09:flat-vector d10:flat-vector d11:flat-vector d12:flat-vector d13:flat-vector d14:flat-vector",
  },
  "3d": {
    name: "3D Explainer", stack: ["three", "glsl"], voice: "narrator",
    styles: "e01:x-ray e02:clay-soft-3d e03:blueprint e04:glossy-toy e05:low-poly e06:toon-3d e07:white-model e08:x-ray e09:isometric e10:neon-glow e11:paper-collage e12:chalk e13:x-ray e14:infographic e15:glossy-toy e16:infographic e17:painterly e18:voxel",
  },
  "blender-eng": {
    name: "Blender Engineering", stack: ["blender"], voice: "narrator",
    styles: "g01:white-model g02:blueprint g03:x-ray g04:diorama-miniature g05:white-model g06:photoreal-3d g07:x-ray g08:neon-glow g09:photoreal-3d",
  },
  "blender-sculpt": {
    name: "Blender Sculpt", stack: ["blender"], voice: "narrator", cast: true,
    styles: "s01:clay-soft-3d s02:glossy-toy s03:glossy-toy s04:carved-material s05:carved-material s06:textile s07:low-poly s08:photoreal-3d",
  },
  doodle: {
    name: "Doodle White-cap", stack: ["svg"], voice: "narrator", cast: true,
    styles: "doodle:line-doodle:mono-spot",
  },
  multilang: {
    name: "Long-form Multi-language", stack: ["svg"], voice: "narrator", textless: true,
    styles: "",
  },
};

export interface BookStyle {
  id: string;
  name?: string;
  approach: string;
  palette?: string;
  head?: string;
}

// ---------------------------------------------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------------------------------------------

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const wrap = (h: number) => ((h % 360) + 360) % 360;

export function hsl(h: number, s: number, l: number): string {
  s = clamp(s / 100);
  l = clamp(l / 100);
  const k = (n: number) => (n + wrap(h) / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`.toUpperCase();
}

export function toHsl(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return Math.round(((x + 0.05) / (y + 0.05)) * 10) / 10;
}

export interface Hex { bg: string; ink: string; primary: string; accent: string; highlight: string }

const inRange = (h: number, a: number, b: number) => (a <= b ? h >= a && h <= b : h >= a || h <= b);

/** House bans (competitor signatures from the reference breakdowns): orange on navy, red fill + yellow keyword. */
export function paletteBans(p: Hex): string[] {
  const out: string[] = [];
  const [bh, bs, bl] = toHsl(p.bg);
  const navy = inRange(bh, 200, 250) && bs > 25 && bl < 32;
  const isOrange = (c: string) => { const [h, s, l] = toHsl(c); return inRange(h, 14, 42) && s > 60 && l > 35 && l < 75; };
  const isRed = (c: string) => { const [h, s, l] = toHsl(c); return inRange(h, 350, 10) && s > 60 && l > 30 && l < 62; };
  const isYellow = (c: string) => { const [h, s, l] = toHsl(c); return inRange(h, 45, 62) && s > 70 && l > 45; };
  if (navy && [p.primary, p.accent, p.highlight].some(isOrange)) out.push("orange accent on a navy background");
  if ([p.primary, p.accent].some(isRed) && [p.highlight, p.accent].some(isYellow)) out.push("red fill with a yellow keyword");
  return out;
}

/** Seeded palette inside one palette logic; ink is pushed until it reaches 4.5:1 on the background. */
export function makePalette(logic: string, rnd: () => number): Hex {
  const h = Math.floor(rnd() * 360);
  const j = (n: number) => (rnd() - 0.5) * 2 * n;
  const h2 = wrap(h + 90 + rnd() * 180);
  let p: Hex;
  switch (logic) {
    case "dark-one-neon":
      p = { bg: hsl(h, 25 + j(8), 8), ink: hsl(h, 10, 92), primary: hsl(h, 8, 52), accent: hsl(h2, 95, 58), highlight: hsl(h2, 90, 76) };
      break;
    case "night-muted":
      p = { bg: hsl(h, 30, 13), ink: hsl(h, 18, 86), primary: hsl(h + 30, 28, 52), accent: hsl(h + 180, 32, 62), highlight: hsl(h + 60, 40, 72) };
      break;
    case "complementary-split":
      p = { bg: hsl(h, 55, 20), ink: hsl(h, 20, 95), primary: hsl(h + 150, 75, 60), accent: hsl(h + 210, 75, 62), highlight: hsl(h + 180, 80, 76) };
      break;
    case "duotone":
      p = { bg: hsl(h, 60, 16), ink: hsl(h2, 70, 86), primary: hsl((h + h2) / 2, 45, 45), accent: hsl(h2, 70, 62), highlight: hsl(h2, 80, 76) };
      break;
    case "pastel-soft":
      p = { bg: hsl(h, 60, 94), ink: hsl(h + 200, 30, 22), primary: hsl(h + 120, 55, 76), accent: hsl(h + 240, 60, 76), highlight: hsl(h + 60, 70, 80) };
      break;
    case "mono-spot":
      p = { bg: hsl(h, 12, 95), ink: hsl(h, 10, 10), primary: hsl(h, 6, 45), accent: hsl(h2, 85, 48), highlight: hsl(h2, 80, 86) };
      break;
    case "riso-two-ink": {
      const a = hsl(h, 85, 52), b = hsl(h + 150 + j(30), 80, 42);
      p = { bg: hsl(42 + j(8), 45, 92), ink: hsl(h + 150, 60, 18), primary: a, accent: b, highlight: hsl((h + h + 150) / 2, 55, 32) };
      break;
    }
    case "earth-natural": {
      const e = 20 + rnd() * 50;
      p = { bg: hsl(e + 10, 35, 82), ink: hsl(e, 30, 14), primary: hsl(e - 10, 55, 44), accent: hsl(e + 50, 35, 36), highlight: hsl(e + 25, 70, 58) };
      break;
    }
    case "primary-bold":
      p = { bg: hsl(h, 20, 96), ink: hsl(h, 20, 8), primary: hsl(h, 85, 48), accent: hsl(h + 120, 85, 42), highlight: hsl(h + 240, 85, 55) };
      break;
    case "analogous-gradient":
      p = { bg: hsl(h, 40, 90), ink: hsl(h + 20, 50, 16), primary: hsl(h, 70, 52), accent: hsl(h + 30, 75, 50), highlight: hsl(h + 60, 80, 64) };
      break;
    case "monochrome-tonal":
      p = { bg: hsl(h, 35, 92), ink: hsl(h, 50, 14), primary: hsl(h, 50, 38), accent: hsl(h, 60, 58), highlight: hsl(h, 70, 78) };
      break;
    case "candy-high-key":
      p = { bg: hsl(h, 80, 62), ink: hsl(h, 40, 9), primary: hsl(h, 30, 98), accent: hsl(h + 150, 85, 30), highlight: hsl(h + 60, 95, 72) };
      break;
    default:
      throw new Error(`unknown palette logic ${logic}`);
  }
  // push the ink away from the background until it reads
  const dark = luminance(p.bg) < 0.25;
  for (let i = 0; i < 20 && contrast(p.ink, p.bg) < 4.5; i++) {
    const [ih, is, il] = toHsl(p.ink);
    p.ink = hsl(ih, is, dark ? il + 4 : il - 4);
  }
  return p;
}

/** Palette logic of a book style's colour list (first colour = background). A heuristic, good enough to compare. */
export function classifyPalette(colors: string[]): string | undefined {
  const cs = colors.filter((c) => /^#[0-9a-f]{6}$/i.test(c));
  if (cs.length < 3) return undefined;
  const [bh, bs, bl] = toHsl(cs[0]);
  const rest = cs.slice(1).map(toHsl);
  const vivid = rest.filter(([, s, l]) => s > 45 && l > 20 && l < 85);
  const spread = (xs: number[][]) => {
    if (xs.length < 2) return 0;
    const hs = xs.map((x) => x[0]).sort((a, b) => a - b);
    let gap = 360 - hs[hs.length - 1] + hs[0];
    for (let i = 1; i < hs.length; i++) gap = Math.max(gap, hs[i] - hs[i - 1]);
    return 360 - gap;
  };
  if (bl < 22) {
    if (vivid.length === 0) return "night-muted";
    if (vivid.length === 1) return "dark-one-neon";
    if (spread(vivid) <= 60) return bs > 35 ? "duotone" : "dark-one-neon";
    return spread(vivid) >= 120 ? "complementary-split" : "night-muted";
  }
  if (bs > 45 && bl >= 30 && bl <= 80) return "candy-high-key";
  if (bl > 80) {
    if (vivid.length === 0) {
      const pastel = rest.filter(([, s, l]) => s > 30 && l >= 70).length;
      if (pastel >= 2) return "pastel-soft";
      return spread(rest.filter(([, s]) => s > 15)) <= 40 ? "monochrome-tonal" : "earth-natural";
    }
    if (vivid.length === 1) return "mono-spot";
    if (vivid.length === 2 && inRange(bh, 30, 60)) return "riso-two-ink";
    if (spread(vivid) <= 60) return "analogous-gradient";
    const muted = vivid.every(([, s]) => s < 65);
    if (muted && vivid.every(([h]) => inRange(h, 0, 100))) return "earth-natural";
    return spread(vivid) >= 150 ? "primary-bold" : "analogous-gradient";
  }
  return vivid.length <= 1 ? "earth-natural" : spread(vivid) <= 60 ? "analogous-gradient" : "complementary-split";
}

// ---------------------------------------------------------------------------------------------------------------
// Book metadata (the book's own data files, next to this script once the skill is installed)
// ---------------------------------------------------------------------------------------------------------------

type Json = Record<string, unknown>;
const isObj = (x: unknown): x is Json => typeof x === "object" && x !== null && !Array.isArray(x);

function strs(x: unknown): string[] | undefined {
  return Array.isArray(x) && x.length > 0 && x.every((s): s is string => typeof s === "string") ? x : undefined;
}

function readJson(dir: string, file: string): Json | undefined {
  const p = join(dir, file);
  if (!existsSync(p)) return undefined;
  try {
    const v: unknown = JSON.parse(readFileSync(p, "utf8"));
    return isObj(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

type Meta = Record<string, { name?: string; palette?: string[]; fonts?: string[] }>;

/** A data-file list of styles: [{ id, <nameKey>, palette?, fonts? }]. */
function listMeta(list: unknown, nameKey: string, fonts: (x: Json) => string[] | undefined = (x) => strs(x.fonts)): Meta {
  const out: Meta = {};
  if (!Array.isArray(list)) return out;
  for (const x of list) {
    if (!isObj(x) || typeof x.id !== "string") continue;
    const name = x[nameKey];
    out[x.id] = { name: typeof name === "string" ? name : undefined, palette: strs(x.palette), fonts: fonts(x) };
  }
  return out;
}

/** Reads palettes, fonts and names of the book's styles from its data files in `dir`; {} when they are not there. */
export function loadMeta(book: string, dir: string): Meta {
  switch (book) {
    case "story":
      return listMeta(readJson(dir, "design-dna.data.json")?.styles, "nameEn");
    case "pov":
      return listMeta(readJson(dir, "design-dna-pov.data.json")?.styles, "name");
    case "duo":
      return listMeta(readJson(dir, "design-dna-duo.data.json")?.styles, "name");
    case "3d":
      return listMeta(readJson(dir, "design-dna-3d.data.json")?.styles, "name");
    case "map": {
      const j = readJson(dir, "design-dna.data.json");
      const lookFonts = (x: Json) => (isObj(x.font) ? strs([x.font.label, x.font.cap]) : undefined);
      return { ...listMeta(j?.styles, "nameEn"), ...listMeta(j?.looks, "nameEn", lookFonts) };
    }
    case "blender-eng":
    case "blender-sculpt": {
      const looks = readJson(dir, "looks.json") ?? {};
      const demo = readJson(dir, "design-dna-blender.data.json")?.demo;
      const out: Meta = {};
      for (const [id, l] of Object.entries(looks)) {
        if (!isObj(l)) continue;
        const r = isObj(l.roles) ? l.roles : {};
        const d = isObj(demo) ? demo[id] : undefined;
        out[id] = {
          name: typeof l.name === "string" ? l.name : undefined,
          palette: [r.ground ?? r.pedestal, r.body, r.body2, r.accent, r.accent2, r.dark].filter((c): c is string => typeof c === "string"),
          fonts: isObj(d) ? strs(d.fonts) : undefined,
        };
      }
      return out;
    }
    default:
      return {};
  }
}

export function bookStyles(book: string, metaDir?: string): { styles: BookStyle[]; metaFound: boolean } {
  const b = BOOKS[book];
  if (!b) throw new Error(`unknown book "${book}"; one of: ${Object.keys(BOOKS).join(", ")}`);
  const meta = metaDir ? loadMeta(book, metaDir) : {};
  const styles = b.styles.split(/\s+/).filter(Boolean).map((t) => {
    const [id, approach, palette] = t.split(":");
    const m = meta[id] ?? {};
    return { id, name: m.name, approach, palette: palette ?? (m.palette ? classifyPalette(m.palette) : undefined), head: m.fonts?.[0] };
  });
  return { styles, metaFound: Object.keys(meta).length > 0 };
}

// ---------------------------------------------------------------------------------------------------------------
// Seeded random
// ---------------------------------------------------------------------------------------------------------------

function hash32(s: string): () => number {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

export function rng(seed: string): () => number {
  const s = hash32(seed);
  let a = s(), b = s(), c = s(), d = s();
  return () => {
    // sfc32
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    const r = (t + d) | 0;
    c = (c + r) | 0;
    return (r >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------------------------------------------------------
// The draw
// ---------------------------------------------------------------------------------------------------------------

export interface Pick { id: string; label: string; do: string }
export interface Direction {
  key: string;
  wildcard: boolean;
  newToBook: boolean;
  approach: { id: string; label: string; family: string; renderer: Renderer; do: string };
  palette: Pick & { hex: Hex; contrast: number };
  type: Pick & { head: string; body: string };
  grid: Pick;
  motion: Pick;
  narrator: Pick;
  transition: Pick;
  caption: Pick;
  closest?: { style: string; name?: string; score: number; shared: string[] };
}

export interface Draw {
  tool: string;
  book: string;
  channel: string;
  niche: string;
  seed: string;
  rerun: string;
  stack: Renderer[];
  /** data-file: palettes and fonts of the book's styles were read too; catalogue-only: approaches only */
  bookData: "data-file" | "catalogue-only";
  redraws?: number;
  directions: Direction[];
}

export interface Opts { book: string; channel: string; niche: string; seed?: string; stack?: Renderer[]; metaDir?: string }

const KEYS = ["A", "B", "C", "D"];

function allowedApproaches(b: Book, stack: Renderer[]): Approach[] {
  return APPROACHES.filter((a) => stack.some((r) => a.how[r]) && !(b.textless && a.text) && !(b.cast && a.cast === false));
}

function allowedValues(axis: Exclude<AxisId, "approach">, b: Book, stack: Renderer[]): Value[] {
  return LISTS[axis].filter((v) =>
    !(b.textless && v.text) && (axis !== "caption" || !!b.textless === !!v.textless) &&
    (!v.voices || v.voices.includes(b.voice)) && (!v.needs || v.needs.some((r) => stack.includes(r))));
}

const FAMILY: Record<string, string> = Object.fromEntries(APPROACHES.map((a) => [a.id, a.family]));

/** closeness between two directions (rules at the top of the file) */
export function pairScore(a: Direction, b: Direction): { score: number; shared: string[] } {
  const shared: string[] = [];
  let score = 0;
  if (a.approach.id === b.approach.id) { score += 2; shared.push("approach"); }
  else if (FAMILY[a.approach.id] === FAMILY[b.approach.id]) { score += 1; shared.push("family"); }
  for (const ax of AXES.slice(1) as Exclude<AxisId, "approach">[]) {
    if (a[ax].id === b[ax].id) { score += 1; shared.push(ax); }
  }
  return { score, shared };
}

export function bookScore(d: Direction, s: BookStyle): { score: number; shared: string[] } {
  const shared: string[] = [];
  let score = 0;
  if (d.approach.id === s.approach) { score += 2; shared.push("approach"); }
  if (s.palette && d.palette.id === s.palette) { score += 1; shared.push("palette"); }
  if (s.head && (d.type.head === s.head)) { score += 1; shared.push("type"); }
  return { score, shared };
}

function closest(d: Direction, styles: BookStyle[]) {
  let best: Direction["closest"];
  for (const s of styles) {
    const r = bookScore(d, s);
    if (!best || r.score > best.score) best = { style: s.id, name: s.name, score: r.score, shared: r.shared };
  }
  return best;
}

const pick = (v: Value): Pick => ({ id: v.id, label: v.label, do: v.do });

const TONE: Record<string, string> = Object.fromEntries(PALETTES.map((p) => [p.id, p.tone]));

function buildDirection(key: string, a: Approach, stack: Renderer[], vals: Record<string, Value>, bookSet: Set<string>, rnd: () => number): Direction {
  const renderer = stack.find((r) => a.how[r])!;
  const hex = makePalette(vals.palette.id, rnd);
  const t = TYPES.find((x) => x.id === vals.type.id)!;
  return {
    key, wildcard: key === "D", newToBook: !bookSet.has(a.id),
    approach: { id: a.id, label: a.label, family: a.family, renderer, do: a.how[renderer]! },
    palette: { ...pick(vals.palette), hex, contrast: contrast(hex.ink, hex.bg) },
    type: { ...pick(t), head: t.head, body: t.body },
    grid: pick(vals.grid), motion: pick(vals.motion), narrator: pick(vals.narrator), transition: pick(vals.transition), caption: pick(vals.caption),
  };
}

/** Problems with a set of directions, against every rule; [] = OK. */
export function checkDirections(book: string, dirs: Direction[], styles: BookStyle[], stack?: Renderer[]): string[] {
  const b = BOOKS[book];
  const errs: string[] = [];
  const bookSet = new Set(styles.map((s) => s.approach));
  const st = stack ?? b.stack;
  const known = new Map(APPROACHES.map((a) => [a.id, a]));
  if (dirs.length !== 4) errs.push(`need 4 directions, got ${dirs.length}`);
  const fresh = dirs.filter((d) => !bookSet.has(d.approach.id));
  if (fresh.length < 2) errs.push(`only ${fresh.length} of 4 use an approach none of the book's styles uses (need 2)`);
  const wild = dirs.find((d) => d.wildcard);
  if (!wild) errs.push("no wildcard");
  else if (bookSet.has(wild.approach.id)) errs.push(`wildcard ${wild.key} uses an approach the book already has (${wild.approach.id})`);
  for (const d of dirs) {
    const a = known.get(d.approach.id);
    if (!a) errs.push(`${d.key}: unknown approach ${d.approach.id}`);
    else if (!st.some((r) => a.how[r])) errs.push(`${d.key}: ${d.approach.id} cannot be rendered with ${st.join("+")} (this book's renderer)`);
    if (contrast(d.palette.hex.ink, d.palette.hex.bg) < 4.5) errs.push(`${d.key}: ink on background ${contrast(d.palette.hex.ink, d.palette.hex.bg)}:1, needs 4.5:1`);
    for (const ban of paletteBans(d.palette.hex)) errs.push(`${d.key}: ${ban}`);
    for (const s of styles) {
      const r = bookScore(d, s);
      if (r.score >= 3) errs.push(`${d.key} is too close to book style ${s.id}${s.name ? ` ${s.name}` : ""} (shares ${r.shared.join(" + ")})`);
    }
  }
  for (let i = 0; i < dirs.length; i++)
    for (let k = i + 1; k < dirs.length; k++) {
      const r = pairScore(dirs[i], dirs[k]);
      if (r.score >= 3 || r.shared.includes("approach")) errs.push(`${dirs[i].key} and ${dirs[k].key} are too close (share ${r.shared.join(" + ")})`);
    }
  return errs;
}

function drawSet(book: string, stack: Renderer[], styles: BookStyle[], keep: Direction[], keys: string[], rnd: () => number): Direction[] {
  const b = BOOKS[book];
  const bookSet = new Set(styles.map((s) => s.approach));
  const approaches = allowedApproaches(b, stack);
  if (approaches.length < 4) throw new Error(`only ${approaches.length} approaches fit this book's renderer (${stack.join("+")})`);
  const needFamilies = Math.min(4, new Set(approaches.map((a) => a.family)).size);
  const axes = AXES.slice(1) as Exclude<AxisId, "approach">[];
  const pools = Object.fromEntries(axes.map((ax) => [ax, allowedValues(ax, b, stack)])) as Record<string, Value[]>;
  for (const ax of axes) if (pools[ax].length < 4) throw new Error(`axis ${ax} has only ${pools[ax].length} values for this book`);

  for (let attempt = 0; attempt < 400; attempt++) {
    // new approaches weigh double: the point is to leave the book
    const bag = shuffle(approaches.flatMap((a) => (bookSet.has(a.id) ? [a] : [a, a])), rnd);
    const chosen: Approach[] = [];
    for (const k of keys) {
      const ids = [...keep.map((d) => d.approach.id), ...chosen.map((c) => c.id)];
      const fams = new Set([...keep.map((d) => d.approach.family), ...chosen.map((c) => c.family)]);
      const a = bag.find((x) =>
        !ids.includes(x.id) && (k !== "D" || !bookSet.has(x.id)) && (fams.size >= needFamilies || !fams.has(x.family)));
      if (!a) break;
      chosen.push(a);
    }
    if (chosen.length !== keys.length) continue;
    const vals: Record<string, Value>[] = keys.map(() => ({}));
    let ok = true;
    for (const ax of axes) {
      const taken = new Set(keep.map((d) => d[ax].id));
      const free = shuffle(pools[ax].filter((v) => !taken.has(v.id)), rnd);
      if (free.length < keys.length) { ok = false; break; }
      keys.forEach((_, i) => (vals[i][ax] = free[i]));
    }
    if (!ok) continue;
    // the wildcard takes the palette tone the other three use least
    const wi = keys.indexOf("D");
    if (wi >= 0) {
      const others = [...keep.map((d) => d.palette.id), ...vals.filter((_, i) => i !== wi).map((v) => v.palette.id)];
      const count = (t: string) => others.filter((id) => TONE[id] === t).length;
      const want = ["dark", "light", "mid"].sort((x, y) => count(x) - count(y))[0];
      if (TONE[vals[wi].palette.id] !== want) {
        const taken = new Set([...others, vals[wi].palette.id]);
        const alt = shuffle(pools.palette.filter((p) => TONE[p.id] === want && !taken.has(p.id)), rnd)[0];
        if (alt) vals[wi].palette = alt;
      }
    }
    const made = keys.map((k, i) => buildDirection(k, chosen[i], stack, vals[i], bookSet, rnd));
    // palettes: re-roll the hue (same logic) until contrast and bans pass
    for (const d of made) {
      for (let t = 0; t < 30 && (paletteBans(d.palette.hex).length || d.palette.contrast < 4.5); t++) {
        d.palette.hex = makePalette(d.palette.id, rnd);
        d.palette.contrast = contrast(d.palette.hex.ink, d.palette.hex.bg);
      }
    }
    const all = [...keep, ...made].sort((x, y) => x.key.localeCompare(y.key));
    if (checkDirections(book, all, styles, stack).length) continue;
    for (const d of all) d.closest = closest(d, styles);
    return all;
  }
  throw new Error("no draw passed the rules in 400 attempts");
}

export function draw(o: Opts): Draw {
  const b = BOOKS[o.book];
  if (!b) throw new Error(`unknown book "${o.book}"; one of: ${Object.keys(BOOKS).join(", ")}`);
  const stack = o.stack?.length ? o.stack : b.stack;
  const { styles, metaFound } = bookStyles(o.book, o.metaDir);
  const seed = o.seed ?? `${o.channel}@${new Date().toISOString()}`;
  const rnd = rng(`${o.book}|${o.niche}|${seed}`);
  const directions = drawSet(o.book, stack, styles, [], KEYS, rnd);
  const q = (s: string) => JSON.stringify(s);
  return {
    tool: "style-draw 1.0", book: o.book, channel: o.channel, niche: o.niche, seed,
    rerun: `bun style-draw.ts --book ${o.book} --channel ${q(o.channel)} --niche ${q(o.niche)} --seed ${q(seed)}${o.stack?.length ? ` --stack ${stack.join(",")}` : ""}`,
    stack, bookData: metaFound ? "data-file" : "catalogue-only", directions,
  };
}

export function redraw(prev: Draw, keys: string[], metaDir?: string): Draw {
  if (!BOOKS[prev.book]) throw new Error(`unknown book "${prev.book}"`);
  const { styles } = bookStyles(prev.book, metaDir);
  const n = (prev.redraws ?? 0) + 1;
  const rnd = rng(`${prev.book}|${prev.niche}|${prev.seed}|redraw${n}|${keys.join(",")}`);
  const keep = prev.directions.filter((d) => !keys.includes(d.key));
  const directions = drawSet(prev.book, prev.stack, styles, keep, keys.slice().sort(), rnd);
  return { ...prev, redraws: n, directions };
}

// ---------------------------------------------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------------------------------------------

function arg(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 && !argv[i + 1]?.startsWith("--") ? argv[i + 1] : undefined;
}

/** A directions file written by this tool (checked loosely: it is our own output, maybe hand-edited). */
function readDraw(file: string): Draw {
  const v: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (!isObj(v) || typeof v.book !== "string" || !BOOKS[v.book] || !Array.isArray(v.directions) || !Array.isArray(v.stack))
    throw new Error(`${file} is not a style-draw directions file`);
  return v as unknown as Draw; // shape checked above; the rules re-check every direction
}

function main(argv: string[]) {
  const metaDir = arg(argv, "--meta") ?? import.meta.dir;
  const out = arg(argv, "--out");
  const emit = (d: Draw) => {
    // one line per direction: cheap to read, still plain JSON
    const head = JSON.stringify({ ...d, directions: [] }).slice(0, -3);
    const text = `${head}[\n${d.directions.map((x) => JSON.stringify(x)).join(",\n")}\n]}`;
    if (out) writeFileSync(out, text + "\n");
    console.log(text);
  };
  if (argv.includes("--list")) {
    const ax = arg(argv, "--list");
    const show = (name: string, vs: { id: string; label: string }[]) => console.log(`${name}: ${vs.map((v) => `${v.id} (${v.label})`).join(", ")}`);
    if (!ax || ax === "approach") show("approach", APPROACHES);
    for (const [k, vs] of Object.entries(LISTS)) if (!ax || ax === k) show(k, vs);
    if (!ax || ax === "book") for (const [k, b] of Object.entries(BOOKS)) console.log(`book ${k}: ${b.name}, renderer ${b.stack.join("+")}`);
    return;
  }
  const check = arg(argv, "--check");
  if (check) {
    const d = readDraw(check);
    const { styles } = bookStyles(d.book, metaDir);
    const errs = checkDirections(d.book, d.directions, styles, d.stack);
    if (errs.length) {
      console.log(errs.map((e) => `FAIL ${e}`).join("\n"));
      process.exit(1);
    }
    const bookSet = new Set(styles.map((s) => s.approach));
    console.log(`OK ${d.directions.map((x) => `${x.key}=${x.approach.id}${bookSet.has(x.approach.id) ? "" : "*"}`).join(" ")} (* = new to the book)`);
    return;
  }
  const from = arg(argv, "--from");
  if (from) {
    const keys = (arg(argv, "--redraw") ?? "").split(",").map((k) => k.trim().toUpperCase()).filter((k) => KEYS.includes(k));
    if (!keys.length) throw new Error("--redraw A,B,C or D");
    emit(redraw(readDraw(from), keys, metaDir));
    return;
  }
  const book = arg(argv, "--book");
  const channel = arg(argv, "--channel");
  const niche = arg(argv, "--niche");
  if (!book || !channel || !niche) {
    console.error(`usage: bun style-draw.ts --book <${Object.keys(BOOKS).join("|")}> --channel "<name>" --niche "<niche>" [--seed <text>] [--out file.json]`);
    process.exit(2);
  }
  const stack = arg(argv, "--stack")?.split(",").map((s) => s.trim()) as Renderer[] | undefined;
  emit(draw({ book, channel, niche, seed: arg(argv, "--seed"), stack, metaDir }));
}

if (import.meta.main) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(`style-draw: ${(e as Error).message}`);
    process.exit(1);
  }
}
