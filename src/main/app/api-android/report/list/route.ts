import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const where = isAdmin(auth) ? {} : { user_id: Number(auth.sub) };
  const reports = await prisma.report.findMany({ where, orderBy: { id: "desc" }, take: 100 });
  return NextResponse.json({ status: 200, data: reports });
}
