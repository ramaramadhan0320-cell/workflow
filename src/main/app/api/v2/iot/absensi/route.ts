import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyIotDeviceToken } from "@/lib/iot-auth";
import { getJakartaDate } from "@/lib/date";

export async function POST(req: NextRequest) {
  const device = await verifyIotDeviceToken(req);
  if (!device) {
    return NextResponse.json({ status: 401, message: "Invalid X-IOT-TOKEN" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const rfidId = String(body.rfid_id || "").trim();
  if (!rfidId) {
    return NextResponse.json({ status: 400, message: "rfid_id wajib diisi" }, { status: 400 });
  }

  const user = await prisma.user.findFirst({ where: { rfid_id: rfidId, deleted_at: null } });
  if (!user) {
    return NextResponse.json({ status: 404, message: "Kartu RFID tidak terdaftar" }, { status: 404 });
  }

  const now = new Date();
  const today = getJakartaDate(now);
  const jamMasuk = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now);

  const [iotLog] = await prisma.$transaction([
    prisma.iotAttendance.create({
      data: {
        user_id: user.id,
        status: "hadir",
        scan_time: now,
        device_id: String(body.device_id || device.id),
        qr_content: rfidId,
        is_valid: true,
      },
    }),
    prisma.kehadiran.upsert({
      where: { user_id_tanggal: { user_id: user.id, tanggal: today } },
      update: { status: "hadir", jam_masuk: jamMasuk, metode: "iot_rfid" },
      create: { user_id: user.id, tanggal: today, status: "hadir", jam_masuk: jamMasuk, metode: "iot_rfid" },
    }),
    prisma.iotDevice.update({
      where: { id: device.id },
      data: { status: "online", last_seen: now },
    }),
  ]);

  return NextResponse.json({
    status: 200,
    message: `Absensi RFID ${user.username} berhasil`,
    data: { username: user.username, jam_masuk: jamMasuk, log_id: iotLog.id },
  });
}
