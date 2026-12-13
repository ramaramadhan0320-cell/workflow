import { describe, it, expect } from "vitest";
import { OPTIONS as iotOptions } from "../app/integration/process-scan/route";

describe("Module 3: Absensi & IoT Scanner", () => {
  it("responds to CORS preflight OPTIONS on IoT scan endpoint", async () => {
    const res = await iotOptions();
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });
});
