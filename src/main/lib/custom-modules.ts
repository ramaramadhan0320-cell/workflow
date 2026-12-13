export const RESERVED_SLUGS = new Set([
  "login",
  "logout",
  "dashboard",
  "absensi",
  "detail",
  "task",
  "payment",
  "payment-management",
  "report",
  "announcement",
  "bank-file",
  "integration",
  "roles",
  "profile",
  "health",
  "api",
  "api-android",
  "modules",
  "m",
  "credit",
]);

export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateCustomModule(input: {
  name?: unknown;
  url?: unknown;
}): { error: string } | { name: string; slug: string; url: string } {
  const name = String(input.name || "").trim();
  const rawUrl = String(input.url || "").trim();

  if (name.length < 2 || name.length > 60) {
    return { error: "Nama modul harus 2–60 karakter" };
  }

  const slug = toSlug(name);
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return { error: "Nama modul harus mengandung huruf atau angka" };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return { error: `Nama/route "${slug}" sudah dipakai oleh modul bawaan` };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { error: "URL tidak valid (harus diawali http:// atau https://)" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { error: "Hanya URL http:// atau https:// yang diizinkan" };
  }

  return { name, slug, url: parsed.toString() };
}
