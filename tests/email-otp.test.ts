import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAuth, getCurrentUserId } from "@/lib/auth";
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

describe("email sign-in", () => {
  it("creates no account or session until the inbox code is proven, then consumes the code", async () => {
    const auth = await getAuth();
    const email = "new@example.com";
    const password = "sample-long-password";
    for (const path of ["/sign-up/email", "/sign-in/email"]) {
      expect((await auth.handler(request(path, { email, password, name: "Fixture" }))).ok).toBe(false);
    }
    expect((await auth.handler(request("/email-otp/send-verification-otp", { email, type: "email-verification" }))).ok).toBe(false);
    const send = await auth.handler(request("/email-otp/send-verification-otp", { email, type: "sign-in" }));
    expect(send.ok).toBe(true);
    expect(send.headers.getSetCookie()).toEqual([]);
    expect(data.user).toHaveLength(0);
    expect(data.session).toHaveLength(0);

    const code = sentCode();
    expect(code).toMatch(/^\d{6}$/);
    const wrongCode = code === "123456" ? "654321" : "123456";
    const wrong = await auth.handler(request("/sign-in/email-otp", { email, otp: wrongCode }));
    expect(wrong.ok).toBe(false);
    expect(data.user).toHaveLength(0);
    const verified = await auth.handler(request("/sign-in/email-otp", { email, otp: code }));
    expect(verified.ok).toBe(true);
    const { user } = await verified.json();
    expect(user.emailVerified).toBe(true);
    expect(await getCurrentUserId(cookies(verified))).toBe(user.id);
    expect((await auth.handler(request("/sign-in/email-otp", { email, otp: code }))).ok).toBe(false);
  });

  it("keeps the legacy account ID while revoking its old password and session", async () => {
    const legacy = betterAuth({ database: memoryAdapter(data), baseURL: origin, secret, emailAndPassword: { enabled: true } });
    const email = "returning@example.com";
    const legacySignup = await legacy.handler(request("/sign-up/email", {
      email, password: "legacy-fixture-password", name: "Returning user",
    }));
    expect(legacySignup.ok).toBe(true);
    const { user: original } = await legacySignup.json();
    expect(original.emailVerified).toBe(false);
    const oldCookies = cookies(legacySignup);
    expect(await getCurrentUserId(oldCookies)).toBeUndefined();

    const auth = await getAuth();
    const send = await auth.handler(request("/email-otp/send-verification-otp", { email, type: "sign-in" }));
    expect(send.ok).toBe(true);
    const verified = await auth.handler(request("/sign-in/email-otp", { email, otp: sentCode() }));
    expect(verified.ok).toBe(true);
    expect(await getCurrentUserId(cookies(verified))).toBe(original.id);
    expect((await auth.api.getSession({ headers: oldCookies }))).toBeNull();
    expect(data.account).toHaveLength(0);
  });

  it("limits repeated sends to the same recipient across requests", async () => {
    const auth = await getAuth();
    for (const email of ["limit@example.com", "LIMIT@example.com", "limit@example.com"]) {
      expect((await auth.handler(request("/email-otp/send-verification-otp", { email, type: "sign-in" }))).ok).toBe(true);
    }
    const denied = await auth.handler(request("/email-otp/send-verification-otp", { email: "limit@example.com", type: "sign-in" }));
    expect(denied.status).toBe(429);
    expect(deliver).toHaveBeenCalledTimes(3);
  });
});
