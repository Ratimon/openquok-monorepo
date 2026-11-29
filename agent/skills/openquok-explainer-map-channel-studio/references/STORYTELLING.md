# STORYTELLING.md: story science, frameworks, short vs long, niche playbooks

Story science and frameworks for documentary channel planning and scripting. Write to the human in their language (English by default).

## How to use this file (agent)

1. When planning a channel or a series: find the niche row below (or the closest one, and say what you adapted), and write the channel's storytelling method into `channel/bible.md`: what the viewer wants, a main and a backup framework, 3 rotating hook patterns, the Shorts shape and the long-video shape, and what the channel will not do.
2. Before every script: summarise the episode as one ABT sentence. If you cannot, the story is not clear yet; fix it with the human at the topic gate.
3. Pick a framework for the episode and name it in the script header (for example `framework: in medias res + mystery box chapters`). Long videos usually mix: in medias res cold open, mystery-box chapters that each end on a new question, but/therefore links between beats, and a peak-end payoff that answers the first question.
4. Apply the Shorts or long-video rules from the table. Shorts: one idea, hook in 1 to 3 s, new picture every 2 to 3 s, burned captions, end on the payoff (never say "watch the full video"; link it with Related video). Long: cold open 20 to 40 s, 4 to 6 chapters with a sub-question each, re-hook every 2 to 3 minutes, payoff that answers the opening question, end screen in the last 5 to 20 s, at least 8:30 when mid-rolls matter.
5. Script QA: circle every weak sequential linker ("and then", "next", "after that") between beats and rewrite as "but" or "therefore", or cut the beat. Match narration language: use clear causal connectors in the script's voice, not list-like chaining. One key number per scene. Pictures change on the spoken word.
6. The **Avoid** column of the niche row is binding, on top of the ground rules in AGENTS.md.
7. The worked examples show how each framework sounds when told. Use them to explain a framework to the human or as a model of rhythm; never reuse their wording or facts as a script without fresh research and two sources (inauthentic-content rule).

## Analyse a reference video (when the human asks to study another channel's clip)

Goal: learn structure, pacing and framework, then make it in this channel's own way. Never copy expression.

1. Tell the human once: YouTube's Terms allow downloads only through YouTube's own features or with the owner's permission, so downloading is their own risk and for private study only. Go ahead only after they confirm.
2. Download into `refs/` with yt-dlp (add `refs/` to `.gitignore`). Never move the file anywhere else.
3. Transcribe with whisper (word timestamps) and find picture cuts with ffmpeg scene detection.
4. Report a table: length, second at which the first sentence ends, speaking rate, average seconds per picture, where it re-hooks the viewer, chapter structure, ending.
5. Name the framework(s) from this file and write the beat structure in abstract terms, with none of the original wording.
6. Save `refs/STRUCTURE-<channel>.md`, then delete the downloaded video and audio.
7. Propose 3 topics in this channel's niche that fit the structure. Scripts written from it use fresh research with two sources per fact and this channel's look, voice and narration style.
Never: re-upload, cut or reuse their pictures, audio, music, characters, logo, colours, fonts or wording; translate their script; treat facts from their video as a source; make the channel look like theirs.

## Why stories hold attention (research)

### Information gap
- Finding: curiosity rises when we know there is something we do not know yet, and the gap feels small enough to close.
- Use in the script: the hook must be a specific question, such as "Why did the unsinkable ship sink on its first voyage?" not "Let's talk about ships." Plant the big question up front, then open a new sub-question every chapter.
- Before: Today we are going to tell the story of the Titanic.
- After: The ship that was called unsinkable. Why did it sink on its very first voyage?
- Source: George Loewenstein, The Psychology of Curiosity, Psychological Bulletin, 1994

### Narrative transportation
- Finding: people absorbed in a story follow it more and nitpick less. The clearer the imagery, the deeper the transport.
- Use in the script: tell in scenes with place, time and people to track. You can use a "imagine you are there..." angle. Responsibility comes with that: viewers trust more easily, so every fact must be right.
- Before: In 1858 London suffered severe water pollution.
- After: Imagine waking up in London, summer 1858. The first thing that greets you is not a pretty view. It is the smell.
- Source: Melanie Green and Timothy Brock, Journal of Personality and Social Psychology, 2000

### Identifiable victim effect
- Finding: people give more to one named child with a photo than to statistics about millions of victims.
- Use in the script: open through one person (a farmer, a soldier, an apprentice), then widen to the big picture and numbers. One key number per scene.
- Before: That night there were about 2,200 people on the Titanic.
- After: Frederick Fleet, on watch in the crow's nest, was the first to see the dark shape ahead. About 2,200 people on the ship still knew nothing.
- Source: Deborah Small, George Loewenstein and Paul Slovic, Organizational Behavior and Human Decision Processes, 2007

### Causality
- Finding: between scenes, linking with "and then" turns the piece into a list. Linking with "but" or "therefore" makes it run on cause and effect.
- Use in the script: read the script and circle every "and then" or "next" between beats, then change to "but" or "therefore." If you cannot, that beat may be unnecessary.
- Before: Parliament met, and then they passed a law, and then they built pipes.
- After: The smell drifted into the chamber, therefore Parliament passed a law in 18 days, but piping the whole city took many more years.
- Source: Trey Parker and Matt Stone (South Park), NYU class 2011 · Randy Olson, Houston, We Have a Narrative, 2015 (ABT formula)

### Peak-end rule
- Finding: people remember an experience from the strongest moment and the ending, more than the average of the whole thing.
- Use in the script: place one memorable peak (a reveal, a wow shot) and end with an answer that closes the first question. Do not fade out softly.
- Before: And that is the story of the Titanic. Thanks for watching.
- After: The ship that would never sink sank in one night. But the rules born from that night mean every passenger ship today must carry enough lifeboats for everyone.
- Source: Daniel Kahneman et al., Psychological Science, 1993 · Fredrickson and Kahneman, Journal of Personality and Social Psychology, 1993

### Dual coding
- Finding: information received as both words and matching pictures is remembered better than words alone.
- Use in the script: change the picture on the word spoken. Pop numbers when numbers are spoken. A picture that does not match the words steals attention.
- Before: Voice says "18 days" while the screen still shows a generic river.
- After: On the words "18 days," a calendar on screen tears off sheets until it stops on day 18.
- Source: Allan Paivio, Imagery and Verbal Processes, 1971

## 12 frameworks

### 1. Three-act
- Origin: classic drama structure, used in almost every film and series.
- Beats: setup → problem and dead end → resolution.
- Shorts: 3 beats: situation (20%) problem (60%) answer (20%).
- Long video: Act 1 ~25%, ends with a forcing event · Act 2 ~50%, midpoint turn · Act 3 ~25%, peak and outcome.
- Fits: biography, business, general stories.
- Worked example: London, summer 1858 (long video)
  - Act 1 setup: Summer 1858, the Thames through London took sewage from the whole city. Heat lifted the smell everywhere. People called it The Great Stink.
  - Forcing event: But the people who could not escape the smell were members of Parliament, because Parliament sits right on the river.
  - Act 2 dead end: Most people then believed disease came from bad air. A citywide sewer plan had been debated for years with no progress.
  - Midpoint turn: So when the smell reached the chamber, Parliament passed a law for a new sewer system in just 18 days.
  - Act 3 resolution: Engineer Joseph Bazalgette built main sewers under London and discharged waste far from the centre.
  - Outcome: After that, London did not see major cholera outbreaks like before, except in areas not yet connected. A false belief about smell led to the real fix, because germs travel in water, not smell.

### 2. Story Spine
- Origin: Kenn Adams (improv theatre), later popularised through Pixar story rules.
- Beats: Once upon a time... Every day... Until one day... Because of that... Because of that... Until finally... And ever since then...
- Shorts: 5 sentences: Every day · Until one day · Because of that · Until finally · Ever since then.
- Long video: one chapter per "because of that," so the story runs on cause and effect throughout.
- Fits: folktales, legends, continuous historical events.
- Worked example: The king who believed his body was glass (Shorts)
  - Once upon a time: In 14th-century France there was King Charles VI.
  - Every day: He did his duties, but had recurring episodes of mental illness.
  - Until one day: For a time he believed his body was made of glass.
  - Because of that: He would not let anyone touch him, afraid he would shatter.
  - Because of that: Some records say iron rods were sewn into his clothes to keep him from breaking.
  - Until finally: His condition split the court into factions fighting for power.
  - Ever since then: This kind of delusion is called glass delusion, with more cases recorded in Europe over the following centuries.

### 3. Story Circle (8 steps)
- Origin: Dan Harmon (Community, Rick and Morty), condensed from the hero's journey.
- Beats: Comfortable world → want something → unfamiliar place → adapt → get it → pay a price → return → changed.
- Shorts: half the circle: want → unfamiliar place → get it → pay a price.
- Long video: full 8 steps, good for episodes with a character arc; the character must differ from the start by the end.
- Fits: biography, channels with recurring characters, life lessons.
- Worked example: The manuscript rejected 12 times (biography)
  - Comfortable world: Early 1990s, J.K. Rowling was a single mother in Edinburgh, short of money.
  - Want: She finished a novel about a boy wizard and wanted it published.
  - Unfamiliar place: She sent the manuscript to publishers one by one.
  - Adapt: Rejected 12 times, she kept submitting.
  - Get it: In 1997 Bloomsbury agreed to publish.
  - Pay a price: The publisher suggested initials instead of her full name, fearing boys would not buy a book by a woman.
  - Return: The first book sold well and became a seven-book series.
  - Changed: From a manuscript almost nobody wanted to books read worldwide.

### 4. Kishōtenketsu
- Origin: four-part structure from China, Japan and Korea; no conflict required.
- Beats: introduction → development → twist (something that seemed unrelated) → synthesis.
- Shorts: three ordinary beats, then beat four recontextualises the first three.
- Long video: first two chapters build knowledge, chapter three shifts to another thread, final chapter shows how both connect.
- Fits: food, culture, nature, stories with no villain.
- Worked example: How long has Mexican food been this spicy? (food Shorts)
  - Introduction: Many popular dishes are famous for heat: salsa, mole, street tacos with chilli.
  - Development: That heat comes from chilli peppers, in almost every regional kitchen today.
  - Twist: Jump to another continent: the Americas, where people grew and ate chilli for thousands of years before global trade.
  - Synthesis: Chilli spread worldwide after 1492. Before that, heat in Old World cooking mostly came from pepper and other spices. The chilli-heavy dishes many viewers call traditional are often only a few centuries old.

### 5. ABT: and, but, therefore
- Origin: Randy Olson, scientist turned filmmaker (2015).
- Beats: [situation] and [more detail] but [problem] therefore [what happened or must be done].
- Shorts: the whole clip is one ABT sentence unpacked in pictures; ideal for Shorts.
- Long video: summarise the episode in one sentence before writing, and use that as each chapter's spine.
- Fits: explainers, news, science, any niche that needs clarity.
- Worked example: Why New Orleans floods easily (45 s Shorts)
  - and: New Orleans sits on a low Mississippi delta, and the city grew very fast.
  - but: but much of the land sits below sea level behind levees, and subsidence shrinks dry ground.
  - therefore: therefore when heavy rain, river surge and Gulf tides coincide, water drains slowly.
  - Picture beats: zoom from globe to the Gulf Coast · city spread in grey · sinking bowl · three arrows of water flowing in.

### 6. Mystery box
- Origin: J. J. Abrams's TED 2007 idea and classic investigation structure.
- Beats: question → clues one by one → path that looks right but is wrong → final evidence → answer.
- Shorts: question + two clues + answer in the last line, or leave the question open for a long video.
- Long video: each chapter adds one new clue and closes on a newer question; save the reveal for late.
- Fits: cases, mysteries, hidden history, geography "why" stories.
- Worked example: Stonehenge: where did these stones come from? (long video)
  - Question: Multi-ton stones in a ring on an English plain, built around 5,000 years ago. Who put them there, and from where?
  - Clue 1: Smaller bluestones came from hills in Wales, more than 200 km away.
  - False path: Some once thought glaciers brought them; quarry finds in Wales led most researchers to think people carried them.
  - Final evidence: In 2024, research in Nature found the Altar Stone came from north of Scotland, about 700 km away.
  - Answer: We know more about where the stones came from, but still argue what it was for: calendar, burial, gathering place. That question stays open.

### 7. In medias res
- Origin: technique from Greek epic, used in documentary and series cold opens.
- Beats: start at the tensest moment → rewind to the start → march back to the opening scene → continue to the end.
- Shorts: the first 1 to 3 seconds are the tensest moment; the rest explains how you got there.
- Long video: cold open 20 to 40 s from the middle, then rewind to chapter 1; viewers stay to see the story return to that scene.
- Fits: war, disaster, cases, biography crisis moments.
- Worked example: Titanic (long video)
  - Start at peak tension: 23:40, 14 April 1912, lookouts on the crow's nest see a dark shape ahead: an iceberg.
  - Rewind: Four days earlier Titanic left Southampton as the largest ship afloat.
  - March back to the opening scene: All day on the 14th the ship had ice warnings but kept high speed, until 23:40.
  - Continue to the end: The ship sank around 2:20; lifeboats had capacity for only about half those aboard.
  - Legacy today: In 1914 shipping nations agreed SOLAS on safety of life at sea, requiring lifeboats for everyone on board.

### 8. Explainer: problem → why it's hard → way out → price
- Origin: standard science and explainer show shape.
- Beats: problem viewers recognise → why it is hard to fix → how people solved it → what the solution cost.
- Shorts: problem one line · why hard one line · unexpected fix one line.
- Long video: show failed attempts before the real fix, end on cost or side effects so it does not feel too easy.
- Fits: science, technology, economics, geography, health.
- Worked example: Why is the sky blue? (science Shorts)
  - Problem: Sunlight is white, so why is the sky blue?
  - Why hard: If the air is clear, why do we not see a black sky like in space?
  - Wrong path: Many think the sky reflects the sea, but over deserts the sky is still blue.
  - Way out: White light is many colours. Air molecules scatter blue (short waves) far more than red, so blue light reaches us from every direction.
  - Price that follows: At sunset light travels through much more air; blue scatters away en route, leaving orange-red. That is why sunsets look orange.

### 9. Countdown
- Origin: TV and magazine ranking formats.
- Beats: state ranking rules → climb from the bottom → surprise #1.
- Shorts: top 3, rising wow, #1 is the payoff.
- Long video: 5 to 10 ranks, each with its own mini hook; foreshadow that #1 will flip expectations.
- Fits: facts, quizzes, maps, rankings, nature.
- Worked example: Three longest rivers in the world (map Shorts)
  - Rules: Rank longest rivers by source to mouth.
  - #3: Yangtze, China, about 6,300 km.
  - #2 and #1: Amazon and Nile, both about 6,400 to 6,650 km.
  - Surprise #1: The champion depends where you measure the headwaters. Most atlases give the Nile, but some teams remeasured and got a longer Amazon. Both still fight for #1.

### 10. Iceberg
- Origin: forum format that became a popular clip style.
- Beats: layer everyone knows → layer enthusiasts know → layer few know → deepest layer still mysterious.
- Shorts: 3 layers, one fact each, going deeper.
- Long video: 4 to 6 layers; label certainty at each level; deeper layers must mark what is theory.
- Fits: mysteries, history, pop culture, technology.
- Worked example: Coffee iceberg (long video)
  - Everyone knows: Coffee comes from roasted beans.
  - Enthusiasts know: The bean is the seed inside a red coffee cherry, not a legume.
  - Fewer know: Legend says Ethiopian goatherd Kaldi saw goats perk up after eating coffee fruit (tell viewers it is legend, no contemporary proof).
  - Deeper: In 1511 the governor of Mecca banned coffee before the ban was lifted.
  - Deepest mystery: The clearest early evidence of brewed coffee is 15th-century Yemen; before that is still debated.

### 11. Before and after (Transformation)
- Origin: transformation documentary and business case study structure.
- Beats: old state → turning point → new state → what was gained and lost.
- Shorts: before shot · turn · after shot (good for side-by-side).
- Long video: spend enough time in the old state that viewers care; then the turn lands, and ask whether it was worth it.
- Fits: cities, rivers, business, technology, biography.
- Worked example: The stream buried under an expressway (long video, urban)
  - Old state: Central Seoul had Cheonggyecheon; after the Korean War its banks were crowded, polluted neighbourhoods.
  - Turn 1: In the 1950s to 1970s the stream was covered for roads, with an elevated expressway on top.
  - Turn 2: In 2003 the city decided to remove the expressway and reopened the stream in 2005.
  - New state: Today it is kilometres of waterfront walkway through the city.
  - Gained and lost: Most water is pumped from the Han River and groundwater, so critics call it artificial. Was it worth it? Let viewers decide.

### 12. Rashomon (multiple perspectives)
- Origin: named after Akira Kurosawa's 1950 film telling one event from several mouths.
- Beats: one event → side A's view → side B's view → verifiable evidence → what is still disputed.
- Shorts: one event, two sides disagree, then ask whom to believe (after giving evidence).
- Long video: equal time per side; separate evidence from testimony.
- Fits: disputed history, war, geopolitics, news.
- Worked example: Who reached the Americas first? (long video)
  - One event: Who was first to reach the Americas?
  - View 1: Many textbooks credit Columbus, 1492.
  - View 2: At L'Anse aux Meadows, Canada, Viking village remains; 2021 research dated woodcutting there to AD 1021.
  - View 3: Long before both, Indigenous peoples had lived on the continent for at least ten thousand years.
  - Verifiable: Vikings arrived almost 500 years before Columbus; Indigenous peoples were there before everyone.
  - Still disputed: The word "discovered" depends which shore you stand on.

## Shorts vs long videos

| | Shorts | Long video |
|---|---|---|
| Where viewers come from | Feed they can swipe past instantly; they did not choose your clip | Click from thumbnail and title; they chose you but can still leave |
| Promise | First frame and first sentence | Thumbnail, title and first 30 s must promise the same story |
| Hook | Within 1 to 3 s (in high-view map clips we measure, first sentence often ends ~3 s) | Cold open 20 to 40 s, then state the episode promise |
| Structure | One idea, ABT or 3 beats | 4 to 6 chapters, each with a sub-question; re-hook every 2 to 3 minutes |
| Picture pace | New image every 2 to 3 s | New image every 3 to 6 s; atmosphere can breathe longer |
| On-screen text | Burned into picture (many watch muted) | Separate captions; on-screen text only for key labels |
| Ending | End on payoff, or loop last frame to first; never say "watch the full video"; use Related video for the long piece | Answer the opening question, end screen in the last 5 to 20 s |
| Length | Shorts can run up to 3 minutes; shorter must be tighter | 8+ minutes unlocks mid-roll; aim 8:30+ for edit headroom |
| Measure with | Viewed vs swiped away in YouTube Analytics | Audience retention and average view duration; note drop seconds and fix next script there |

## Niche playbooks

### History
- Viewer wants: to know how events happened, and to feel like they were in that era.
- Frameworks: in medias res · Story Spine · Rashomon (disputed stories).
- Hook pattern (only with a verified fact): "In [year] the whole city believed [belief], but that belief [unexpected result]."
- Shorts: one event, one person, one ABT sentence, end with an effect still visible today.
- Long video: cold open at peak tension → rewind to causes → 4 to 5 cause-and-effect chapters → impact that still matters today.
- Avoid: every fact needs 2 sources · correct honorifics and naming · label evidence vs legend · avoid current monarchy-institution stories where policy requires care.
- Example episode: Shorts: "Parliament passed a law in 18 days because they could not stand the smell." Long: London 1858 per the three-act example above.

### War and geopolitics
- Viewer wants: to understand what each side wanted and why it ended as it did.
- Frameworks: Rashomon · explainer (problem → price) · in medias res.
- Hook pattern (only with a verified fact): "Why did this small patch of land push [country] into war?"
- Shorts: one point on the map, one reason, one number.
- Long video: each side's stakes → event sequence on a map → turning point → price paid by ordinary people.
- Avoid: stay neutral, time for every side · respect the dead, no violence as a joke · no graphic real footage · ongoing conflicts: date-stamp every claim.
- Example episode: Long "The ~190 km canal that sparked the 1956 war": Egypt (nationalising Suez) → UK, France and Israel (intervention) → US and Soviet pressure to withdraw → outcome: UK lost great-power role in the region.

### Geography and maps
- Viewer wants: to know why this place is the way it is.
- Frameworks: explainer · mystery box · countdown.
- Hook pattern (only with a verified fact): map image that contradicts common sense + "why [what you see]."
- Shorts: zoom from globe to one spot, then 1 to 3 reasons.
- Long video: question → physical geography → history → what you see today → what might change.
- Avoid: label approximate lines on screen · credit map data · disputed territory: say multiple views exist.
- Example episode: Shorts "Why New Orleans floods easily" per the ABT example above, map zoom from the Gulf Coast to the city.

### Science and everyday wonders
- Viewer wants: to understand and to feel smarter after watching.
- Frameworks: explainer · mystery box · ABT.
- Hook pattern (only with a verified fact): "Your body does this every day without you knowing."
- Shorts: one question, one mechanism, one concrete comparison visual.
- Long video: question → wrong answer most people believe → experiment or evidence → real answer → impact on daily life.
- Avoid: separate research from speculation · do not overclaim beyond the paper · one study is not a final verdict.
- Example episode: Shorts "Why the sky is blue" per the explainer example above.

### Business, brands and economics
- Viewer wants: to see how money flows, who wins, and why.
- Frameworks: before and after (rise and fall) · three-act · Rashomon (competitors).
- Hook pattern (only with a verified fact): "This company sold cheaper than everyone but earned more than everyone" (only with numbers verified).
- Shorts: one surprising number and one reason that explains it.
- Long video: small start → big decision → crisis → outcome → lesson viewers can use.
- Avoid: no investment advice · financial figures from filings or official sources, always with year · no attacks on people or brands without evidence.
- Example episode: Long before/after: 2007 Nokia largest phone seller → same year iPhone launches → 2013 Nokia sells mobile business to Microsoft → lesson: how fast market leaders can fall.

### Cases and mysteries
- Viewer wants: to puzzle it out themselves and to know what is true.
- Frameworks: mystery box · iceberg · in medias res.
- Hook pattern (only with a verified fact): "This case had three witnesses and none of their stories matched."
- Shorts: one clue and a hanging question that drives curiosity.
- Long video: event → people involved → clues one by one → theories → what is confirmed vs not.
- Avoid: respect victims and families · do not accuse anyone courts have not convicted · label theories clearly · watch defamation rules.
- Example episode: Long "The man who hijacked a plane and vanished mid-air": November 1971, "Dan Cooper" hijacked a US flight, took $200,000 ransom, parachuted out → clues piece by piece → 2016 FBI ended active pursuit, identity still unknown.

### Folktales, legends and belief
- Viewer wants: a good story and the meaning inside it.
- Frameworks: Story Spine · Kishōtenketsu · Story Circle.
- Hook pattern (only with a verified fact): "This tale, in an older version than you heard as a kid, ends differently."
- Shorts: shortened tale in 5 Story Spine beats, one moral line at the end.
- Long video: tell the tale for fun first → regional variants → historical roots → meaning that still applies.
- Avoid: say legend, not verified history · no mockery of religion or belief · modern translations may be copyrighted; use public-domain versions or retell in your own words.
- Example episode: Shorts "The hare and the tortoise" via Story Spine: every day the hare boasts speed · one day the tortoise challenges · overconfident, the hare naps mid-race · the tortoise crosses first · ever since, slow and steady beats fast and careless.

### Biography
- Viewer wants: to see an ordinary person become extraordinary and what it cost.
- Frameworks: Story Circle · three-act · before and after.
- Hook pattern (only with a verified fact): "Before the world knew his name, he almost quit."
- Shorts: one life decision that changed everything.
- Long video: childhood just enough to understand → what they wanted → obstacles → lowest point → success and price paid → what they left the world.
- Avoid: attributed quotes need sources (many misattributed) · do not invent dialogue without saying so · respectful naming for notable people.
- Example episode: Manuscript rejected 12 times, per the Story Circle example above.

### Health and psychology
- Viewer wants: to understand themselves and what they can try.
- Frameworks: explainer · before and after (case study) · ABT.
- Hook pattern (only with a verified fact): "Your brain tricks you like this every day."
- Shorts: one bias or mechanism and one real-life example.
- Long video: situation everyone has faced → mechanism → research → limits of the research → what you might try.
- Avoid: no diagnosis or medical advice · follow YouTube medical information policy · say when findings are not yet replicated.
- Example episode: Long "Why we remember endings better than the whole trip": familiar scenario (remember a trip from the last day) → Redelmeier and Kahneman 1996: colonoscopy patients remembered peak pain and the end more than total duration → limits → practical takeaways.

### Technology and AI
- Viewer wants: how it works and how it may affect life.
- Frameworks: explainer · before and after · countdown.
- Hook pattern (only with a verified fact): "Every time you press this, something happens you never see."
- Shorts: one mechanism, one comparison visual.
- Long video: old problem → who built the fix → how it works → side effects → future (label as projection).
- Avoid: tech goes stale fast, date everything · no hype or fear-mongering · separate rumours from official announcements.
- Example episode: Shorts "QR codes were not invented for payments": 1994 Denso Wave in Japan invented QR to track car parts in factories; today it is how whole countries pay.

### Food and culture
- Viewer wants: origins and meaning of what they see every day.
- Frameworks: Kishōtenketsu · Story Spine · iceberg.
- Hook pattern (only with a verified fact): "The food you eat almost daily was once only for the rich" (when evidenced).
- Shorts: one dish, one origin beat, one twist.
- Long video: dish on the table today → trace upstream → journey across city or country → adaptation → meaning today.
- Avoid: many origin stories are legend, say so · do not stereotype whole nations · respect cultures that are not yours.
- Example episode: Shorts "How long has Mexican food been this spicy?" per the Kishōtenketsu example above.

### Nature, animals and space
- Viewer wants: awe at scale, time and strangeness.
- Frameworks: countdown · mystery box · Kishōtenketsu.
- Hook pattern (only with a verified fact): fact that sounds impossible + relatable comparison, e.g. "as big as how many football fields."
- Shorts: one wow fact and one comparison image.
- Long video: mystery → how scientists searched → what we know → what we still do not.
- Avoid: every number sourced · separate proven from hypothesis · do not cast animals as villains for thrills.
- Example episode: Shorts "Animals that survived space": 2007 scientists sent tardigrades outside an orbiting craft; many came back → scale: most tardigrades are under 1 mm long.

### Life lessons
- Viewer wants: usable insight without feeling preached at.
- Frameworks: Story Spine (fable mode) · before and after · Story Circle.
- Hook pattern (only with a verified fact): "One man refused gold because he saw what others did not."
- Shorts: one story, one insight; let viewers infer before you state it.
- Long video: 3 true stories tied by one principle → name the principle → how to apply it daily.
- Avoid: story, not sermon · no unsourced quotes · do not promise outcomes for viewers.
- Example episode: Shorts "The cracked cup that became more beautiful": Japanese kintsugi repairs broken pottery with lacquer and gold dust; the crack becomes the most beautiful part. Let viewers state the moral.

### News and current events
- Viewer wants: fast grasp of what happened, why it matters, what to watch next.
- Frameworks: ABT · explainer · Rashomon.
- Hook pattern (only with a verified fact): "What happened yesterday will affect your [something close to the viewer] like this."
- Shorts: 3 beats: what happened · why it matters · what to watch.
- Long video: timeline → stakeholders → what each side wants → confirmed facts → unknowns.
- Avoid: timestamp all information · official sources, no guessing · correct quickly when facts change (pin comment) · watch YouTube sensitive-events policy.
- Example episode: Structure template (apply to verified breaking news): "Global oil prices rose yesterday" → what happened · why it hits your commute · what to watch next, with on-screen dateline.