/**
 * Schedule grokbot blog as unpublished Dev.to draft (@openquok default).
 * Run from repo root: node scripts/ops/draft-devto-article-grokbot-blog.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const BLOG_COPY = path.join(
  ROOT,
  "docs/blog/grokbot-second-brain-blog-manager-copy-paste.md",
);
const MCP_JSON = path.join(ROOT, ".cursor/mcp.json");

const COVER_URL =
  "https://abkydcstowozoggfxaei.supabase.co/storage/v1/object/public/blog_images/aa1a6c25-d1dc-43d7-9b13-a3e8ac48caf1-0.5672703626420834.jpg";
const CANONICAL_URL =
  "https://www.openquok.com/blog/grokbot-second-brain-full-guide-openquok-ai-social-media-manager-full-prompts";
const X_ARTICLE_URL = "https://x.com/RATi_MOn/status/2129961163408724445";
const DEVTO_INTEGRATION_ID =
  process.env.DEVTO_INTEGRATION_ID ?? "e9435ead-0d7b-4946-b297-811f5d01e48d";
const ARTICLE_TITLE =
  "Grokbot Second Brain Full Guide: OpenQuok AI Social Media Manager (+ Full Prompts)";

function loadToken() {
  const mcp = JSON.parse(fs.readFileSync(MCP_JSON, "utf8"));
  const auth = mcp.mcpServers?.openquok?.headers?.Authorization ?? "";
  return auth.replace(/^Bearer\s+/i, "").trim();
}

function extractBlogHtml() {
  const md = fs.readFileSync(BLOG_COPY, "utf8");
  const start = md.indexOf("## content (HTML body)");
  const fenceStart = md.indexOf("```html", start);
  const fenceEnd = md.indexOf("```", fenceStart + 7);
  return md.slice(fenceStart + 7, fenceEnd).trim();
}

function absolutizeLinks(html) {
  return html
    .replace(/\shref="\/([^"]*)"/g, ' href="https://www.openquok.com/$1"')
    .replace(/\ssrc="\/([^"]*)"/g, ' src="https://www.openquok.com/$1"');
}

function prependSyndicationNote(html) {
  const note = `<p><em>This Dev.to draft syndicates the <a href="${CANONICAL_URL}">canonical OpenQuok blog guide</a>. The long-form version was published first on X: <a href="${X_ARTICLE_URL}">@RATi_MOn article</a>.</em></p>\n`;
  return note + html;
}

async function apiJson(token, pathname, init = {}) {
  const url = `https://api.openquok.com/api/v1${pathname}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  if (!res.ok) {
    throw new Error(`${pathname} ${res.status}: ${typeof body === "string" ? body : JSON.stringify(body)}`);
  }
  return body;
}

const token = loadToken();
let html = prependSyndicationNote(absolutizeLinks(extractBlogHtml()));

const coverUpload = await apiJson(token, "/public/upload-from-url", {
  method: "POST",
  body: JSON.stringify({ url: COVER_URL }),
});
const coverPath = coverUpload?.data?.filePath ?? coverUpload?.filePath;

const scheduledAt = new Date(Date.now() + 90_000).toISOString();

const payload = {
  body: html,
  scheduledAt,
  status: "scheduled",
  integrationIds: [DEVTO_INTEGRATION_ID],
  isGlobal: true,
  providerSettingsByIntegrationId: {
    [DEVTO_INTEGRATION_ID]: {
      title: ARTICLE_TITLE,
      article_status: "draft",
      tags: ["openquok", "grok", "ai", "webdev"],
      canonical: CANONICAL_URL,
      main_image: coverPath ? { path: coverPath } : undefined,
    },
  },
};

console.log("Dev.to integration:", DEVTO_INTEGRATION_ID);
console.log("Scheduled Dev.to draft at", scheduledAt);
const created = await apiJson(token, "/public/posts", {
  method: "POST",
  body: JSON.stringify(payload),
});
console.log(JSON.stringify(created, null, 2));