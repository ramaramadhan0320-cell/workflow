import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, signToken, verifyToken, sanitizeUser } from "../lib/auth";
import { GET as healthGet } from "../app/health/route";

describe("Auth & JWT module", () => {
  it("hashes and verifies passwords including PHP $2y$ format", async () => {
    const hash = await hashPassword("secret123");
    expect(await verifyPassword("secret123", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);

    const phpHash = hash.replace(/^\$2[ab]\$/, "$2y$");
    expect(await verifyPassword("secret123", phpHash)).toBe(true);
  });

  it("signs and verifies access & refresh JWT tokens", async () => {
    const user = { id: 42, username: "budi", role: "admin" };
    const access = await signToken(user, "access");
    const refresh = await signToken(user, "refresh");

    const decodedAccess = await verifyToken(access);
    expect(decodedAccess).toMatchObject({ sub: "42", username: "budi", role: "admin", type: "access" });

    const decodedRefresh = await verifyToken(refresh);
    expect(decodedRefresh).toMatchObject({ sub: "42", username: "budi", role: "admin", type: "refresh" });

    expect(await verifyToken("invalid.jwt.token")).toBeNull();
  });

  it("strips sensitive fields in sanitizeUser", () => {
    const safe = sanitizeUser({
      id: 1,
      username: "budi",
      password: "hashed_password",
      secret_key: "super_secret",
      role: "admin",
    });
    expect(safe).toEqual({ id: 1, username: "budi", role: "admin" });
    expect("password" in safe).toBe(false);
    expect("secret_key" in safe).toBe(false);
  });

  it("returns 200 ok from /health", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
  });
});
