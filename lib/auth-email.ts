import { createHash } from "node:crypto";
import { APIError } from "better-auth/api";
import { enforceRateLimit, RateLimitedError } from "./rate-limit";

export const OTP_EXPIRY_SECONDS = 300;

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

export async function sendSignInCode(config: NonNullable<ReturnType<typeof emailSignInConfig>>, email: string, otp: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: config.from,
      to: [email],
      subject: "Your Interview Me sign-in code",
      text: `Your Interview Me sign-in code is ${otp}. It expires in ${OTP_EXPIRY_SECONDS / 60} minutes. If you didn't request a code, you can ignore this email.`,
    }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!response?.ok) throw new Error(`Sign-in email delivery failed (${response?.status ?? "network error"}).`);
}
