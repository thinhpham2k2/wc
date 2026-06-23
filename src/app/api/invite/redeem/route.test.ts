import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  signToken: vi.fn(),
  setAuthCookie: vi.fn(),
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn(),
  },
}));

import { POST } from "./route";
import { prisma } from "@/lib/prisma";
import { signToken, setAuthCookie } from "@/lib/auth";
import bcrypt from "bcryptjs";

const mockedPrisma = vi.mocked(prisma, true);
const mockedSignToken = vi.mocked(signToken);
const mockedSetAuthCookie = vi.mocked(setAuthCookie);
const mockedBcrypt = vi.mocked(bcrypt);

describe("POST /api/invite/redeem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const makeRequest = (body: Record<string, unknown>) =>
    new Request("http://localhost/api/invite/redeem", {
      method: "POST",
      body: JSON.stringify(body),
    });

  it("returns 400 when token is missing", async () => {
    const res = await POST(makeRequest({ password: "pass1234" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when password is missing", async () => {
    const res = await POST(makeRequest({ token: "some-token" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when password is too short", async () => {
    const res = await POST(makeRequest({ token: "tok", password: "ab" }));
    expect(res.status).toBe(400);
  });

  it("returns 404 when invite token not found", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue(null);

    const res = await POST(
      makeRequest({ token: "bad-token", password: "pass1234" })
    );
    expect(res.status).toBe(404);
  });

  it("returns 410 when invite is expired", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      username: "newuser",
      passwordHash: null,
      isAdmin: false,
      inviteToken: "valid-token",
      inviteExpiry: new Date(Date.now() - 86400000), // yesterday
      createdAt: new Date(),
    } as never);

    const res = await POST(
      makeRequest({ token: "valid-token", password: "pass1234" })
    );
    expect(res.status).toBe(410);
  });

  it("returns 409 when account already activated", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      username: "existing",
      passwordHash: "$2a$10$already-hashed",
      isAdmin: false,
      inviteToken: "token",
      inviteExpiry: new Date(Date.now() + 86400000),
      createdAt: new Date(),
    } as never);

    const res = await POST(
      makeRequest({ token: "token", password: "pass1234" })
    );
    expect(res.status).toBe(409);
  });

  it("successfully redeems invite and returns user data", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      username: "newuser",
      passwordHash: null,
      isAdmin: false,
      inviteToken: "valid-token",
      inviteExpiry: new Date(Date.now() + 86400000), // tomorrow
      createdAt: new Date(),
    } as never);
    mockedBcrypt.hash.mockResolvedValue("$2a$10$hashed" as never);
    mockedPrisma.user.update.mockResolvedValue({} as never);
    mockedSignToken.mockResolvedValue("jwt-token");
    mockedSetAuthCookie.mockResolvedValue(undefined);

    const res = await POST(
      makeRequest({ token: "valid-token", password: "pass1234" })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.user.username).toBe("newuser");
    expect(data.user.isAdmin).toBe(false);

    // Verify password was hashed
    expect(mockedBcrypt.hash).toHaveBeenCalledWith("pass1234", 10);

    // Verify invite token was cleared
    expect(mockedPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          inviteToken: null,
          inviteExpiry: null,
        }),
      })
    );

    // Verify cookie was set
    expect(mockedSetAuthCookie).toHaveBeenCalledWith("jwt-token");
  });

  it("allows redemption when inviteExpiry is null", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      username: "newuser",
      passwordHash: null,
      isAdmin: false,
      inviteToken: "token",
      inviteExpiry: null, // no expiry set
      createdAt: new Date(),
    } as never);
    mockedBcrypt.hash.mockResolvedValue("$2a$10$hashed" as never);
    mockedPrisma.user.update.mockResolvedValue({} as never);
    mockedSignToken.mockResolvedValue("jwt-token");
    mockedSetAuthCookie.mockResolvedValue(undefined);

    const res = await POST(
      makeRequest({ token: "token", password: "pass1234" })
    );
    expect(res.status).toBe(200);
  });
});
