import { describe, it, expect } from "vitest";
import { validateImageFile } from "../lib/files";

describe("Image upload validation", () => {
  it("accepts allowed image types within the size limit", () => {
    expect(validateImageFile("foto.png", 1024)).toBeNull();
    expect(validateImageFile("foto.JPG", 1024)).toBeNull();
    expect(validateImageFile("foto.webp", 5 * 1024 * 1024)).toBeNull();
  });

  it("rejects empty, oversized or non-image files", () => {
    expect(validateImageFile("foto.png", 0)).toMatch(/kosong/);
    expect(validateImageFile("foto.png", 5 * 1024 * 1024 + 1)).toMatch(/5 MB/);
    expect(validateImageFile("virus.exe", 1024)).toMatch(/tidak diizinkan/);
    expect(validateImageFile("tanpa-ekstensi", 1024)).toMatch(/tidak diizinkan/);
  });
});
