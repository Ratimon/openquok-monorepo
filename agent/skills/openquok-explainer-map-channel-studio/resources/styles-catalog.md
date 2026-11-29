# 56-style catalog (agent index)

Quick pick list for episode briefs, kit routing, and Design DNA. **Book #** and **catalog key** align (`m08` = book 8). `--style 8` and `--style m08` resolve to the same style. There is **no m45–m48** in the style guide (m44 → m49). Full STYLE SPEC blocks live in the human's 56-style map style guide — ask them to paste one when building that look. Machine source: `scripts/design-dna.data.json`, `scripts/style-draw.ts`, and [references/AGENTS.md](../references/AGENTS.md) §8.

| Book # | Catalog key | Name | When to use (one line) | Kit |
| ---: | --- | --- | --- | --- |
| 1 | `m01` | 3D Relief Zoom | Mountains, plates, "why is this range here" | core |
| 2 | `m02` | Marker on Paper Map | News explainers, chokepoints, investigations | core |
| 3 | `m03` | Retro School Atlas | Regions and provinces, light general knowledge | core |
| 4 | `m04` | Border Timelapse | Empires, wars, how the map changed over time | core |
| 5 | `m05` | Battle Campaign Map | Battles, campaigns, ancient wars | core |
| 6 | `m06` | Flat Vector Explainer | Trade routes, logistics, business news | core |
| 7 | `m07` | Natural-Colour Relief | Deserts, rivers, civilisations on real relief | core |
| 8 | `m08` | Parchment Explorer Map | Voyages, explorers, old routes | core |
| 9 | `m09` | Nautical Blueprint Chart | Straits, navies, shipping | core |
| 10 | `m10` | Neon Night Earth | Population, cities, development at night | core |
| 11 | `m11` | Risograph Two-Colour Print | Rivers through countries, travel, design-minded audiences | core |
| 12 | `m12` | Paper Cut-out Diorama | Floods, lowlands, family-friendly elevation stacks | core |
| 13 | `m13` | Spinning Globe Arcs | Trade networks, ports, global connections | core |
| 14 | `m14` | Glowing River Network | River basins, flow-order network art | core |
| 15 | `m15` | Watercolour Wash | Nature documentaries, water, calm pacing | core |
| 16 | `m16` | Data Choropleth | Statistics, economy, ranked country data | core |
| 17 | `m17` | Isometric Terrain Blocks | Peaks, hiking, height infographics | core |
| 18 | `m18` | Ink-on-Scroll | Silk Road, ancient trade, scroll unroll | core |
| 19 | `m19` | Chalkboard Teacher Map | Lessons, exam prep, weather science | core |
| 20 | `m20` | Minimal Swiss Typographic | Brands, clean European data | core |
| 21 | `m21` | TV Weather Forecast Map | Seasons, storms, local weather (simulation-labelled) | core |
| 22 | `m22` | Countries-That Colour Fill | "Countries that…" series, general knowledge | core |
| 23 | `m23` | Flag-on-Country Map | Membership, join years, flag series | core |
| 24 | `m24` | Ranking Map | Top-10 rankings, commodities | core |
| 25 | `m25` | Guess-the-Country Map Quiz | Quizzes, kids, loopable Shorts | core |
| 26 | `m26` | True-Size Drag | Size comparisons, Mercator myths | core |
| 27 | `m27` | Label-on-Every-Country Map | "The X of each country", comment bait | core |
| 28 | `m28` | Satellite Date Event | "On this day", one historic event | satellite |
| 29 | `m29` | Satellite Two-Side Conflict | Wars and conflicts in the 80 s Shorts skeleton | satellite |
| 30 | `m30` | Satellite Distance + Clock | How far A from B, travel, flights | satellite |
| 31 | `m31` | Satellite Then vs Now Borders | Border changes, corridors, treaties | satellite |
| 32 | `m32` | Satellite People Tokens | Population vs area comparisons | satellite |
| 33 | `m33` | Satellite Province Countdown | Province rankings with official data | satellite |
| 34 | `m34` | Satellite Heat-Glow Rank | Top-N rankings with a surprise twist | satellite |
| 35 | `m35` | Satellite "Why" Explainer | Geography / nature / everyday "why" questions | satellite |
| 36 | `m36` | Satellite Province Duel | Two provinces head to head | satellite |
| 37 | `m37` | Satellite Globe Lift-and-Drop | True size on the globe | satellite |
| 38 | `m38` | Satellite Route Timer | Timed journeys by train, bus, or boat | satellite |
| 39 | `m39` | Satellite Before/After Swipe | Dams, airports, cities, coasts that changed | satellite |
| 40 | `m40` | Satellite Capital Hop | History across several places and eras | satellite |
| 41 | `m41` | Satellite Guess-the-Province | Quiz Shorts, comment bait | satellite |
| 42 | `m42` | Satellite Region Passport | Food, culture tours with a mascot | satellite |
| 43 | `m43` | Satellite Data Bubbles | One statistic for every province | satellite |
| 44 | `m44` | Field Notebook Map | City, canal, road stories with Commons photos; calm long-form | satellite |
| 49 | `m49` | Cinematic Real-Terrain 3D | Battles and geography where land and sea shape the story | cinema3d |
| 50 | `m50` | Why-on-the-Map Diorama | "Why" about a city, war, or decision; history explainers | history |
| 51 | `m51` | Frontline Every Day | Battles day by day or hour by hour | history |
| 52 | `m52` | Border Timelapse by Year | Kingdoms that grow, split, and vanish over centuries | history |
| 53 | `m53` | Mandala Influence Map | Power before borders, tribute, dual overlords | history |
| 54 | `m54` | Cast on the Map | Journeys, envoys, negotiations with recurring cast | history |
| 55 | `m55` | Then-over-Now Peel | One place in two eras: coasts, canals, erosion | history |
| 56 | `m56` | War-Board Epic | Many-sided wars and dynasties; epic or daily EP series | history |
| 57 | `m57` | Inkwash Long-Listen | 40–70 min calm long-listen documentaries | history |
| 58 | `m58` | Chibi Map History | Fun world history; map + cartoon cutaway sets | history |
| 59 | `m59` | The Whole War, Day by Day | Whole war from declaration to treaty in ~60 s silent-readable | history |
| 60 | `m60` | History HUD Map | 10–15 min chaptered history with HUD, era counter, inset stage | history |

## Kit routing (quick)

| Kit | Keys | Project path |
| --- | --- | --- |
| **core** | m01–m27 | Main Remotion project + `scripts/style-draw.ts` |
| **satellite** | m28–m44 | Same project; WebGL satellite looks (§7.6, style guide p. 103) |
| **cinema3d** | m49 | `scripts/cinema3d/` — GLO-30 terrain, example JSON under `examples/` |
| **history** | m50–m60 | `scripts/history/` — long-form chapter + Short templates (§7.8) |

## History story → style (first pick)

| Story | First choice | Also |
| --- | --- | --- |
| "Why" about a place, war, or decision | m50 | m35, m40 |
| Battle or war day by day | m51 | m29, m05, m49 |
| Kingdom over centuries | m04, m53 | m40, m55 |
| Tribute, vassals, how borders were drawn | m53 | m31 |
| Envoys, journeys, negotiations | m54 | m08, m38 |
| One place then and now | m55 | m39, m44 |
| Many-sided wars, dynasties | m56 | m29 |
| Document-led long-listen | m57 | m44 |
| Map + cartoon long form | m58 | m54, m29 |
| Whole war declaration → treaty (silent) | m59 | m51, m04 |
| Chaptered HUD long video | m60 | m58, m51 |

Example payloads: [examples/](./examples/EXAMPLES.md). Design DNA: `bun scripts/design-dna.ts --list`.