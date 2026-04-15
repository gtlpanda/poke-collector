# Pokemon TCG Tracker — Architecture

## Stack
- **Frontend:** Vue 3 + Vite + TypeScript + shadcn-vue + Tailwind CSS 4
- **Backend:** Express 5 + TypeScript (via tsx)
- **Database:** PostgreSQL (pg driver, connect-pg-simple sessions)
- **Image Processing:** sharp (WebP conversion)
- **Auth:** Passport.js local strategy + express-session
- **Deployment:** Render (static site + web service + Postgres)

## Project Structure

```
poke-sir/
├── package.json              # Root: concurrently runs client + server
├── render.yaml               # Render deployment blueprint
├── CLAUDE.md                 # Project-level Claude instructions
├── ARCHITECTURE.md           # This file
├── retro.md                  # Shipped features narrative
├── tasks/
│   ├── todo.md               # Task tracker
│   └── lessons.md            # Lessons learned
├── changelogs/
│   └── 2026-04-06.md         # Daily changelog
├── images/                   # Cached WebP card images (gitignored)
├── data/                     # SQLite DB (legacy, gitignored)
├── server/
│   ├── src/
│   │   ├── index.ts          # Express app, middleware, routes
│   │   ├── db.ts             # PostgreSQL pool, schema init, CRUD
│   │   ├── auth.ts           # Passport local strategy config
│   │   ├── cache.ts          # In-memory TTL cache with sweep
│   │   ├── images.ts         # Image download, WebP conversion, serving
│   │   ├── prefetch.ts       # Startup prefetch for all set images
│   │   ├── types.ts          # Shared TypeScript interfaces
│   │   └── routes/
│   │       ├── auth.ts       # POST register/login/logout, GET me
│   │       ├── cards.ts      # GET /api/cards?setId=xxx
│   │       ├── collection.ts # GET/PUT/DELETE /api/collection
│   │       ├── profile.ts    # GET /api/profile/:username (public)
│   │       └── sets.ts       # GET /api/sets
│   └── package.json
└── client/
    ├── src/
    │   ├── main.ts           # Vue app + router + @unhead/vue + analytics
    │   ├── router.ts         # Vue Router (home + profile routes)
    │   ├── style.css         # Tailwind + shadcn theme variables
    │   ├── App.vue           # Shell: header, auth dialog, ambient bg
    │   ├── views/
    │   │   ├── HomeView.vue  # Card grid with tabs
    │   │   └── ProfileView.vue # Public profile page
    │   ├── components/
    │   │   ├── SetTabs.vue     # Set tab navigation (9 sets)
    │   │   ├── CardGrid.vue    # Grid + filters + progress + milestones
    │   │   ├── CardItem.vue    # Card with holo tilt + sparkles + toggles
    │   │   ├── CardLightbox.vue # Full-size card dialog
    │   │   ├── CardSkeleton.vue # Loading placeholder
    │   │   ├── RarityFilter.vue # Rarity toggle chips
    │   │   ├── AuthForm.vue    # Login/register form
    │   │   ├── UserMenu.vue    # Nav: auth buttons, share, discord
    │   │   ├── Confetti.vue    # Milestone celebration particles
    │   │   └── ui/             # shadcn-vue components
    │   ├── composables/
    │   │   ├── useAuth.ts      # Global auth state (singleton)
    │   │   ├── useCards.ts     # Card fetching + rarity filter
    │   │   ├── useCollection.ts # Collection status + optimistic updates
    │   │   └── useSeo.ts       # Per-route meta tags
    │   └── lib/
    │       ├── api.ts          # fetchCards
    │       ├── auth-api.ts     # register, login, logout, fetchMe
    │       ├── collection-api.ts # collection CRUD
    │       ├── profile-api.ts  # public profile fetch
    │       ├── types.ts        # PokemonCard, SetInfo, RarityFilter
    │       └── utils.ts        # cn() utility
    └── public/
        ├── robots.txt
        ├── sitemap.xml
        ├── og-image.png
        └── favicon.svg

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | No | Create account + auto-login |
| POST | /api/auth/login | No | Login with email/password |
| POST | /api/auth/logout | Yes | Destroy session |
| GET | /api/auth/me | Yes | Current user |
| GET | /api/cards?setId=xxx | No | Cards for a set (SIR/SAR/IR/HR) |
| GET | /api/sets | No | All Pokemon TCG sets |
| GET | /api/collection/:setId | Yes | User's card statuses for a set |
| PUT | /api/collection/:cardId | Yes | Set card as owned/wishlist |
| DELETE | /api/collection/:cardId | Yes | Remove card status |
| GET | /api/profile/:username | No | Public collection data |
| GET | /images/:setId/:num-:size.webp | No | Cached WebP card images |

## Database Schema

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_cards (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('owned', 'wishlist')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, card_id)
);

-- Session table auto-created by connect-pg-simple
```

## Key Design Decisions

1. **Express as caching proxy** — Avoids CORS, enables WebP conversion, hides API keys
2. **In-memory cache with TTL** — Card data is static enough for 10-minute cache + periodic sweep
3. **Optimistic UI updates** — Collection toggles update instantly, revert on API failure
4. **Singleton composables** — useAuth uses module-level refs for global state without Pinia
5. **Dynamic rarity filters** — Derived from card data, not hardcoded (handles Mega Hyper Rare etc.)
6. **Background image prefetch** — Downloads all card images on startup, doesn't block requests
7. **Dark theme forced** — `.dark` class on root div, `color-scheme: dark` in CSS
8. **Persistent disk for images** — Render persistent disk at `/data/images` (1GB) survives deploys. `IMAGE_DIR` env var overrides local default.
9. **trust proxy + sameSite: none** — Required for session cookies through Render's static site rewrite proxy

## Deployment

- **Frontend:** Render static site (configure domain in siteConfig)
- **API:** Render web service (starter plan, $7/mo for persistent disk)
- **Database:** Render PostgreSQL
- **Persistent Disk:** 1GB at `/data/images` for WebP card images
- **Rewrites:** Static site rewrites `/api/*` and `/images/*` to API service
- **Domain:** Configure in `client/src/lib/siteConfig.ts` and `render.yaml`

## Animations

| Animation | Where | Trigger |
|-----------|-------|---------|
| 3D Holographic Tilt | CardItem, CardLightbox | Mouse hover (tracks position) |
| Rainbow Overlay | CardItem, CardLightbox | Mouse hover |
| Badge Shimmer | Rarity badges | Continuous (3.5s loop) |
| Glow Pulse | Owned/wishlist cards | Continuous (2.5s breathe) |
| Sparkle Particles | SIR/SAR/HR cards | Continuous (floating) |
| Card Entrance | Card grid | On mount (staggered 50ms) |
| Lightbox Entrance | CardLightbox | On open (scale + rotate) |
| Confetti Burst | CardGrid | Collection milestones (1st, 50%, 100%) |
| Progress Shine | Progress bar | Continuous sweep |
| Ambient Background | App shell | Continuous (20s gradient shift) |

All respect `prefers-reduced-motion`.

## Sets (15 total, 2024-2026)

| Set | ID | Series | Release |
|-----|-----|--------|---------|
| Perfect Order | me3 | Mega Evolution | 2026/03 |
| Ascended Heroes | me2pt5 | Mega Evolution | 2026/01 |
| Phantasmal Flames | me2 | Mega Evolution | 2025/11 |
| Mega Evolution | me1 | Mega Evolution | 2025/09 |
| Black Bolt | zsv10pt5 | Scarlet & Violet | 2025/07 |
| White Flare | rsv10pt5 | Scarlet & Violet | 2025/07 |
| Destined Rivals | sv10 | Scarlet & Violet | 2025/05 |
| Journey Together | sv9 | Scarlet & Violet | 2025/03 |
| Prismatic Evolutions | sv8pt5 | Scarlet & Violet | 2025/01 |
| Surging Sparks | sv8 | Scarlet & Violet | 2024/11 |
| Stellar Crown | sv7 | Scarlet & Violet | 2024/09 |
| Shrouded Fable | sv6pt5 | Scarlet & Violet | 2024/08 |
| Twilight Masquerade | sv6 | Scarlet & Violet | 2024/05 |
| Temporal Forces | sv5 | Scarlet & Violet | 2024/03 |
| Paldean Fates | sv4pt5 | Scarlet & Violet | 2024/01 |
