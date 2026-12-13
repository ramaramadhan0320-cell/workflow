import { describe, it, expect } from "vitest";
import { sanitizeFilename } from "../lib/files";

describe("Module 6: Report, Announcement & Bank File", () => {
  it("prevents path traversal in bank file names", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFilename("laporan gaji (2026).pdf")).toBe("laporan_gaji__2026_.pdf");
  });
});
