import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { materializeAlfa } from "@/lib/attendance";
import { getAuthFromRequest } from "@/lib/request-auth";
import { calculateMonthlyPayroll } from "@/lib/salary";
import { generateSlipPdf } from "@/lib/slip-pdf";
import { storagePut } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const userId = Number(auth.sub);
  await materializeAlfa(userId);
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const periode = `${year}-${String(month).padStart(2, "0")}`;
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 1));

  const [user, bonuses, cashbons, attendances] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.bonus.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }),
    prisma.cashbon.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }),
    prisma.kehadiran.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }),
  ]);

  if (!user) return NextResponse.json({ status: 404, message: "User tidak ditemukan" }, { status: 404 });

  const sakitDays = attendances.filter((a) => a.status.toLowerCase() === "sakit").length;
  const izinDays = attendances.filter((a) => ["izin", "alfa"].includes(a.status.toLowerCase())).length;

  const summary = calculateMonthlyPayroll({
    baseSalary: Number(user.gaji_total ?? 0),
    bonuses: bonuses.map((b) => Number(b.nominal)),
    cashbons: cashbons.map((c) => Number(c.nominal)),
    sakitDays,
    izinDays,
  });

  const pdfBytes = await generateSlipPdf({
    username: user.username,
    periode,
    bank: user.bank_tujuan || "-",
    rekening: user.nomor_rekening || "-",
    ...summary,
  });

  const storageKey = `payroll/submitted/${periode}/${userId}.pdf`;
  await storagePut(storageKey, pdfBytes, "application/pdf");

  const slip = await prisma.slipGaji.create({
    data: {
      user_id: userId,
      filename: `${userId}.pdf`,
      storage_key: storageKey,
      period_month: month,
      period_year: year,
      status: "submitted",
      sent_at: now,
    },
  });

  return NextResponse.json({ status: 201, message: "Slip gaji PDF terkirim ke antrean ACC", data: { slip, summary } }, { status: 201 });
}
