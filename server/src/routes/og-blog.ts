import { Router } from "express";
import { siteConfig } from "../siteConfig.js";

const router = Router();

const SITE_URL = siteConfig.url;
const OG_IMAGE = `${SITE_URL}/og-image.png`;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

// Blog post metadata (mirrors client/src/content/blog/posts.ts)
// Keep in sync when adding new posts.
const blogPosts: Record<string, { title: string; description: string; heroImage?: string }> = {};

let spaTemplate: string | null = null;

async function getSpaTemplate(): Promise<string | null> {
  if (spaTemplate) return spaTemplate;
  try {
    const res = await fetch(`${SITE_URL}/?_raw=1`);
    if (res.ok) {
      spaTemplate = await res.text();
      return spaTemplate;
    }
  } catch {}
  return null;
}

setInterval(() => { spaTemplate = null; }, 10 * 60 * 1000);

function injectMeta(template: string, meta: { title: string; description: string; url: string; image: string }) {
  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(meta.description)}"`)
    .replace(/<meta property="og:type" content="[^"]*"/, `<meta property="og:type" content="article"`)
    .replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${esc(meta.title)}"`)
    .replace(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${esc(meta.description)}"`)
    .replace(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${esc(meta.url)}"`)
    .replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${esc(meta.image)}"`)
    .replace(/<meta name="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${esc(meta.title)}"`)
    .replace(/<meta name="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${esc(meta.description)}"`)
    .replace(/<meta name="twitter:image" content="[^"]*"/, `<meta name="twitter:image" content="${esc(meta.image)}"`)
    .replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${esc(meta.url)}"`);
}

function buildFallbackHtml(meta: { title: string; description: string; url: string; image: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${siteConfig.name}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${esc(meta.url)}">
<meta property="og:image" content="${esc(meta.image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(meta.title)}">
<meta name="twitter:description" content="${esc(meta.description)}">
<meta name="twitter:image" content="${esc(meta.image)}">
<meta name="theme-color" content="#1a0a2e">
<link rel="canonical" href="${esc(meta.url)}">
<style>body{background:#110d1b;color:#f5f5f5;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}a{color:#c084fc}</style>
</head>
<body>
<p>Loading... <a href="${esc(meta.url)}">View on ${siteConfig.name}</a></p>
</body>
</html>`;
}

async function servePage(res: import("express").Response, meta: { title: string; description: string; url: string; image: string }) {
  const template = await getSpaTemplate();
  if (template) {
    res.type("html").send(injectMeta(template, meta));
  } else {
    res.type("html").send(buildFallbackHtml(meta));
  }
}

// GET /blog/:slug
router.get("/:slug", async (req, res) => {
  const post = blogPosts[req.params.slug];

  if (post) {
    const image = post.heroImage ? `${SITE_URL}${post.heroImage}` : OG_IMAGE;
    await servePage(res, {
      title: `${post.title} | ${siteConfig.name}`,
      description: post.description,
      url: `${SITE_URL}/blog/${req.params.slug}`,
      image,
    });
  } else {
    // Unknown slug, serve generic blog OG tags
    await servePage(res, {
      title: `Blog | ${siteConfig.name}`,
      description: "Pokemon TCG community content: chase card rankings, set guides, price analysis, and collection tips.",
      url: `${SITE_URL}/blog/${req.params.slug}`,
      image: OG_IMAGE,
    });
  }
});

export default router;
