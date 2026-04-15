/**
 * Central brand configuration. Edit this file to re-brand the app.
 * Server-side values — for client-side config see client/src/lib/siteConfig.ts
 */
export const siteConfig = {
  name: "Pokemon TCG Tracker",
  url: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  vapidSubject: process.env.VAPID_SUBJECT ?? "mailto:admin@example.com",
  defaultDbUrl: "postgresql://localhost:5432/poke_collector",
  devSessionSecret: "poke-collector-dev-secret-change-in-prod",
} as const;
