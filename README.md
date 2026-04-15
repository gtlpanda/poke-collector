# Pokemon TCG Tracker

Open-source Pokemon TCG chase card collection tracker. Browse SIR, SAR, IR, and Hyper Rare cards across 60+ sets, track your collection, build digital binders, and get restock alerts.

Built with Vue 3, Express 5, and PostgreSQL.

![License](https://img.shields.io/badge/license-MIT-blue)

---

## Features

### Collection Tracking
- Browse 60+ Pokemon TCG sets from XY era (2015) through current releases
- Track cards as **owned** or **wishlisted** with optimistic UI updates
- Dynamic rarity filtering (SIR, SAR, IR, Hyper Rare, Mega Hyper Rare, Double Rare, etc.)
- Milestone celebrations with confetti (1st card, 50%, 100% completion)
- CSV import/export for bulk collection management
- Acquisition tracking (pulled vs. bought)
- TCGPlayer pricing on every card

### Digital Binders
- Create named binders with drag-and-drop card arrangement
- Public sharing links for any binder
- Multiple binders per user

### Social
- Public profiles with shareable collection URLs
- Follow/unfollow collectors
- Pull feed showing what the community is pulling (with "following" filter)
- Wishlist matching: see who has cards you want (and who wants yours)

### Alerts & Notifications
- Price alerts: set target prices, get notified when market drops
- Web push notifications for price alerts and wishlist matches
- Background price checker polling every 15 minutes

### Content
- Blog system with markdown support
- Release calendar for upcoming sets
- Community testimonials/drops page

### Account Management
- Email registration with strong password enforcement
- Password reset via email (Resend)
- Public/private profile toggle
- Session-based auth (Passport.js + PostgreSQL sessions)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue 3.5, Vue Router 4, TypeScript 6 |
| Build | Vite 8 |
| Styling | Tailwind CSS 4, shadcn-vue (Reka UI) |
| Backend | Express 5, TypeScript (tsx) |
| Database | PostgreSQL (pg) |
| Auth | Passport.js local strategy, bcryptjs, express-session |
| Email | Resend |
| Push | web-push (VAPID), Service Worker |
| Images | sharp (WebP conversion + caching) |
| Logging | pino |

---

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 12+

### 1. Clone and install

```bash
git clone https://github.com/gtlpanda/poke-collector.git
cd poke-collector
npm install
cd client && npm install
cd ../server && npm install
cd ..
```

### 2. Set up the database

```bash
createdb poke_collector
```

Or with Docker:

```bash
docker run -d -p 5432:5432 \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=poke_collector \
  postgres:15
```

Tables are created automatically on first server start.

### 3. Configure environment

Create `server/.env`:

```env
DATABASE_URL=postgresql://localhost:5432/poke_collector
CORS_ORIGIN=http://localhost:5173
SESSION_SECRET=change-me-in-production
```

See [Environment Variables](#environment-variables) for all options.

### 4. Run

```bash
npm run dev
```

This starts both the client (`:5173`) and server (`:3001`) concurrently. The Vite dev server proxies `/api` and `/images` to the Express backend.

Open **http://localhost:5173**.

---

## Project Structure

```
poke-collector/
├── client/                     # Vue 3 frontend
│   ├── src/
│   │   ├── views/              # 19 page components
│   │   ├── components/         # Reusable components + shadcn-vue
│   │   ├── composables/        # State: useAuth, useCards, useCollection, useSeo, usePush
│   │   ├── lib/                # API clients, utilities, siteConfig
│   │   ├── content/            # Blog posts (markdown)
│   │   ├── router.ts           # Route definitions
│   │   └── style.css           # Tailwind theme + dark mode vars
│   └── public/                 # Static assets (favicon, OG image, SW)
│
├── server/                     # Express 5 backend
│   ├── src/
│   │   ├── routes/             # 13 route files (auth, cards, collection, etc.)
│   │   ├── db.ts               # PostgreSQL pool + schema + queries
│   │   ├── auth.ts             # Passport strategy
│   │   ├── cache.ts            # In-memory TTL cache
│   │   ├── images.ts           # Card image download + WebP conversion
│   │   ├── prefetch.ts         # Background image prefetch on startup
│   │   ├── price-checker.ts    # Background price alert polling
│   │   ├── email.ts            # Password reset emails
│   │   ├── siteConfig.ts       # Server brand config
│   │   └── index.ts            # App setup + middleware
│   └── package.json
│
├── render.yaml                 # Render.com deployment blueprint
└── package.json                # Root: concurrently dev script
```

---

## Customization

The app is brand-agnostic. Edit two files to make it yours:

### Client (`client/src/lib/siteConfig.ts`)

```typescript
export const siteConfig = {
  name: "Your App Name",
  tagline: "Your tagline here",
  url: "https://yourdomain.com",
  description: "Your SEO description",
  ogImage: "/og-image.png",
  discordUrl: "https://discord.gg/your-invite",  // leave empty to hide Discord buttons
  whopUrl: "https://whop.com/your-checkout/",     // leave empty to hide premium buttons
} as const;
```

### Server (`server/src/siteConfig.ts`)

```typescript
export const siteConfig = {
  name: "Your App Name",
  url: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  vapidSubject: process.env.VAPID_SUBJECT ?? "mailto:you@example.com",
  defaultDbUrl: "postgresql://localhost:5432/your_db",
  devSessionSecret: "your-dev-secret",
} as const;
```

Discord and premium buttons automatically hide when their URLs are empty.

You'll also want to update:
- `client/index.html` meta tags (can't import TS, must be edited manually)
- `client/public/og-image.svg` and regenerate the `.png`
- `client/public/favicon.svg`
- `client/public/sitemap.xml` and `robots.txt` with your domain

### Theming

Colors are defined as CSS custom properties in `client/src/style.css`. The app uses a dark theme with purple accents by default. Modify the HSL values in the `:root` and `.dark` selectors to change the palette.

---

## Environment Variables

### Required

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `CORS_ORIGIN` | Frontend URL (used for CORS and social sharing) |
| `SESSION_SECRET` | Session cookie signing key |

### Recommended

| Variable | Description |
|----------|-------------|
| `POKEMON_TCG_API_KEY` | API key from [pokemontcg.io](https://pokemontcg.io) (increases rate limits) |
| `RESEND_API_KEY` | [Resend](https://resend.com) key for password reset emails |
| `VAPID_PUBLIC_KEY` | Web push public key |
| `VAPID_PRIVATE_KEY` | Web push private key |
| `VAPID_SUBJECT` | `mailto:` address for VAPID |

### Optional

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | `production` enables secure cookies, trust proxy |
| `PORT` | `3001` | Server port |
| `IMAGE_DIR` | `./images` | Card image cache directory |
| `LOG_LEVEL` | `debug` / `info` | Pino log level |
| `FROM_EMAIL` | `onboarding@resend.dev` | Password reset sender address |

### Generating VAPID Keys

```bash
npx web-push generate-vapid-keys
```

---

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password with token |

### Cards & Sets
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/cards?setId=xxx` | Cards for a set |
| GET | `/api/sets` | All available sets |

### Collection
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/collection/:setId` | User's card statuses |
| PUT | `/api/collection/:cardId` | Set owned/wishlist |
| DELETE | `/api/collection/:cardId` | Remove status |
| GET | `/api/collection/export` | Export CSV |
| POST | `/api/collection/import` | Import CSV |

### Binders
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/binders` | Create binder |
| GET | `/api/binders/:username` | List binders |
| GET | `/api/binders/:username/:slug` | Get binder + cards |
| PUT | `/api/binders/:username/:slug` | Update binder |
| DELETE | `/api/binders/:id` | Delete binder |

### Social
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/profile/:username` | Public profile |
| POST | `/api/follows/:username` | Follow |
| DELETE | `/api/follows/:username` | Unfollow |
| GET | `/api/feed` | Pull feed (`?filter=all\|following`) |
| GET | `/api/matches` | Wishlist matches |

### Alerts & Push
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/alerts` | Create price alert |
| GET | `/api/alerts` | List alerts |
| DELETE | `/api/alerts/:cardId` | Delete alert |
| GET | `/api/push/vapid-key` | VAPID public key |
| POST | `/api/push/subscribe` | Register push subscription |

### Images
| Method | Path | Description |
|--------|------|-------------|
| GET | `/images/:setId/:num-sm.webp` | Small card (300px) |
| GET | `/images/:setId/:num-lg.webp` | Large card (500px) |

---

## Deployment

A `render.yaml` blueprint is included for [Render.com](https://render.com):

- **Static site**: Vue build output with SPA rewrites
- **API server**: Express on starter plan (persistent disk for image cache)
- **Database**: PostgreSQL (free tier)

To deploy elsewhere, you need:
1. A PostgreSQL database
2. A Node.js host for the Express server
3. Static file hosting for `client/dist/` with SPA fallback routing
4. Reverse proxy from the static site to the API (`/api/*`, `/images/*`, `/u/*`, `/blog/*`)

---

## Architecture

Key patterns used in this codebase:

- **Express as caching proxy**: Server caches Pokemon TCG API responses (10-min TTL), handles WebP conversion, hides API keys
- **Optimistic UI**: Collection toggles update instantly, revert on error
- **Singleton composables**: `useAuth()` and `useCollection()` use module-level refs for global state without Pinia
- **Background workers**: Image prefetch on startup, price checker every 15 minutes
- **Dynamic rarity filters**: Derived from actual card data, not hardcoded
- **Rate limiting**: 20 auth attempts / 15 min, 300 API requests / 15 min
- **Cascading deletes**: Foreign keys with `ON DELETE CASCADE` for data integrity

See `ARCHITECTURE.md` for detailed documentation.

---

## Scripts

### Root

```bash
npm run dev           # Start client + server concurrently
npm run dev:client    # Start Vite dev server only
npm run dev:server    # Start Express with nodemon + tsx
```

### Client

```bash
cd client
npm run dev           # Vite dev server (:5173)
npm run build         # Production build to dist/
npm run preview       # Preview production build
```

### Server

```bash
cd server
npm run dev           # nodemon + tsx hot reload (:3001)
npm start             # Production start
```

---

## License

MIT
