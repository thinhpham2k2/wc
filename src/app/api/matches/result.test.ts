import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    match: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    prediction: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  requireAdmin: vi.fn(),
}));

import { PUT } from "./[id]/result/route";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

const mockedRequireAdmin = vi.mocked(requireAdmin);
const mockedPrisma = vi.mocked(prisma, true);

describe("PUT /api/matches/[id]/result", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedRequireAdmin.mockResolvedValue({
      id: "admin-1",
      username: "admin",
      isAdmin: true,
    });
  });

  const makeRequest = (body: Record<string, unknown>) =>
    new Request("http://localhost/api/matches/m1/result", {
      method: "PUT",
      body: JSON.stringify(body),
    });

  const makeParams = (id: string) => ({ params: Promise.resolve({ id }) });

  it("returns 401 when not admin", async () => {
    mockedRequireAdmin.mockRejectedValue(new Error("Unauthorized"));

    const res = await PUT(
      makeRequest({ scoreA: 2, scoreB: 1 }),
      makeParams("m1")
    );
    expect(res.status).toBe(401);
  });

  it("returns 403 when user is not admin", async () => {
    mockedRequireAdmin.mockRejectedValue(new Error("Forbidden"));

    const res = await PUT(
      makeRequest({ scoreA: 2, scoreB: 1 }),
      makeParams("m1")
    );
    expect(res.status).toBe(403);
  });

  it("returns 400 when scoreA or scoreB is missing", async () => {
    const res = await PUT(
      makeRequest({ scoreA: 2 }),
      makeParams("m1")
    );
    expect(res.status).toBe(400);
  });

  it("returns 400 for negative scores", async () => {
    const res = await PUT(
      makeRequest({ scoreA: -1, scoreB: 0 }),
      makeParams("m1")
    );
    expect(res.status).toBe(400);
  });

  it("returns 400 for negative penalty scores", async () => {
    const res = await PUT(
      makeRequest({ scoreA: 1, scoreB: 1, penaltyA: -1, penaltyB: 3 }),
      makeParams("m1")
    );
    expect(res.status).toBe(400);
  });

  it("returns 404 when match not found", async () => {
    mockedPrisma.match.findUnique.mockResolvedValue(null);

    const res = await PUT(
      makeRequest({ scoreA: 2, scoreB: 1 }),
      makeParams("m1")
    );
    expect(res.status).toBe(404);
  });

  it("updates match result and calculates points for all predictions", async () => {
    mockedPrisma.match.findUnique.mockResolvedValue({
      id: "m1",
      teamA: "Brazil",
      teamB: "Argentina",
      kickoffTime: new Date(),
      allowDraw: true,
      scoreA: null,
      scoreB: null,
      penaltyA: null,
      penaltyB: null,
      isCompleted: false,
      externalId: null,
      stage: null,
      group: null,
      teamACrest: null,
      teamBCrest: null,
      createdAt: new Date(),
    } as never);

    mockedPrisma.match.update.mockResolvedValue({} as never);

    // Two predictions: one exact, one correct result only
    mockedPrisma.prediction.findMany.mockResolvedValue([
      {
        id: "p1",
        userId: "u1",
        matchId: "m1",
        predictedScoreA: 2,
        predictedScoreB: 1,
        points: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "p2",
        userId: "u2",
        matchId: "m1",
        predictedScoreA: 3,
        predictedScoreB: 0,
        points: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as never);

    mockedPrisma.prediction.update.mockResolvedValue({} as never);

    const res = await PUT(
      makeRequest({ scoreA: 2, scoreB: 1 }),
      makeParams("m1")
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.scoreA).toBe(2);
    expect(data.scoreB).toBe(1);
    expect(data.predictionsScored).toBe(2);

    // Verify match was marked completed
    expect(mockedPrisma.match.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ isCompleted: true }),
      })
    );

    // Verify scoring: exact match (3 pts) and correct result (1 pt)
    expect(mockedPrisma.prediction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "p1" },
        data: { points: 3 },
      })
    );
    expect(mockedPrisma.prediction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "p2" },
        data: { points: 1 },
      })
    );
  });

  it("handles penalty scores", async () => {
    mockedPrisma.match.findUnique.mockResolvedValue({
      id: "m1",
      teamA: "Brazil",
      teamB: "Argentina",
      kickoffTime: new Date(),
      allowDraw: false,
      scoreA: null,
      scoreB: null,
      penaltyA: null,
      penaltyB: null,
      isCompleted: false,
      externalId: null,
      stage: null,
      group: null,
      teamACrest: null,
      teamBCrest: null,
      createdAt: new Date(),
    } as never);

    mockedPrisma.match.update.mockResolvedValue({} as never);
    mockedPrisma.prediction.findMany.mockResolvedValue([] as never);

    const res = await PUT(
      makeRequest({ scoreA: 1, scoreB: 1, penaltyA: 4, penaltyB: 3 }),
      makeParams("m1")
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.penaltyA).toBe(4);
    expect(data.penaltyB).toBe(3);
  });
});
