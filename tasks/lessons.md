# Pokemon TCG Tracker — Lessons Learned

## Dependencies & Build

- **tsx must be a production dependency on Render.** Render runs `npm install --production` which skips devDependencies. If tsx is in devDependencies, the start command `node --import tsx` fails with MODULE_NOT_FOUND.
- **@unhead/vue v2+ moved createHead to legacy export.** Import from `@unhead/vue/legacy`, not `@unhead/vue`. The main entry only exports `createUnhead` and composables.
- **vue-tsc fails on baseUrl deprecation in TS 7.** Remove `vue-tsc -b` from the build command or add `ignoreDeprecations: "6.0"` to tsconfig.
- **Render static sites don't support `region` or `plan: free` in render.yaml.** Remove both fields for static site services.

## Database

- **PostgreSQL unique constraint error code is `23505`.** Catch this in registration to return proper 409 instead of generic 500 on race conditions.
- **LIKE queries need wildcard escaping.** User-supplied setId in `card_id LIKE '${setId}-%'` must escape `%` and `_` to prevent cross-set data leaks.
- **connect-pg-simple needs `createTableIfMissing: true`.** Otherwise the session table must be created manually.

## Pokemon TCG API

- **Set IDs don't follow a predictable pattern.** Perfect Order is `me3`, Ascended Heroes is `me2pt5`. Always verify via `/api/sets`.
- **Rarity names vary by era.** Mega Evolution sets use "Mega Hyper Rare" instead of "Hyper Rare". Make rarity filters dynamic from data, not hardcoded.
- **Image CDN can timeout under parallel load.** Rate-limit prefetch downloads (500ms pause every 5 cards) and add 15s fetch timeout.
- **Image downloads should not block the API response.** Return remote URLs immediately, download WebP in background, update cache when done.

## Frontend

- **`v-show` + `loading="lazy"` prevents images from loading.** Use `v-if` with a layered approach instead — skeleton behind, image on top.
- **SPA social previews only show index.html meta.** Dynamic @unhead/vue meta works in-browser and for Google's JS renderer, but Twitter/Discord/Slack see the static HTML only.
- **Optimistic updates need per-item inflight guards.** Without a guard, rapid toggle clicks on the same card cause race conditions between concurrent API calls.

## Security

- **Session secret must throw in production if unset.** A hardcoded fallback secret is a P0 in production — anyone who reads the repo can forge session cookies.
- **`cookie.secure` must be env-driven.** Hardcoding `false` means session cookies transmit in cleartext even behind HTTPS.
- **Always add helmet() for security headers.** One line of code for X-Content-Type-Options, X-Frame-Options, HSTS, CSP baseline.

## Deployment (Render)

- **Render static site rewrites need `sameSite: "none"` + `trust proxy`.** The static site proxies API requests server-side, but cookies set by the API don't get sent back without `sameSite: "none"` and `secure: true`. Also need `app.set("trust proxy", 1)` since Render terminates HTTPS at the proxy.
- **Render free tier filesystem is ephemeral.** Images downloaded to disk are wiped on every deploy. Use a persistent disk ($0.25/GB/mo, requires starter plan $7/mo) or store in the database.
- **`@vercel/analytics` only works on Vercel.** The script loads from `/_vercel/insights/script.js` which doesn't exist on other hosts. Remove it if deploying elsewhere.
- **Render static sites don't support `region` or `plan` fields in render.yaml.** Remove both or the blueprint validation fails.
- **Persistent disk needs `IMAGE_DIR` env var.** Default to local `../../images` for dev, override with `/data/images` mount path in production.
