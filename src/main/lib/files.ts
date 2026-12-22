import path from "path";

export function sanitizeFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base || `file_${Date.now()}`;
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export function validateImageFile(fileName: string, size: number): string | null {
  if (size <= 0) return "File gambar kosong";
  if (size > MAX_IMAGE_BYTES) return "Ukuran gambar maksimal 5 MB";
  const ext = path.extname(fileName).toLowerCase();
  if (!ALLOWED_IMAGE_EXT.has(ext)) {
    return `Ekstensi gambar tidak diizinkan (${ext || "tanpa ekstensi"})`;
  }
  return null;
}

export function imageMimeType(fileName: string): string {
  switch (path.extname(fileName).toLowerCase()) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    default:
      return "application/octet-stream";
  }
}
