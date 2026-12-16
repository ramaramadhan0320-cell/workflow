export const GATEWAY_EVENTS = ["absensi_rfid", "warehouse_color", "heartbeat"] as const;
export type GatewayEventType = (typeof GATEWAY_EVENTS)[number];

export interface StandardUplinkPayload {
  event: GatewayEventType;
  device_id: string;
  payload: Record<string, unknown>;
  timestamp?: string;
}

export interface StandardDownlinkCommand {
  device_id: string;
  command: string;
  params?: Record<string, unknown>;
}

export function validateUplinkPayload(
  body: Record<string, unknown>
): { error: string } | StandardUplinkPayload {
  const event = String(body.event || "").trim();
  const deviceId = String(body.device_id || "").trim();
  const payload = body.payload;

  if (!(GATEWAY_EVENTS as readonly string[]).includes(event)) {
    return { error: `event harus salah satu dari: ${GATEWAY_EVENTS.join(", ")}` };
  }
  if (!deviceId) {
    return { error: "device_id wajib diisi" };
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { error: "payload wajib berupa JSON object" };
  }

  return {
    event: event as GatewayEventType,
    device_id: deviceId,
    payload: payload as Record<string, unknown>,
    timestamp: body.timestamp ? String(body.timestamp) : new Date().toISOString(),
  };
}

export function verifyGatewayToken(headerToken: string | null): boolean {
  const expected = process.env.IOT_GATEWAY_TOKEN;
  if (!expected) return false;
  return Boolean(headerToken && headerToken.trim() === expected);
}
