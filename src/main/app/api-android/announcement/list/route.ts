import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const list = await prisma.announcement.findMany({ orderBy: { created_at: "desc" }, take: 50 });
  return NextResponse.json({ status: 200, data: list });
}
