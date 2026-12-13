import { describe, it, expect } from "vitest";
import { sanitizeFilename } from "../lib/files";
import { validateUploadFile } from "../app/bank-file/upload/route";

describe("Module 6: Report, Announcement & Bank File", () => {
  it("prevents path traversal in bank file names", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFilename("laporan gaji (2026).pdf")).toBe("laporan_gaji__2026_.pdf");
  });

  it("validates uploaded file extension and size limit", () => {
    const validPdf = new File(["hello"], "report.pdf", { type: "application/pdf" });
    expect(validateUploadFile(validPdf)).toBeNull();

    const emptyFile = new File([], "empty.pdf", { type: "application/pdf" });
    expect(validateUploadFile(emptyFile)).toBeTruthy();

    const badExt = new File(["<script>"], "evil.html", { type: "text/html" });
    expect(validateUploadFile(badExt)).toBeTruthy();

    const oversized = { name: "big.pdf", size: 11 * 1024 * 1024 } as File;
    expect(validateUploadFile(oversized)).toBeTruthy();
  });
});
