import { Router } from "express";
import {
  findUserByUsername,
  followUser,
  unfollowUser,
  isFollowing,
  getFollowCounts,
  getFollowers,
  getFollowing,
} from "../db.js";
import type { SafeUser } from "../types.js";
import { requireAuth } from "../middleware.js";
import logger from "../logger.js";

const router = Router();

// POST /api/follows/:username — follow a user
router.post("/:username", requireAuth, async (req, res) => {
  try {
    const viewer = req.user as SafeUser;
    const target = await findUserByUsername(req.params.username);

    if (!target) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (target.id === viewer.id) {
      res.status(400).json({ error: "Cannot follow yourself" });
      return;
    }

    if (!target.isPublic) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await followUser(viewer.id, target.id);
    const counts = await getFollowCounts(target.id);
    res.json({ isFollowing: true, followers: counts.followers, followingCount: counts.following });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, targetUsername: req.params.username }, "failed to follow user");
    res.status(500).json({ error: "Failed to follow user" });
  }
});

// DELETE /api/follows/:username — unfollow a user
router.delete("/:username", requireAuth, async (req, res) => {
  try {
    const viewer = req.user as SafeUser;
    const target = await findUserByUsername(req.params.username);

    if (!target) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await unfollowUser(viewer.id, target.id);
    const counts = await getFollowCounts(target.id);
    res.json({ isFollowing: false, followers: counts.followers, followingCount: counts.following });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, targetUsername: req.params.username }, "failed to unfollow user");
    res.status(500).json({ error: "Failed to unfollow user" });
  }
});

// GET /api/follows/:username/status — check if current user follows target
router.get("/:username/status", async (req, res) => {
  try {
    const viewer = req.user as SafeUser | undefined;
    const target = await findUserByUsername(req.params.username);

    if (!target || (!target.isPublic && (!viewer || viewer.id !== target.id))) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const counts = await getFollowCounts(target.id);
    const isFollowingUser = viewer ? await isFollowing(viewer.id, target.id) : false;

    res.json({ isFollowing: isFollowingUser, followers: counts.followers, followingCount: counts.following });
  } catch (err) {
    logger.error({ err, username: req.params.username }, "failed to check follow status");
    res.status(500).json({ error: "Failed to check follow status" });
  }
});

// GET /api/follows/:username/followers — list of followers
router.get("/:username/followers", async (req, res) => {
  try {
    const viewer = req.user as SafeUser | undefined;
    const target = await findUserByUsername(req.params.username);

    if (!target || (!target.isPublic && (!viewer || viewer.id !== target.id))) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const followers = await getFollowers(target.id);
    res.json(followers);
  } catch (err) {
    logger.error({ err, username: req.params.username }, "failed to fetch followers");
    res.status(500).json({ error: "Failed to fetch followers" });
  }
});

// GET /api/follows/:username/following — list of who this user follows
router.get("/:username/following", async (req, res) => {
  try {
    const viewer = req.user as SafeUser | undefined;
    const target = await findUserByUsername(req.params.username);

    if (!target || (!target.isPublic && (!viewer || viewer.id !== target.id))) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const following = await getFollowing(target.id);
    res.json(following);
  } catch (err) {
    logger.error({ err, username: req.params.username }, "failed to fetch following list");
    res.status(500).json({ error: "Failed to fetch following list" });
  }
});

export default router;
