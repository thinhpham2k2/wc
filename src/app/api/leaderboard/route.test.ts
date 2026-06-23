import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findMany: vi.fn(),
    },
  },
}));

import { GET } from "./route";
import { prisma } from "@/lib/prisma";

const mockedPrisma = vi.mocked(prisma, true);

describe("GET /api/leaderboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns sorted leaderboard excluding admins", async () => {
    mockedPrisma.user.findMany.mockResolvedValue([
      {
        id: "u1",
        username: "alice",
        isAdmin: false,
        predictions: [{ points: 3 }, { points: 1 }, { points: 0 }],
      },
      {
        id: "u2",
        username: "bob",
        isAdmin: false,
        predictions: [{ points: 3 }, { points: 3 }],
      },
    ] as never);

    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();

    // Bob has 6 points, Alice has 4 — Bob should be first
    expect(data.leaderboard).toHaveLength(2);
    expect(data.leaderboard[0].username).toBe("bob");
    expect(data.leaderboard[0].totalPoints).toBe(6);
    expect(data.leaderboard[0].exactScores).toBe(2);
    expect(data.leaderboard[0].correctResults).toBe(2);

    expect(data.leaderboard[1].username).toBe("alice");
    expect(data.leaderboard[1].totalPoints).toBe(4);
    expect(data.leaderboard[1].exactScores).toBe(1);
    expect(data.leaderboard[1].correctResults).toBe(2); // points >= 1
  });

  it("returns empty leaderboard when no users", async () => {
    mockedPrisma.user.findMany.mockResolvedValue([] as never);

    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.leaderboard).toEqual([]);
  });

  it("handles users with no predictions", async () => {
    mockedPrisma.user.findMany.mockResolvedValue([
      {
        id: "u1",
        username: "newbie",
        isAdmin: false,
        predictions: [],
      },
    ] as never);

    const res = await GET();
    const data = await res.json();
    expect(data.leaderboard[0].totalPoints).toBe(0);
    expect(data.leaderboard[0].correctResults).toBe(0);
    expect(data.leaderboard[0].exactScores).toBe(0);
    expect(data.leaderboard[0].totalPredictions).toBe(0);
  });

  it("correctly counts correctResults (points >= 1)", async () => {
    mockedPrisma.user.findMany.mockResolvedValue([
      {
        id: "u1",
        username: "mixed",
        isAdmin: false,
        predictions: [
          { points: 3 }, // exact -> correctResult
          { points: 1 }, // correct result -> correctResult
          { points: 0 }, // wrong -> NOT correctResult
        ],
      },
    ] as never);

    const res = await GET();
    const data = await res.json();
    expect(data.leaderboard[0].correctResults).toBe(2);
    expect(data.leaderboard[0].exactScores).toBe(1);
    expect(data.leaderboard[0].totalPredictions).toBe(3);
  });

  it("returns 500 on database error", async () => {
    mockedPrisma.user.findMany.mockRejectedValue(new Error("DB error"));

    const res = await GET();
    expect(res.status).toBe(500);
  });
});
