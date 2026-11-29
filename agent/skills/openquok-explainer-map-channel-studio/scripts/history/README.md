# History map kit (m04, m50, m53, m54, m55, m56, m57, m58, m59, m60)

A self-contained Remotion project with the history kit styles from the 56-style map guide plus one classic style (m04). Every style is a
complete demo clip (story, timeline, data, chrome) drawn with our own devices: to make a video, retell a new story in a
style by changing its story data and timing, re-bake its geometry when the place changes, check stills, then render.
The folder has its own package.json and bun.lock (like `scripts/cinema3d/` for m49), so it never touches the
channel's main project.

## Install

1. Copy this folder into the channel project as `history/`: `cp -R <skill>/scripts/history <project>/history`.
2. `cd <project>/history && bun install` (pinned versions, bun.lock included), then `bunx tsc --noEmit` (must print nothing).
3. Studio: `bunx remotion studio src/index.ts`.

Bakes also need ImageMagick (`magick`); `tools/m57-long.ts` needs ffmpeg.

## Compositions

| Composition | Style | Name | Length |
| --- | --- | --- | --- |
| `m04` / `m04-v` | Border Timelapse | Border Timelapse | 15 s (450 f) |
| `m50` / `m50-v` | Why-on-the-Map Diorama | Why-on-the-Map Diorama | 39.5 s (1185 f) |
| `m53` / `m53-v` | Mandala Influence Map | Mandala Influence Map | 40 s (1200 f) |
| `m54` / `m54-v` | Cast on the Map | Cast on the Map | 40 s (1200 f) |
| `m55` / `m55-v` | Then-over-Now Peel | Then-over-Now Peel | 40 s (1200 f) |
| `m56` / `m56-v` | War-Board Epic | War-Board Epic | 40 s (1200 f) |
| `m57` / `m57-v` | Inkwash Long-Listen | Inkwash Long-Listen | 40 s (1200 f) |
| `m58` / `m58-v` | Chibi Map History | Chibi Map History | 85.4 s (2562 f) |
| `m59` / `m59-v` | The Whole War, Day by Day | The Whole War, Day by Day | 60 s (1800 f) |
| `m60` / `m60-v` | History HUD Map | History HUD Map | 76.6 s (2298 f) |

`mNN` is 1920x1080, `mNN-v` 1080x1920 (vertical: same story, own layout). Input prop `clean: true` hides the clip's
own text layers (cover art frames).

## Stills (always before a render)

```sh
nice -n 19 bun tools/stills.ts m50,m50-v 9,30      # comps, scene seconds -> out/stills/<comp>-<s>.jpg
```

Open and look at every still: complex-script and non-Latin marks sit right (no boxes, no clipped vowels), the map data is drawn, the text fits
the frame, nothing in BROWSER ERRORS.

## Final render

```sh
nice -n 19 bunx remotion render src/index.ts m50 out/m50.mp4 --codec=h264 --crf=16 --jpeg-quality=95
nice -n 19 bunx remotion render src/index.ts m50-v out/m50-v.mp4 --codec=h264 --crf=16 --jpeg-quality=95
```

`remotion.config.ts` already sets JPEG frames and the ANGLE GL renderer. The clips are silent: mix the voice-over and music in the channel's own audio step, or add an `<Audio>` to the scene.

## Retell a new story

1. Research first. Two independent sources per on-screen claim (every date, number, place), written down like the
   shipped `*-research.md` notes. A contested fact is said as contested on screen or left out.
2. Work on a copy so the demo stays as a reference: `cp src/styles/m53.tsx src/styles/m61.tsx` (any unused `mNN`;
   Root registers every `src/styles/mNN.tsx`), set `meta.id = "m61"`, and if the place changes copy the bake
   (`tools/bake/m61.ts`, `writeJson("m61.json", …)`) and import `../../public/geo/m61.json`.
3. Edit the story data and timeline named below. Every time is in scene seconds; set them from the measured voice-over
   (each beat lands on its spoken word) and set `meta.seconds` to the clip length.
4. Re-bake when the geometry changes: put the raw downloads in `cache/` (`cache/src/` for Natural Earth GeoJSON from
   https://github.com/nvkelso/natural-earth-vector/tree/master/geojson and hand-saved Overpass dumps), then
   `bun tools/bake/<id>.ts`. Bakes write `public/geo/` (and `public/sat/` for satellite patches). Never commit or
   ship `cache/`.
5. Stills, look, fix, then the final render.

On-screen copy: no em dash, no trailing period on captions, never use vague “it” for concrete things, never name software on screen.

## Honesty and sensitivity rules (every style, every story)

- Approximate shapes are tagged on screen: historical borders, spheres of influence, game-board tiles and old
  coastlines carry labels such as “approximate sketch” / “approximate boundary” (the demos show where). Modern lines used as a reference say so.
- Two independent sources per claim; show dates in the calendar your audience expects, with a second calendar where it helps; uncertain numbers shown as ranges or “about”.
- No current royals: no living or recent members of any royal family as characters, tokens, captions or images.
- No king tokens or portraits: monarchs and rulers are never drawn as faces, figures, chess pieces or cast members; use
  banners, seals, surname glyphs or the place name (m56 uses surname banners, m54 draws envoys and soldiers only).
- Lost-territory and national stories are allowed (wars, land that changed hands, national pride): tell them with
  sources, a dated border on every step and approximate-line labels; no blame on living peoples, no maps that rank
  peoples, no current royals.
- Keep every style's credits on screen and add the credits of any new data (OSM = © OpenStreetMap contributors, ODbL).
- Our own look only: never copy another channel's name, title card, mascot or signature layout.

## Styles

### m04 Border Timelapse

15 s = 450 frames, classic 15 s kit (core `win()`: a window that ends at or after the clip's end stays on). Compositions `m04` and `m04-v`.

- What it is: Classic 15 s border timelapse: flat country colours, thin dark borders, a running year counter and a timeline bar. Demo: Europe 1914 to 1923, four empires break into new states.
- Story and timeline: `src/styles/m04.tsx`: `COL` (entity colours), `POP1920` / `POP1923` (second each new state appears), `START1920` / `START1923`, `yearAt()` (the year counter), `EMPIRES` and `NEW` (labels with their times). The three border snapshots are `public/geo/m04.json`.
- Re-bake: `tools/bake/m04.ts` downloads historical-basemaps `world_1914/1920/1930.geojson` into `cache/` by itself and reads Natural Earth `ne_50m_admin_0_countries` from `cache/src/`. To retell another era, change the years, the bbox `BB` and the name-to-entity table, then re-bake.
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Historical borders: historical-basemaps by A. Ourednik (GPL-3.0)
  - Map: Natural Earth (public domain)

### m50 Why-on-the-Map Diorama

39.5 s = 1185 frames, gallery tag "New: history map". Compositions `m50` and `m50-v`.

- What it is: A question answered on a dark-sea parchment map: the question sits in a title box, each spoken reason drops a numbered marker and flat diorama props on its exact place, a ruler measures distances live, a step counter runs a calendar, and the reasons collapse into a checklist recap. Demo: why Ayutthaya sat on an island.
- Story and timeline: `src/styles/m50.tsx`: `QUESTION` and `NAMES` (the title and the three reasons), the timeline `T_*` / `T1..T3_*` constants and `BEATS` (captions with their seconds), places `S`, `ISLE`, `ARMY_PATH`, `RICE`, `SHIP_ROUTE`. Props and their on-screen names: `src/kit/m50-props.tsx` (`Prop`, `PROP_EN`); chrome: `src/kit/m50-why.tsx`. Geometry (rivers, island ring, sites, measured km): `public/geo/m50.json`.
- Re-bake: `tools/bake/m50.ts` reads Natural Earth `ne_10m_land` and `ne_10m_rivers_lake_centerlines` (`cache/src/`) and two Overpass dumps saved by hand: `cache/src/m50/rivers.json` (`way["waterway"="river"](S,W,N,E);out geom tags;` over the zoom box, the rivers need `name:en`) and `cache/src/m50/places.json` (the named sites, `out center tags;`). Change the river names, site names and the bbox for a new place.
- Sources: `src/kit/m50-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Map: Natural Earth 10m (public domain) · Rivers and sites around the island: © OpenStreetMap contributors (ODbL 1.0)
  - UNESCO World Heritage 576 · Thai–Burmese wars via th.wikipedia · en.wikipedia: Burmese-Siamese wars 1759-60, 1765-67
  - Baker & Phongpaichit, A History of Ayutthaya (2017) · Distances measured from map data · Flood and props are illustrative

**Style guide m52 (border timelapse by year).** The HydroBASINS morph device (`m52-morph.ts`, `m52-chrome.tsx`) is in the kit, but the Lan Na shipped demo is **not** a copy template: dataset and research live under `assets/_archived/m52/` and the composition is `src/styles/_m52.archived.tsx`. For a new realm-over-centuries story, add `assets/<your-id>/` with your own zones and epochs, or use style **m04** (historical-basemaps) or **m53** (mandala / influence) from the examples below.

### m53 Mandala Influence Map

40 s = 1200 frames, gallery tag "New: history map". Compositions `m53` and `m53-v`.

- What it is: No hard borders: capitals radiate watercolour halos sized by power, vassals send tribute threads, a kingdom paying two overlords blinks inside a two-colour hatch, then a surveyor's net draws and the modern border snaps down. Demo: why the old map of Siam was not axe-shaped (neutral, after Siam Mapped).
- Story and timeline: `src/styles/m53.tsx`: the polities (`BKK`, `HUE`, `AMA`, `CM`, `LP`, `KED`, `OUD`: name, seat lon/lat, colour, halo size `km`, appear time `at`, overlord), `THREADS` (tribute threads with their times and gift), `DUAL`, `LENS`, `SNAP` (key moments), `CAPS` (captions), `LEGEND`, `MODERN` (today's country labels). Halo, thread and survey-net drawing: `src/kit/m53-mandala.tsx`.
- Re-bake: `tools/bake/m53.ts` reads Natural Earth `ne_10m_land`, `ne_10m_rivers_lake_centerlines`, `ne_10m_lakes`, `ne_10m_admin_0_countries` from `cache/src/` (no other downloads). Change its bbox for another region.
- Sources: `src/kit/m53-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Map: Natural Earth (public domain)
  - Influence halos illustrate concepts; source: Thongchai Winichakul, Siam Mapped (1994)

### m54 Cast on the Map

40 s = 1200 frames, gallery tag "New: history map". Compositions `m54` and `m54-v`.

- What it is: A recurring stick cast stands on true geography and acts out the narration: it walks rivers, sails routes, plants pennants, dives through a portal into a room-scale scene and comes back out. Demo: the Siamese embassy to France 1685-1686 and the Bangkok fort 1687-1688, no monarch drawn.
- Story and timeline: `src/styles/m54.tsx`: `T` (beats), `CAPS` (captions), `CHIPS` (calendar date chips), which cast members walk which leg. The cast (roles, outfits, colours): `CAST` in `src/kit/m54-actors.tsx`; poses: `POSES` in `src/kit/m54-stick.tsx`; places and routes: `PLACES` / `ROUTES` in `src/kit/m54-map.tsx` over `public/geo/m54.json`; the indoor room: `src/kit/m54-room.tsx`.
- Re-bake: `tools/bake/m54.ts` reads Natural Earth `ne_50m_land`, `ne_10m_land`, `ne_10m_coastline`, `ne_10m_rivers_lake_centerlines` (`cache/src/`) and historical-basemaps `world_1700.geojson` saved as `cache/hb_world_1700.geojson` (https://github.com/aourednik/historical-basemaps). Sea waypoints are checked to stay off land.
- Sources: `src/kit/m54-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Map: Natural Earth (public domain)
  - Approximate realm colours c. 1700 CE: historical-basemaps (GPL-3.0)
  - Event order: Smithies (JSS 86, 1998) · Château de Versailles · Wikipedia checked 31 Oct 2025

### m55 Then-over-Now Peel

40 s = 1200 frames, gallery tag "New: history map". Compositions `m55` and `m55-v`.

- What it is: Two layers of one place: a hand-tinted old survey sheet over today's satellite view. Old coastlines walk through dated evidence pins, a torn peek hole shows today, the sheet peels back and every old coastline stays in red ink while a counter totals the change. Demo: the ancient Gulf of Thailand over the lower Central Plain.
- Story and timeline: `src/styles/m55.tsx`: the moments `UNROLL`, `INK_MAX`, `PEEK`, `CH_A` / `CH_B`, `PEEL`, `BKT`, `RECAP`, `AGO` and `RAIL` (the years on screen), `CAPS`, `STOPS` (ticker stops). Old shorelines, evidence pins, places and measured km: `public/geo/m55.json`; the old survey sheet `public/geo/m55-old.jpg`; today's view `public/sat/m55-plain.jpg` and `m55-bkt.jpg`. Pins and sheet drawing: `src/kit/m55-survey.tsx`.
- Re-bake: `tools/bake/m55.ts` downloads everything itself into `cache/`: NASA GIBS imagery (Landsat WELD, Blue Marble) and the OSM land mask (`cache/sat/`), Terrain Tiles (`cache/terrarium/`), and the river lines from Overpass (`cache/osm/`). Needs ImageMagick (`magick`). The dated shoreline pins are a table in the bake (sources in the research note).
- Sources: `src/kit/m55-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Near satellite: Landsat Global WELD (NASA / USGS, public domain)
  - Satellite imagery: NASA Blue Marble Next Generation via NASA GIBS (public domain)
  - Today's shorelines and rivers: © OpenStreetMap contributors (ODbL)
  - Elevation: SRTM / GMTED2010 / ETOPO1 via Terrain Tiles (AWS Open Data)
  - Ancient coastlines approximate: Chutchor, Hutangkura (2014), Tanabe et al. (2003)

### m56 War-Board Epic

40 s = 1200 frames, gallery tag "New: history map". Compositions `m56` and `m56-v`.

- What it is: A lacquered board-game map: faction tiles flip on conquest words, banner tokens (surname glyphs, never portraits) slide along roads, an alliance rope ties two sides, a battle badge counts both sides and ignites, a score panel counts tiles live, then the board fast-forwards. Demo: China in the winter of 208 (Red Cliffs) to the Three Kingdoms of 229.
- Story and timeline: `src/styles/m56.tsx`: `OWN0` (who holds each board tile at the start) and `FLIPS` (tile, second, new owner), `YEARS` (year counter), `ROUTE` (army moves), `REALMS` (realm names along paths), `ICONS`, `TAGS`, `CAPS`, and the moments `ROPE`, `BATTLE`, `FIRE`, `IGNITE`, `SNAP`. Factions, banner glyphs and board chrome: `src/kit/m56-board.tsx`. Tiles, edges, routes: `public/geo/m56.json`, relief `public/geo/m56-relief.jpg`.
- Re-bake: `tools/bake/m56.ts` reads Natural Earth `ne_10m_land`, `ne_10m_rivers_lake_centerlines`, `ne_10m_lakes` from `cache/src/`, downloads Terrain Tiles into `cache/terrarium/` by itself and needs ImageMagick. Tile seats (one per old commandery) are a table in the bake: the tiles are a game board, not historical borders.
- Sources: `src/kit/m56-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Map: Natural Earth (public domain)
  - Elevation: SRTM / GMTED2010 / ETOPO1 via Terrain Tiles (AWS Open Data)
  - Board tiles approximate; sources: Romance of the Three Kingdoms (Sanguozhi) and de Crespigny

### m57 Inkwash Long-Listen

40 s = 1200 frames, gallery tag "New: history map". Compositions `m57` and `m57-v`.

- What it is: Inkwash long-listen for long episodes: cream paper, a paper-tone outline map, black ink that draws itself, grey washes at each place chapter (chapter N), source cards and an assumption stamp on screen, a wet-paper chapter wipe, a running tab and an ink index page. Every motion lives in a declared window, so long episodes render from motion frames only. Demo: the cold open, chapter 1 and the index of a 24-chapter episode on where province lines came from.
- Story and timeline: `src/kit/m57-demo.ts`: the whole episode plan, `T` (scene seconds), `MOTION` (every window where something moves), `CAPS` (captions), `CHAPTERS` (the chapter list: number, place, year, start), `EPISODE_MIN`, `SECONDS`. The scene `src/styles/m57.tsx` draws them; ink, wash, cards: `src/kit/m57-ink.tsx`, chapter wipe and index: `src/kit/m57-chapters.tsx`. Geometry (outline map, province lines, the close-up districts): `public/geo/m57.json`.
- Re-bake: `tools/bake/m57.ts` reads Natural Earth `ne_10m_land`, `ne_10m_admin_0_countries`, `ne_10m_rivers_lake_centerlines`, `ne_10m_admin_1_states_provinces` (`cache/src/`) and downloads geoBoundaries THA ADM2 into `cache/m57/` by itself. Long episodes: `bun tools/m57-long.ts --cheap` renders every motion frame once plus one frame per still hold and joins them with ffmpeg (`--v` vertical, `--audit` checks that nothing moves outside the declared `MOTION` windows, `--stills=name@sec`), output in `out/renders/`.
- Sources: `src/kit/m57-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Map: Natural Earth (public domain)
  - District boundaries: Royal Thai Survey Department, OCHA ROAP via geoBoundaries (CC BY 3.0 IGO)

### m58 Chibi Map History

85.4 s = 2562 frames, gallery tag "New: history map". Compositions `m58` and `m58-v`.

- What it is: A tiny cast on a satellite globe: country fills whose edge draws in, shipping routes with a steamship at the head, front lines, pins and small figures standing on the map, with paper cards, a highlighter sweep on the spoken keyword, speaker tabs, a year rail, date stamps and count-up chips that fire on the words of a voiced script. Demo: why the Suez Canal changed the world.
- Story and timeline: `src/kit/m58-script.ts` (the lines, who speaks, and the `timeline()` every chip, stamp and cut fires on) with `src/kit/m58-timing.json` (start and length per line; estimated until a voice take is measured). The scene `src/styles/m58.tsx`; map devices (country fills, routes with a ship, front line, pins, tiny cast on the map): `src/kit/m58-map.tsx`; chrome (cards, highlighter, year rail, stamps): `src/kit/m58-chrome.tsx`; the cast rig: `src/kit/m58-stick.tsx` + `m58-cast*`. Geometry: `public/geo/m58.json`; close-up imagery `public/sat/m58-suez.jpg` over `public/sat/world.jpg`.
- Re-bake: `tools/bake/m58.ts` reads Natural Earth `ne_50m_admin_0_countries` and `ne_50m_land` from `cache/src/`; `bun tools/bake/m58.ts --sat` also re-bakes the satellite close-up (NASA GIBS, downloaded into `cache/sat/` by itself, needs ImageMagick). A new close-up box goes in `src/kit/sat-patches.ts` (one line) and in the bake.
- Sources: `src/kit/m58-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Satellite imagery: NASA Blue Marble Next Generation via NASA GIBS (public domain)
  - Map: Natural Earth (public domain)
  - Shipping routes and country extents are approximate
  - Data: Britannica, Suez Canal Authority, UK Parliament (see m58-research.md)

### m59 The Whole War, Day by Day

60 s = 1800 frames, gallery tag "New: history map". Compositions `m59` and `m59-v`.

- What it is: A whole war in 60 silent-readable seconds on a pale atlas relief: two sides in solid colour over the terrain, an amber fire line for the front that moves every day, a swarm of pennant flags hugging both sides of the line that keel over and re-raise as ground changes hands, a split-flap date board (CE + alternate calendar + day N of the war) at a constant ~4.3 days a second, battle bursts with name plates, a headline strip for turning points, a casualty race, siege badges that count their own days, and a treaty card at the end. Demo: the Franco-Prussian War, 19 Jul 1870 to 10 May 1871.
- Story and timeline: `src/kit/m59-data.ts`: the war calendar (`dayOf`, `dateOf`, `ARMISTICE`, `TREATY`), `CLOCK` (run, armistice hold, lull skip and result-card seconds) and `RATE`, `ZONES` (keyframed control zones by date), `SIEGES` (town, radius, from, to), `EVENTS` (battles and turning points: date, place, name, kicker, headline, winner, losses), `TOTAL` and `losses()` (the casualty race), `ANNEX_KM2`. The day-field engine (per-cell change days, contours, token slots): `src/kit/m59-engine.ts`; date board, panels, tokens, cards: `src/kit/m59-chrome.tsx`. Geometry and the day field: `public/geo/m59.json`; relief `public/geo/m59-relief.jpg`.
- Re-bake: `tools/bake/m59.ts` reads Natural Earth `ne_10m_admin_0_countries`, `ne_10m_land`, `ne_10m_admin_1_states_provinces`, `ne_10m_rivers_lake_centerlines`, `ne_10m_lakes` from `cache/src/` and downloads Terrain Tiles for the relief by itself. For another war, rewrite `ZONES`, `SIEGES`, `EVENTS` and the dates in `src/kit/m59-data.ts`, change the bboxes `BB` / `RB` and the belligerent countries in the bake, then re-bake (the day field is computed from the zones).
- Sources: `src/kit/m59-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Map: Natural Earth (public domain) · Elevation: SRTM / GMTED2010 / ETOPO1 via Terrain Tiles (AWS Open Data)
  - Data: English, French, and German Wikipedia (via Clodfelter 2017, Nolte 1884, Boniface 2022)
  - Occupation front approximate from town-capture dates · Running totals are estimates

### m60 History HUD Map

76.6 s = 2298 frames, gallery tag "New: history map". Compositions `m60` and `m60-v`.

- What it is: A history-channel HUD over a NASA satellite globe graded warm and aged with paper grain, built for chaptered long forms of 10 to 15 minutes in 9:16 and 16:9: period colour washes (ochre Siam, madder Burma) that spread like ink inside a hand-inked border, occupied ground as ink blots that grow and recede with the story (circles clipped to the defender's realm), brush-edged army arrows with banner badges and dashed retreats, map icons as engraved seals (crossed swords, siege lock, camp, fire, banner, win), lacquer panels with thin gold rules, a lacquer-red chapter seal with chapter beads, an era counter with dual calendar, chapter title cards that reveal like a brush stroke, running headlines every few seconds, evidence cards, a re-hook card, centred word-timed captions, and an inset stage, a framed painting tied to its map pin, where a small painted set and the chibi cast act the moment. The look is a theme (`M60_THEMES` in `src/kit/m60-hud.tsx`): `heritage` by default, the first night-ops look as `neon` (input prop `{"m60Theme":"neon"}`, or `--theme=neon` on `tools/m60-long.ts`); add a channel's own look as a third theme. Demo: Nine Armies war BE 2328, a 60 to 75 s Short and a 3 to 4 min long cut of the first chapters of a 12-chapter episode.
- Story and timeline: One episode object drives everything: `src/kit/m60-script.ts` (`SHORT`, `LONG`, and `PLAN`, the 12-chapter plan of the full episode) with beats (`say` for the voice, `cap` for the screen, `take` = one TTS request), and every map, HUD and stage direction keyed by cues (`b12`, `b12@word`, `b12$`, `+0.4`). `src/kit/m60-episode.ts` turns it into a timeline from `src/kit/m60-timing.json` (one time per spoken character from a whisper alignment of each take; estimated at 13.5 chars/s until voiced). Places and army routes: `src/kit/m60-data.ts`; HUD: `src/kit/m60-hud.tsx`; map devices: `src/kit/m60-map.tsx`; stage sets, roles and scenes: `src/kit/m60-stage.tsx` (the chibi cast rig `src/kit/m58-cast*`, the set contract `src/kit/m58-set-kit.tsx`). Geometry: `public/geo/m60.json`; imagery `public/sat/m60-mainland.jpg`, `thailand.jpg`, `m41-phuket.jpg` over `world.jpg`.
- Re-bake: `tools/bake/m60.ts` reads historical-basemaps `world_1783.geojson` saved as `cache/hb_world_1783.geojson` (https://github.com/aourednik/historical-basemaps) and Natural Earth `ne_10m_land`, `ne_10m_rivers_lake_centerlines` from `cache/src/`; `--sat` re-bakes the satellite patch (NASA GIBS, downloaded into `cache/sat/` by itself). Long cuts: `bun tools/m60-long.ts --v` renders the `m60-long-v` comp in chunks of 30 s (`--chunk=`), `--resume` continues after a stop (a chunk cut short is rendered again), `--theme=neon` picks the neon look, then joins them, muxes `cache/vo/m60-long/mix.wav` when present and writes the web encode, poster, `.srt` and YouTube chapter lines into `out/`.
- Sources: `src/kit/m60-research.md` (two sources per fact; copy this format for your story).
- Credits on screen (`meta.credits`, keep them and add your own data's):
  - Satellite imagery: NASA Blue Marble Next Generation via NASA GIBS (public domain)
  - Map: Natural Earth (public domain) · 1783 borders: historical-basemaps by A. Ourednik (GPL-3.0)
  - Borders, army routes, and occupied zones approximate · Data: see m60-research.md

## Licences

Fonts: OFL via `@remotion/google-fonts` in `src/kit/fonts.ts` (`fontPairsLatin` stacks: Inter, IBM Plex Sans, DM Sans, Barlow, …).
Only `public/fonts/NotoSerifTC-Bold.ttf` ships in-repo (Han labels in m56); see `public/fonts/README.md`. Natural Earth: public domain. OpenStreetMap: ODbL. historical-basemaps: GPL-3.0. HydroBASINS: "incorporates
data from the HydroSHEDS version 1 database which is © World Wildlife Fund, Inc. (2006-2013) and has been used herein
under license". NASA imagery: public domain. Flag icons: MIT, see `public/flags/LICENSE-flag-icons.txt`.