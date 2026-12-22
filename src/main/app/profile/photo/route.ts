import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, unauthorized } from "@/lib/request-auth";
import { sanitizeFilename, validateImageFile } from "@/lib/files";
import { storageDelete, storagePut } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) {
    return NextResponse.json({ status: 400, message: "Foto wajib diunggah" }, { status: 400 });
  }

  const error = validateImageFile(file.name, file.size);
  if (error) return NextResponse.json({ status: 400, message: error }, { status: 400 });

  const userId = Number(auth.sub);
  const existing = await prisma.user.findUnique({ where: { id: userId }, select: { avatar_key: true } });

  const key = `avatars/${userId}_${Date.now()}_${sanitizeFilename(file.name)}`;
  await storagePut(key, Buffer.from(await file.arrayBuffer()), file.type || "application/octet-stream");
  await prisma.user.update({ where: { id: userId }, data: { avatar_key: key } });
  if (existing?.avatar_key) await storageDelete(existing.avatar_key);

  return NextResponse.json({ status: 200, message: "Foto profil diperbarui", data: { avatar_key: key } });
}
