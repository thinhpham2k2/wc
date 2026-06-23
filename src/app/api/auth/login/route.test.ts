import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  signToken: vi.fn(),
  setAuthCookie: vi.fn(),
}));

vi.mock("bcryptjs", () => ({
  default: {
    compare: vi.fn(),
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

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const makeRequest = (body: Record<string, unknown>) =>
    new Request("http://localhost/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    });

  it("returns 400 when username is missing", async () => {
    const res = await POST(makeRequest({ password: "pass" }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when password is missing", async () => {
    const res = await POST(makeRequest({ username: "user" }));
    expect(res.status).toBe(400);
  });

  it("returns 401 when user not found", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue(null);

    const res = await POST(makeRequest({ username: "noone", password: "pass" }));
    expect(res.status).toBe(401);
  });

  it("returns 401 when user has no passwordHash (uninvited)", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      username: "test",
      passwordHash: null,
      isAdmin: false,
      inviteToken: "some-token",
      inviteExpiry: new Date(),
      createdAt: new Date(),
    } as never);

    const res = await POST(makeRequest({ username: "test", password: "pass" }));
    expect(res.status).toBe(401);
  });

  it("returns 401 when password is wrong", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      username: "test",
      passwordHash: "$2a$10$hash",
      isAdmin: false,
      inviteToken: null,
      inviteExpiry: null,
      createdAt: new Date(),
    } as never);
    mockedBcrypt.compare.mockResolvedValue(false as never);

    const res = await POST(makeRequest({ username: "test", password: "wrong" }));
    expect(res.status).toBe(401);
  });

  it("returns user data and sets cookie on successful login", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      username: "test",
      passwordHash: "$2a$10$hash",
      isAdmin: false,
      inviteToken: null,
      inviteExpiry: null,
      createdAt: new Date(),
    } as never);
    mockedBcrypt.compare.mockResolvedValue(true as never);
    mockedSignToken.mockResolvedValue("jwt-token");
    mockedSetAuthCookie.mockResolvedValue(undefined);

    const res = await POST(
      makeRequest({ username: "test", password: "correct" })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.user.username).toBe("test");
    expect(data.user.isAdmin).toBe(false);
    expect(mockedSetAuthCookie).toHaveBeenCalledWith("jwt-token");
  });

  it("returns admin flag correctly for admin user", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "admin-1",
      username: "admin",
      passwordHash: "$2a$10$hash",
      isAdmin: true,
      inviteToken: null,
      inviteExpiry: null,
      createdAt: new Date(),
    } as never);
    mockedBcrypt.compare.mockResolvedValue(true as never);
    mockedSignToken.mockResolvedValue("admin-jwt-token");
    mockedSetAuthCookie.mockResolvedValue(undefined);

    const res = await POST(
      makeRequest({ username: "admin", password: "correct" })
    );
    const data = await res.json();
    expect(data.user.isAdmin).toBe(true);
  });
});
