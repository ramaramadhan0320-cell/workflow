import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyIotDeviceToken } from "@/lib/iot-auth";

export async function POST(req: NextRequest) {
  const device = await verifyIotDeviceToken(req);
  if (!device) {
    return NextResponse.json({ status: 401, message: "Invalid X-IOT-TOKEN" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const color = String(body.color || "").trim().toLowerCase();
  if (!color) {
    return NextResponse.json({ status: 400, message: "color wajib diisi" }, { status: 400 });
  }

  const item = await prisma.warehouseItem.findUnique({ where: { color_code: color } });
  if (!item) {
    console.warn(`[IoT Warehouse] Unmapped color "${color}" from device #${device.id}`);
    return NextResponse.json(
      { status: 404, message: `Kode warna "${color}" belum dipetakan di Stok Gudang` },
      { status: 404 }
    );
  }

  const [updated] = await prisma.$transaction([
    prisma.warehouseItem.update({
      where: { id: item.id },
      data: { qty: { increment: 1 } },
    }),
    prisma.warehouseStockLog.create({
      data: {
        item_id: item.id,
        device_id: Number(body.device_id || device.id),
        change_amount: 1,
        source: "iot_sensor",
        detected_color: color,
      },
    }),
    prisma.iotDevice.update({
      where: { id: device.id },
      data: { status: "online", last_seen: new Date() },
    }),
  ]);

  return NextResponse.json({
    status: 200,
    message: `Stok ${updated.item_name} bertambah +1`,
    data: { id: updated.id, item_name: updated.item_name, color_code: updated.color_code, qty: updated.qty },
  });
}
