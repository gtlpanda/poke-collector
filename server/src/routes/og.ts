import { Router } from "express";
import { findUserByUsername, getAllUserCardStatuses } from "../db.js";
import logger from "../logger.js";
import { siteConfig } from "../siteConfig.js";

const router = Router();

const SITE_URL = siteConfig.url;
const OG_IMAGE = `${SITE_URL}/og-image.png`;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

/**
 * Cache the SPA's index.html from the static site to use as a template.
 * OG/meta tags get replaced dynamically per request.
 */
let spaTemplate: string | null = null;

async function getSpaTemplate(): Promise<string | null> {
  if (spaTemplate) return spaTemplate;
  try {
    const res = await fetch(`${SITE_URL}/?_raw=1`);
    if (res.ok) {
      spaTemplate = await res.text();
      return spaTemplate;
    }
  } catch {
    // Static site not reachable (local dev, cold start). Fall back to minimal HTML.
  }
  return null;
}

// Refresh template every 10 minutes to pick up new deploys
setInterval(() => { spaTemplate = null; }, 10 * 60 * 1000);

function injectMeta(template: string, meta: { title: string; description: string; url: string; image: string }) {
  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(meta.description)}"`)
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
<meta property="og:type" content="profile">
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
<meta name="color-scheme" content="dark">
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

async function getProfileMeta(username: string) {
  const user = await findUserByUsername(username);
  if (!user || !user.isPublic) {
    return {
      title: `${siteConfig.name} | Pokemon TCG Collection Tracker`,
      description: "Track your Pokemon TCG chase cards, build digital binders, and get real-time restock alerts.",
      url: `${SITE_URL}/u/${username}`,
      image: OG_IMAGE,
    };
  }

  const { statuses } = await getAllUserCardStatuses(user.id);
  const owned = Object.values(statuses).filter((s) => s === "owned").length;
  const wishlist = Object.values(statuses).filter((s) => s === "wishlist").length;
  const total = owned + wishlist;

  return {
    title: `${user.username}'s Collection (${owned} cards) | ${siteConfig.name}`,
    description:
      total > 0
        ? `${user.username} owns ${owned} and wants ${wishlist} Pokemon TCG chase cards. View their full collection on ${siteConfig.name}.`
        : `${user.username}'s Pokemon TCG chase card collection on ${siteConfig.name}.`,
    url: `${SITE_URL}/u/${user.username}`,
    image: OG_IMAGE,
  };
}

// GET /u/:username
router.get("/:username", async (req, res) => {
  try {
    const meta = await getProfileMeta(req.params.username);
    await servePage(res, meta);
  } catch (err) {
    logger.error({ err, username: req.params.username }, "OG profile meta error");
    await servePage(res, {
      title: `${siteConfig.name} | Pokemon TCG Collection Tracker`,
      description: "Track your Pokemon TCG chase cards, build digital binders, and get real-time restock alerts.",
      url: `${SITE_URL}/u/${req.params.username}`,
      image: OG_IMAGE,
    });
  }
});

// GET /u/:username/followers
router.get("/:username/followers", async (req, res) => {
  await servePage(res, {
    title: `${req.params.username}'s Followers | ${siteConfig.name}`,
    description: `See who follows ${req.params.username} on ${siteConfig.name}.`,
    url: `${SITE_URL}/u/${req.params.username}/followers`,
    image: OG_IMAGE,
  });
});

// GET /u/:username/following
router.get("/:username/following", async (req, res) => {
  await servePage(res, {
    title: `${req.params.username} is Following | ${siteConfig.name}`,
    description: `See who ${req.params.username} follows on ${siteConfig.name}.`,
    url: `${SITE_URL}/u/${req.params.username}/following`,
    image: OG_IMAGE,
  });
});

// GET /u/:username/binders
router.get("/:username/binders", async (req, res) => {
  await servePage(res, {
    title: `${req.params.username}'s Binders | ${siteConfig.name}`,
    description: `Browse ${req.params.username}'s digital Pokemon TCG card binders on ${siteConfig.name}.`,
    url: `${SITE_URL}/u/${req.params.username}/binders`,
    image: OG_IMAGE,
  });
});

// GET /u/:username/binders/:slug
router.get("/:username/binders/:slug", async (req, res) => {
  await servePage(res, {
    title: `${req.params.username}'s Binder | ${siteConfig.name}`,
    description: `View ${req.params.username}'s Pokemon TCG binder on ${siteConfig.name}.`,
    url: `${SITE_URL}/u/${req.params.username}/binders/${req.params.slug}`,
    image: OG_IMAGE,
  });
});

// GET /u/:username/binders/:slug/edit
router.get("/:username/binders/:slug/edit", async (req, res) => {
  await servePage(res, {
    title: `Edit Binder | ${siteConfig.name}`,
    description: `Edit your Pokemon TCG binder on ${siteConfig.name}.`,
    url: `${SITE_URL}/u/${req.params.username}/binders/${req.params.slug}/edit`,
    image: OG_IMAGE,
  });
});

export default router;
