# Pokemon TCG Tracker — Retro

## 1. Initial Build (2026-04-06)
Built the full app from scratch in one session: Vue 3 + Express + shadcn-vue + Tailwind dark theme. Card grid with rarity filters, WebP image caching via sharp, responsive layout. 7 server files, 12 client files. Zero to working app.

## 2. Authentication (2026-04-06)
Added Passport.js local auth with SQLite (later migrated to PostgreSQL). Register, login, logout, session persistence. bcrypt at cost 12. Auto-login after registration. AuthForm component with login/register toggle in a dialog.

## 3. Collection Tracking (2026-04-06)
Per-user owned/wishlist status on every card. Optimistic UI updates with rollback. Status filter chips (All/Owned/Wishlist/Missing). Progress bar with percentage. Auth prompt for unauthenticated users clicking toggle buttons. Bugs caught: rapid toggle race condition (fixed with inflight guard).

## 4. PostgreSQL Migration (2026-04-06)
Migrated from better-sqlite3 to pg. All sync DB functions became async. Added connect-pg-simple for session store. Caught: pool export missing, async/await propagation through auth.ts and collection routes.

## 5. Sets Expansion (2026-04-06)
Added all 9 English sets from 2025-2026: Perfect Order, Ascended Heroes, Phantasmal Flames, Mega Evolution, Black Bolt, White Flare, Destined Rivals, Journey Together, Prismatic Evolutions. Set IDs verified via API. Bugs caught: tab overflow with 9 sets (fixed with flex-wrap).

## 6. QA Audit (2026-04-06)
Deep QA with 3 parallel audit subagents (data flow, auth/security, error handling). Found 21 issues across Critical/High/Medium/Low. All fixed: try/catch on collection routes, helmet, rate limiting, session security, CORS from env, global error handler, image fallback, cache sweep, input validation. Zero unfixed items.

## 7. Public Profiles (2026-04-06)
Added /u/:username public profile pages. Collection visible to anyone. Cards not in collection shown dimmed. Share button copies URL. Vue Router added. Set tabs show owned count badges per set.

## 8. SEO (2026-04-06)
Full SEO bootstrap: meta tags, Open Graph, Twitter Cards, JSON-LD WebApplication schema, robots.txt, sitemap.xml, @unhead/vue for dynamic per-route titles. OG image generated from SVG via sharp. Bugs caught: @unhead/vue legacy export issue.

## 9. Premium Animations (2026-04-06)
3D holographic tilt on card hover (mouse-tracked perspective + rainbow overlay). Badge shimmer sweep. Glow pulse on owned/wishlist cards. Rarity-specific sparkle particles. Ambient background gradient. Progress bar shine. Confetti burst on collection milestones (1st card, 50%, 100%). All respect prefers-reduced-motion.

## 10. Design Review (2026-04-06)
4 design fixes: tab bar wrapping, page title, touch target sizing (44px+), color-scheme: dark on html. Design score B, AI slop score A.

## 11. Render Deployment (2026-04-06)
render.yaml with API server + static frontend + PostgreSQL. Bugs caught: static sites don't support region/plan in render.yaml, tsx must be production dependency, image CDN timeouts on prefetch (added rate limiting + timeout).

## 12. Lightbox Animation (2026-04-06)
Card entrance scales up from 80% with Y-rotation, details stagger in 200ms later. Full holo tilt + rainbow overlay on the large card image. Edge glow on hover. Badge shimmer in lightbox.

## 13. 2024 Sets + Cleanup (2026-04-06)
Added 6 2024 sets (Surging Sparks, Stellar Crown, Shrouded Fable, Twilight Masquerade, Temporal Forces, Paldean Fates). 15 total sets. Removed Vercel Analytics (404 on Render). Fixed session cookies through Render rewrite proxy (trust proxy + sameSite: none). Pokeball favicon. Footer with Discord button.

## 14. Persistent Disk (2026-04-06)
Added Render persistent disk (1GB) at /data/images for WebP card images. IMAGE_DIR env var overrides local default. Images survive deploys. API plan bumped to starter ($7/mo).

## Stats
- **Files:** ~40 source files (server + client)
- **Sets:** 15 (Jan 2024 - Mar 2026)
- **Commits:** 30+
- **QA findings fixed:** 21
- **Animations:** 10 distinct animations
- **Domain:** saffronsirs.com
