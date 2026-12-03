import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAuth, getCurrentUserId, getPublicPageSession } from "@/lib/auth";
import { setRateLimitStoreForTests } from "@/lib/rate-limit";
import { memoryRateStore } from "./helpers/memory-rate";

const data = vi.hoisted(() => ({ user: [], session: [], account: [], verification: [] }));
vi.mock("@/lib/db", () => ({ getDb: async () => ({}) }));
vi.mock("better-auth/adapters/mongodb", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return { mongodbAdapter: () => memoryAdapter(data) };
});

const origin = "https://auth.example.com";
const secret = "synthetic-email-otp-fixture-secret-1234";
const request = (path: string, body: object) => new Request(origin + "/api/auth" + path, {
  method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
});
const cookies = (response: Response) => new Headers({
  cookie: response.headers.getSetCookie().map(cookie => cookie.split(";")[0]).join("; "),
});

const deliver = vi.fn<typeof fetch>();
beforeEach(() => {
  for (const rows of Object.values(data)) rows.length = 0;
  vi.stubEnv("BETTER_AUTH_URL", origin);
  vi.stubEnv("BETTER_AUTH_SECRET", secret);
  vi.stubEnv("RESEND_API_KEY", "synthetic-email-key");
  vi.stubEnv("AUTH_EMAIL_FROM", "Interview Me <signin@example.com>");
  vi.stubEnv("RATE_AUTH_EMAIL_PER_TEN_MINUTES", "3");
  setRateLimitStoreForTests(memoryRateStore());
  deliver.mockReset().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", deliver);
});
afterEach(() => {
  setRateLimitStoreForTests(undefined);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function sentCode() {
  const [, options] = deliver.mock.calls.at(-1)!;
  const message = JSON.parse(String(options?.body));
  return String(message.text.match(/\b\d{6}\b/)?.[0]);
}

const password = "sample-long-password";

async function register(email: string) {
  const auth = await getAuth();
  const signup = await auth.handler(request("/sign-up/email", { email, password, name: "Fixture" }));
  expect(signup.ok).toBe(true);
  expect(signup.headers.getSetCookie()).toEqual([]);
  expect(deliver).toHaveBeenCalledTimes(1);
  return sentCode();
}

describe("email and password", () => {
  it("requires the signup password and inbox code before allowing password sign-in", async () => {
    const auth = await getAuth();
    const email = "new@example.com";
    const code = await register(email);
    expect(code).toMatch(/^\d{6}$/);
    expect(data.session).toHaveLength(0);

    const early = await auth.handler(request("/sign-in/email", { email, password }));
    expect(early.status).toBe(403);
    expect((await early.json()).code).toBe("EMAIL_NOT_VERIFIED");
    expect((await auth.handler(request("/sign-in/email-otp", { email, otp: code }))).ok).toBe(false);

    const verify = (body: object) => auth.handler(request("/email-otp/verify-email", { email, ...body }));
    expect((await verify({ otp: code })).ok).toBe(false);
    expect((await verify({ otp: code, password: "a-different-password" })).ok).toBe(false);
    const wrongCode = code === "123456" ? "654321" : "123456";
    expect((await verify({ otp: wrongCode, password })).ok).toBe(false);
    expect((await verify({ otp: code, password })).ok).toBe(true);
    expect((await verify({ otp: code, password })).ok).toBe(false);

    const signedIn = await auth.handler(request("/sign-in/email", { email, password }));
    expect(signedIn.ok).toBe(true);
    expect(await getCurrentUserId(cookies(signedIn))).toBeTruthy();
    expect(await getPublicPageSession(cookies(signedIn))).toMatchObject({ user: { name: "Fixture", emailVerified: true } });
    expect(await getPublicPageSession(new Headers({ cookie: "__Secure-better-auth.session_token=invalid" }))).toBeNull();
    expect(await getPublicPageSession(new Headers())).toBeNull();
    expect(deliver).toHaveBeenCalledTimes(1);
  });

  it("uses a single-use reset link and revokes the prior signed-in session", async () => {
    const auth = await getAuth();
    const email = "reset@example.com";
    const code = await register(email);
    expect((await auth.handler(request("/email-otp/verify-email", { email, otp: code, password }))).ok).toBe(true);
    const oldSession = await auth.handler(request("/sign-in/email", { email, password }));
    expect(oldSession.ok).toBe(true);

    const resetRequest = { redirectTo: "/reset-password" };
    const unknown = await auth.handler(request("/request-password-reset", { ...resetRequest, email: "unknown@example.com" }));
    const known = await auth.handler(request("/request-password-reset", { ...resetRequest, email }));
    expect(await unknown.json()).toEqual(await known.json());
    expect(deliver).toHaveBeenCalledTimes(2);
    const [, options] = deliver.mock.calls.at(-1)!;
    const emailText = JSON.parse(String(options?.body)).text as string;
    const link = new URL(emailText.split("\n\n")[1]);
    expect(link.origin).toBe(origin);
    expect(link.searchParams.get("callbackURL")).toBe("/reset-password");
    const redirect = await auth.handler(new Request(link));
    const landing = new URL(redirect.headers.get("location")!);
    expect(landing.pathname).toBe("/reset-password");
    const token = landing.searchParams.get("token");
    expect(token).toBeTruthy();

    const newPassword = "replacement-long-password";
    expect((await auth.handler(request("/reset-password", { token, newPassword }))).ok).toBe(true);
    expect((await auth.handler(request("/reset-password", { token, newPassword: password }))).ok).toBe(false);
    expect(await getCurrentUserId(cookies(oldSession))).toBeUndefined();
    expect((await auth.handler(request("/sign-in/email", { email, password }))).ok).toBe(false);
    expect((await auth.handler(request("/sign-in/email", { email, password: newPassword }))).ok).toBe(true);
  });

  it("returns a conflict for a registered email without sending another verification code", async () => {
    const auth = await getAuth();
    const email = "duplicate@example.com";
    const code = await register(email);
    const verified = await auth.handler(request("/email-otp/verify-email", { email, otp: code, password }));
    expect(verified.ok).toBe(true);

    const duplicate = await auth.handler(request("/sign-up/email", {
      email: email.toUpperCase(), password: "a-new-registration-password", name: "Another attempt",
    }));
    expect(duplicate.status).toBe(409);
    expect(await duplicate.json()).toMatchObject({ code: "EMAIL_ALREADY_REGISTERED" });
    expect(data.user).toHaveLength(1);
    expect(data.session).toHaveLength(0);
    expect(deliver).toHaveBeenCalledTimes(1);
    expect((await auth.handler(request("/sign-in/email", { email, password }))).ok).toBe(true);
  });

  it("caps repeated verification sends to the same normalized recipient", async () => {
    const auth = await getAuth();
    await register("limit@example.com");
    const resend = (email: string) => auth.handler(request("/email-otp/send-verification-otp", {
      email, password, type: "email-verification",
    }));
    expect((await resend("LIMIT@example.com")).ok).toBe(true);
    expect((await resend("limit@example.com")).ok).toBe(true);
    expect((await resend("limit@example.com")).status).toBe(429);
    expect(deliver).toHaveBeenCalledTimes(3);
  });
});
