import { createHash } from "node:crypto";
import { APIError } from "better-auth/api";
import { enforceRateLimit, RateLimitedError } from "./rate-limit";

export const OTP_EXPIRY_SECONDS = 300;
export const RESET_EXPIRY_SECONDS = 30 * 60;

export function emailSignInConfig() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.AUTH_EMAIL_FROM?.trim();
  return key && from ? { key, from } : null;
}

export async function limitEmailCodeRequests(email: string) {
  const recipient = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  try {
    await enforceRateLimit(recipient, "auth_email");
  } catch (error) {
    if (!(error instanceof RateLimitedError)) throw error;
    throw APIError.fromStatus("TOO_MANY_REQUESTS", { message: "Too many code requests. Try again in a few minutes." });
  }
}

type EmailConfig = NonNullable<ReturnType<typeof emailSignInConfig>>;

export function sendVerificationCode(config: EmailConfig, email: string, otp: string) {
  return sendEmail(config, email, "Verify your Interview Me email",
    `Your Interview Me verification code is ${otp}. It expires in ${OTP_EXPIRY_SECONDS / 60} minutes. If you didn't request a code, you can ignore this email.`);
}

export function sendPasswordReset(config: EmailConfig, email: string, url: string) {
  const resetLink = new URL(url);
  resetLink.searchParams.set("callbackURL", "/reset-password");
  return sendEmail(config, email, "Reset your Interview Me password",
    `Use this link within ${RESET_EXPIRY_SECONDS / 60} minutes to set a new password:\n\n${resetLink}\n\nIf you didn't request a password reset, you can ignore this email.`);
}

async function sendEmail(config: EmailConfig, email: string, subject: string, text: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: config.from,
      to: [email],
      subject,
      text,
    }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!response?.ok) throw new Error(`Account email delivery failed (${response?.status ?? "network error"}).`);
}
