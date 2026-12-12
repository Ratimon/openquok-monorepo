# How to pass Meta Business verification for a Facebook app — secret-admin copy & paste

**Published:** [How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok](https://www.openquok.com/blog/how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok) (updated 2026-12-12).  
**Workflow:** secret-admin → **blog-manager** → edit existing post. Paste each fenced block into the matching field. Paste **content** into **Content → HTML source**.  
**Topic:** [How-to Tutorials](https://www.openquok.com/blog/topic/howtotutorials) (`howtotutorials`, id `d5f7a000-0000-4000-a000-000000000202`).  
**Rule:** FAQ, HowTo, Product, and **Audience card** live in **form fields only**. Do not paste them again into `content` HTML ([web-seo-blog](../../.cursor/rules/web-seo-blog.mdc)).  
**Voice:** ASD-STE100. Short sentences. Active voice.  
**Related blog:** [Why Facebook banned my Reel Page or channel](/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change) — after OAuth go-live, Reels ban levels and safe Graph API publishing.  
**Related blog:** [Schedule Facebook Page posts, Reels, Stories, and comments with OpenQuok](/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok).  
**Cover (live):** `aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.841838883006039.jpg`  
**Inline images (5 — do not drop):** verification reject `…0.7058083556375582.png`; Facebook Login for Business `…0.18655974829326305.webp`; App credentials `…0.3158164972931995.webp`; API permissions `…0.5067402118051998.webp`; OAuth redirect URIs `…0.007172681723384811.webp`.

---

## title

```
How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok
```

## slug

```
how-to-pass-meta-business-verification-for-a-facebook-app-or-skip-it-with-openquok
```

## description

```
Building a Facebook, Instagram, or Threads App? Meta business verification often rejects mismatched legal names and addresses. Step-by-step for your own app—or connect on OpenQuok Cloud without operator setup.
```

## topic

```
How-to Tutorials (slug: howtotutorials, id: d5f7a000-0000-4000-a000-000000000202)
```

## reading_time_minutes

```
7
```

---

## Audience card — preset

```
developers
```

## Audience card — title

```
Developers
```

## Audience card — description

```
You connect Meta channels and need verification or a workable bypass path.
```

## Audience card — audience_type (optional)

```
Developers wiring Facebook, Instagram, or Threads to OpenQuok
```

---

## product.name

```
OpenQuok
```

## product.description

```
Social scheduler with Meta OAuth for Facebook Page, Instagram, and Threads. Self-host with your own developer app and App Review, or connect on OpenQuok Cloud and skip operator business verification while you approve every publish on the calendar.
```

## product.brand

```
OpenQuok
```

## product.url

```
https://www.openquok.com/social-media-management
```

---

## howto_name

```
How to Pass Meta Business Verification for a Facebook App — or Skip It With OpenQuok
```

### howto_step 1 name

```
Create a Meta Business app
```

### howto_step 1 text

```html
<p>In Meta for Developers, create a Business-type app. Add Facebook Login for Business, Instagram, and/or Access the Threads API for your social scheduler.</p><p>Self-host details: <a href="/docs/social-integration/facebook">Facebook</a>, <a href="/docs/social-integration/instagram">Instagram</a>, <a href="/docs/social-integration/threads">Threads</a>.</p>
```

### howto_step 2 name

```
Store App ID and App Secret safely
```

### howto_step 2 text

```html
<p>Copy App ID and App Secret (and Threads credentials if needed) into backend environment variables on self-host OpenQuok only. Restart the API. Never expose secrets in the browser or git.</p>
```

### howto_step 3 name

```
Request publish permissions
```

### howto_step 3 text

```html
<p>Request advanced access only for permissions your scheduler uses. Match OpenQuok self-host docs before you submit App Review so your screencast and permission list align.</p>
```

### howto_step 4 name

```
Pass Meta business verification
```

### howto_step 4 text

```html
<p>Match legal name and address exactly across Business Manager, your website, bank statements, and utility bills. Use official documents — not user-generated invoices. Fix the profile before you resubmit.</p><p>Help: <a href="https://www.facebook.com/business/help/159334372093366" rel="noopener noreferrer nofollow" target="_blank">Documents for Business Verification</a> and <a href="https://www.facebook.com/business/help/1095661473946872" rel="noopener noreferrer nofollow" target="_blank">Classic Business Verification</a>.</p>
```

### howto_step 5 name

```
Complete App Review and go Live
```

### howto_step 5 text

```html
<p>Submit App Review with a clear screencast. Register exact OAuth redirect URIs. Link Pages and Instagram in Business Suite. Set Live mode, then connect via Add channel in your OpenQuok dashboard.</p><p>After go-live, read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a> for OAuth-safe Reels publishing. Operator setup: <a href="/docs/social-integration/facebook">Facebook</a>, <a href="/docs/social-integration/instagram">Instagram</a>, and <a href="/docs/social-integration/threads">Threads</a>.</p>
```

### howto_step 6 name

```
Use OpenQuok Cloud to skip operator setup
```

### howto_step 6 text

```html
<p>Sign up, open a workspace, and use Add channel for Facebook, Instagram, or Threads. Complete Meta OAuth for your accounts and schedule without your own business verification or App Review for OpenQuok’s operator app.</p><p>Page Reels playbook: <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a>.</p>
```

---

## FAQ

### FAQ 1 question

```
Why was my Meta business verification rejected?
```

### FAQ 1 answer

```html
<p>Common causes are a legal name or address that does not match your documents exactly, uploads that are blurry or cropped, expired proof, a website that does not show the legal business name, or using user-generated invoices instead of official registration or tax documents.</p><p>Fix your Meta Business Manager profile first, then upload new proof. See Meta’s <a href="https://www.facebook.com/business/help/159334372093366" rel="noopener noreferrer nofollow" target="_blank">Documents for Business Verification</a> for accepted document types in your country.</p>
```

### FAQ 2 question

```
Must my bank statement address match my utility bill for Meta?
```

### FAQ 2 answer

```html
<p>The address in Business Manager should match the address on every document you submit. If your bank statement and utility bill show different street lines or formats, automated review may reject the bundle.</p><p>Use one consistent registered address in Business Manager, on your website, and on all proof you upload.</p>
```

### FAQ 3 question

```
Does Meta accept invoices I create myself?
```

### FAQ 3 answer

```html
<p>No. Invoices you make in Word, Canva, or generic accounting templates are not substitutes for official business registration, tax certificates, or bank statements that Meta lists for your country.</p><p>Use documents from a government registry, tax authority, or regulated bank — not a PDF you designed yourself.</p>
```

### FAQ 4 question

```
Is business verification the same as App Review?
```

### FAQ 4 answer

```html
<p>No. Business verification proves your business entity in Business Manager. App Review approves how your app uses each API permission (often with a screencast).</p><p>A social scheduler on your own Meta app usually needs both before Live mode can serve users outside your tester list.</p>
```

### FAQ 5 question

```
Do I need my own Facebook app to run a social scheduler?
```

### FAQ 5 answer

```html
<p>On OpenQuok Cloud, no. You connect with OAuth through Add channel, and OpenQuok operates the Meta developer app.</p><p>Self-hosted OpenQuok requires your own app, server secrets, redirect URIs, and App Review when the app is Live for users outside testers. Start with <a href="/docs/social-integration">social integration</a> and <a href="/self-hosting">self-hosting</a> if you choose that path.</p>
```

### FAQ 6 question

```
Can Facebook still restrict my Page after I pass verification and use the API?
```

### FAQ 6 answer

```html
<p>Yes. Business verification and App Review unlock OAuth publishing. They do not exempt you from spam, integrity, or automation rules.</p><p>Browser bots, Group blast tools, and high-frequency duplicate Reels can still trigger restrictions. Read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a> and schedule through <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Facebook Page scheduling with OpenQuok</a> with human approval on each post.</p>
```

---

## content (HTML source)

```html
<p>Many people want to build an app that integrates with Facebook — a social scheduler, a marketing dashboard, or a tool that posts to Instagram and Threads from one place.</p><p>Meta allows that through official APIs. First you must pass gates that have nothing to do with your product UI: a developer app, business verification, permission requests, and often App Review.</p><p>Teams report weeks of waiting or a rejection with little detail. Meta’s review systems compare what you type in Business Manager with what appears on uploaded documents. Small mismatches fail the check.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.7058083556375582.png" alt="Meta rejects Business Verification" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.7058083556375582.png"><p>This guide walks the full path if you self-host OpenQuok or run your own Meta app. If you only need to schedule <strong>your</strong> Pages and profiles, jump to <a href="#step-6-skip-verification-use-openquok-cloud">Step 6</a>.</p><p>Verification gets you API access. It does not remove Meta spam or integrity rules. After you publish Reels on a Page, read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a> for ban levels, Group automation limits, and safe Graph API scheduling.</p><h2>Step 1. Create your Meta developer app</h2><p>Sign in to Meta for Developers and create an app.</p><p>For a social scheduler, you usually choose <strong>Other</strong> as the use case and <strong>Business</strong> as the app type. Then add the products you need:</p><ul><li><p><strong>Facebook Login for Business</strong> — Facebook Page and Instagram (Business)</p></li><li><p><strong>Instagram</strong> — Instagram (Standalone) login</p></li><li><p><strong>Access the Threads API</strong> — Threads</p></li></ul><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.18655974829326305.webp" alt="Set Facebook Login for Business" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.18655974829326305.webp"><p>One app can serve Facebook and Instagram. Threads still uses its own app ID and secret in the dashboard.</p><p>Self-host operators: follow our network guides — <a href="/docs/social-integration/facebook">Facebook</a>, <a href="/docs/social-integration/instagram">Instagram</a>, and <a href="/docs/social-integration/threads">Threads</a> — and the <a href="/docs/social-integration">integration overview</a>.</p><p><strong>Short on time?</strong> Go to <a href="#step-6-skip-verification-use-openquok-cloud">Step 6</a> if you do not want to own a public Meta app.</p><h2>Step 2. App ID, App Secret, and server-side storage</h2><p>Meta gives you an <strong>App ID</strong> (public) and an <strong>App Secret</strong> (private). Threads has separate ID and secret fields in the same app.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.3158164972931995.webp" alt="Copy Meta App Credentials" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.3158164972931995.webp"><p>On self-host OpenQuok, you put these in backend environment variables and restart the API. Never put secrets in the browser, mobile app, or a public git repo.</p><p>These values identify your app. They do <strong>not</strong> by themselves let you publish for customers. Verification and permissions come next.</p><h2>Step 3. Request permissions your scheduler actually uses</h2><p>Meta grants access in pieces. You request permissions for actions such as publishing to a Page, posting to Instagram, or publishing Threads content.</p><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.5067402118051998.webp" alt="Set Facebook API Permissions" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.5067402118051998.webp"><p>Ask only for what your integration needs. OpenQuok’s self-host docs list the permission set per network so your later App Review submission matches real behavior.</p><p>If a permission is missing, publish calls fail even when App ID and Secret are correct.</p><h2>Step 4. Meta business verification — where most rejections happen</h2><p><strong>Business verification</strong> proves to Meta that the business in Business Manager is real. It is separate from <strong>App Review</strong> (permission use cases and screencasts). You often need both before a Live app can serve users outside your tester list.</p><p>Meta’s checks behave like automated document matching — not a human chat. Treat every field and every upload as something a system will compare line by line.</p><h3>Match legal name and address exactly</h3><p>The <strong>legal business name</strong> in Meta Business Manager must match the name on official documents character for character. “LLC” vs “L.L.C.”, missing “Inc.”, or a trade name instead of the registered name can fail.</p><p>The <strong>address</strong> on your Business Manager profile must match the address on the proof you upload. If your bank statement shows one street line and your utility bill shows another format, Meta may reject the bundle. Use documents that show the <strong>same</strong> registered address you entered in Business Manager.</p><p>Your <strong>website</strong> should show the legal business name clearly. If reviewers cannot find that name on the site, verification often stalls.</p><h3>Use document types Meta accepts</h3><p>Meta publishes country-specific lists of accepted proof — typically items such as certificate of incorporation, business tax or VAT registration, official business licenses, and bank statements. See Meta’s help article <a href="https://www.facebook.com/business/help/159334372093366" rel="noopener noreferrer nofollow" target="_blank">Documents for Business Verification</a> for your country.</p><p>General rules that repeat in Meta guidance:</p><ul><li><p>Documents must be <strong>official</strong>, <strong>valid</strong>, and <strong>not expired</strong></p></li><li><p>Uploads must be <strong>legible</strong> — not cropped, blurry, or low resolution</p></li><li><p>Prefer <strong>original PDFs or photos</strong> where required; scans, photocopies, or screenshots are often rejected when originals are expected</p></li><li><p>Supported languages are limited; use an accepted language or an official translation where Meta allows it</p></li></ul><h3>What often fails (including automated review)</h3><p>Meta does not always share a specific rejection reason. These patterns show up often:</p><ul><li><p>Business name on the document ≠ name in Business Manager</p></li><li><p>Registration number or address ≠ what you typed in the profile</p></li><li><p><strong>User-generated invoices</strong> — invoices you create yourself in Word, Canva, or accounting templates are <strong>not</strong> treated like official tax or registration proof</p></li><li><p>Bank statement or utility bill that does not show the legal entity name Meta expects</p></li><li><p>Mismatch between <strong>bank statement address</strong> and <strong>utility bill address</strong> when both are used as proof — pick one consistent address everywhere</p></li><li><p>Website legal name missing or only a brand name with no registered entity</p></li></ul><p>Before you resubmit, open Business Manager and each document side by side. Fix the profile first, then upload new proof — not the other way around.</p><p>Classic verification starts from Meta Business Suite → <strong>Security Center</strong> (wording may vary by region). Details: <a href="https://www.facebook.com/business/help/1095661473946872" rel="noopener noreferrer nofollow" target="_blank">Classic Business Verification</a>.</p><p>Building a Facebook app integration is viable. This step is why many teams look for a shortcut — see <a href="#step-6-skip-verification-use-openquok-cloud">Step 6</a>.</p><h2>Step 5. App Review, Live mode, OAuth, and first connect</h2><p>After verification (when required), you submit <strong>App Review</strong> for advanced permissions. Include a clear screencast: user signs in, grants access, schedules or publishes a test post.</p><p>Then:</p><ol><li><p>Register <strong>OAuth redirect URIs</strong> exactly as your OpenQuok web app uses them (each self-host guide lists paths).</p></li><li><p>Link Facebook Pages and Instagram professional accounts in Business Suite where required.</p></li><li><p>Switch the app to <strong>Live</strong> when real users publish outside Development mode.</p></li><li><p>Connect in the OpenQuok dashboard via <strong>Add channel</strong> and complete OAuth.</p></li></ol><img class="mx-auto block h-auto w-auto max-h-[min(70vh,26rem)] max-w-full rounded-md border border-base-300" src="https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.007172681723384811.webp" alt="Set redirect URLs in Meta Developer App" data-storage-path="aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.007172681723384811.webp"><p>Operators: <a href="/self-hosting">self-hosting</a> plus the social integration guides in Step 1.</p><p>OAuth and Live mode are only the gate. Keep approval on each post, avoid browser login bots, and stay under Reels API frequency caps — see <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a> and <a href="/blog/schedule-facebook-page-posts-reels-stories-and-comments-with-openquok">Facebook Page scheduling with OpenQuok</a>.</p><h2>Step 6. Skip operator verification and App Review — OpenQuok Cloud</h2><p>If your goal is a <strong>social scheduler for your own brand</strong> — not a public Meta app for thousands of strangers — you usually do not need to run Step 4 for OpenQuok’s operator apps.</p><p>On <a href="/docs/cloud">OpenQuok Cloud</a>, OpenQuok already completed operator-side Meta app registration and review. You:</p><ol><li><p><a href="/sign-up">Sign up</a> and open a workspace (<a href="/pricing">pricing</a>).</p></li><li><p>Use <a href="/docs/channels/connect">Add channel</a> on Home.</p></li><li><p>Connect <a href="/channels/facebook">Facebook Page</a>, <a href="/channels/instagram">Instagram</a>, or <a href="/channels/threads">Threads</a>.</p></li><li><p>Sign in with Meta and approve access to <strong>your</strong> assets.</p></li><li><p>Schedule from the calendar; you approve each publish.</p></li></ol><p>You still follow Meta account rules (for example, Instagram Business needs a Page linked in Meta). You skip owning verification documents, env secrets, and App Review for OpenQuok’s app.</p><p>Automate later with the <a href="/social-media-posting-api">posting API</a> or <a href="/social-media-scheduling-api">scheduling API</a>.</p><p>For Facebook Page Reels after connect, follow <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a> so OAuth scheduling does not turn into browser bots or spam bursts.</p><blockquote id="blog-prompt-1"><p><strong>Two paths.</strong> Self-host when you must control the Meta app. Cloud when you want Facebook app integration outcomes — scheduled posts — without fighting document matching.</p></blockquote><p><a href="/sign-up">Start free on OpenQuok</a>.</p><h2>Verification is worth it for some teams — not for every scheduler</h2><p>Passing Meta business verification is the right investment if you ship a multi-tenant product on your own app ID.</p><p>Operators who scale Reels after go-live should still read <a href="/blog/why-facebook-banned-my-reel-page-or-channel-and-what-to-change">Why Facebook banned my Reel Page or channel (and what to change)</a> so enforcement signals do not undo the work you did in Steps 4 and 5.</p><p>It is the wrong investment if you only needed a reliable Facebook, Instagram, and Threads calendar. You now know why rejections happen — and that Cloud connect was built for that second job.</p><p>More after signup: <a href="/docs/getting-started-for-public-api">public API getting started</a> and <a href="/docs/channels/connect">connect channels</a>.</p>
```
