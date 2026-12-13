import { describe, it, expect } from "vitest";
import { calculateNetSalary } from "../lib/salary";

describe("Module 5: Payment & Salary calculation", () => {
  it("computes net salary with bonuses and cashbons and floors at 0", () => {
    expect(calculateNetSalary(5_000_000, [500_000, 250_000], [1_000_000])).toEqual({
      base: 5_000_000,
      totalBonus: 750_000,
      totalCashbon: 1_000_000,
      net: 4_750_000,
    });

    expect(calculateNetSalary(1_000_000, [], [2_000_000]).net).toBe(0);
  });
});
