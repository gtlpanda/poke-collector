import pg from "pg";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { User, SafeUser, CardStatus, Binder, BinderWithCards } from "./types.js";
import { siteConfig } from "./siteConfig.js";

export const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ?? siteConfig.defaultDbUrl,
});

// --- Schema initialization ---

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_cards (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('owned', 'wishlist')),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (user_id, card_id)
    )
  `);

  // Add acquisition column to user_cards (pulled vs bought)
  await pool.query(`
    ALTER TABLE user_cards ADD COLUMN IF NOT EXISTS acquisition TEXT CHECK(acquisition IN ('pulled', 'bought'))
  `);

  // Add is_public column to users if not exists
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT true
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS binders (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, slug)
    )
  `);

  // Add is_public column to binders if not exists
  await pool.query(`
    ALTER TABLE binders ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT true
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS binder_cards (
      binder_id INTEGER NOT NULL REFERENCES binders(id) ON DELETE CASCADE,
      card_id TEXT NOT NULL,
      position INTEGER NOT NULL,
      PRIMARY KEY (binder_id, card_id)
    )
  `);

  // Follows (social graph)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      following_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (follower_id, following_id),
      CHECK (follower_id != following_id)
    )
  `);

  await pool.query(`CREATE INDEX IF NOT EXISTS idx_follows_following_id ON follows(following_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON follows(follower_id)`);

  // Price alerts
  await pool.query(`
    CREATE TABLE IF NOT EXISTS price_alerts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id TEXT NOT NULL,
      target_price NUMERIC(10,2) NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      triggered_at TIMESTAMPTZ,
      UNIQUE(user_id, card_id)
    )
  `);

  // Pull feed
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pulls (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, card_id)
    )
  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_pulls_created_at ON pulls(created_at DESC)`);

  // Backfill pulls from existing owned cards (one-time, idempotent)
  await pool.query(`
    INSERT INTO pulls (user_id, card_id, created_at)
    SELECT user_id, card_id, created_at
    FROM user_cards
    WHERE status = 'owned'
    ON CONFLICT DO NOTHING
  `);

  // Push subscriptions
  await pool.query(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      endpoint TEXT NOT NULL,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, endpoint)
    )
  `);

  // Password reset tokens
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  // Wishlist match notification dedup (prevents spam from status toggling)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS wishlist_notifications (
      owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id TEXT NOT NULL,
      wishlister_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      notified_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (owner_user_id, card_id, wishlister_user_id)
    )
  `);

  // Indexes for wishlist match queries (self-join on card_id with status filter)
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_user_cards_card_status ON user_cards(card_id, status)`);
}

// --- Binder functions ---

export async function createBinder(
  userId: number,
  slug: string,
  name: string,
  description?: string
): Promise<Binder> {
  const { rows } = await pool.query(
    "INSERT INTO binders (user_id, slug, name, description) VALUES ($1, $2, $3, $4) RETURNING id, created_at",
    [userId, slug, name, description ?? null]
  );
  return { id: rows[0].id, userId, slug, name, description, isPublic: true, createdAt: rows[0].created_at };
}

export async function getUserBinders(userId: number): Promise<Binder[]> {
  const { rows } = await pool.query(
    "SELECT id, user_id, slug, name, description, is_public, created_at FROM binders WHERE user_id = $1 ORDER BY created_at DESC",
    [userId]
  );
  return rows.map((r: any) => ({
    id: r.id, userId: r.user_id, slug: r.slug, name: r.name,
    description: r.description, isPublic: r.is_public ?? true, createdAt: r.created_at,
  }));
}

export async function getBinderBySlug(userId: number, slug: string): Promise<BinderWithCards | undefined> {
  const { rows } = await pool.query(
    "SELECT id, user_id, slug, name, description, is_public, created_at FROM binders WHERE user_id = $1 AND slug = $2",
    [userId, slug]
  );
  if (rows.length === 0) return undefined;
  const binder = rows[0];
  const { rows: cardRows } = await pool.query(
    "SELECT card_id, position FROM binder_cards WHERE binder_id = $1 ORDER BY position",
    [binder.id]
  );
  return {
    id: binder.id, userId: binder.user_id, slug: binder.slug,
    name: binder.name, description: binder.description, isPublic: binder.is_public ?? true, createdAt: binder.created_at,
    cards: cardRows.map((r: any) => ({ cardId: r.card_id, position: r.position })),
  };
}

export async function getBinderById(binderId: number): Promise<Binder | undefined> {
  const { rows } = await pool.query(
    "SELECT id, user_id, slug, name, description, is_public, created_at FROM binders WHERE id = $1",
    [binderId]
  );
  if (rows.length === 0) return undefined;
  return {
    id: rows[0].id, userId: rows[0].user_id, slug: rows[0].slug,
    name: rows[0].name, description: rows[0].description, isPublic: rows[0].is_public ?? true, createdAt: rows[0].created_at,
  };
}

export async function updateBinderCards(
  binderId: number,
  cards: { cardId: string; position: number }[]
): Promise<void> {
  // Deduplicate by cardId (keep first occurrence)
  const seen = new Set<string>();
  const unique = cards.filter((c) => {
    if (!c.cardId || typeof c.cardId !== "string") return false;
    if (seen.has(c.cardId)) return false;
    seen.add(c.cardId);
    return true;
  });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM binder_cards WHERE binder_id = $1", [binderId]);
    if (unique.length > 0) {
      const values = unique.map((c, i) => `($1, $${i * 2 + 2}, $${i * 2 + 3})`).join(", ");
      const params: any[] = [binderId];
      for (const c of unique) {
        params.push(c.cardId, c.position);
      }
      await client.query(`INSERT INTO binder_cards (binder_id, card_id, position) VALUES ${values}`, params);
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function deleteBinder(binderId: number): Promise<void> {
  await pool.query("DELETE FROM binders WHERE id = $1", [binderId]);
}

export async function findUserById_safe(id: number): Promise<SafeUser | undefined> {
  const { rows } = await pool.query(
    "SELECT id, email, username, created_at, is_public FROM users WHERE id = $1",
    [id]
  );
  if (rows.length === 0) return undefined;
  return { id: rows[0].id, email: rows[0].email, username: rows[0].username, createdAt: rows[0].created_at, isPublic: rows[0].is_public ?? true };
}

// --- Collection functions ---

export async function setCardStatus(
  userId: number,
  cardId: string,
  status: CardStatus,
  acquisition?: string | null
): Promise<void> {
  if (acquisition !== undefined) {
    await pool.query(
      `INSERT INTO user_cards (user_id, card_id, status, acquisition)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, card_id)
       DO UPDATE SET status = EXCLUDED.status, acquisition = EXCLUDED.acquisition`,
      [userId, cardId, status, acquisition]
    );
  } else {
    await pool.query(
      `INSERT INTO user_cards (user_id, card_id, status)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, card_id)
       DO UPDATE SET status = EXCLUDED.status`,
      [userId, cardId, status]
    );
  }
}

export async function removeCardStatus(
  userId: number,
  cardId: string
): Promise<void> {
  await pool.query(
    "DELETE FROM user_cards WHERE user_id = $1 AND card_id = $2",
    [userId, cardId]
  );
  await pool.query(
    "DELETE FROM pulls WHERE user_id = $1 AND card_id = $2",
    [userId, cardId]
  );
}

export async function getUserCardStatuses(
  userId: number,
  setId: string
): Promise<Record<string, CardStatus>> {
  const { rows } = await pool.query(
    "SELECT card_id, status FROM user_cards WHERE user_id = $1 AND card_id LIKE $2",
    [userId, `${setId.replace(/[%_]/g, "\\$&")}-%`]
  );

  const result: Record<string, CardStatus> = {};
  for (const row of rows) {
    result[row.card_id] = row.status as CardStatus;
  }
  return result;
}

export async function bulkSetOwned(
  userId: number,
  cardIds: string[]
): Promise<{ added: string[]; upgraded: string[]; skipped: string[] }> {
  if (cardIds.length === 0) return { added: [], upgraded: [], skipped: [] };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Fetch existing statuses for these cards
    const { rows: existing } = await client.query(
      "SELECT card_id, status FROM user_cards WHERE user_id = $1 AND card_id = ANY($2::text[])",
      [userId, cardIds]
    );

    const existingMap = new Map<string, string>();
    for (const row of existing) {
      existingMap.set(row.card_id, row.status);
    }

    const added: string[] = [];
    const upgraded: string[] = [];
    const skipped: string[] = [];

    for (const cardId of cardIds) {
      const current = existingMap.get(cardId);
      if (!current) {
        added.push(cardId);
      } else if (current === "wishlist") {
        upgraded.push(cardId);
      } else {
        skipped.push(cardId);
      }
    }

    const toUpsert = [...added, ...upgraded];
    if (toUpsert.length > 0) {
      await client.query(
        `INSERT INTO user_cards (user_id, card_id, status)
         SELECT $1, unnest($2::text[]), 'owned'
         ON CONFLICT (user_id, card_id)
         DO UPDATE SET status = 'owned'`,
        [userId, toUpsert]
      );

      // Record pull events
      await client.query(
        `INSERT INTO pulls (user_id, card_id)
         SELECT $1, unnest($2::text[])
         ON CONFLICT (user_id, card_id) DO UPDATE SET created_at = NOW()`,
        [userId, toUpsert]
      );
    }

    await client.query("COMMIT");
    return { added, upgraded, skipped };
  } catch (e) {
    try { await client.query("ROLLBACK"); } catch { /* connection may be dead */ }
    throw e;
  } finally {
    client.release();
  }
}

export async function bulkRemoveCards(
  userId: number,
  cardIds: string[]
): Promise<number> {
  if (cardIds.length === 0) return 0;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rowCount } = await client.query(
      "DELETE FROM user_cards WHERE user_id = $1 AND card_id = ANY($2::text[])",
      [userId, cardIds]
    );
    await client.query(
      "DELETE FROM pulls WHERE user_id = $1 AND card_id = ANY($2::text[])",
      [userId, cardIds]
    );
    await client.query("COMMIT");
    return rowCount ?? 0;
  } catch (e) {
    try { await client.query("ROLLBACK"); } catch { /* connection may be dead */ }
    throw e;
  } finally {
    client.release();
  }
}

export async function bulkSetAcquisition(
  userId: number,
  cardIds: string[],
  acquisition: string | null
): Promise<number> {
  if (cardIds.length === 0) return 0;
  const { rowCount } = await pool.query(
    "UPDATE user_cards SET acquisition = $3 WHERE user_id = $1 AND card_id = ANY($2::text[]) AND status = 'owned'",
    [userId, cardIds, acquisition]
  );
  return rowCount ?? 0;
}

export async function getCardCommunityStats(
  cardId: string
): Promise<{ owned: number; wishlisted: number }> {
  const { rows } = await pool.query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'owned')::int AS owned,
       COUNT(*) FILTER (WHERE status = 'wishlist')::int AS wishlisted
     FROM user_cards WHERE card_id = $1`,
    [cardId]
  );
  return { owned: rows[0].owned, wishlisted: rows[0].wishlisted };
}

// --- User functions ---

export async function createUser(
  email: string,
  username: string,
  password: string
): Promise<SafeUser> {
  const passwordHash = await bcrypt.hash(password, 12);

  const { rows } = await pool.query(
    "INSERT INTO users (email, username, password_hash) VALUES ($1, $2, $3) RETURNING id, created_at",
    [email.toLowerCase().trim(), username.trim(), passwordHash]
  );

  return {
    id: rows[0].id,
    email: email.toLowerCase().trim(),
    username: username.trim(),
    createdAt: rows[0].created_at,
    isPublic: true,
  };
}

export async function findUserByUsername(username: string): Promise<SafeUser | undefined> {
  const { rows } = await pool.query(
    "SELECT id, email, username, created_at, is_public FROM users WHERE username = $1",
    [username]
  );

  if (rows.length === 0) return undefined;

  return {
    id: rows[0].id,
    email: rows[0].email,
    username: rows[0].username,
    createdAt: rows[0].created_at,
    isPublic: rows[0].is_public ?? true,
  };
}

export async function updateUserPrivacy(userId: number, isPublic: boolean): Promise<void> {
  await pool.query("UPDATE users SET is_public = $1 WHERE id = $2", [isPublic, userId]);
}

export async function updateBinderPrivacy(binderId: number, isPublic: boolean): Promise<void> {
  await pool.query("UPDATE binders SET is_public = $1 WHERE id = $2", [isPublic, binderId]);
}

export async function getAllUserCardStatuses(
  userId: number
): Promise<{ statuses: Record<string, CardStatus>; acquisitions: Record<string, string> }> {
  const { rows } = await pool.query(
    "SELECT card_id, status, acquisition FROM user_cards WHERE user_id = $1",
    [userId]
  );

  const statuses: Record<string, CardStatus> = {};
  const acquisitions: Record<string, string> = {};
  for (const row of rows) {
    statuses[row.card_id] = row.status as CardStatus;
    if (row.acquisition) acquisitions[row.card_id] = row.acquisition;
  }
  return { statuses, acquisitions };
}

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const { rows } = await pool.query(
    "SELECT id, email, username, password_hash, created_at, is_public FROM users WHERE email = $1",
    [email.toLowerCase().trim()]
  );

  if (rows.length === 0) return undefined;

  return {
    id: rows[0].id,
    email: rows[0].email,
    username: rows[0].username,
    passwordHash: rows[0].password_hash,
    createdAt: rows[0].created_at,
    isPublic: rows[0].is_public ?? true,
  };
}

export async function findUserById(id: number): Promise<User | undefined> {
  const { rows } = await pool.query(
    "SELECT id, email, username, password_hash, created_at, is_public FROM users WHERE id = $1",
    [id]
  );

  if (rows.length === 0) return undefined;

  return {
    id: rows[0].id,
    email: rows[0].email,
    username: rows[0].username,
    passwordHash: rows[0].password_hash,
    createdAt: rows[0].created_at,
    isPublic: rows[0].is_public ?? true,
  };
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    createdAt: user.createdAt,
    isPublic: user.isPublic,
  };
}

// ── Password Reset ──────────────────────────────────────────────────

export async function createPasswordResetToken(userId: number): Promise<string> {
  // Invalidate any existing tokens for this user
  await pool.query(
    "UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL",
    [userId]
  );

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await pool.query(
    "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)",
    [userId, tokenHash, expiresAt]
  );

  return rawToken;
}

export async function findValidResetToken(
  rawToken: string
): Promise<{ userId: number; tokenHash: string } | undefined> {
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  const { rows } = await pool.query(
    "SELECT user_id, token_hash FROM password_reset_tokens WHERE token_hash = $1 AND expires_at > NOW() AND used_at IS NULL",
    [tokenHash]
  );

  if (rows.length === 0) return undefined;
  return { userId: rows[0].user_id, tokenHash: rows[0].token_hash };
}

export async function markResetTokenUsed(tokenHash: string): Promise<void> {
  await pool.query(
    "UPDATE password_reset_tokens SET used_at = NOW() WHERE token_hash = $1",
    [tokenHash]
  );
}

export async function updateUserPassword(userId: number, newPassword: string): Promise<void> {
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, userId]);
}

// ── Follows ──────────────────────────────────────────────────────────

export async function followUser(followerId: number, followingId: number): Promise<void> {
  await pool.query(
    `INSERT INTO follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [followerId, followingId]
  );
}

export async function unfollowUser(followerId: number, followingId: number): Promise<void> {
  await pool.query(
    `DELETE FROM follows WHERE follower_id = $1 AND following_id = $2`,
    [followerId, followingId]
  );
}

export async function isFollowing(followerId: number, followingId: number): Promise<boolean> {
  const { rows } = await pool.query(
    `SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = $2`,
    [followerId, followingId]
  );
  return rows.length > 0;
}

export interface FollowCounts {
  followers: number;
  following: number;
}

export async function getFollowCounts(userId: number): Promise<FollowCounts> {
  const { rows } = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM follows WHERE following_id = $1)::int AS followers,
       (SELECT COUNT(*) FROM follows WHERE follower_id = $1)::int AS following`,
    [userId]
  );
  return { followers: rows[0].followers, following: rows[0].following };
}

export interface FollowUser {
  username: string;
  createdAt: string;
}

export async function getFollowers(userId: number): Promise<FollowUser[]> {
  const { rows } = await pool.query(
    `SELECT u.username, f.created_at
     FROM follows f JOIN users u ON u.id = f.follower_id
     WHERE f.following_id = $1
     ORDER BY f.created_at DESC`,
    [userId]
  );
  return rows.map((r: any) => ({ username: r.username, createdAt: r.created_at }));
}

export async function getFollowing(userId: number): Promise<FollowUser[]> {
  const { rows } = await pool.query(
    `SELECT u.username, f.created_at
     FROM follows f JOIN users u ON u.id = f.following_id
     WHERE f.follower_id = $1
     ORDER BY f.created_at DESC`,
    [userId]
  );
  return rows.map((r: any) => ({ username: r.username, createdAt: r.created_at }));
}

// ── Price Alerts ─────────────────────────────────────────────────────

export interface PriceAlert {
  id: number;
  userId: number;
  cardId: string;
  targetPrice: number;
  createdAt: string;
  triggeredAt: string | null;
}

export async function createPriceAlert(userId: number, cardId: string, targetPrice: number): Promise<PriceAlert> {
  const { rows } = await pool.query(
    `INSERT INTO price_alerts (user_id, card_id, target_price)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, card_id) DO UPDATE SET target_price = $3, triggered_at = NULL, created_at = NOW()
     RETURNING *`,
    [userId, cardId, targetPrice]
  );
  return mapAlert(rows[0]);
}

export async function deletePriceAlert(userId: number, cardId: string): Promise<void> {
  await pool.query(
    `DELETE FROM price_alerts WHERE user_id = $1 AND card_id = $2`,
    [userId, cardId]
  );
}

export async function getUserPriceAlerts(userId: number): Promise<PriceAlert[]> {
  const { rows } = await pool.query(
    `SELECT * FROM price_alerts WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapAlert);
}

export async function getPriceAlert(userId: number, cardId: string): Promise<PriceAlert | undefined> {
  const { rows } = await pool.query(
    `SELECT * FROM price_alerts WHERE user_id = $1 AND card_id = $2`,
    [userId, cardId]
  );
  return rows.length > 0 ? mapAlert(rows[0]) : undefined;
}

function mapAlert(r: any): PriceAlert {
  return {
    id: r.id,
    userId: r.user_id,
    cardId: r.card_id,
    targetPrice: parseFloat(r.target_price),
    createdAt: r.created_at,
    triggeredAt: r.triggered_at,
  };
}

// ── Pull Feed ────────────────────────────────────────────────────────

export interface PullEvent {
  id: number;
  username: string;
  cardId: string;
  createdAt: string;
}

export async function recordPull(userId: number, cardId: string): Promise<void> {
  await pool.query(
    `INSERT INTO pulls (user_id, card_id) VALUES ($1, $2) ON CONFLICT (user_id, card_id) DO UPDATE SET created_at = NOW()`,
    [userId, cardId]
  );
}

export async function getPublicFeed(limit: number, offset: number): Promise<PullEvent[]> {
  const { rows } = await pool.query(
    `SELECT p.id, u.username, p.card_id, p.created_at
     FROM pulls p
     JOIN users u ON u.id = p.user_id
     WHERE u.is_public = true
     ORDER BY p.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return rows.map((r: any) => ({ id: r.id, username: r.username, cardId: r.card_id, createdAt: r.created_at }));
}

export async function getFollowingFeed(userId: number, limit: number, offset: number): Promise<PullEvent[]> {
  const { rows } = await pool.query(
    `SELECT p.id, u.username, p.card_id, p.created_at
     FROM pulls p
     JOIN follows f ON f.following_id = p.user_id AND f.follower_id = $1
     JOIN users u ON u.id = p.user_id
     WHERE u.is_public = true
     ORDER BY p.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return rows.map((r: any) => ({ id: r.id, username: r.username, cardId: r.card_id, createdAt: r.created_at }));
}

// ── Push Subscriptions ───────────────────────────────────────────────

export interface PushSub {
  id: number;
  userId: number;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function savePushSubscription(userId: number, endpoint: string, p256dh: string, auth: string): Promise<void> {
  await pool.query(
    `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, endpoint) DO UPDATE SET p256dh = $3, auth = $4`,
    [userId, endpoint, p256dh, auth]
  );
}

export async function deletePushSubscription(userId: number, endpoint: string): Promise<void> {
  await pool.query(
    `DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2`,
    [userId, endpoint]
  );
}

export async function deleteStaleSubscription(endpoint: string): Promise<void> {
  await pool.query(`DELETE FROM push_subscriptions WHERE endpoint = $1`, [endpoint]);
}

export async function getUntriggeredAlertsWithSubs(): Promise<{
  alertId: number;
  userId: number;
  cardId: string;
  targetPrice: number;
  endpoint: string;
  p256dh: string;
  auth: string;
}[]> {
  const { rows } = await pool.query(
    `SELECT pa.id AS alert_id, pa.user_id, pa.card_id, pa.target_price,
            ps.endpoint, ps.p256dh, ps.auth
     FROM price_alerts pa
     JOIN push_subscriptions ps ON ps.user_id = pa.user_id
     WHERE pa.triggered_at IS NULL`
  );
  return rows.map((r: any) => ({
    alertId: r.alert_id,
    userId: r.user_id,
    cardId: r.card_id,
    targetPrice: parseFloat(r.target_price),
    endpoint: r.endpoint,
    p256dh: r.p256dh,
    auth: r.auth,
  }));
}

export async function markAlertTriggered(alertId: number): Promise<void> {
  await pool.query(`UPDATE price_alerts SET triggered_at = NOW() WHERE id = $1`, [alertId]);
}

// ── Wishlist Matches ────────────────────────────────────────────────

export interface WishlistMatch {
  username: string;
  cardId: string;
}

/** Cards I own that other public users have wishlisted (I can sell to them) */
export async function getMatchesICanSell(userId: number): Promise<WishlistMatch[]> {
  const { rows } = await pool.query(
    `SELECT u.username, w.card_id
     FROM user_cards w
     JOIN user_cards o ON o.card_id = w.card_id
     JOIN users u ON u.id = w.user_id
     WHERE w.status = 'wishlist'
       AND o.status = 'owned'
       AND o.user_id = $1
       AND w.user_id != $1
       AND u.is_public = true
     ORDER BY u.username, w.card_id
     LIMIT 500`,
    [userId]
  );
  return rows.map((r: any) => ({ username: r.username, cardId: r.card_id }));
}

/** Cards on my wishlist that other public users own (I can buy from them) */
export async function getMatchesICanBuy(userId: number): Promise<WishlistMatch[]> {
  const { rows } = await pool.query(
    `SELECT u.username, o.card_id
     FROM user_cards w
     JOIN user_cards o ON o.card_id = w.card_id
     JOIN users u ON u.id = o.user_id
     WHERE w.status = 'wishlist'
       AND o.status = 'owned'
       AND w.user_id = $1
       AND o.user_id != $1
       AND u.is_public = true
     ORDER BY u.username, o.card_id
     LIMIT 500`,
    [userId]
  );
  return rows.map((r: any) => ({ username: r.username, cardId: r.card_id }));
}

/** Count of unique card matches (distinct cards, not user-card pairs) for nav badge */
export async function getMatchCounts(userId: number): Promise<{ canSell: number; canBuy: number }> {
  const { rows } = await pool.query(
    `SELECT
       (SELECT COUNT(DISTINCT w.card_id) FROM user_cards w
        JOIN user_cards o ON o.card_id = w.card_id
        JOIN users u ON u.id = w.user_id
        WHERE w.status = 'wishlist' AND o.status = 'owned'
          AND o.user_id = $1 AND w.user_id != $1 AND u.is_public = true
       )::int AS can_sell,
       (SELECT COUNT(DISTINCT o.card_id) FROM user_cards w
        JOIN user_cards o ON o.card_id = w.card_id
        JOIN users u ON u.id = o.user_id
        WHERE w.status = 'wishlist' AND o.status = 'owned'
          AND w.user_id = $1 AND o.user_id != $1 AND u.is_public = true
       )::int AS can_buy`,
    [userId]
  );
  return { canSell: rows[0].can_sell, canBuy: rows[0].can_buy };
}

/**
 * Find users who wishlisted a card and have push subscriptions,
 * excluding those already notified for this owner+card combo.
 * Only notifies if the owner's profile is public.
 */
export async function getWishlistersWithPushSubs(
  cardId: string,
  ownerUserId: number
): Promise<{ userId: number; endpoint: string; p256dh: string; auth: string }[]> {
  const { rows } = await pool.query(
    `SELECT w.user_id, ps.endpoint, ps.p256dh, ps.auth
     FROM user_cards w
     JOIN push_subscriptions ps ON ps.user_id = w.user_id
     JOIN users owner ON owner.id = $2
     WHERE w.card_id = $1
       AND w.status = 'wishlist'
       AND w.user_id != $2
       AND owner.is_public = true
       AND NOT EXISTS (
         SELECT 1 FROM wishlist_notifications wn
         WHERE wn.owner_user_id = $2
           AND wn.card_id = $1
           AND wn.wishlister_user_id = w.user_id
       )`,
    [cardId, ownerUserId]
  );
  return rows.map((r: any) => ({
    userId: r.user_id,
    endpoint: r.endpoint,
    p256dh: r.p256dh,
    auth: r.auth,
  }));
}

/** Record that a notification was sent so we don't send it again */
export async function recordWishlistNotification(
  ownerUserId: number,
  cardId: string,
  wishlisterUserId: number
): Promise<void> {
  await pool.query(
    `INSERT INTO wishlist_notifications (owner_user_id, card_id, wishlister_user_id)
     VALUES ($1, $2, $3)
     ON CONFLICT DO NOTHING`,
    [ownerUserId, cardId, wishlisterUserId]
  );
}
