import { describe, it, expect } from "vitest";
import { calculateMonthlyPayroll, getMonthEndPayoutDate } from "../lib/salary";
import { canTransitionTaskStatus, isValidTaskStatus } from "../lib/task-workflow";
import { calculateDailyBalance } from "../lib/report-calc";
import { isAdmin } from "../lib/request-auth";
import { generateSlipPdf } from "../lib/slip-pdf";

describe("PRD v2.1 Business Logic", () => {
  it("computes monthly payroll with 30-day divisor, sakit 0.5x, izin 1x, and pro-rata resign", () => {
    const res = calculateMonthlyPayroll({
      baseSalary: 1_500_000,
      bonuses: [200_000],
      cashbons: [100_000],
      sakitDays: 1,
      izinDays: 1,
    });
    expect(res.dailyRate).toBe(50_000);
    expect(res.attendanceDeduction).toBe(75_000);
    expect(res.net).toBe(1_525_000);

    const proRata = calculateMonthlyPayroll({
      baseSalary: 3_000_000,
      bonuses: [],
      cashbons: [200_000],
      sakitDays: 0,
      izinDays: 0,
      proRataDays: 15,
    });
    expect(proRata.base).toBe(1_500_000);
    expect(proRata.net).toBe(1_300_000);
  });

  it("shifts month-end payout date to Friday if last day is weekend", () => {
    // May 31, 2026 is Sunday -> shifts to Friday May 29, 2026
    expect(getMonthEndPayoutDate(2026, 5).toISOString().slice(0, 10)).toBe("2026-05-29");
    // Oct 31, 2026 is Saturday -> shifts to Friday Oct 30, 2026
    expect(getMonthEndPayoutDate(2026, 10).toISOString().slice(0, 10)).toBe("2026-10-30");
  });

  it("locks task transition to proses unless payment is paid", () => {
    expect(isValidTaskStatus("payment pending")).toBe(true);
    expect(isValidTaskStatus("invalid")).toBe(false);
    expect(canTransitionTaskStatus("proses", 0)).toBe(false);
    expect(canTransitionTaskStatus("finishing", 0)).toBe(false);
    expect(canTransitionTaskStatus("done", 0)).toBe(false);
    expect(canTransitionTaskStatus("proses", 1)).toBe(true);
    expect(canTransitionTaskStatus("finishing", 1)).toBe(true);
    expect(canTransitionTaskStatus("done", 1)).toBe(true);
    expect(canTransitionTaskStatus("payment pending", 0)).toBe(true);
    expect(canTransitionTaskStatus("pending", 0)).toBe(true);
    expect(canTransitionTaskStatus("pending", 1)).toBe(false);
    expect(canTransitionTaskStatus("payment pending", 1)).toBe(false);
  });

  it("computes daily report balance identically", () => {
    const bal = calculateDailyBalance(1_000_000, [
      { harga_masuk: 500_000, harga: 0 },
      { harga_masuk: 0, harga: 350_000 },
    ]);
    expect(bal.balance).toBe(1_150_000);
  });

  it("treats owner and admin equally in RBAC", () => {
    expect(isAdmin({ sub: "1", username: "o", role: "owner", type: "access" })).toBe(true);
    expect(isAdmin({ sub: "2", username: "a", role: "admin", type: "access" })).toBe(true);
    expect(isAdmin({ sub: "3", username: "k", role: "karyawan", type: "access" })).toBe(false);
  });

  it("generates a valid PDF buffer for slip gaji", async () => {
    const bytes = await generateSlipPdf({
      username: "ujang",
      periode: "2026-12",
      bank: "BCA",
      rekening: "1234567890",
      base: 3_000_000,
      totalBonus: 0,
      totalCashbon: 0,
      attendanceDeduction: 0,
      net: 3_000_000,
    });
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
  });
});
