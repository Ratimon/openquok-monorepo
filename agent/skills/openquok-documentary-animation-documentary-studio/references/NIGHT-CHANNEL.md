# Night channel starter: cover system + channel template (book style 51, key s51)

Read this when the human picks style 51 Night Explainer (key `s51`), or asks for a channel like **One Question a Night** (one question a night, answered in under a minute, every number sourced), or asks for covers that make the whole channel page look like one set. It has three parts: the cover system (how every episode gets a matching 9:16 cover), the channel template (identity, audience, niche mix, cadence, voice, cover rules), and the script templates with 30 example topics.

The worked example below is our demo channel **One Question a Night**. It is an example only, not the human's channel. Keep the structure, replace the content: pick the human's own name (check it the way section 1 says), their own niche mix, and their own 30 topics. Never reuse the example's channel name, handle or cover headlines as they are. The STYLE SPEC of style 51 (palette, light, texture, type) lives in the human's style guide; ask them to paste it when you build the kit, then run Design DNA (AGENTS.md 7.4) as for any catalog style.

## 1. Channel identity (one file: `CHANNEL.md` in the project root)

Write these fields with the human in their target language before episode 1, and keep them in one constant in the kit (`src/kit/channel.ts`: `{ name, handle, promise, seriesA, seriesB }`) so the covers, the end card and the channel-page mock read the same values:

1. **Name**: 3 candidates. Check each one the same day: web search, a search on the video platform for channels and video titles, and open `/@<handle>` on that platform directly (404 = free). Drop any name an active channel in the same niche already uses. Tell the human to check other social apps in their region too (they may need a login). Reserve an ASCII handle as well.
2. **Promise**: one line that says what every episode gives (example: "One question a night, answered in under a minute, every number sourced").
3. **Audience**: who watches, when, and why (night viewing is why this look is dark with warm light and a calm voice).
4. **Niche mix**: 2-3 lanes with a share each and which cover series each lane uses.
5. **Cadence**: days and times for Shorts, and the long-video rhythm.
6. **Cover rules** and **voice rules** (sections 2 and the template below).

## 2. Cover system (two series, generated in code)

Every episode gets a 1080 × 1920 cover made by a still composition in the project (`src/covers/Cover.tsx` + one spec per episode), never by hand. One spec per episode: `{ id, series: "A" | "B", head, sub?, sky?, hero(t) }`, where `head` uses `|` for a line break and `{word}` for the one orange accent run, and `hero(t)` draws the episode's hero object from the same kit props as the video, frozen at about t = 2.4 s.

- **Series A (main lane, night)**: full-bleed night sky and scene; the hero is lit by amber and moved about 110 px down; a shade over the bottom of the frame (transparent until 56 %, then dark navy at 72-85 % opacity) seats the headline; headline Kanit Black 108 px, centred, block centred at y ≈ 1290; optional sub-line in Prompt SemiBold 46 px under the last line; grain 14 %.
- **Series B (second lane, for example everyday safety myths)**: a lighter teal panel sky (#2E6C74 / #4E9095); a series tag pill at y 250 (the series name, dark translucent fill, amber border); headline 112 px anchored at the top (y 340); sub-line in gold under it; the hero in a dark rounded card (navy to night gradient, radius 48, inset 70 px left and right, from y 760 to 220 px above the bottom); grain 12 %.
- **Rules the generator enforces**: at most 3 headline lines (measure each line; rewrap when one is wider than 960 px), exactly one accent run, nothing below y 1600 (the platform puts the view count there), the hero never behind the text, at least one amber light source in the picture. No view counts, red arrows, red circles or shocked faces.
- **First frame = cover**: beat 1 of every episode reuses its cover spec (same hero, same headline geometry), so a viewer who taps the cover sees the same picture start moving.
- **Checks**: render all covers of the season, then a 180 px wide contact sheet (`ffmpeg ... scale=180:-1,tile=5x2`); every headline must read at that size. Render a channel-page mock (`Grid`): the channel header (round avatar, name, handle, promise) above a 3 × 3 grid of the latest covers at 340 px wide, and show it to the human with the covers.

## 3. The worked example: One Question a Night

*This name is a worked example only—not a name to copy for a buyer's channel.*

### Channel promise (one line)

**One question a night, answered in under a minute, every number sourced.**

### Audience

- Working adults and students aged 18-40 who scroll before bed, like understanding the world in plain language, and do not want long videos.
- Parents who want a short answer they can retell to their kids, and people who like sharing strange-but-true facts.
- They watch at night, so the look is dark with warm light, a calm storytelling voice, no shouting, and no loud music.

### Content mix (3 lanes)

| Lane | Share | Cover series | Example |
|---|---|---|---|
| Everyday science (questions everyone has wondered) | 40% | A — One Question a Night (full-bleed night cover) | Why does the rising moon look bigger? |
| Global economics told through objects | 35% | A — One Question a Night | One steel box that made goods cheaper worldwide |
| Home safety beliefs | 25% | B — Close to home (teal panel, series tag) | Can reheating a boiled egg in a microwave really explode? |

### Posting schedule

- **Shorts: 5 episodes per week**, Monday through Friday at 8:30 p.m. (when people start scrolling before bed).
- **Wednesday is Series B (Close to home)**; the other four days are Series A, alternating science and economics.
- **Long video ~10 minutes every 2 weeks**, Sunday at 8:00 p.m., bundling 5-6 questions in one theme, e.g. "A night of moon and stars" or "Everyday things that crossed the world", using the same scenes and cover set as the Shorts.
- Always batch **2 weeks ahead**: script and fact-check Monday, voice and render Tuesday, schedule the whole week.

### Cover rules (so the channel page reads as one set)

Every episode cover comes from the project's cover generator, not by hand.

1. **9:16 image**, single scene, one hero object centred, at least one amber light source (moon, lamp, window, or light inside a device).
2. **Headline at most 3 lines**, bold soft white, exactly one orange accent word (the word that makes viewers curious, e.g. bigger, one box, explode).
3. **Series A**: full-bleed night; headline centred slightly low; optional one-line sub under the headline.
4. **Series B Close to home**: brighter teal panel background; series tag at the top; headline at the top; object in a dark card below.
5. **Keep the bottom of the cover empty**, about one-sixth of the height, because the platform overlays view counts there.
6. No view-count numbers, red arrows, red circles, or shocked faces; interest must come from the question and the light.
7. **First frame of the video is the cover in motion**, so someone tapping from the channel page sees the same image they tapped.
8. Check every cover at small size (180 px wide); the headline must still be readable.

### Voice and language

- Sound like a knowledgeable friend: warm voice, slightly slower than fast-cut clips; use polite closers only on key lines if that fits the human's language.
- The first sentence must match the cover question; the second delivers a short answer immediately—no artificial delay.
- Every number needs **2 sources that are not the same outlet**; if science has no firm conclusion, say "One idea is that …"
- For safety topics, say **"reduce risk"**, never "100% safe".

## 4. Script templates

Every script is a 4-column table `| n | time | narration | visual |`, one row per beat; visuals must match the words spoken.

Do not pad with filler; avoid calling objects "it" when a clear noun is better for clarity.

### Short 45-60 seconds (10 beats, ~520-580 words in the human's language)

| n | span | role | sample narration (moon episode) | visual |
|---|---|---|---|---|
| 1 | 0-4 s | same question as cover | Why does the moon look bigger right after it rises than when it's high in the sky? | animated cover, slow push-in |
| 2 | 4-8 s | short answer or turn | The answer is the moon did not actually get bigger | hero object shifts to match the answer |
| 3 | 8-13 s | first evidence (measurable, visible) | If you photograph both moments and measure size in the frame, they match | side-by-side, amber measure lines |
| 4 | 13-20 s | number that wows | The moon is roughly another six thousand four hundred kilometres away | diagram, digits stepping in |
| 5 | 20-25 s | history or scale | People have noticed this for more than two thousand years | historical beat, lamplight |
| 6 | 25-30 s | try-it or first mechanism | Stretch your arm and cover the moon with a fingertip | POV, hand enters frame |
| 7 | 30-35 s | result of try or second mechanism | Right after rise it blocks fully; high in the sky it still blocks fully | split screen, check marks |
| 8 | 35-41 s | popular explanation (label as an idea) | One idea is the brain compares the moon to buildings and the horizon | highlight what the brain compares |
| 9 | 41-49 s | objection or unknown | But astronauts still report this illusion | question marks around the object |
| 10 | 49-55 s | tonight's takeaway + channel name | Next time you see a huge moon, try pointing a finger at it | night outro, channel name card |

Short rules

- On-screen headline per beat at most 2 lines, one orange accent word.
- At most one number on screen per beat, and it must match what is spoken.
- Something moves every beat—at least slow push-in, twinkling stars, or flickering lamp.
- Series B Close to home: beat 2 must decide clearly—true, false, or partly true; beat 10 must give a way to reduce risk.

### Long ~10 minutes (6 chapters + intro, same scene kit as Shorts)

The long video bundles 4-6 questions in one theme. Each chapter gets a chapter card (large amber chapter number on a night background) and ends with a question that leads to the next chapter. Set description chapter timestamps from the final audio.

| time | chapter | role | example (theme "A night of moon and stars") |
|---|---|---|---|
| 00:00 | intro | big question for tonight + what viewers will get | Tonight we answer 4 night-sky questions everyone wonders but rarely asks |
| 00:40 | ch 1 | easiest question to pull viewers in | Why the rising moon looks bigger (expand Short episode 1 to ~2 min, add a paper-tube demo) |
| 02:40 | ch 2 | question that follows from ch 1 | Stars number in the millions—so why is the sky still dark? |
| 04:40 | ch 3 | history or discovery angle | Stars twinkle, planets do not |
| 06:20 | ch 4 | tied to daily life | Clocks on satellites run faster than on Earth—how that ties to maps on your phone |
| 08:20 | ch 5 | what science still does not know | One question tonight with no single answer yet |
| 09:20 | outro | 3 takeaways + next long-video theme | Short recap and invite back to One Question a Night |

Long rules

- 5-8 seconds per beat like Shorts, but breathe between chapters—1 second on the chapter title card.
- Every chapter must stand alone and be cuttable into a Short immediately (one long shoot can yield 4-5 Shorts).
- Long cover is horizontal 16:9, same rules as Short cover: hero left, headline right, one orange accent.
- Final loudness **-14 LUFS**, same as Shorts.

## 5. Topic list: 30 example topics

Cover headlines use the generator syntax: `|` = line break, `{word}` = orange accent.

Hook = first narration sentence. Every topic still needs **2 sources** checked before the real script.

Series A = One Question a Night (night cover) · B = Close to home (teal panel cover)

### Everyday science (12)

| # | cover headline | Hook | hero object | series |
|---|---|---|---|---|
| 1 | Moon at rise\|why does it look {bigger}? | Why does the moon look bigger right after it rises than when it's high in the sky? | moon, buildings | A (example ep 1) |
| 2 | Weighs {hundreds of tons}\|how does it fly? | A big plane weighs hundreds of tons at takeoff yet stays in the sky all night | airplane, moon | A |
| 3 | Submarine\|how do they talk to {people above}? | Radio waves barely reach deep under water—so how does a sub get orders from shore? | submarine | A |
| 4 | Date line\|why does it {zigzag}? | The line between today and tomorrow on a map is not as straight as you think | globe | A |
| 5 | Streetlights went {orange}\|where did they go? | Roads that used to be orange-glow are now almost all white | streetlight | A |
| 6 | Millions of stars\|why is the sky {still dark}? | If stars are countless, why is the night sky not bright all over? | sky, stars | A |
| 7 | Stars {twinkle}\|but planets do not? | Tonight, look up—points that never twinkle may not be suns | sky | A |
| 8 | After lightning\|count {how many seconds}? | When you see a flash and start counting, the number tells you how far the storm is | clouds, city | A |
| 9 | Ocean at night\|how does it {glow}? | Waves hitting shore some nights turn blue and glowing | sea | A |
| 10 | White line behind a plane\|{what is it}? | Contrails—some days they vanish fast, some days they linger | airplane | A |
| 11 | Clock on a satellite\|runs {faster} than on Earth? | Maps on your phone would drift every day if nobody corrected satellite time | globe, satellite | A |
| 12 | Sea is {salty}\|but rivers are not? | Rivers flow into the sea daily—so why does taste differ so much? | sea, river | A |

### Global economics through objects (10)

| # | cover headline | Hook | hero object | series |
|---|---|---|---|---|
| 13 | One steel {box}\|made the world's goods cheaper | Many things in your home once crossed the ocean in a ship | container ship | A (example ep 2) |
| 14 | One barrel of oil\|turns into {what}? | One barrel of crude does not only become fuel for cars | pump, barrel | A |
| 15 | One ship blocked a canal\|goods {worldwide} stalled? | In 2021 one ship stuck in a canal—and global trade stumbled | ship, canal | A |
| 16 | Black-and-white {barcode}\|how did buying change? | Before barcodes, staff typed every price by hand | basket, scanner | A |
| 17 | Cargo ship\|why sail {slower} on purpose? | Ships that could go faster sometimes go slower—for money | container ship | A |
| 18 | Plane tickets\|why does the {price change} every time? | Check the same trip twice—prices do not match | airplane | A |
| 19 | Coffee costs more\|because of {weather} on another continent? | Odd cold in one growing region reaches your morning cup | globe, coffee cup | A |
| 20 | Gold\|why is it {still valuable}? | You cannot eat gold or build a house with it—yet everyone wants it | gold | A |
| 21 | Minting coins\|and {losing money}? | Some countries stopped making coins because minting cost more than face value | coins | A |
| 22 | Whole country dark\|in a few {seconds}? | How can an entire nation's power go out together in seconds? | city at night | A |

### Home safety beliefs (8, Series B Close to home)

| # | cover headline | Hook | hero object |
|---|---|---|---|
| 23 | Reheat boiled egg\|can it {explode}? | Can reheating a boiled egg in a microwave really explode? | microwave, egg (example ep 3) |
| 24 | Fan on all night\|how {dangerous}? | The old story that sleeping with a fan in a closed room is dangerous | fan |
| 25 | Thunder outside\|use {phone} indoors? | Adults tell you to put the phone away in a storm—is that real or habit? | phone, window |
| 26 | Pour boiling water in a glass\|will it {shatter}? | Same glass—sometimes hot water is fine, sometimes it cracks instantly | glass, kettle |
| 27 | Drying clothes in the bedroom\|make you {sick}? | Rain all week—can you dry laundry in the bedroom? | rack, room |
| 28 | Switch AC on and off\|waste more {power}? | Out for half an hour—turn the AC off or leave it running? | AC unit |
| 29 | Swim after a full meal\|{cramp} myth? | As a kid you were banned from the pool after eating—any truth? | pool |
| 30 | Phone left in a hot car\|how {risky}? | Parked in sun half a day—what happens to a phone on the dash? | car, phone |

### Long-video themes (~10 minutes, built from topics above)

- A night of moon and stars: #1 #6 #7 #11
- Everyday things that crossed the world: #13 #15 #17 #19
- Planes you never thought about: #2 #10 #18
- How safe is our home really: #23 #24 #26 #28