import { describe, it, expect } from "vitest";
import { calculatePoints } from "./scoring";

describe("calculatePoints", () => {
  it("returns 3 for exact score match", () => {
    expect(calculatePoints(2, 1, 2, 1)).toBe(3);
  });

  it("returns 3 for exact 0-0 draw", () => {
    expect(calculatePoints(0, 0, 0, 0)).toBe(3);
  });

  it("returns 1 for correct result (home win) but wrong score", () => {
    expect(calculatePoints(3, 1, 2, 0)).toBe(1);
  });

  it("returns 1 for correct result (away win) but wrong score", () => {
    expect(calculatePoints(0, 2, 1, 3)).toBe(1);
  });

  it("returns 1 for correct result (draw) but wrong score", () => {
    expect(calculatePoints(1, 1, 2, 2)).toBe(1);
  });

  it("returns 0 when predicted home win but actual away win", () => {
    expect(calculatePoints(2, 0, 0, 1)).toBe(0);
  });

  it("returns 0 when predicted away win but actual home win", () => {
    expect(calculatePoints(0, 1, 3, 2)).toBe(0);
  });

  it("returns 0 when predicted draw but actual home win", () => {
    expect(calculatePoints(1, 1, 2, 0)).toBe(0);
  });

  it("returns 0 when predicted home win but actual draw", () => {
    expect(calculatePoints(2, 0, 1, 1)).toBe(0);
  });

  it("handles high-scoring matches correctly", () => {
    expect(calculatePoints(5, 4, 5, 4)).toBe(3);
    expect(calculatePoints(4, 3, 5, 4)).toBe(1);
    expect(calculatePoints(0, 1, 5, 4)).toBe(0);
  });

  it("handles zero scores correctly", () => {
    expect(calculatePoints(1, 0, 1, 0)).toBe(3);
    expect(calculatePoints(0, 1, 0, 1)).toBe(3);
    expect(calculatePoints(2, 0, 1, 0)).toBe(1);
  });
});
