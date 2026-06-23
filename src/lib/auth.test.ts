import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock next/headers before importing auth module
vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

import { signToken, verifyToken } from "./auth";
import type { UserPayload } from "@/types";

describe("auth", () => {
  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", "test-secret-for-unit-tests");
  });

  describe("signToken", () => {
    it("returns a non-empty JWT string", async () => {
      const payload: UserPayload = {
        id: "user-1",
        username: "testuser",
        isAdmin: false,
      };
      const token = await signToken(payload);
      expect(typeof token).toBe("string");
      expect(token.split(".")).toHaveLength(3);
    });

    it("creates different tokens for different users", async () => {
      const token1 = await signToken({
        id: "user-1",
        username: "alice",
        isAdmin: false,
      });
      const token2 = await signToken({
        id: "user-2",
        username: "bob",
        isAdmin: true,
      });
      expect(token1).not.toBe(token2);
    });
  });

  describe("verifyToken", () => {
    it("verifies a valid token and returns the payload", async () => {
      const payload: UserPayload = {
        id: "user-1",
        username: "testuser",
        isAdmin: false,
      };
      const token = await signToken(payload);
      const result = await verifyToken(token);

      expect(result).not.toBeNull();
      expect(result!.id).toBe("user-1");
      expect(result!.username).toBe("testuser");
      expect(result!.isAdmin).toBe(false);
    });

    it("returns the isAdmin flag correctly for admins", async () => {
      const payload: UserPayload = {
        id: "admin-1",
        username: "admin",
        isAdmin: true,
      };
      const token = await signToken(payload);
      const result = await verifyToken(token);

      expect(result).not.toBeNull();
      expect(result!.isAdmin).toBe(true);
    });

    it("returns null for an invalid token", async () => {
      const result = await verifyToken("invalid.jwt.token");
      expect(result).toBeNull();
    });

    it("returns null for an empty string", async () => {
      const result = await verifyToken("");
      expect(result).toBeNull();
    });

    it("returns null for a tampered token", async () => {
      const token = await signToken({
        id: "user-1",
        username: "test",
        isAdmin: false,
      });
      // Tamper with the payload part
      const parts = token.split(".");
      parts[1] = parts[1] + "tampered";
      const tampered = parts.join(".");
      const result = await verifyToken(tampered);
      expect(result).toBeNull();
    });
  });
});
