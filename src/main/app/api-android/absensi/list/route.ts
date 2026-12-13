import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const list = await prisma.kehadiran.findMany({
    where: { user_id: Number(auth.sub) },
    orderBy: { tanggal: "desc" },
    take: 60,
  });

  return NextResponse.json({ status: 200, data: list });
}
