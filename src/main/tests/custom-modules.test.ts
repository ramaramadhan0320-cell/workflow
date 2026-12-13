import { describe, it, expect } from "vitest";
import { toSlug, validateCustomModule } from "../lib/custom-modules";

describe("Custom Modular Apps validation", () => {
  it("converts names into clean slugs", () => {
    expect(toSlug("Inventory Warehouse 01")).toBe("inventory-warehouse-01");
    expect(toSlug("  CRM / Sales! ")).toBe("crm-sales");
  });

  it("accepts valid http and https module URLs", () => {
    const res1 = validateCustomModule({ name: "Inventory", url: "http://192.168.1.10:8080/app" });
    expect("error" in res1).toBe(false);
    if (!("error" in res1)) {
      expect(res1.slug).toBe("inventory");
    }

    const res2 = validateCustomModule({ name: "Analytics", url: "https://bi.company.com" });
    expect("error" in res2).toBe(false);
  });

  it("rejects reserved existing routes and dangerous URL schemes", () => {
    expect("error" in validateCustomModule({ name: "Dashboard", url: "https://example.com" })).toBe(true);
    expect("error" in validateCustomModule({ name: "Roles", url: "https://example.com" })).toBe(true);
    expect("error" in validateCustomModule({ name: "Payment Management", url: "https://example.com" })).toBe(true);
    expect("error" in validateCustomModule({ name: "XSS", url: "javascript:alert(1)" })).toBe(true);
    expect("error" in validateCustomModule({ name: "Bad", url: "not-a-url" })).toBe(true);
  });
});
