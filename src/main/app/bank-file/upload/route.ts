import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";
import { sanitizeFilename } from "@/lib/files";
import { storagePut } from "@/lib/storage";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXT = new Set([".pdf", ".png", ".jpg", ".jpeg", ".xlsx", ".xls", ".docx", ".csv"]);

export function validateUploadFile(file: File): string | null {
  if (file.size <= 0) return "File kosong";
  if (file.size > MAX_UPLOAD_BYTES) return "Ukuran file maksimal 10 MB";
  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) {
    return `Ekstensi tidak diizinkan (${ext || "tanpa ekstensi"})`;
  }
  return null;
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ status: 400, message: "File wajib diunggah" }, { status: 400 });
  }

  const err = validateUploadFile(file);
  if (err) return NextResponse.json({ status: 400, message: err }, { status: 400 });

  const safeName = `${Date.now()}_${sanitizeFilename(file.name)}`;
  const storageKey = `bank-files/${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await storagePut(storageKey, buffer, file.type || "application/octet-stream");

  const record = await prisma.bankFile.create({
    data: {
      original_name: file.name,
      storage_key: storageKey,
      mime_type: file.type || "application/octet-stream",
      file_size: BigInt(file.size),
      uploaded_by: Number(auth.sub),
    },
  });

  return NextResponse.json(
    { status: 201, message: "File uploaded", data: { id: record.id, filename: record.original_name, storage_key: record.storage_key } },
    { status: 201 }
  );
}
