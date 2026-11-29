# STYLE-CARD scaffold

Use this when the human pastes an e-book **STYLE SPEC** or when you are about to run Design DNA. After `bun scripts/design-dna.ts` runs, the real card at the project root replaces this scaffold.

## Before Design DNA

| Field | Your value |
| --- | --- |
| Channel name | `<channel name>` |
| Niche | `<niche in one line>` |
| Book style # or key | `<1–51 or sNN>` |
| Human pasted STYLE SPEC? | yes / no — if no, run Design DNA only; if yes, lock scene rules from the paste |

```bash
bun <skill-folder>/scripts/design-dna.ts "<channel name>" "<niche>" --style <NN|sNN> --out STYLE-CARD.md
bun <skill-folder>/scripts/design-dna.ts --check STYLE-CARD.md
```

## After Design DNA (sections to expect)

The generated `STYLE-CARD.md` includes:

- **Book style** — catalog key, English name, niche fit
- **Palette** — roles: bg, surface, ink, primary, accent, highlight (hex)
- **Typography** — heading/body pair (Google Fonts, Latin OFL families)
- **Caption box** — shape and contrast rule
- **Texture / motion / transition** — from the data catalog
- **Signature move** — one repeatable motion device
- **Rules** — Commons photos, uniqueness check, no logo cloning
- **`json card` block** — machine-readable card for `--check`

## When the human overrides the card

1. Edit palette or fonts in the markdown prose only after re-running `--check`.
2. Log the change date in `channel/styles-log.md`.
3. Never swap to another channel's mascot, palette pairing, or caption wording.