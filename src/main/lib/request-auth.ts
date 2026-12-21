import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { JwtPayload, SESSION_COOKIE, verifyToken } from "./auth";

export async function getAuthFromRequest(req?: NextRequest): Promise<JwtPayload | null> {
  let payload: JwtPayload | null = null;

  if (req) {
    const authHeader = req.headers.get("authorization") || "";
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      payload = await verifyToken(token);
    }
    if (!payload) {
      const cookieToken = req.cookies.get(SESSION_COOKIE)?.value;
      if (cookieToken) payload = await verifyToken(cookieToken);
    }
  } else {
    const cookieStore = await cookies();
    const cookieToken = cookieStore.get(SESSION_COOKIE)?.value;
    if (cookieToken) payload = await verifyToken(cookieToken);
  }

  // Only access tokens authenticate a request. Refresh tokens are single-purpose
  // and must never be accepted as a session/access credential.
  if (!payload || payload.type !== "access") return null;
  return payload;
}

export const VALID_ROLES = new Set(["admin", "owner", "karyawan"]);

export function isAdmin(user: JwtPayload | null): boolean {
  if (!user) return false;
  const r = user.role.toLowerCase();
  return r === "admin" || r === "owner";
}

export const isAdminOrOwner = isAdmin;

export function isOwner(user: JwtPayload | null): boolean {
  return user?.role.toLowerCase() === "owner";
}

/** Admin/owner may touch any record; everyone else only their own. */
export function canAccessOwnedRecord(user: JwtPayload, ownerId: number | null | undefined): boolean {
  if (isAdmin(user)) return true;
  return ownerId != null && Number(user.sub) === ownerId;
}

export function unauthorized() {
  return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
}

export function forbidden() {
  return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });
}
