# m52 map that moves by year: research note (checked 31 Oct 2026)

Demo story: Lan Na from Mangrai's Chiang Rai (BE 1805) to the thesaphiban (BE 2442). The dataset covers upper mainland Southeast Asia, 1262 to 1899.

## 1. Data we tried first: historical-basemaps (A. Ourednik, GPL-3.0)

`world_<year>.geojson` was scanned for 1200 to 1914 over lon 90-112, lat 4-28. Cached as `cache/hb_world_<year>.geojson`.

| year | mainland SEA polities in the file | usable for Lan Na? |
|---|---|---|
| 1279, 1300 | Pagan, Sukhothai (covers all of northern Thailand, Chiang Mai included), Khmer Empire, Đại Việt, Champa | no: Lan Na and Hariphunchai are missing |
| 1400 | Sukhothai (three fragments, one covers the Lan Na area), Ayutthaya, Khmer | no: Lan Na is labelled Sukhothai |
| 1492, 1500, 1530 | Ayutthaya (covers Lan Na), Laos, Pegu, "Burmese kingdoms", Shan states | no |
| 1600, 1650, 1700, 1715 | "Lan Na" as its own polygon | shape only, and in these years Lan Na was a Burmese vassal |
| 1783 to 1900 | Rattanakosin Kingdom (Lan Na and Laos folded in), Burma, Annam, French Indochina | context only |

BORDERPRECISION is 1 (approximate) up to 1600, then 3 from 1650. That 3 is not credible for this region. Conclusion: historical-basemaps cannot carry a Lan Na story. We use it as a cross-check only, and no hb geometry ships in m52.

## 2. Our dataset (usable, labelled approximate)

- **Units**: HydroBASINS level-7 sub-basins (WWF HydroSHEDS v1, about 2,400 km² each, 1,164 basins in lon 91.5-109, lat 11.5-27). Tai mueang were valley polities, so watershed lines are an honest stand-in for the edge of a basin league. Modern Natural Earth admin-1 units are used only to *pick* basins. The borders you see are watersheds.
- **Zones** (37): groups of basins, for example Kok basin (Chiang Rai), Ing basin (Phayao), Kengtung east of the Salween, Mong Nai west of it, and Sipsong Panna (a box over Xishuangbanna inside Yunnan). Rules are in `assets/_archived/m52/m52-dataset.ts` → `ZONES`.
- **Epochs** (11): 1262, 1292, 1296, 1338, 1360, 1449, 1477, 1550, 1558, 1775, 1899. Each epoch assigns every zone an owner (solid fill) and optionally a hatch polity (vassal of, or claimed or contested sphere). See `EPOCHS`.
- **Exports**: `assets/_archived/m52/m52-polities.geojson` (155 features: epoch × polity × own/over, with km², zones, sources and notes; edges traced on a 0.05° lattice, so they are good to about 5 km). `public/geo/m52.json` holds the runtime lattice the style morphs.
- **Rebuild**: `bun tools/bake/m52.ts` (needs `cache/b/hybas_as_lev07_v1c.*` from https://data.hydrosheds.org/file/hydrobasins/standard/hybas_as_lev07_v1c.zip).

## 3. Claims on screen and their sources

| on screen | value | sources | note |
|---|---|---|---|
| Mangrai founds Chiang Rai | BE 1805 / CE 1262 | th.wikipedia Mangrai; en.wikipedia Lan Na | |
| Hariphunchai taken | ~ BE 1835 / CE 1292 | en.wikipedia Hariphunchai (1292); th.wikipedia Mangrai (Chin Kalamali Pakon BE 1835) | **disagreement**: the Chiang Mai chronicle gives 1824 / 1281 (th.wikipedia Mangrai, en.wikipedia Lan Na). Shown as an evidence chip |
| Chiang Mai founded, capital moves | BE 1839 / CE 1296 | th.wikipedia Mangrai; en.wikipedia Lan Na | Khelang (Lampang) taken the same year (th.wikipedia Mangrai) |
| Mangrai's reach: Kengtung, Chiang Rung (hatched) | 1296 | th.wikipedia Mangrai (north to Chiang Rung and Kengtung; not Phayao, Nan or Phrae); en.wikipedia Lan Na (claimed Kengtung, Mong Nai, Chiang Hung); en.wikipedia Kengtung State | hatched, because it was tribute or claim, not direct rule |
| Phayao joins Lan Na | ~ BE 1881 (timeline tick only) | th.wikipedia Phaya Kham Fu; th.wikipedia Nakhon Rats Phayao | **disagreement**: en.wikipedia Lan Na says Tilokaraj took Phayao in 1456 |
| Ayutthaya, Lan Xang appear | 1351, 1353 | en.wikipedia Ayutthaya Kingdom + th.wikipedia Kingdom of Ayutthaya (BE 1893); en.wikipedia Lan Xang + th.wikipedia Lan Xang kingdom (BE 1896) | |
| Tilokarat: Phrae and Nan join, golden age | ~ BE 1992 / CE 1449 | th.wikipedia King Tilokaraj; en.wikipedia Tilokaraj | years for Phrae and Nan vary by source, so the hold says ~ and the caption names the reign, not a year |
| campaigns to the Shan states and Chiang Rung (hatched) | 1449 | th.wikipedia King Tilokaraj (took Chiang Rung, Mong Nai, Laikha, Hsipaw…); en.wikipedia Tilokaraj ("attacked Chiang Hung and the Shan region several times but could not impose control") | **disagreement**, so the hatch is labelled uncertain and northern Shan (Hsipaw) is left out |
| Sukhothai merged into Ayutthaya | 1438 | en.wikipedia Sukhothai Kingdom; th.wikipedia Sukhothai kingdom (BE 1981) | |
| Buddhist council at Wat Chet Yot | BE 2020 / CE 1477 | th.wikipedia King Tilokaraj; th.wikipedia Lan Na kingdom; en.wikipedia Lan Na | |
| Hanthawaddy taken by Toungoo; Champa loses its centre | 1539; 1471 | en.wikipedia Hanthawaddy kingdom + th.wikipedia Hanthawaddy kingdom (BE 1830-2082); en.wikipedia Champa + en.wikipedia Champa–Đại Việt War (1471) | context in the 1550 epoch: Đại Việt takes central Champa to the Cù Mông pass, Panduranga in the south stays Cham until the 1775 epoch |
| Bayinnaung gains Chiang Mai, Lan Na a Burmese vassal | BE 2101 / CE 1558 | en.wikipedia Bayinnaung (Mekuti surrendered on 2 Apr 1558); en.wikipedia Lan Na; th.wikipedia Lan Na kingdom (Burmese rule 2101-2317) | caption says Mekuti surrendered without a fight |
| "~ 200 years" | 2101-2317 = 216 years | th.wikipedia Lan Na kingdom; en.wikipedia Lan Na ("200-year Burmese rule") | |
| Lan Na lords with Siam take Chiang Mai, vassal of Siam | BE 2317 / CE 1775 | en.wikipedia Lan Na (Kawila, 15 Jan 1775); en.wikipedia Siamese conquest of Lanna (1774–1775) | **calendar**: Jan 1775 still counts as BE 2317 in the old Thai year (new year in April), so the chip says so. Chiang Saen stayed Burmese to 1804, so Kok and Phayao basins are hatched Burmese (~) |
| Lan Na enters Siam's thesaphiban | BE 2442 / CE 1899 | en.wikipedia Lan Na (thesaphiban 1899); en.wikipedia Nakhon Chiang Mai (1775–1899) | th.wikipedia Monthon Phayap: monthon Lao Chiang from 2437, name Monthon Phayap from 30 Jun 2443. The caption says "monthon system" and avoids the name and year conflict. Xaignabouri stays Siamese in the 1899 epoch (ceded 1904); the demo does not morph to today's borders, so no "lost territory" animation appears |

## 4. km² (ending panel)

Sums of HydroBASINS `SUB_AREA` (km²) over the zones of the 1477 epoch. These are areas of **our** approximate outline, so they are shown rounded to 1,000 with ~:

- direct rule (solid): 95,962 km², shown as ~ 96,000
- with the hatched sphere (Kengtung, Mong Nai and Laikha, Sipsongpanna): 220,595 km², shown as ~ 221,000
- today's 8 upper-northern provinces (Natural Earth outlines, spherical area): 88,799 km², shown as ~ 89,000 (DOPA official total is about 85,850 km², a 3 % generalisation gap)
- countries the golden-age outline falls in today: THA 95,962 · MMR 96,089 · CHN 28,544 km², so 3 countries

The style throws at load time if any of these change, so the narration cannot drift from the data.

## 5. Sensitivities

- No king portraits or royal tokens. Seats are code-drawn chedi pins, and overlords are banner icons.
- Kings are named in captions only (Mangrai, King Tilokaraj, King Bayinnaung) with royal-register verbs. No Chakri-dynasty king is named.
- The narration avoids conquest grievance. Uncertain spheres are hatched and labelled "sources do not agree". The ending compares area with today's provinces and does not animate any modern border loss.

## 6. Licences

- HydroBASINS v1: © WWF HydroSHEDS, used under licence (statement in `tools/manifest.ts`, credit on screen).
- Natural Earth: public domain.
- Terrain Tiles (AWS Open Data: SRTM, GMTED2010, ETOPO1).
- historical-basemaps (GPL-3.0): consulted only, not shipped in m52.
- Polity assignments: ours. Cite the per-feature `sources` when reusing.