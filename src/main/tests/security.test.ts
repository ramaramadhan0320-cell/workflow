import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { signToken } from "../lib/auth";
import { getJakartaDate } from "../lib/date";
import { checkRateLimit, resetRateLimits } from "../lib/rate-limit";
import { handlePrismaError } from "../lib/prisma-error";
import { POST as refreshPost } from "../app/api-android/auth/refresh/route";
import { POST as resetPasswordPost } from "../app/profile/reset-password/route";

describe("Security & Audit regression tests", () => {
  beforeEach(() => resetRateLimits());

  it("rejects access tokens on /api-android/auth/refresh", async () => {
    const accessToken = await signToken({ id: 1, username: "admin", role: "admin" }, "access");
    const req = new NextRequest("http://localhost/api-android/auth/refresh", {
      method: "POST",
      headers: { authorization: `Bearer ${accessToken}` },
    });
    const res = await refreshPost(req);
    expect(res.status).toBe(401);
  });

  it("requires current_password on /profile/reset-password", async () => {
    const accessToken = await signToken({ id: 1, username: "admin", role: "admin" }, "access");
    const req = new NextRequest("http://localhost/profile/reset-password", {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ new_password: "newpassword123" }),
    });
    const res = await resetPasswordPost(req);
    expect(res.status).toBe(400);
  });

  it("computes Asia/Jakarta calendar day correctly across midnight UTC", () => {
    // 2026-12-13 17:30 UTC is 2026-12-14 00:30 WIB
    const d = getJakartaDate(new Date("2026-12-13T17:30:00.000Z"));
    expect(d.toISOString().slice(0, 10)).toBe("2026-12-14");
  });

  it("enforces 5 attempts per window in checkRateLimit", () => {
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit("ip:1", 5, 60_000)).toBe(true);
    }
    expect(checkRateLimit("ip:1", 5, 60_000)).toBe(false);
  });

  it("maps Prisma P2002 to 409 and P2025 to 404", () => {
    expect(handlePrismaError({ code: "P2002" }).status).toBe(409);
    expect(handlePrismaError({ code: "P2025" }).status).toBe(404);
    expect(handlePrismaError(new Error("other")).status).toBe(500);
  });
});
