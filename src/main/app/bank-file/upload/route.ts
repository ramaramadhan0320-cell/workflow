import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getAuthFromRequest } from "@/lib/request-auth";
import { sanitizeFilename } from "@/lib/files";

const BANK_DIR = path.join(process.cwd(), "uploads", "bank-files");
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

  await fs.mkdir(BANK_DIR, { recursive: true });
  const safeName = `${Date.now()}_${sanitizeFilename(file.name)}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(BANK_DIR, safeName), buffer);

  return NextResponse.json({ status: 201, message: "File uploaded", filename: safeName }, { status: 201 });
}
