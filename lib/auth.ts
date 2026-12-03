import { betterAuth } from "better-auth";
import { getSessionCookie } from "better-auth/cookies";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins/email-otp";
import { emailSignInConfig, limitEmailCodeRequests, OTP_EXPIRY_SECONDS, RESET_EXPIRY_SECONDS, sendPasswordReset, sendVerificationCode } from "./auth-email";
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
    emailAndPassword: {
      enabled: Boolean(email),
      requireEmailVerification: true,
      autoSignIn: false,
      resetPasswordTokenExpiresIn: RESET_EXPIRY_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: email ? ({ user, url }) => sendPasswordReset(email, user.email, url) : undefined,
    },
    emailVerification: { sendOnSignUp: true, sendOnSignIn: false },
    plugins: email ? [emailOTP({
      expiresIn: OTP_EXPIRY_SECONDS,
      allowedAttempts: 3,
      storeOTP: "encrypted",
      resendStrategy: "reuse",
      overrideDefaultEmailVerification: true,
      sendVerificationOTP: ({ email: recipient, otp, type }) =>
        type === "email-verification" ? sendVerificationCode(email, recipient, otp) : Promise.resolve(),
    })] : [],
    disabledPaths: [
      "/verify-email",
      "/send-verification-email",
      "/sign-in/email-otp",
      "/email-otp/check-verification-otp",
      "/email-otp/request-password-reset",
      "/forget-password/email-otp",
      "/email-otp/reset-password",
    ],
    hooks: {
      before: createAuthMiddleware(async ctx => {
        const path = ctx.path;
        const resend = path === "/email-otp/send-verification-otp";
        const verify = path === "/email-otp/verify-email";
        if (path === "/sign-up/email" || path === "/request-password-reset" || resend) {
          if (typeof ctx.body?.email === "string") await limitEmailCodeRequests(ctx.body.email);
        }
        if (!resend && !verify) return;
        if (resend && ctx.body?.type !== "email-verification") {
          throw APIError.fromStatus("BAD_REQUEST", { message: "Request an email verification code." });
        }

        // A mailbox code alone must never activate a password chosen by someone else.
        const { email: address, password } = ctx.body ?? {};
        if (typeof address !== "string" || typeof password !== "string" || password.length > 128) {
          throw APIError.fromStatus("BAD_REQUEST", { message: "Enter your email and password to verify your account." });
        }
        const record = await ctx.context.internalAdapter.findUserByEmail(address.toLowerCase(), { includeAccounts: true });
        const hash = record?.accounts.find(account =>
          account.providerId === "credential" && account.accountId === record.user.id
        )?.password;
        const valid = hash ? await ctx.context.password.verify({ hash, password }) : false;
        if (!record || !valid) {
          throw APIError.fromStatus("UNAUTHORIZED", { message: "The email or password is incorrect. Try signing in or resetting your password." });
        }
        if (verify && !record.user.emailVerified) await ctx.context.internalAdapter.deleteUserSessions(record.user.id);
      }),
      after: createAuthMiddleware(async ctx => {
        if (!email || ctx.path !== "/sign-up/email") return;
        const result = ctx.context.returned;
        const payload = result instanceof Response && result.ok ? await result.clone().json() : result;
        const signedUp = payload?.user;
        if (typeof signedUp?.id !== "string" || typeof signedUp.email !== "string") return;
        // Better Auth returns a synthetic user ID for duplicate signup when verification is required.
        const saved = await ctx.context.internalAdapter.findUserByEmail(signedUp.email);
        if (saved && saved.user.id !== signedUp.id) {
          throw APIError.from("CONFLICT", {
            code: "EMAIL_ALREADY_REGISTERED",
            message: "This email already has an account. Sign in or reset your password.",
          });
        }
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

// Public pages can render immediately for visitors with no session cookie.
export async function getPublicPageSession(headers: Headers) {
  if (!getSessionCookie(headers)) return null;
  return getVerifiedSession(headers).catch(() => null);
}

export async function getCurrentUserId(headers: Headers) {
  return (await getVerifiedSession(headers))?.user.id;
}
