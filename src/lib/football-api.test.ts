import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  fetchAllMatches,
  fetchFinishedMatches,
  fetchLiveMatches,
  fetchScheduledMatches,
} from "./football-api";
import type { FootballApiMatch } from "@/types";

const mockMatch: FootballApiMatch = {
  id: 1,
  utcDate: "2026-06-14T18:00:00Z",
  status: "FINISHED",
  minute: null,
  matchday: 1,
  stage: "GROUP_STAGE",
  group: "GROUP_A",
  homeTeam: {
    id: 10,
    name: "Brazil",
    shortName: "Brazil",
    tla: "BRA",
    crest: "https://example.com/bra.png",
  },
  awayTeam: {
    id: 20,
    name: "Argentina",
    shortName: "Argentina",
    tla: "ARG",
    crest: "https://example.com/arg.png",
  },
  score: {
    winner: "HOME_TEAM",
    fullTime: { home: 2, away: 1 },
    penalties: null,
  },
};

describe("football-api", () => {
  beforeEach(() => {
    vi.stubEnv("FOOTBALL_DATA_API_KEY", "test-api-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ matches: [mockMatch] }),
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetchAllMatches calls correct endpoint with auth header", async () => {
    const result = await fetchAllMatches();

    expect(fetch).toHaveBeenCalledWith(
      "https://api.football-data.org/v4/competitions/WC/matches",
      expect.objectContaining({
        headers: expect.objectContaining({ "X-Auth-Token": expect.any(String) }),
      })
    );
    expect(result).toEqual([mockMatch]);
  });

  it("fetchFinishedMatches calls correct endpoint", async () => {
    const result = await fetchFinishedMatches();

    expect(fetch).toHaveBeenCalledWith(
      "https://api.football-data.org/v4/competitions/WC/matches?status=FINISHED",
      expect.anything()
    );
    expect(result).toEqual([mockMatch]);
  });

  it("fetchLiveMatches calls correct endpoint", async () => {
    const result = await fetchLiveMatches();

    expect(fetch).toHaveBeenCalledWith(
      "https://api.football-data.org/v4/competitions/WC/matches?status=IN_PLAY",
      expect.anything()
    );
    expect(result).toEqual([mockMatch]);
  });

  it("fetchScheduledMatches calls correct endpoint", async () => {
    const result = await fetchScheduledMatches();

    expect(fetch).toHaveBeenCalledWith(
      "https://api.football-data.org/v4/competitions/WC/matches?status=SCHEDULED,TIMED",
      expect.anything()
    );
    expect(result).toEqual([mockMatch]);
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
      })
    );

    await expect(fetchAllMatches()).rejects.toThrow(
      "Football API error: 429 Too Many Requests"
    );
  });

  it("returns empty array when API returns no matches", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ matches: [] }),
      })
    );

    const result = await fetchAllMatches();
    expect(result).toEqual([]);
  });
});
