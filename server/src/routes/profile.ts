import { Router } from "express";
import { findUserByUsername, getAllUserCardStatuses } from "../db.js";
import type { SafeUser } from "../types.js";
import logger from "../logger.js";

const router = Router();

// GET /api/profile/:username — public profile with collection stats
router.get("/:username", async (req, res) => {
  try {
    const user = await findUserByUsername(req.params.username);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Privacy check: if profile is private, only the owner can view
    if (!user.isPublic) {
      const viewer = req.user as SafeUser | undefined;
      if (!viewer || viewer.id !== user.id) {
        res.status(404).json({ error: "User not found" });
        return;
      }
    }

    const { statuses, acquisitions } = await getAllUserCardStatuses(user.id);

    res.json({
      username: user.username,
      createdAt: user.createdAt,
      isPublic: user.isPublic,
      collection: statuses,
      acquisitions,
    });
  } catch (err) {
    logger.error({ err, username: req.params.username }, "failed to fetch profile");
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

export default router;
