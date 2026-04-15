import { Router } from "express";
import { getMatchesICanSell, getMatchesICanBuy, getMatchCounts } from "../db.js";
import type { SafeUser } from "../types.js";
import { requireAuth } from "../middleware.js";
import logger from "../logger.js";

const router = Router();

// GET /api/matches — get wishlist matches for the authenticated user
router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const [canSell, canBuy] = await Promise.all([
      getMatchesICanSell(user.id),
      getMatchesICanBuy(user.id),
    ]);
    res.json({ canSell, canBuy });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to fetch matches");
    res.status(500).json({ error: "Failed to fetch matches" });
  }
});

// GET /api/matches/count — get match counts (for nav badge)
router.get("/count", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const counts = await getMatchCounts(user.id);
    res.json(counts);
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to fetch match counts");
    res.status(500).json({ error: "Failed to fetch match counts" });
  }
});

export default router;
