import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { handlePrismaError } from "@/lib/prisma-error";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const { id } = await params;
  try {
    await prisma.warehouseItem.delete({ where: { id: Number(id) } });
    return NextResponse.json({ status: 200, message: "Barang dihapus" });
  } catch (err) {
    return handlePrismaError(err);
  }
}
