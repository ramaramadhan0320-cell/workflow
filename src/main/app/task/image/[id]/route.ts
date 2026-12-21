import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, unauthorized } from "@/lib/request-auth";
import { storageGet, storageSignedUrl } from "@/lib/storage";

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const { id } = await params;
  const task = await prisma.task.findUnique({ where: { id: Number(id) } });
  if (!task?.image_key) {
    return NextResponse.json({ status: 404, message: "Gambar tidak ditemukan" }, { status: 404 });
  }

  const signed = await storageSignedUrl(task.image_key, 300);
  if (signed) return NextResponse.redirect(signed);

  const bytes = await storageGet(task.image_key);
  if (!bytes) {
    return NextResponse.json({ status: 404, message: "Objek gambar tidak ditemukan" }, { status: 404 });
  }

  const ext = path.extname(task.image_key).toLowerCase();
  const safeName = (task.image || `task-${task.id}${ext}`).replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream",
      "Content-Disposition": `inline; filename="${safeName}"`,
      "Cache-Control": "private, max-age=60",
    },
  });
}
