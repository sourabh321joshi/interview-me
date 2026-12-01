import { expect, it, vi } from "vitest";
import { getAuth } from "@/lib/auth";

const collection = vi.hoisted(() => ({ createIndex: vi.fn(async () => "fixture-index"), insertOne: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: async () => ({ collection: () => collection }) }));

it("starts Google OAuth with encrypted state and no verification writes", async () => {
  const origin = "https://interview.example.com";
  vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:1/test?serverSelectionTimeoutMS=50");
  vi.stubEnv("BETTER_AUTH_URL", origin);
  vi.stubEnv("BETTER_AUTH_SECRET", "synthetic-fixture-secret-4c1b34aafc873171");
  vi.stubEnv("GOOGLE_CLIENT_ID", "synthetic-google-client");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "synthetic-google-secret");
  try {
    const auth = await getAuth();
    const response = await auth.handler(new Request(origin + "/api/auth/sign-in/social", {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "google", callbackURL: "/interview" }),
    }));
    expect(response.status).toBe(200);
    expect(collection.insertOne).not.toHaveBeenCalled();
    const result = await response.json();
    const authorization = new URL(result.url);
    expect(authorization.origin).toBe("https://accounts.google.com");
    expect(authorization.searchParams.get("redirect_uri")).toBe(origin + "/api/auth/callback/google");
    expect(authorization.searchParams.get("code_challenge_method")).toBe("S256");
    expect(response.headers.getSetCookie()).toEqual([expect.stringMatching(/^__Secure-better-auth\.oauth_state=.+;\s*HttpOnly;.*Secure/i)]);
  } finally {
    vi.unstubAllEnvs();
  }
});
