import { describe, it, expect } from "vitest";
import { validateUplinkPayload } from "../lib/iot-gateway";

describe("OpenWrt IoT Gateway standard contract", () => {
  it("accepts valid standardized uplink payloads", () => {
    const res = validateUplinkPayload({
      event: "absensi_rfid",
      device_id: "rfid-lobby-01",
      payload: { rfid_id: "04A2B91C88" },
    });
    expect("error" in res).toBe(false);
  });

  it("rejects unknown events, missing device_id, or non-object payload", () => {
    expect("error" in validateUplinkPayload({ event: "unknown", device_id: "d1", payload: {} })).toBe(true);
    expect("error" in validateUplinkPayload({ event: "heartbeat", device_id: "", payload: {} })).toBe(true);
    expect("error" in validateUplinkPayload({ event: "warehouse_color", device_id: "d1", payload: "ungu" })).toBe(true);
  });
});
