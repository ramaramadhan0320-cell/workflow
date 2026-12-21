import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forbidden, getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";
import { handlePrismaError } from "@/lib/prisma-error";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();
  if (!isAdmin(auth)) return forbidden();

  const { id } = await params;
  try {
    await prisma.report.delete({ where: { id: Number(id) } });
    return NextResponse.json({ status: 200, message: "Transaksi dihapus" });
  } catch (err) {
    return handlePrismaError(err);
  }
}
