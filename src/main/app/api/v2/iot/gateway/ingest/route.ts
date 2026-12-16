import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getJakartaDate } from "@/lib/date";
import { validateUplinkPayload, verifyGatewayToken } from "@/lib/iot-gateway";

export async function POST(req: NextRequest) {
  if (!verifyGatewayToken(req.headers.get("x-gateway-token"))) {
    return NextResponse.json({ status: 401, message: "Invalid X-GATEWAY-TOKEN" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = validateUplinkPayload(body);
  if ("error" in parsed) {
    return NextResponse.json({ status: 400, message: parsed.error }, { status: 400 });
  }

  const now = new Date();

  if (parsed.event === "absensi_rfid") {
    const rfidId = String(parsed.payload.rfid_id || "").trim();
    if (!rfidId) return NextResponse.json({ status: 400, message: "payload.rfid_id wajib" }, { status: 400 });

    const user = await prisma.user.findFirst({ where: { rfid_id: rfidId, deleted_at: null } });
    if (!user) return NextResponse.json({ status: 404, message: "RFID tidak terdaftar" }, { status: 404 });

    const today = getJakartaDate(now);
    const jamMasuk = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(now);

    await prisma.$transaction([
      prisma.iotAttendance.create({
        data: { user_id: user.id, status: "hadir", scan_time: now, device_id: parsed.device_id, qr_content: rfidId, is_valid: true },
      }),
      prisma.kehadiran.upsert({
        where: { user_id_tanggal: { user_id: user.id, tanggal: today } },
        update: { status: "hadir", jam_masuk: jamMasuk, metode: "iot_rfid" },
        create: { user_id: user.id, tanggal: today, status: "hadir", jam_masuk: jamMasuk, metode: "iot_rfid" },
      }),
    ]);

    return NextResponse.json({ status: 200, message: `Absensi ${user.username} tercatat`, data: { username: user.username, jam_masuk: jamMasuk } });
  }

  if (parsed.event === "warehouse_color") {
    const color = String(parsed.payload.color || "").trim().toLowerCase();
    if (!color) return NextResponse.json({ status: 400, message: "payload.color wajib" }, { status: 400 });

    const item = await prisma.warehouseItem.findUnique({ where: { color_code: color } });
    if (!item) {
      return NextResponse.json({ status: 404, message: `Warna "${color}" belum dipetakan` }, { status: 404 });
    }

    const [updated] = await prisma.$transaction([
      prisma.warehouseItem.update({ where: { id: item.id }, data: { qty: { increment: 1 } } }),
      prisma.warehouseStockLog.create({
        data: { item_id: item.id, change_amount: 1, source: "iot_sensor", detected_color: color },
      }),
    ]);

    return NextResponse.json({ status: 200, message: `Stok ${updated.item_name} +1`, data: { id: updated.id, qty: updated.qty } });
  }

  return NextResponse.json({ status: 200, message: "Heartbeat diterima", data: { device_id: parsed.device_id, received_at: now.toISOString() } });
}
