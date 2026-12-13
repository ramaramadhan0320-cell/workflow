import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";
import { calculateNetSalary } from "@/lib/salary";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const userId = Number(auth.sub);
  const [user, bonuses, cashbons, latestSlip] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.bonus.findMany({ where: { user_id: userId } }),
    prisma.cashbon.findMany({ where: { user_id: userId } }),
    prisma.slipGaji.findFirst({ where: { user_id: userId }, orderBy: { created_at: "desc" } }),
  ]);

  const summary = calculateNetSalary(
    Number(user?.gaji_total ?? 0),
    bonuses.map((b) => Number(b.nominal)),
    cashbons.map((c) => Number(c.nominal))
  );

  return NextResponse.json({ status: 200, data: { summary, latest_slip: latestSlip } });
}
