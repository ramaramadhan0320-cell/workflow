import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { JwtPayload, SESSION_COOKIE, verifyToken } from "./auth";

export async function getAuthFromRequest(req?: NextRequest): Promise<JwtPayload | null> {
  if (req) {
    const authHeader = req.headers.get("authorization") || "";
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      const payload = await verifyToken(token);
      if (payload) return payload;
    }
    const cookieToken = req.cookies.get(SESSION_COOKIE)?.value;
    if (cookieToken) return verifyToken(cookieToken);
    return null;
  }

  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(SESSION_COOKIE)?.value;
  return cookieToken ? verifyToken(cookieToken) : null;
}

export const VALID_ROLES = new Set(["admin", "owner", "karyawan"]);

export function isAdmin(user: JwtPayload | null): boolean {
  if (!user) return false;
  const r = user.role.toLowerCase();
  return r === "admin" || r === "owner";
}

export const isAdminOrOwner = isAdmin;
