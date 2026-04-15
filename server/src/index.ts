import express from "express";
import cors from "cors";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import passport from "./auth.js";
import cardsRouter from "./routes/cards.js";
import setsRouter from "./routes/sets.js";
import authRouter from "./routes/auth.js";
import collectionRouter from "./routes/collection.js";
import profileRouter from "./routes/profile.js";
import bindersRouter from "./routes/binders.js";
import ogRouter from "./routes/og.js";
import ogBlogRouter from "./routes/og-blog.js";
import followsRouter from "./routes/follows.js";
import alertsRouter from "./routes/alerts.js";
import feedRouter from "./routes/feed.js";
import pushRouter from "./routes/push.js";
import matchesRouter from "./routes/matches.js";
import pinoHttp from "pino-http";
import { startPriceChecker } from "./price-checker.js";
import { IMAGE_DIR } from "./images.js";
import { initDb, pool } from "./db.js";
import { prefetchAllSets } from "./prefetch.js";
import logger from "./logger.js";

const app = express();
const PORT = process.env.PORT ?? 3001;
const isProd = process.env.NODE_ENV === "production";

// Trust Render's proxy for secure cookies
if (isProd) {
  app.set("trust proxy", 1);
}

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "https://images.pokemontcg.io", "https://img.buymeacoffee.com", "data:"],
      connectSrc: ["'self'"],
    },
  },
}));

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  credentials: true,
}));

app.use(express.json({ limit: "50kb" }));

// Request logging
app.use(pinoHttp({
  logger,
  autoLogging: { ignore: (req) => req.url === "/health" },
  customLogLevel: (_req, res, err) => {
    if (err || (res.statusCode >= 500)) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  serializers: {
    req: (req) => ({ method: req.method, url: req.url, id: req.id }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
}));

// Sessions with Postgres store
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret && isProd) {
  throw new Error("SESSION_SECRET must be set in production");
}

const PgStore = connectPgSimple(session);
app.use(
  session({
    store: new PgStore({ pool, createTableIfMissing: true }),
    secret: sessionSecret ?? "poke-collector-dev-secret-change-in-prod",
    resave: false,
    saveUninitialized: false,
    proxy: isProd,
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
    },
  })
);

// Passport
app.use(passport.initialize());
app.use(passport.session());

// Rate limiting on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 attempts per window
  message: { error: "Too many attempts, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/auth", authLimiter);

// Global rate limiter (generous, protects upstream API)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", globalLimiter);

// Serve locally cached WebP card images
app.use("/images", express.static(IMAGE_DIR, {
  maxAge: "7d",
  immutable: true,
}));

// Routes
app.use("/api/auth", authRouter);
app.use("/api/cards", cardsRouter);
app.use("/api/collection", collectionRouter);
app.use("/api/binders", bindersRouter);
app.use("/api/profile", profileRouter);
app.use("/api/sets", setsRouter);
app.use("/api/follows", followsRouter);
app.use("/api/alerts", alertsRouter);
app.use("/api/feed", feedRouter);
app.use("/api/push", pushRouter);
app.use("/api/matches", matchesRouter);

// OG meta tags for social crawlers on profile/binder/blog URLs
app.use("/u", ogRouter);
app.use("/blog", ogBlogRouter);

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ err }, "unhandled error");
  res.status(500).json({ error: "Internal server error" });
});

initDb().then(() => {
  app.listen(PORT, () => {
    logger.info({ port: PORT }, "server started");
    prefetchAllSets().catch((err) => logger.error({ err }, "prefetch failed"));
    startPriceChecker();
  });
}).catch((err) => {
  logger.fatal({ err }, "database initialization failed");
  process.exit(1);
});
