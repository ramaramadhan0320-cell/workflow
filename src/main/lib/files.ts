import path from "path";

export function sanitizeFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base || `file_${Date.now()}`;
}

// shortcut: falls back to /tmp on Vercel (ephemeral); switch to Supabase Storage when persistent cloud files are needed
export function getBankUploadDir(): string {
  if (process.env.UPLOAD_DIR) return process.env.UPLOAD_DIR;
  return process.env.VERCEL
    ? path.join("/tmp", "bank-files")
    : path.join(process.cwd(), "uploads", "bank-files");
}
