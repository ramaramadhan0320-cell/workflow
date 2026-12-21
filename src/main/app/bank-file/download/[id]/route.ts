import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessOwnedRecord, forbidden, getAuthFromRequest, unauthorized } from "@/lib/request-auth";
import { storageGet, storageSignedUrl } from "@/lib/storage";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const { id } = await params;
  const record = await prisma.bankFile.findUnique({ where: { id: Number(id) } });
  if (!record) return NextResponse.json({ status: 404, message: "File tidak ditemukan" }, { status: 404 });
  if (!canAccessOwnedRecord(auth, record.uploaded_by)) return forbidden();

  const signed = await storageSignedUrl(record.storage_key, 300);
  if (signed) return NextResponse.redirect(signed);

  const bytes = await storageGet(record.storage_key);
  if (!bytes) return NextResponse.json({ status: 404, message: "Objek file tidak ditemukan" }, { status: 404 });

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": record.mime_type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${record.original_name.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(record.original_name)}`,
    },
  });
}
