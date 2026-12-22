import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, unauthorized } from "@/lib/request-auth";
import { imageMimeType } from "@/lib/files";
import { storageGet, storageSignedUrl } from "@/lib/storage";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id: Number(id) },
    select: { profile: true, avatar_key: true },
  });
  const key = user?.avatar_key || user?.profile;
  if (!key) {
    return NextResponse.json({ status: 404, message: "Foto profil tidak ditemukan" }, { status: 404 });
  }

  const signed = await storageSignedUrl(key, 300);
  if (signed) return NextResponse.redirect(signed);

  const bytes = await storageGet(key);
  if (!bytes) {
    return NextResponse.json({ status: 404, message: "Objek foto tidak ditemukan" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": imageMimeType(key),
      "Cache-Control": "private, max-age=60",
    },
  });
}
