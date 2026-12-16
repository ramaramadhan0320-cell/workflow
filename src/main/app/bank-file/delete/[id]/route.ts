import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";
import { storageDelete } from "@/lib/storage";
import { handlePrismaError } from "@/lib/prisma-error";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const record = await prisma.bankFile.findUnique({ where: { id: Number(id) } });
  if (!record) return NextResponse.json({ status: 404, message: "File tidak ditemukan" }, { status: 404 });

  try {
    await storageDelete(record.storage_key);
    await prisma.bankFile.delete({ where: { id: record.id } });
    return NextResponse.json({ status: 200, message: "File dihapus" });
  } catch (err) {
    return handlePrismaError(err);
  }
}
