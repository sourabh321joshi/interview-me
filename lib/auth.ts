import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins/email-otp";
import { emailSignInConfig, limitEmailCodeRequests, OTP_EXPIRY_SECONDS, sendSignInCode } from "./auth-email";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { deleteAccountData } from "./account-deletion";
import { getDb } from "./db";

async function configureAuth() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const email = emailSignInConfig();
  return betterAuth({
    database: mongodbAdapter(await getDb()),
    session: { freshAge: 5 * 60 },
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: user => {
          if (!user.emailVerified) throw APIError.fromStatus("FORBIDDEN", { message: "Verify your email first." });
          return deleteAccountData(user.id);
        },
        afterDelete: user => deleteAccountData(user.id),
      },
    },
    emailAndPassword: { enabled: false },
    plugins: email ? [emailOTP({
      expiresIn: OTP_EXPIRY_SECONDS,
      allowedAttempts: 3,
      storeOTP: "encrypted",
      resendStrategy: "reuse",
      sendVerificationOTP: ({ email: recipient, otp }) => sendSignInCode(email, recipient, otp),
    })] : [],
    disabledPaths: [
      "/verify-email",
      "/email-otp/verify-email",
      "/email-otp/request-password-reset",
      "/forget-password/email-otp",
      "/email-otp/reset-password",
    ],
    hooks: {
      before: createAuthMiddleware(async ctx => {
        if (ctx.path !== "/email-otp/send-verification-otp") return;
        if (ctx.body?.type !== "sign-in" || typeof ctx.body?.email !== "string") {
          throw APIError.fromStatus("BAD_REQUEST", { message: "Request a sign-in code." });
        }
        await limitEmailCodeRequests(ctx.body.email);
      }),
    },
    socialProviders: clientId && clientSecret ? { google: { clientId, clientSecret } } : {},
    account: { storeStateStrategy: "cookie", accountLinking: { enabled: false } },
  });
}

let instance: ReturnType<typeof configureAuth> | undefined;
export function getAuth() {
  return instance ??= configureAuth().catch(error => { instance = undefined; throw error; });
}
export async function getVerifiedSession(headers: Headers) {
  const session = await (await getAuth()).api.getSession({ headers });
  return session?.user.emailVerified ? session : null;
}

export async function getCurrentUserId(headers: Headers) {
  return (await getVerifiedSession(headers))?.user.id;
}
