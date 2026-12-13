import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const updated = await prisma.announcement.update({
    where: { id: Number(id) },
    data: { status: "approved" },
  });

  return NextResponse.json({ status: 200, data: updated });
}
