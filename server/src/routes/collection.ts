import { Router } from "express";
import rateLimit from "express-rate-limit";
import webpush from "web-push";
import { setCardStatus, removeCardStatus, getUserCardStatuses, recordPull, bulkSetOwned, bulkRemoveCards, bulkSetAcquisition, getWishlistersWithPushSubs, deleteStaleSubscription, recordWishlistNotification } from "../db.js";
import type { SafeUser, CardStatus } from "../types.js";
import { requireAuth } from "../middleware.js";
import logger from "../logger.js";
import { siteConfig } from "../siteConfig.js";

const SITE_URL = siteConfig.url;
const VAPID_CONFIGURED = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

/** Notify users who wishlisted a card that someone now owns it (deduped per owner+card+wishlister) */
async function notifyWishlisters(cardId: string, ownerUserId: number): Promise<void> {
  if (!VAPID_CONFIGURED) return;

  const subs = await getWishlistersWithPushSubs(cardId, ownerUserId);
  if (subs.length === 0) return;

  const payload = JSON.stringify({
    title: "Wishlist Match",
    body: `Someone on ${siteConfig.name} has a card from your wishlist!`,
    url: `${SITE_URL}/matches`,
  });

  // Group by userId (one user may have multiple push subscriptions/devices)
  const byUser = new Map<number, typeof subs>();
  for (const sub of subs) {
    const list = byUser.get(sub.userId) ?? [];
    list.push(sub);
    byUser.set(sub.userId, list);
  }

  for (const [wishlisterUserId, userSubs] of byUser) {
    let delivered = false;
    for (const sub of userSubs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
        delivered = true;
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await deleteStaleSubscription(sub.endpoint);
        } else {
          logger.error({ statusCode: err.statusCode, message: err.message, endpoint: sub.endpoint }, "wishlist match push failed");
        }
      }
    }
    // Record notification so we don't spam on repeated status toggles
    if (delivered) {
      await recordWishlistNotification(ownerUserId, cardId, wishlisterUserId);
    }
  }
}

const router = Router();

const CARD_ID_RE = /^[a-zA-Z0-9._-]+-[a-zA-Z0-9]+$/;
const MAX_BULK_IMPORT = 500;

const bulkImportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: { error: "Too many imports. Try again in an hour." },
});

// POST /api/collection/bulk-import — bulk add cards as owned
router.post("/bulk-import", requireAuth, bulkImportLimiter, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { cardIds } = req.body;

    if (!Array.isArray(cardIds)) {
      res.status(400).json({ error: "cardIds must be an array" });
      return;
    }

    if (cardIds.length > MAX_BULK_IMPORT) {
      res.status(400).json({ error: `Maximum ${MAX_BULK_IMPORT} cards per import` });
      return;
    }

    const valid: string[] = [];
    const invalid: string[] = [];
    for (const id of cardIds) {
      if (typeof id === "string" && CARD_ID_RE.test(id)) {
        valid.push(id);
      } else {
        invalid.push(String(id));
      }
    }

    const result = await bulkSetOwned(user.id, valid);
    res.json({ ...result, invalid });

    // Notify wishlisters for newly added/upgraded cards (fire and forget)
    const toNotify = [...result.added, ...result.upgraded];
    if (toNotify.length > 0) {
      Promise.all(toNotify.map((cardId) => notifyWishlisters(cardId, user.id)))
        .catch((err) => logger.error({ err, userId: user.id }, "bulk notifyWishlisters failed"));
    }
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to bulk import cards");
    res.status(500).json({ error: "Failed to import cards" });
  }
});

// POST /api/collection/bulk-remove — bulk remove cards from collection
router.post("/bulk-remove", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { cardIds } = req.body;

    if (!Array.isArray(cardIds)) {
      res.status(400).json({ error: "cardIds must be an array" });
      return;
    }

    if (cardIds.length > MAX_BULK_IMPORT) {
      res.status(400).json({ error: `Maximum ${MAX_BULK_IMPORT} cards per operation` });
      return;
    }

    const valid = cardIds.filter((id: unknown) => typeof id === "string" && CARD_ID_RE.test(id));
    const removed = await bulkRemoveCards(user.id, valid);
    res.json({ removed });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to bulk remove cards");
    res.status(500).json({ error: "Failed to remove cards" });
  }
});

// POST /api/collection/bulk-acquisition — bulk set acquisition type (pulled/bought)
router.post("/bulk-acquisition", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { cardIds, acquisition } = req.body;

    if (!Array.isArray(cardIds)) {
      res.status(400).json({ error: "cardIds must be an array" });
      return;
    }

    if (cardIds.length > MAX_BULK_IMPORT) {
      res.status(400).json({ error: `Maximum ${MAX_BULK_IMPORT} cards per operation` });
      return;
    }

    if (acquisition !== null && acquisition !== "pulled" && acquisition !== "bought") {
      res.status(400).json({ error: "acquisition must be 'pulled', 'bought', or null" });
      return;
    }

    const valid = cardIds.filter((id: unknown) => typeof id === "string" && CARD_ID_RE.test(id));
    const updated = await bulkSetAcquisition(user.id, valid, acquisition);
    res.json({ updated });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to set acquisition type");
    res.status(500).json({ error: "Failed to update acquisition" });
  }
});

// GET /api/collection/:setId — get all card statuses for a set
router.get("/:setId", requireAuth, async (req, res) => {
  try {
    const { setId } = req.params;
    if (!/^[a-zA-Z0-9.]+$/.test(setId)) {
      res.status(400).json({ error: "Invalid set ID" });
      return;
    }
    const user = req.user as SafeUser;
    const statuses = await getUserCardStatuses(user.id, setId);
    res.json(statuses);
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, setId: req.params.setId }, "failed to fetch collection");
    res.status(500).json({ error: "Failed to fetch collection" });
  }
});

// PUT /api/collection/:cardId — set card status (owned/wishlist)
router.put("/:cardId", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { cardId } = req.params;
    const { status, acquisition } = req.body as { status: CardStatus; acquisition?: string | null };

    if (!CARD_ID_RE.test(cardId)) {
      res.status(400).json({ error: "Invalid card ID format" });
      return;
    }

    if (!status || !["owned", "wishlist"].includes(status)) {
      res.status(400).json({ error: "Status must be 'owned' or 'wishlist'" });
      return;
    }

    if (acquisition !== undefined && acquisition !== null && acquisition !== "pulled" && acquisition !== "bought") {
      res.status(400).json({ error: "acquisition must be 'pulled', 'bought', or null" });
      return;
    }

    // Only pass acquisition to DB when the client explicitly sends it
    await setCardStatus(user.id, cardId, status, acquisition);

    // Record pull event when marking as owned (fire and forget)
    if (status === "owned") {
      recordPull(user.id, cardId).catch((err) => logger.error({ err, userId: user.id, cardId }, "recordPull failed"));
      // Notify users who have this card on their wishlist
      notifyWishlisters(cardId, user.id).catch((err) => logger.error({ err, userId: user.id, cardId }, "notifyWishlisters failed"));
    }

    res.json({ cardId, status });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, cardId: req.params.cardId }, "failed to set card status");
    res.status(500).json({ error: "Failed to update card status" });
  }
});

// DELETE /api/collection/:cardId — remove card status
router.delete("/:cardId", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { cardId } = req.params;

    if (!CARD_ID_RE.test(cardId)) {
      res.status(400).json({ error: "Invalid card ID format" });
      return;
    }

    await removeCardStatus(user.id, cardId);
    res.json({ cardId, status: null });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, cardId: req.params.cardId }, "failed to remove card status");
    res.status(500).json({ error: "Failed to remove card status" });
  }
});

export default router;
