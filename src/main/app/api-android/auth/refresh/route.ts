import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { JWT_TTL, signToken, verifyToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const rawToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  const payload = rawToken ? await verifyToken(rawToken) : null;
  if (!payload || payload.type !== "refresh") {
    return NextResponse.json(
      { status: 401, message: "Invalid refresh token" },
      { status: 401 }
    );
  }

  const user = await prisma.user.findFirst({
    where: { id: Number(payload.sub), deleted_at: null },
  });

  if (!user) {
    return NextResponse.json(
      { status: 401, message: "Invalid refresh request" },
      { status: 401 }
    );
  }

  const [token, refreshToken] = await Promise.all([
    signToken(user, "access"),
    signToken(user, "refresh"),
  ]);

  return NextResponse.json({
    status: 200,
    message: "Token refreshed",
    token,
    refresh_token: refreshToken,
    token_type: "Bearer",
    expires_in: JWT_TTL,
  });
}
