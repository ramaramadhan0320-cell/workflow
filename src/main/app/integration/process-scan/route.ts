import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const qrContent = String(body.qr_content || body.qr || body.data || "").trim();
  const deviceId = String(body.device_id || "webcam");

  if (!qrContent) {
    return NextResponse.json(
      { status: 400, message: "QR content wajib diisi" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const user = await prisma.user.findFirst({
    where: {
      deleted_at: null,
      OR: [{ secret_key: qrContent }, { username: qrContent }],
    },
  });

  if (!user) {
    return NextResponse.json(
      { status: 404, message: "QR tidak valid / user tidak ditemukan" },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [iotLog] = await Promise.all([
    prisma.iotAttendance.create({
      data: {
        user_id: user.id,
        status: "hadir",
        scan_time: now,
        device_id: deviceId,
        qr_content: qrContent,
        is_valid: true,
      },
    }),
    prisma.attendanceLog.create({
      data: {
        user_id: user.id,
        username: user.username,
        scan_time: now,
        status: "hadir",
        device_id: deviceId,
      },
    }),
    prisma.kehadiran.findFirst({ where: { user_id: user.id, tanggal: today } }).then((existing) =>
      existing
        ? existing
        : prisma.kehadiran.create({ data: { user_id: user.id, tanggal: today, status: "hadir" } })
    ),
  ]);

  return NextResponse.json(
    { status: 200, message: `Absensi ${user.username} berhasil`, data: iotLog },
    { status: 200, headers: CORS_HEADERS }
  );
}
