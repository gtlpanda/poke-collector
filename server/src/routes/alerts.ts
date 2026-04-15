import { Router } from "express";
import {
  createPriceAlert,
  deletePriceAlert,
  getUserPriceAlerts,
  getPriceAlert,
} from "../db.js";
import type { SafeUser } from "../types.js";
import { requireAuth } from "../middleware.js";
import logger from "../logger.js";

const router = Router();

const CARD_ID_RE = /^[a-zA-Z0-9._-]+-[a-zA-Z0-9]+$/;

// POST /api/alerts — create or update a price alert
router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { cardId, targetPrice } = req.body;

    if (!cardId || typeof cardId !== "string" || !CARD_ID_RE.test(cardId)) {
      res.status(400).json({ error: "Invalid card ID" });
      return;
    }

    const price = parseFloat(targetPrice);
    if (isNaN(price) || price <= 0 || price > 100000) {
      res.status(400).json({ error: "Invalid target price" });
      return;
    }

    const alert = await createPriceAlert(user.id, cardId, price);
    res.status(201).json(alert);
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, cardId: req.body.cardId }, "failed to create price alert");
    res.status(500).json({ error: "Failed to create price alert" });
  }
});

// GET /api/alerts — list current user's price alerts
router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const alerts = await getUserPriceAlerts(user.id);
    res.json(alerts);
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to fetch price alerts");
    res.status(500).json({ error: "Failed to fetch price alerts" });
  }
});

// GET /api/alerts/:cardId — get alert for a specific card
router.get("/:cardId", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const alert = await getPriceAlert(user.id, req.params.cardId);
    res.json(alert ?? null);
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, cardId: req.params.cardId }, "failed to fetch price alert");
    res.status(500).json({ error: "Failed to fetch price alert" });
  }
});

// DELETE /api/alerts/:cardId — remove a price alert
router.delete("/:cardId", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    await deletePriceAlert(user.id, req.params.cardId);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, cardId: req.params.cardId }, "failed to delete price alert");
    res.status(500).json({ error: "Failed to delete price alert" });
  }
});

export default router;
