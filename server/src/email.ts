import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

import { siteConfig } from "./siteConfig.js";

const FROM_EMAIL = process.env.FROM_EMAIL ?? "onboarding@resend.dev";
const SITE_URL = siteConfig.url;

export async function sendPasswordResetEmail(
  to: string,
  rawToken: string
): Promise<void> {
  const resetUrl = `${SITE_URL}/reset-password?token=${rawToken}`;

  await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject: `Reset your ${siteConfig.name} password`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 16px;">
        <h2 style="margin: 0 0 16px;">Reset your password</h2>
        <p style="color: #555; line-height: 1.6;">
          We received a request to reset your password. Click the button below to choose a new one. This link expires in 1 hour.
        </p>
        <a href="${resetUrl}" style="display: inline-block; background: #e85d04; color: #fff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; margin: 16px 0;">
          Reset Password
        </a>
        <p style="color: #888; font-size: 14px; line-height: 1.6;">
          If you didn't request this, you can safely ignore this email. Your password won't change.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="color: #aaa; font-size: 12px;">${siteConfig.name}</p>
      </div>
    `,
  });
}
