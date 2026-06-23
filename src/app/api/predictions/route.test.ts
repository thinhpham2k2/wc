import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock dependencies
vi.mock("@/lib/prisma", () => ({
  prisma: {
    prediction: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    match: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  getUser: vi.fn(),
}));

import { GET, POST } from "./route";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

const mockedGetUser = vi.mocked(getUser);
const mockedPrisma = vi.mocked(prisma, true);

describe("Predictions API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/predictions", () => {
    it("returns 401 when not logged in", async () => {
      mockedGetUser.mockResolvedValue(null);
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("returns predictions for authenticated user", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });
      mockedPrisma.prediction.findMany.mockResolvedValue([]);

      const res = await GET();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.predictions).toEqual([]);
    });
  });

  describe("POST /api/predictions", () => {
    const futureDate = new Date(Date.now() + 86400000); // tomorrow

    it("returns 401 when not logged in", async () => {
      mockedGetUser.mockResolvedValue(null);

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({
          matchId: "m1",
          predictedScoreA: 1,
          predictedScoreB: 0,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(401);
    });

    it("returns 400 when missing required fields", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({ matchId: "m1" }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
    });

    it("returns 400 for negative scores", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({
          matchId: "m1",
          predictedScoreA: -1,
          predictedScoreB: 0,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
    });

    it("returns 404 when match not found", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });
      mockedPrisma.match.findUnique.mockResolvedValue(null);

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({
          matchId: "m1",
          predictedScoreA: 1,
          predictedScoreB: 0,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(404);
    });

    it("returns 403 when match already started", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });
      mockedPrisma.match.findUnique.mockResolvedValue({
        id: "m1",
        teamA: "Brazil",
        teamB: "Argentina",
        kickoffTime: new Date(Date.now() - 3600000), // 1 hour ago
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

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({
          matchId: "m1",
          predictedScoreA: 1,
          predictedScoreB: 0,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(403);
    });

    it("returns 400 when draw not allowed and scores are equal", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });
      mockedPrisma.match.findUnique.mockResolvedValue({
        id: "m1",
        teamA: "Brazil",
        teamB: "Argentina",
        kickoffTime: futureDate,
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

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({
          matchId: "m1",
          predictedScoreA: 1,
          predictedScoreB: 1,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("hòa");
    });

    it("returns 409 when prediction already exists", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });
      mockedPrisma.match.findUnique.mockResolvedValue({
        id: "m1",
        teamA: "Brazil",
        teamB: "Argentina",
        kickoffTime: futureDate,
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
      mockedPrisma.prediction.findUnique.mockResolvedValue({
        id: "p1",
        userId: "user-1",
        matchId: "m1",
        predictedScoreA: 2,
        predictedScoreB: 0,
        points: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as never);

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({
          matchId: "m1",
          predictedScoreA: 1,
          predictedScoreB: 0,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(409);
    });

    it("creates prediction successfully for valid input", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });
      mockedPrisma.match.findUnique.mockResolvedValue({
        id: "m1",
        teamA: "Brazil",
        teamB: "Argentina",
        kickoffTime: futureDate,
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
      mockedPrisma.prediction.findUnique.mockResolvedValue(null);
      mockedPrisma.prediction.create.mockResolvedValue({
        id: "p1",
        userId: "user-1",
        matchId: "m1",
        predictedScoreA: 2,
        predictedScoreB: 1,
        points: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as never);

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({
          matchId: "m1",
          predictedScoreA: 2,
          predictedScoreB: 1,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.prediction.matchId).toBe("m1");
    });

    it("allows draw prediction when allowDraw is true", async () => {
      mockedGetUser.mockResolvedValue({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });
      mockedPrisma.match.findUnique.mockResolvedValue({
        id: "m1",
        teamA: "Brazil",
        teamB: "Argentina",
        kickoffTime: futureDate,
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
      mockedPrisma.prediction.findUnique.mockResolvedValue(null);
      mockedPrisma.prediction.create.mockResolvedValue({
        id: "p1",
        userId: "user-1",
        matchId: "m1",
        predictedScoreA: 1,
        predictedScoreB: 1,
        points: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as never);

      const req = new Request("http://localhost/api/predictions", {
        method: "POST",
        body: JSON.stringify({
          matchId: "m1",
          predictedScoreA: 1,
          predictedScoreB: 1,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
    });
  });
});
