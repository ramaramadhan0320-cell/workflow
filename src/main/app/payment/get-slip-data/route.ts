import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { materializeAlfa } from "@/lib/attendance";
import { getAuthFromRequest } from "@/lib/request-auth";
import { calculateMonthlyPayroll, getMonthEndPayoutDate } from "@/lib/salary";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const userId = Number(auth.sub);
  await materializeAlfa(userId);
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 1));

  const [user, bonuses, cashbons, attendances, latestSlip] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.bonus.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }),
    prisma.cashbon.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }),
    prisma.kehadiran.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }),
    prisma.slipGaji.findFirst({ where: { user_id: userId }, orderBy: { created_at: "desc" } }),
  ]);

  const sakitDays = attendances.filter((a) => a.status.toLowerCase() === "sakit").length;
  const izinDays = attendances.filter((a) => ["izin", "alfa"].includes(a.status.toLowerCase())).length;

  const summary = calculateMonthlyPayroll({
    baseSalary: Number(user?.gaji_total ?? 0),
    bonuses: bonuses.map((b) => Number(b.nominal)),
    cashbons: cashbons.map((c) => Number(c.nominal)),
    sakitDays,
    izinDays,
  });

  const payoutDate = getMonthEndPayoutDate(year, month).toISOString().slice(0, 10);

  return NextResponse.json({ status: 200, data: { summary, payout_date: payoutDate, latest_slip: latestSlip } });
}
