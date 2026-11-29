# m59 war by the day in one minute: research notes (demo war: Franco-Prussian War, 1870-1871)

Every figure on screen, two sources each. Where sources differ the clip says ~ and gives the range.
Fetched 31 Oct 2026 (wikitext via `action=raw`).

Sources
- [EN] Wikipedia, "Franco-Prussian War" (casualties section cites Clodfelter, *Warfare and Armed Conflicts*, 2017, p.187;
  Nolte 1884): https://en.wikipedia.org/wiki/Franco-Prussian_War
- [FR] Wikipédia, "Guerre franco-allemande de 1870" (cites Boniface 2022, Bourguinat & Vogt 2020):
  https://fr.wikipedia.org/wiki/Guerre_franco-allemande_de_1870
- [DE] Wikipedia, "Deutsch-Französischer Krieg" (cites Clodfelter 2002, Nolte 1884):
  https://de.wikipedia.org/wiki/Deutsch-Franz%C3%B6sischer_Krieg
- [AL] Wikipedia, "Alsace–Lorraine": https://en.wikipedia.org/wiki/Alsace%E2%80%93Lorraine
- [B] Britannica, "Franco-German War" and "Treaty of Frankfurt" (summary pages):
  https://www.britannica.com/event/Franco-German-War · https://www.britannica.com/event/Treaty-of-Frankfurt
- Battle / siege articles on EN Wikipedia: Siege of Metz (1870), Battle of Sedan, Siege of Belfort, Battle of
  Coulmiers, Siege of Strasbourg (infobox dates and results).

## Frame of the war
| Fact | On screen | Source 1 | Source 2 |
|---|---|---|---|
| Start: France declares war 19 Jul 1870 | day 0 | EN | DE / B |
| Armistice, Paris capitulates 28 Jan 1871 | ticker holds | EN | FR |
| Treaty of Frankfurt 10 May 1871 | result card | EN | B |
| German Empire proclaimed at Versailles 18 Jan 1871 | headline, card | EN | FR |
| Third Republic proclaimed in Paris 4 Sep 1870 | headline | EN | FR |

## Battles and sieges (dates, winner)
| Event | Date | Source 1 | Source 2 |
|---|---|---|---|
| Wissembourg | 4 Aug 1870 | EN (main article) | FR |
| Wörth (Frœschwiller) + Spicheren | 6 Aug 1870 | EN | FR |
| Borny-Colombey, Mars-la-Tour, Gravelotte-St Privat | 14, 16, 18 Aug 1870 | EN | FR |
| Siege of Metz 19 Aug - 27 Oct 1870, ~173,000-193,000 men captured ("~ 170,000-190,000") | | EN "Siege of Metz" (193,000 captured) | FR (plus de 170,000 prisonniers) |
| Sedan 1-2 Sep 1870, Napoleon III captured, 104,000 captured ("~ 100,000") | | EN "Battle of Sedan" | FR / B |
| Siege of Paris 19 Sep 1870 - 28 Jan 1871 | | EN | FR |
| Strasbourg besieged 14 Aug (FR: 11 Aug) - falls 28 Sep 1870 ("~ 6 weeks") | | EN "Siege of Strasbourg" | FR |
| Toul falls 23 Sep 1870 | | FR | EN |
| Orléans taken 11 Oct 1870, lost at Coulmiers 9 Nov (French win), retaken 4 Dec 1870 | | EN "Battle of Coulmiers" + main | FR |
| Amiens 27 Nov, Beaune-la-Rolande 28 Nov, Champigny 30 Nov-2 Dec, Loigny 2 Dec 1870 | | EN | FR |
| Hallue 23 Dec 1870, Bapaume 3 Jan, Le Mans 10-12 Jan, Lisaine 15-17 Jan, St-Quentin + Buzenval 19 Jan 1871 | | EN | FR |
| Belfort besieged 3 Nov 1870 - 18 Feb 1871, never taken; stays French in the treaty | badge "besieged N days" | EN "Siege of Belfort" | FR / B (Belfort excluded from the cession) |

## Losses (cumulative counters + card)
| Figure | On screen | Source 1 | Source 2 |
|---|---|---|---|
| French dead incl. disease 138,871 | counter end 138,871; card "~ 139,000" | EN (Clodfelter / Nolte) | DE (Nolte 1884: 138,871); FR gives 139,000-151,000 |
| German dead 44,781 (28,306 battle deaths) | counter end 44,781; card "~ 45,000 (some sources up to ~ 50,000)" | EN (Clodfelter) | DE (44,781); FR 45,000-51,000 / 50,000 |
| French battle deaths ~77,000 (41,000 KIA + 36,000 DOW), >45,000 disease | shapes the curve | EN | FR (139,000 total) |
| French prisoners 383,860 (+ 90,192 interned in Switzerland, 6,300 Belgium, not counted) | counter end 383,860; card "~ 370,000-380,000" | EN (Clodfelter) | FR (370,000 in the text; 474,414 incl. internees in the infobox) |

How the counters move (MODEL, labelled "approximate" on screen): battle deaths are spread over the battles in proportion to
each battle's killed + wounded from its Wikipedia infobox (rounded, used only as weights; no per-battle number is shown
as a fact), each over its days with a smoothstep; deaths from disease / missing run linearly from 4 Aug 1870 to the
treaty. Prisoners use the same method with each event's captured count as the weight (Sedan and Metz dominate).

## The peace
| Figure | On screen | Source 1 | Source 2 |
|---|---|---|---|
| Alsace-Moselle ceded: 14,496 km² ("~ 14,500 km²"), = today's Bas-Rhin + Haut-Rhin + Moselle | annex outline + card | AL | EN / B |
| Population ~1.6 million (1866 census 1,596,198) | "~ 1.6 million people" | AL | B |
| Indemnity 5 billion francs; partial German occupation until paid, last troops left Sept 1873 | card | EN | B |

## The day field (APPROXIMATE, says so on screen)
- German-held zones are hand-drawn keyframes (src/kit/m59-data.ts ZONES, 16 dates) around documented town captures
  (Nancy mid-Aug, Reims 4-5 Sep, Laon 9 Sep, Orléans 11 Oct, Chartres 21 Oct, Dijon 31 Oct, Amiens 27-28 Nov, Rouen
  5 Dec, Le Mans 12 Jan, Alençon 16 Jan, Tours 19 Jan; Dijon evacuated 27 Dec, Orléans lost 9 Nov), then interpolated
  per lattice cell with a signed-distance morph. Bake probes (tools/bake/m59.ts output): Wissembourg day 15.4
  (3-4 Aug), Nancy 28.4 (16 Aug), Sedan 42.9 (31 Aug), Reims 49.6 (7 Sep), Orléans 81.7 / lost 112.3 / 137.8
  (8 Oct / 8 Nov / 3 Dec), Amiens 129.3, Rouen 138.9, Le Mans 177.5, Dijon 101.5 / 160.9, Metz pocket 99.9,
  Paris pocket 192.8, Belfort never.
- Siege pockets (Paris r 0.14°, Metz, Strasbourg, Belfort, smaller fortresses) stay French until the surrender date.
- Borders on the base map are today's (Natural Earth): France's 1870 border equals today's except Alsace-Moselle
  being French then; German states shown as today's Germany (position reference only).

## Licences
- Natural Earth 10m (public domain): land, countries, departments, rivers, lakes.
- Terrain Tiles on AWS Open Data (SRTM / GMTED2010 / ETOPO1): relief raster.
- Fonts: Inter, Barlow Condensed, Source Sans 3 (`@remotion/google-fonts` in `src/kit/fonts.ts`).
- Sound: optional, our own ffmpeg synths only (tools/sfx.sh: bed-doc.wav, impact.wav, tick.wav); nothing third-party.