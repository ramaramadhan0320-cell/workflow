import { describe, it, expect } from "vitest";
import { isAdmin } from "../lib/request-auth";

describe("Module 2: Auth guards & Roles", () => {
  it("correctly identifies admin role case-insensitively", () => {
    expect(isAdmin({ sub: "1", username: "root", role: "admin", type: "access" })).toBe(true);
    expect(isAdmin({ sub: "1", username: "root", role: "Admin", type: "access" })).toBe(true);
    expect(isAdmin({ sub: "2", username: "staff", role: "user", type: "access" })).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });
});
