---
title: Publish via the UI
description: Add your own building block or playbook on OpenQuok — username, editor, review, and Skill Builder.
order: 2
lastUpdated: 2026-12-16
---

<script>
import { Callout, CardGrid, LinkCard, Steps } from '$lib/ui/components/docs/mdx/index.js';
</script>

You publish listings from your OpenQuok account. No repository access is required.

## Before you start

<Steps
	howToName="List Playbooks or Building block"
	howToDescription="Add your own building block or playbook on OpenQuok."
>

### Sign in

Create an account or sign in at <a href="/sign-in">Sign in</a>. Publishing is only available to logged-in users.

### Choose a public username

Your listings appear under <code>/creators/your-username</code>. If prompted, complete <a href="/account/choose-username">Choose username</a> before creating a building block or playbook.

### Know what you are publishing

Decide whether you are sharing a single **building block** or a **playbook** stack. See <a href="/docs/publish-listings/listing-types">Listing types explained</a> if you are unsure.

</Steps>

## Publish a building block

<Steps
	howToName="Publish a building block"
	howToDescription="Publish a building block: Add your own building block or playbook on OpenQuok — username, editor, review, and Skill Builder."
>

### Open Saved

Go to <a href="/account/saved">Account → Saved</a> and open the **Library** tab. For a full tour of that page, see <a href="/docs/saved">Saved</a>.

### Start a new building block

Click **New building block**. This opens the listing editor at <code>/account/saved/building-block/new</code>.

### Fill in the basics

Add a clear **title**, **slug**, **description**, and **category**. Choose **Skills**, **MCP**, or **Both** as the extension type, then add the fields that match:

- **Skills** — install command and optional setup doc URL
- **MCP** — tools list, transport, setup doc URL, and detail-page server config
- **Both** — separate skills and MCP sections

Add **tags** so people can filter your listing on the hub (for example social platforms or content types).

### Save, then submit for review

Click **Create** or **Update** to save. When you are ready for others to see it, turn **Publish** on and save again.

<Callout type="warning">
<p>Community listings need <strong>platform admin approval</strong> before they show on <a href="/building-blocks">Building Blocks</a>. Until then, status shows as awaiting approval in your account.</p>
</Callout>

</Steps>

## Publish a playbook

You can create a playbook in two ways.

### From your account

<Steps
	howToName="Publish a playbook"
	howToDescription="You can create a playbook in two ways."
>

### Open Library

Go to <a href="/account/saved">Account → Saved</a> → **Library**.

### Click New playbook

Opens <code>/account/saved/playbook/new</code>.

### Add metadata and members

Set title, description, category, and tags. Select which **building blocks** belong in the stack (your own drafts or published entries from the catalog).

### Submit for review

Save the draft, then enable **Publish** when ready. Playbooks also require admin approval before appearing on <a href="/playbooks">Playbooks</a>.

</Steps>

<h3 id="skill-builder">From Skill Builder</h3>

<a href="/tools/skill-builder">Skill Builder</a> is a visual way to compose a playbook:

1. Pick building blocks from the library (OpenQuok Core is included by default).
2. Arrange **workflow steps** — CLI commands, prompts, and notes.
3. Preview the exported `SKILL.md` on the right.
4. Sign in and click **Save as playbook** to open the playbook editor with your draft pre-filled.

<Callout type="tip" title="Start from the hub">
<p>On <a href="/building-blocks">Building Blocks</a>, select multiple entries and use <strong>Create playbook</strong> to jump into Skill Builder with those blocks already chosen.</p>
</Callout>

## After you submit

| Status | What it means |
| --- | --- |
| **Draft** | Only you can see and edit the listing |
| **Awaiting approval** | You submitted; an admin has not approved yet |
| **Published** | Live on the public hub and on your creator page |

You can **unpublish** from your account to remove a listing from the catalog without deleting your work.

**Delete** is available for drafts you no longer need.

## Manage existing listings

From <a href="/account/saved">Account → Saved</a> → **Library**:

- **Edit** — update copy, tags, install commands, or stack members
- **View public page** — opens the live hub detail URL when status is **Published** (approved on the catalog). Draft or awaiting-approval entries stay in your account only until an admin approves them.
- **Unpublish** — hide from the catalog while keeping bookmarks and stack links

Your creator profile at <a href="/creators">Creators</a> lists your published building blocks and playbooks once you have at least one approved listing.

## Launchpad product pages

Product listings (launch showcase) live on <a href="/account/products">Account → Products</a>, not under Saved. The product page is <code>/products/your-slug</code> on Launchpad — separate from Extensions Hub URLs.

### Business profiles vs product listings

| Concept | Where in the app | What it is |
| --- | --- | --- |
| **Business profile** | <a href="/account?tab=auto-submit">My Dashboard → Auto-submit</a> tab | Brand kit (name, logo, site, discovery fields) used for directory autofill and listing ownership |
| **Product listing** | <a href="/account/products">Account → Products</a> | One public product page per listing — <code>/products/your-slug</code> on Launchpad |

Each <strong>main</strong> business profile powers at most <strong>one</strong> product listing and slug. You can showcase <strong>many social posts</strong> on that single page as separate post groups; you do not need a second profile for another post.

### New product page vs list another post

| Your goal | Start here | What you do |
| --- | --- | --- |
| Showcase <strong>another social post</strong> on a product page you already have | <a href="/account/products">Account → Products</a> → <strong>Manage</strong> on the row, or open <code>/account/products/your-slug</code> | <strong>List another post</strong> or <strong>Add post</strong> — post URL, then connect or pick the channel that published it. No new slug and no business-profile step. |
| Launch a <strong>new public product page</strong> (new brand or new slug) | <strong>Launch product</strong> on <a href="/account/products">Account → Products</a>, or <a href="/submit/new">/submit/new</a> | Full submit wizard: first post, then link a <strong>main</strong> profile that does not already have a queued or approved listing. Use <strong>Another product brand</strong> only when the launch is a separate company or product—not another post on a page you already listed. |

<Callout type="tip" title="Already listed?">
<p>If a main profile is tied to a live or in-review listing, the launch wizard blocks a second page for that profile and points you to <strong>Manage</strong> and <strong>List another post</strong> on <code>/account/products/your-slug</code> instead.</p>
</Callout>

<Steps
	howToName="List another post on an existing product page"
	howToDescription="Add a showcased social post to a product listing you already manage."
>

### Open the listing

Go to <a href="/account/products">Account → Products</a>, click <strong>Manage</strong> for the product, then <strong>List another post</strong>. You can also open <code>/account/products/your-slug/add-post</code> directly.

### Add the post URL

Paste the public URL of the native post you want on the leaderboard (same networks supported as the launch wizard).

### Connect or select the channel

Choose the social account that published the post, or complete OAuth if the channel is not connected yet. When import succeeds, the post appears under launch history for that listing.

</Steps>

<Steps
	howToName="Launch a new product page"
	howToDescription="Open a new public /products/slug page with its own main business profile."
>

### Start Launch product

From <a href="/account/products">Account → Products</a>, click <strong>Launch product</strong>, or go to <a href="/submit/new">/submit/new</a>.

### Submit the first post and profile

Follow the wizard: post URL and channel, then pick an eligible main profile or create <strong>Another product brand</strong> for a genuinely new product.

### Manage from Account → Products

After submit, open <code>/account/products/your-slug</code> for overview, history, and more <strong>List another post</strong> actions.

</Steps>

### Cleaning up duplicate main profiles

If you see two similar mains in the launch wizard (for example two OpenQuok profiles), you usually created a second main during a second <strong>Launch product</strong> run instead of using <strong>List another post</strong> on the listing you already have.

<Callout type="warning" title="Keep the profile tied to your listing">
<p>On <a href="/account?tab=auto-submit">My Dashboard → Auto-submit</a>, keep the main profile connected to your product listing at <a href="/account/products">Account → Products</a>. Delete only the <strong>extra, unused</strong> duplicate from its profile card (<strong>Delete business profile</strong>). Deleting removes tailored directory variants and launch progress for that profile and cannot be undone. OpenQuok does not merge duplicate profiles automatically.</p>
</Callout>

| Status | What you click | What opens |
| --- | --- | --- |
| **Approved** | **View page** or **View public page** in the owner sidebar | The live, indexable product page on Launchpad |
| **Draft**, **queued**, or **rejected** | **Preview your product** | The same slug with an owner preview banner (`noindex`). Only workspace members (and platform admins in review) can load it. |
| Any non-unpublished status | **Share a preview** in the listing manager **sidebar** (under the nav) | A copyable link at <code>/products/preview/…</code> you can send to collaborators without sign-in. **Open**, **New link**, and **Turn off** match the Uneed-style flow. Share previews are never on the public leaderboard and are not indexed. |

<Callout type="tip" title="Preview vs live">
<p><strong>Preview your product</strong> is for you and your team before approval. <strong>Share a preview</strong> is for external readers with an unlisted token link. After approval, use <strong>View page</strong> for the public URL people should bookmark and share.</p>
</Callout>

## Related

<CardGrid>
<LinkCard title="Listing types explained" description="Building blocks vs playbooks, Skills vs MCP vs Both" href="/docs/publish-listings/listing-types" />
<LinkCard title="Building Blocks hub" description="See how published building blocks appear to visitors" href="/building-blocks" />
<LinkCard title="Playbooks hub" description="See how published playbooks appear to visitors" href="/playbooks" />
</CardGrid>
