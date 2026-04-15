# Pokemon TCG Tracker — Todo

## Completed

- [x] Root project setup (package.json, .gitignore, concurrently)
- [x] Express backend with Pokemon TCG API proxy + in-memory cache
- [x] Vue 3 + Vite + shadcn-vue + Tailwind CSS dark theme frontend
- [x] Card grid with responsive layout (4 columns max)
- [x] Rarity filter chips (dynamic from API data)
- [x] Card lightbox with large image + artist credit
- [x] WebP image conversion and local caching with sharp
- [x] Passport.js local auth (register, login, logout, sessions)
- [x] PostgreSQL database (users + user_cards tables)
- [x] connect-pg-simple session store
- [x] Collection tracking (owned/wishlist per card)
- [x] Optimistic UI updates with rollback
- [x] Collection progress bar + status filters (All/Owned/Wishlist/Missing)
- [x] Auth prompt when unauthenticated user clicks owned/wishlist
- [x] Public profile pages at /u/:username
- [x] Share button (copies profile URL to clipboard)
- [x] 9 sets: Perfect Order, Ascended Heroes, Phantasmal Flames, Mega Evolution, Black Bolt, White Flare, Destined Rivals, Journey Together, Prismatic Evolutions
- [x] SEO: meta tags, OG, Twitter Cards, JSON-LD structured data, robots.txt, sitemap
- [x] @unhead/vue for dynamic per-route titles
- [x] Vercel Analytics
- [x] Discord invite button in nav
- [x] Premium animations: holographic tilt, badge shimmer, glow pulse, sparkle particles, ambient bg, confetti milestones
- [x] Design review fixes: tab wrap, touch targets, page title, color-scheme
- [x] QA fixes: try/catch on collection routes, helmet, rate limiting, session security, input validation, CORS from env, global error handler, image fallback, cache sweep
- [x] Render deployment (render.yaml)
- [x] Prefetch all card images on server startup
- [x] Animated card lightbox with holo tilt + entrance animation
- [x] 6 additional 2024 sets (Surging Sparks through Paldean Fates, 15 total)
- [x] Remove Vercel Analytics (404 on Render)
- [x] Fix session cookies through Render rewrite proxy (trust proxy + sameSite: none)
- [x] Pokeball favicon
- [x] Footer with Discord invite
- [x] Render persistent disk for card images (1GB, survives deploys)
- [x] Custom domain: saffronsirs.com

## In Progress

- [ ] Unit tests
- [ ] Structured logging (/logging)

## Backlog

- [ ] Lightbox arrow key navigation between cards
- [ ] OG image generation per profile page (dynamic)
- [ ] Email verification on registration
- [ ] Password reset flow
- [ ] Sort controls (by name, number, type)
- [ ] 2023 sets (Obsidian Flames, Paldea Evolved, 151, etc.)
