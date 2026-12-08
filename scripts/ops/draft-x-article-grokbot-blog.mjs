/**
 * Draft grokbot blog as X article for a chosen integration (default @RATi_MOn).
 * Run from repo root: node scripts/ops/draft-x-article-grokbot-blog.mjs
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
const X_INTEGRATION_ID =
  process.env.X_INTEGRATION_ID ?? "bc22eefc-3c95-4730-8786-8f70a7ea9fa3";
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

function injectHeroImage(html, imageUrl) {
  const hero = `<figure><img src="${imageUrl}" alt="Grok Bot second brain with OpenQuok — workflow cover" /></figure>\n`;
  return html.replace(/<h2>Grokbot second brain full guide/, `${hero}<h2>Grokbot second brain full guide`);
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
let html = injectHeroImage(absolutizeLinks(extractBlogHtml()), COVER_URL);
html = html.replace(/<blockquote>/g, "<p><em>").replace(/<\/blockquote>/g, "</em></p>");

const coverUpload = await apiJson(token, "/public/upload-from-url", {
  method: "POST",
  body: JSON.stringify({ url: COVER_URL }),
});
const coverPath = coverUpload?.data?.filePath ?? coverUpload?.filePath;
const coverId = coverUpload?.data?.id ?? coverUpload?.id;

const scheduledAt = new Date(Date.now() + 90_000).toISOString();

const payload = {
  body: html,
  scheduledAt,
  status: "scheduled",
  integrationIds: [X_INTEGRATION_ID],
  isGlobal: true,
  providerSettingsByIntegrationId: {
    [X_INTEGRATION_ID]: {
      post_type: "article",
      article_title: ARTICLE_TITLE,
      article_status: "draft",
      article_cover: coverId ? { id: coverId, path: coverPath } : { path: coverPath },
    },
  },
};

console.log("Integration:", X_INTEGRATION_ID);
console.log("Scheduled X article draft at", scheduledAt);
const created = await apiJson(token, "/public/posts", {
  method: "POST",
  body: JSON.stringify(payload),
});
console.log(JSON.stringify(created, null, 2));