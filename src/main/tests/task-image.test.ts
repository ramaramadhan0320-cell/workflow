import { describe, it, expect } from "vitest";
import { validateTaskImage } from "../app/task/store/route";

describe("Task image upload", () => {
  it("accepts allowed image types within the size limit", () => {
    expect(validateTaskImage("foto.png", 1024)).toBeNull();
    expect(validateTaskImage("foto.JPG", 1024)).toBeNull();
    expect(validateTaskImage("foto.webp", 5 * 1024 * 1024)).toBeNull();
  });

  it("rejects empty, oversized or non-image files", () => {
    expect(validateTaskImage("foto.png", 0)).toMatch(/kosong/);
    expect(validateTaskImage("foto.png", 5 * 1024 * 1024 + 1)).toMatch(/5 MB/);
    expect(validateTaskImage("virus.exe", 1024)).toMatch(/tidak diizinkan/);
    expect(validateTaskImage("tanpa-ekstensi", 1024)).toMatch(/tidak diizinkan/);
  });
});
