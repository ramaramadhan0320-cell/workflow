import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set (min 32 chars) in production");
    }
    return new TextEncoder().encode("dev-only-jwt-secret-must-be-at-least-32-chars!!");
  }
  return new TextEncoder().encode(secret);
}
const JWT_SECRET = getJwtSecret();
const JWT_ISSUER = process.env.JWT_ISSUER || "ci4-dashboard";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || "ci4-dashboard-api";
export const JWT_TTL = Number(process.env.JWT_TTL || 3600);
export const JWT_REFRESH_TTL = Number(process.env.JWT_REFRESH_TTL || 2592000);
export const SESSION_COOKIE = "workflow_session";

export interface JwtPayload {
  sub: string;
  username: string;
  role: string;
  type: "access" | "refresh";
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!plain || !hash) return false;
  // PHP password_hash uses $2y$; bcryptjs expects $2a$
  const normalized = hash.startsWith("$2y$") ? `$2a$${hash.slice(4)}` : hash;
  return bcrypt.compare(plain, normalized);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function signToken(
  user: { id: number; username: string; role?: string | null },
  type: "access" | "refresh" = "access"
): Promise<string> {
  const ttl = type === "refresh" ? JWT_REFRESH_TTL : JWT_TTL;
  return new SignJWT({
    username: user.username,
    role: user.role || "user",
    type,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ttl}s`)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (!payload.sub || !payload.username) return null;
    return {
      sub: payload.sub,
      username: String(payload.username),
      role: String(payload.role || "user"),
      type: payload.type === "refresh" ? "refresh" : "access",
    };
  } catch {
    return null;
  }
}

export function sanitizeUser<T extends { password?: unknown; secret_key?: unknown }>(
  user: T
): Omit<T, "password" | "secret_key"> {
  const { password: _p, secret_key: _s, ...safe } = user;
  return safe;
}
