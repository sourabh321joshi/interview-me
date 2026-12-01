import { ObjectId } from "mongodb";
import { describe, expect, it, vi } from "vitest";
import { findLatestReadyProfile } from "@/lib/profiles-store";
import { SUMMARY } from "./helpers/fake-llm";

const findOne = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({
  COLLECTIONS: { candidate_profiles: "candidate_profiles" },
  getDb: async () => ({ collection: () => ({ findOne }) }),
}));

describe("findLatestReadyProfile", () => {
  it("queries only the signed-in user's newest ready profile and returns the saved summary", async () => {
    const _id = new ObjectId();
    const summary = { ...SUMMARY, first_name: "Edited name" };
    findOne.mockResolvedValueOnce({ _id, summary });

    expect(await findLatestReadyProfile("signed-in-user")).toEqual({ id: _id.toString(), summary });
    expect(findOne).toHaveBeenLastCalledWith(
      { user_id: "signed-in-user", status: "ready", summary: { $ne: null } },
      { sort: { created_at: -1, _id: -1 }, projection: { summary: 1 } },
    );
  });

  it("returns no profile when there is no saved summary", async () => {
    findOne.mockResolvedValueOnce(null);
    expect(await findLatestReadyProfile("new-user")).toBeNull();
  });
});
