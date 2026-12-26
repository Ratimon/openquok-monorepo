---
title: DaisyUI theming
description: Use theme colors with DaisyUI semantic theme in the OpenQuok UI.
order: 4
lastUpdated: 2026-03-30
---

<script>
import { Badge, Callout, CardGrid, DocsExternalLink, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

## Overview

Use **DaisyUI semantic color utilities** for backgrounds, text, and borders so the UI respects the active theme on `html[data-theme]`. Registered app themes: **`forest`**, **`light`**, **`lemonade`** (see `appThemes.ts` and the header theme switcher).

Route defaults: **`lemonade`** on launch-directory routes — public `/` (social chart home), `/products`, `/charts`, `/submit`, `/claim` (and nested paths) and account `/account/products` (product listing manager). **`forest`** everywhere else. **`lemonade`** overrides `--color-warning` in `app.postcss` so ratings and badges stay visible on pale green surfaces (stock DaisyUI lemonade warning is nearly achromatic). `/agents`, `/channels`, `/blog`, `/browser-extension`, `/directory-submission-tool`, `/social-media-management`, API landings, pricing, docs, and the rest of the marketing site. Route sync does not use `localStorage`; each navigation reapplies the route default (so `/agents/...` stays **forest** after visiting `/products/...`). The header theme switcher only overrides the current page until the next navigation. SSR sets `html[data-theme]` via `hooks.server` on launch-directory URLs. `LaunchDirectoryThemeScope` is layout-only — it does not nest a separate theme.

Avoid hardcoded Tailwind colors and avoid `dark:*` variants.

## Rules

<Steps
	howToName="How to Use DaisyUI Syntax"
	howToDescription="Use DaisyUI semantic colors so UI respects the active theme in OpenQuok."
>

### Use semantic classes

Prefer semantic tokens like:

- <Badge text="bg-base-100" variant="default" /> page / card background
- <Badge text="bg-base-200" variant="default" /> elevated surfaces
- <Badge text="border-base-300" variant="default" /> borders/dividers
- <Badge text="text-base-content" variant="default" /> primary text
- <Badge text="text-base-content/70" variant="default" /> muted text
- <Badge text="hover:bg-base-200" variant="default" /> hover surfaces
- <Badge text="bg-primary" variant="default" /> + <Badge text="text-primary-content" variant="default" /> brand buttons

Avoid:

- <Badge text="bg-white" variant="deprecated" /> / <Badge text="text-black" variant="deprecated" />
- <Badge text="bg-neutral-900" variant="deprecated" />
- <Badge text="dark:*" variant="deprecated" />

### Example

```html
<!-- ✅ GOOD: theme follows data-theme -->
<header class="bg-base-100 border-b border-base-300">
  <a class="text-base-content hover:bg-base-200">Link</a>
</header>

<!-- ❌ BAD: hardcoded and dark: variant -->
<header class="bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700">
  <a class="text-neutral-700 dark:text-neutral-200">Link</a>
</header>
```

### When copying shadcn-style components

When adding or editing components under <Badge text="web/src/lib/ui/" variant="path" />, replace shadcn-style tokens with DaisyUI semantics. Common mappings:

| Shadcn / registry class | Use instead (DaisyUI) |
|-------------------------|------------------------|
| <code>text-muted-foreground</code> | <code>text-base-content/70</code> |
| <code>text-foreground</code> | <code>text-base-content</code> |
| <code>bg-background</code> | <code>bg-base-100</code> |
| <code>ring-offset-background</code> | <code>ring-offset-base-100</code> |
| <code>focus:ring-ring</code> | <code>focus:ring-primary</code> |
| <code>text-primary-foreground</code> | <code>text-primary-content</code> |
| <code>text-secondary-foreground</code> | <code>text-secondary-content</code> |
| <code>bg-destructive</code> / <code>text-destructive-foreground</code> | <code>bg-error</code> / <code>text-error-content</code> |
| <code>bg-black/50</code> (overlays) | <code>bg-base-content/50</code> |
| generic <code>border</code> | <code>border border-base-300</code> |

</Steps>

<Callout type="warning" title="Why this matters">
<p>Hardcoded colors and <code>dark:*</code> variants bypass DaisyUI themes and create inconsistent UI across themes.</p>
</Callout>

## References

- <DocsExternalLink href="https://daisyui.com/docs/colors/">DaisyUI Colors</DocsExternalLink>
- <DocsExternalLink href="https://daisyui.com/docs/themes/">DaisyUI Themes</DocsExternalLink>

## Related Section(s)

<CardGrid>
<LinkCard title="Developer Guidelines" description="Back to the developer guidelines hub" href="/docs/developer-guidelines" />
<LinkCard title="Documentation contribution" description="Docs components and authoring conventions" href="/docs/documentation-contribution" />
</CardGrid>

