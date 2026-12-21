import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forbidden, getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();
  // Payment rows have no owner column, so this listing is admin-only.
  if (!isAdmin(auth)) return forbidden();

  const payments = await prisma.payment.findMany({ orderBy: { id: "desc" }, take: 50 });
  return NextResponse.json({ status: 200, data: payments });
}
