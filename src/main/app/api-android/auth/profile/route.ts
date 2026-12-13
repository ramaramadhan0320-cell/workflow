import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sanitizeUser, verifyToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const rawToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  const payload = rawToken ? await verifyToken(rawToken) : null;
  if (!payload) {
    return NextResponse.json(
      { status: 401, message: "Unauthorized" },
      { status: 401 }
    );
  }

  const user = await prisma.user.findFirst({
    where: { id: Number(payload.sub), deleted_at: null },
  });

  if (!user) {
    return NextResponse.json(
      { status: 401, message: "Unauthorized" },
      { status: 401 }
    );
  }

  return NextResponse.json({
    status: 200,
    message: "Profile retrieved successfully",
    data: sanitizeUser(user),
  });
}
