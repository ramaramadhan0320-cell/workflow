import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { sanitizeUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const users = await prisma.user.findMany({
    where: { deleted_at: null },
    orderBy: { id: "asc" },
  });

  return NextResponse.json({
    status: 200,
    data: users.map(sanitizeUser),
  });
}
