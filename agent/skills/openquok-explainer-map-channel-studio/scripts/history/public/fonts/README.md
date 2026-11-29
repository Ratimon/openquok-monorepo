# Fonts in the history kit

**Runtime:** Faces load through `@remotion/google-fonts` in `src/kit/fonts.ts` (OFL, cached on first render). Stacks follow `fontPairsLatin` in `design-dna.data.json` (Inter, IBM Plex Sans, DM Sans, Barlow, etc.). Older style kits may still call legacy family names; `F()` maps those to the same Latin loaders.

**In this folder:** `NotoSerifTC-Bold.ttf` (Traditional Chinese labels in style m56) and `OFL-note.txt` only.

**New channels:** Use `fontPairsLatin` in `design-dna.data.json` and the same Google Font families in your channel `identity.ts` (see `references/AGENTS.md` §4).