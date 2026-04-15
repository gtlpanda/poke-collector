import { Router } from "express";
import { savePushSubscription, deletePushSubscription } from "../db.js";
import type { SafeUser } from "../types.js";
import { requireAuth } from "../middleware.js";
import logger from "../logger.js";

const router = Router();

// GET /api/push/vapid-key — return the public VAPID key
router.get("/vapid-key", (_req, res) => {
  const key = process.env.VAPID_PUBLIC_KEY;
  if (!key) {
    res.status(503).json({ error: "Push notifications not configured" });
    return;
  }
  res.json({ key });
});

// POST /api/push/subscribe — save a push subscription
router.post("/subscribe", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { endpoint, keys } = req.body;

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      res.status(400).json({ error: "Invalid subscription" });
      return;
    }

    await savePushSubscription(user.id, endpoint, keys.p256dh, keys.auth);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to save push subscription");
    res.status(500).json({ error: "Failed to save subscription" });
  }
});

// POST /api/push/unsubscribe — remove a push subscription
router.post("/unsubscribe", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { endpoint } = req.body;

    if (!endpoint) {
      res.status(400).json({ error: "Invalid subscription" });
      return;
    }

    await deletePushSubscription(user.id, endpoint);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to remove push subscription");
    res.status(500).json({ error: "Failed to remove subscription" });
  }
});

export default router;
