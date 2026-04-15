import { Router } from "express";
import {
  createBinder, getUserBinders, getBinderBySlug, getBinderById,
  updateBinderCards, deleteBinder, findUserByUsername,
} from "../db.js";
import type { SafeUser } from "../types.js";
import { requireAuth } from "../middleware.js";
import logger from "../logger.js";

function isOwnerOrPublic(user: SafeUser, req: any): boolean {
  if (user.isPublic) return true;
  const viewer = req.user as SafeUser | undefined;
  return !!viewer && viewer.id === user.id;
}

const router = Router();

// POST /api/binders — create a binder
router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || name.trim().length < 1) {
      res.status(400).json({ error: "Name is required" });
      return;
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").substring(0, 50);
    if (!slug || slug.length < 2) {
      res.status(400).json({ error: "Invalid binder name" });
      return;
    }

    const binder = await createBinder(user.id, slug, name.trim(), description?.trim());
    res.status(201).json(binder);
  } catch (err: any) {
    if (err?.code === "23505") {
      res.status(409).json({ error: "You already have a binder with this name" });
      return;
    }
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to create binder");
    res.status(500).json({ error: "Failed to create binder" });
  }
});

// GET /api/binders/mine — current user's binders
router.get("/mine", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const binders = await getUserBinders(user.id);
    res.json(binders);
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to fetch binders");
    res.status(500).json({ error: "Failed to fetch binders" });
  }
});

// GET /api/binders/user/:username — public binder list
router.get("/user/:username", async (req, res) => {
  try {
    const user = await findUserByUsername(req.params.username);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (!isOwnerOrPublic(user, req)) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const binders = await getUserBinders(user.id);
    res.json(binders);
  } catch (err) {
    logger.error({ err, username: req.params.username }, "failed to fetch user binders");
    res.status(500).json({ error: "Failed to fetch binders" });
  }
});

// GET /api/binders/user/:username/:slug — public binder with cards
router.get("/user/:username/:slug", async (req, res) => {
  try {
    const user = await findUserByUsername(req.params.username);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (!isOwnerOrPublic(user, req)) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const binder = await getBinderBySlug(user.id, req.params.slug);
    if (!binder) {
      res.status(404).json({ error: "Binder not found" });
      return;
    }
    res.json({ ...binder, username: user.username });
  } catch (err) {
    logger.error({ err, username: req.params.username, slug: req.params.slug }, "failed to fetch binder");
    res.status(500).json({ error: "Failed to fetch binder" });
  }
});

// PUT /api/binders/:id/cards — update card positions (bulk)
router.put("/:id/cards", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const binderId = parseInt(req.params.id);
    if (isNaN(binderId)) {
      res.status(400).json({ error: "Invalid binder ID" });
      return;
    }

    const binder = await getBinderById(binderId);
    if (!binder || binder.userId !== user.id) {
      res.status(404).json({ error: "Binder not found" });
      return;
    }

    const { cards } = req.body;
    if (!Array.isArray(cards)) {
      res.status(400).json({ error: "Cards must be an array" });
      return;
    }

    // Validate each card has a string cardId
    const validCards = cards.filter(
      (c: any) => c && typeof c.cardId === "string" && c.cardId.length > 0
    );

    await updateBinderCards(
      binderId,
      validCards.map((c: any, i: number) => ({ cardId: c.cardId, position: c.position ?? i }))
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, binderId: req.params.id }, "failed to update binder cards");
    res.status(500).json({ error: "Failed to update binder" });
  }
});

// DELETE /api/binders/:id — delete a binder
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const user = req.user as SafeUser;
    const binderId = parseInt(req.params.id);
    if (isNaN(binderId)) {
      res.status(400).json({ error: "Invalid binder ID" });
      return;
    }

    const binder = await getBinderById(binderId);
    if (!binder || binder.userId !== user.id) {
      res.status(404).json({ error: "Binder not found" });
      return;
    }

    await deleteBinder(binderId);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id, binderId: req.params.id }, "failed to delete binder");
    res.status(500).json({ error: "Failed to delete binder" });
  }
});

export default router;
