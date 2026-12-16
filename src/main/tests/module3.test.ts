import { describe, it, expect } from "vitest";
import { verifyGatewayToken } from "../lib/iot-gateway";

describe("Module 3: OpenWrt IoT Gateway auth", () => {
  it("rejects missing or mismatched gateway token", () => {
    process.env.IOT_GATEWAY_TOKEN = "secret-gateway-123";
    expect(verifyGatewayToken("secret-gateway-123")).toBe(true);
    expect(verifyGatewayToken("wrong")).toBe(false);
    expect(verifyGatewayToken(null)).toBe(false);
  });
});
