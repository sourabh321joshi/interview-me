import { afterEach, expect, it, vi } from "vitest";
import { getClientPromise, getDb } from "@/lib/db";

const mongo = vi.hoisted(() => ({ connect: vi.fn(), construct: vi.fn() }));
vi.mock("mongodb", () => ({
  MongoClient: class {
    constructor(...args: unknown[]) { mongo.construct(...args); }
    connect = mongo.connect;
  },
}));

afterEach(() => {
  globalThis._mongoClientPromise = undefined;
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

it("shares the pending connection, then creates a fresh client after a failed connection", async () => {
  vi.stubEnv("MONGODB_URI", "mongodb://fixture.local/test");
  vi.stubEnv("MONGODB_DB", "fixture");
  const database = {};
  const connected = { db: vi.fn(() => database) };
  mongo.connect.mockRejectedValueOnce(new Error("server selection timed out")).mockResolvedValueOnce(connected);

  const first = getClientPromise();
  expect(getClientPromise()).toBe(first);
  await expect(first).rejects.toThrow("server selection timed out");
  expect(mongo.construct).toHaveBeenCalledTimes(1);

  await expect(getDb()).resolves.toBe(database);
  await expect(getClientPromise()).resolves.toBe(connected);
  expect(mongo.construct).toHaveBeenCalledTimes(2);
  expect(connected.db).toHaveBeenCalledWith("fixture");
});
