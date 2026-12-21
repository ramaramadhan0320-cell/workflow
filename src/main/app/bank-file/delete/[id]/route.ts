import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessOwnedRecord, forbidden, getAuthFromRequest, unauthorized } from "@/lib/request-auth";
import { storageDelete } from "@/lib/storage";
import { handlePrismaError } from "@/lib/prisma-error";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const { id } = await params;
  const record = await prisma.bankFile.findUnique({ where: { id: Number(id) } });
  if (!record) return NextResponse.json({ status: 404, message: "File tidak ditemukan" }, { status: 404 });
  if (!canAccessOwnedRecord(auth, record.uploaded_by)) return forbidden();

  try {
    await storageDelete(record.storage_key);
    await prisma.bankFile.delete({ where: { id: record.id } });
    return NextResponse.json({ status: 200, message: "File dihapus" });
  } catch (err) {
    return handlePrismaError(err);
  }
}
