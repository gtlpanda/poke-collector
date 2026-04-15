import { Router } from "express";
import passport from "../auth.js";
import {
  createUser,
  findUserByEmail,
  findUserById,
  toSafeUser,
  updateUserPrivacy,
  verifyPassword,
  createPasswordResetToken,
  findValidResetToken,
  markResetTokenUsed,
  updateUserPassword,
} from "../db.js";
import { sendPasswordResetEmail } from "../email.js";
import type { SafeUser } from "../types.js";
import logger from "../logger.js";

const router = Router();

const PASSWORD_RULES =
  "Password must be 8-72 characters with at least one uppercase letter, one lowercase letter, and one number";

function isValidPassword(password: string): boolean {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.length <= 72 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

router.post("/register", async (req, res) => {
  const { email, username, password } = req.body;

  if (!email || !username || !password) {
    res.status(400).json({ error: "Email, username, and password are required" });
    return;
  }

  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Invalid email address" });
    return;
  }

  if (username.trim().length < 2 || username.length > 30) {
    res.status(400).json({ error: "Username must be 2-30 characters" });
    return;
  }

  if (!isValidPassword(password)) {
    res.status(400).json({ error: PASSWORD_RULES });
    return;
  }

  try {
    const existing = await findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }

    const user = await createUser(email, username, password);

    // Regenerate session to prevent session fixation, then auto-login
    req.session.regenerate((regenErr) => {
      if (regenErr) {
        res.status(500).json({ error: "Session error" });
        return;
      }
      req.login(user, (err) => {
        if (err) {
          res.status(500).json({ error: "Registration succeeded but login failed" });
          return;
        }
        res.status(201).json(user);
      });
    });
  } catch (err: any) {
    if (err?.code === "23505") {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }
    logger.error({ err }, "registration error");
    res.status(500).json({ error: "Failed to create account" });
  }
});

router.post("/login", (req, res, next) => {
  passport.authenticate(
    "local",
    (err: Error | null, user: SafeUser | false, info: { message: string }) => {
      if (err) {
        return res.status(500).json({ error: "Login failed" });
      }
      if (!user) {
        return res.status(401).json({ error: info?.message ?? "Invalid credentials" });
      }
      req.session.regenerate((regenErr) => {
        if (regenErr) {
          return res.status(500).json({ error: "Session error" });
        }
        req.login(user, (loginErr) => {
          if (loginErr) {
            return res.status(500).json({ error: "Login failed" });
          }
          return res.json(user);
        });
      });
    }
  )(req, res, next);
});

router.post("/logout", (req, res) => {
  req.logout((err) => {
    if (err) {
      res.status(500).json({ error: "Logout failed" });
      return;
    }
    res.json({ ok: true });
  });
});

router.get("/me", (req, res) => {
  if (req.isAuthenticated()) {
    res.json(req.user);
  } else {
    res.status(401).json({ error: "Not authenticated" });
  }
});

// PUT /api/auth/privacy — toggle profile public/private
router.put("/privacy", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  try {
    const { isPublic } = req.body;
    if (typeof isPublic !== "boolean") {
      res.status(400).json({ error: "isPublic must be a boolean" });
      return;
    }
    const user = req.user as SafeUser;
    await updateUserPrivacy(user.id, isPublic);
    res.json({ isPublic });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to update privacy");
    res.status(500).json({ error: "Failed to update privacy" });
  }
});

// POST /api/auth/change-password — change password while logged in
router.post("/change-password", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || typeof currentPassword !== "string") {
    res.status(400).json({ error: "Current password is required" });
    return;
  }

  if (!isValidPassword(newPassword)) {
    res.status(400).json({ error: PASSWORD_RULES });
    return;
  }

  try {
    const safeUser = req.user as SafeUser;
    const user = await findUserById(safeUser.id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Current password is incorrect" });
      return;
    }

    await updateUserPassword(user.id, newPassword);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err, userId: (req.user as SafeUser).id }, "failed to change password");
    res.status(500).json({ error: "Failed to change password" });
  }
});

// POST /api/auth/forgot-password — request a password reset email
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  if (!email || typeof email !== "string") {
    res.status(400).json({ error: "Email is required" });
    return;
  }

  // Always return ok to prevent email enumeration
  try {
    const user = await findUserByEmail(email);
    if (user) {
      const token = await createPasswordResetToken(user.id);
      await sendPasswordResetEmail(user.email, token);
    }
  } catch (err) {
    logger.error({ err }, "forgot password error");
  }

  res.json({ ok: true });
});

// POST /api/auth/reset-password — set a new password using a reset token
router.post("/reset-password", async (req, res) => {
  const { token, password } = req.body;

  if (!token || typeof token !== "string") {
    res.status(400).json({ error: "Reset token is required" });
    return;
  }

  if (!isValidPassword(password)) {
    res.status(400).json({ error: PASSWORD_RULES });
    return;
  }

  try {
    const result = await findValidResetToken(token);
    if (!result) {
      res.status(400).json({ error: "Invalid or expired reset link. Please request a new one." });
      return;
    }

    await updateUserPassword(result.userId, password);
    await markResetTokenUsed(result.tokenHash);

    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "failed to reset password");
    res.status(500).json({ error: "Failed to reset password" });
  }
});

export default router;
