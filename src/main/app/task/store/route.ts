import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { prisma } from "@/lib/prisma";
import { forbidden, getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";
import { normalizeTaskStatus } from "@/lib/task-workflow";
import { sanitizeFilename } from "@/lib/files";
import { storagePut } from "@/lib/storage";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export function validateTaskImage(fileName: string, size: number): string | null {
  if (size <= 0) return "File gambar kosong";
  if (size > MAX_IMAGE_BYTES) return "Ukuran gambar maksimal 5 MB";
  const ext = path.extname(fileName).toLowerCase();
  if (!ALLOWED_IMAGE_EXT.has(ext)) {
    return `Ekstensi gambar tidak diizinkan (${ext || "tanpa ekstensi"})`;
  }
  return null;
}

function parseDateEntry(value: unknown): Date {
  if (!value) return new Date();
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

async function readBody(req: NextRequest): Promise<{ fields: Record<string, unknown>; image: File | null }> {
  const contentType = req.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return { fields: await req.json().catch(() => ({})), image: null };
  }

  const form = await req.formData();
  const fields: Record<string, unknown> = {};
  let image: File | null = null;
  for (const [key, value] of form.entries()) {
    if (value instanceof File) {
      if (key === "image" && value.size > 0) image = value;
    } else {
      fields[key] = value;
    }
  }
  return { fields, image };
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();
  if (!isAdmin(auth)) return forbidden();

  const { fields, image } = await readBody(req);
  const taskName = String(fields.task_name || "").trim();
  if (!taskName) return NextResponse.json({ status: 400, message: "task_name wajib" }, { status: 400 });

  const status = fields.status ? normalizeTaskStatus(String(fields.status)) || "pending" : "pending";

  let imageName: string | null = null;
  let imageKey: string | null = null;
  if (image) {
    const imageError = validateTaskImage(image.name, image.size);
    if (imageError) return NextResponse.json({ status: 400, message: imageError }, { status: 400 });

    imageName = image.name;
    imageKey = `tasks/${Date.now()}_${sanitizeFilename(image.name)}`;
    await storagePut(imageKey, Buffer.from(await image.arrayBuffer()), image.type || "application/octet-stream");
  }

  const created = await prisma.task.create({
    data: {
      task_name: taskName,
      consumer: fields.consumer ? String(fields.consumer) : null,
      status,
      date_entry: parseDateEntry(fields.date_entry),
      note: fields.note ? String(fields.note) : null,
      image: imageName,
      image_key: imageKey,
    },
  });

  return NextResponse.json({ status: 201, message: "Task created", data: created }, { status: 201 });
}
