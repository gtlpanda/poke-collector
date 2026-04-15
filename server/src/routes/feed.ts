import { Router } from "express";
import { getPublicFeed, getFollowingFeed } from "../db.js";
import type { SafeUser } from "../types.js";
import logger from "../logger.js";

const router = Router();

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 20;

// GET /api/feed?filter=all|following&limit=20&offset=0
router.get("/", async (req, res) => {
  try {
    const filter = req.query.filter === "following" ? "following" : "all";
    const limit = Math.max(Math.min(parseInt(req.query.limit as string) || DEFAULT_LIMIT, MAX_LIMIT), 1);
    const offset = Math.max(parseInt(req.query.offset as string) || 0, 0);

    const viewer = req.user as SafeUser | undefined;

    if (filter === "following") {
      if (!viewer) {
        res.status(401).json({ error: "Sign in to see your following feed" });
        return;
      }
      const events = await getFollowingFeed(viewer.id, limit, offset);
      res.json(events);
    } else {
      const events = await getPublicFeed(limit, offset);
      res.json(events);
    }
  } catch (err) {
    logger.error({ err, filter: req.query.filter }, "failed to fetch feed");
    res.status(500).json({ error: "Failed to fetch feed" });
  }
});

export default router;
