import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { canAccessOwnedRecord, getAuthFromRequest, isAdmin } from "../lib/request-auth";
import { signToken, JwtPayload } from "../lib/auth";

function reqWith(token: string) {
  return new NextRequest("http://localhost/api/test", {
    headers: { authorization: `Bearer ${token}` },
  });
}

function payload(overrides: Partial<JwtPayload>): JwtPayload {
  return { sub: "1", username: "user", role: "karyawan", type: "access", ...overrides };
}

describe("RBAC & token type", () => {
  it("rejects refresh tokens as access credentials", async () => {
    const user = { id: 7, username: "budi", role: "karyawan" };
    const refresh = await signToken(user, "refresh");
    expect(await getAuthFromRequest(reqWith(refresh))).toBeNull();
  });

  it("accepts access tokens", async () => {
    const user = { id: 7, username: "budi", role: "admin" };
    const access = await signToken(user, "access");
    const decoded = await getAuthFromRequest(reqWith(access));
    expect(decoded).toMatchObject({ sub: "7", username: "budi", role: "admin", type: "access" });
  });

  it("returns null for a missing or invalid token", async () => {
    expect(await getAuthFromRequest(new NextRequest("http://localhost/api/test"))).toBeNull();
    expect(await getAuthFromRequest(reqWith("invalid.jwt.token"))).toBeNull();
  });

  it("treats only admin and owner as admin", () => {
    expect(isAdmin(payload({ role: "admin" }))).toBe(true);
    expect(isAdmin(payload({ role: "OWNER" }))).toBe(true);
    expect(isAdmin(payload({ role: "karyawan" }))).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });

  it("limits owned records to admins or the record owner", () => {
    expect(canAccessOwnedRecord(payload({ role: "admin", sub: "1" }), 99)).toBe(true);
    expect(canAccessOwnedRecord(payload({ role: "karyawan", sub: "5" }), 5)).toBe(true);
    expect(canAccessOwnedRecord(payload({ role: "karyawan", sub: "5" }), 6)).toBe(false);
    expect(canAccessOwnedRecord(payload({ role: "karyawan", sub: "5" }), null)).toBe(false);
  });
});
