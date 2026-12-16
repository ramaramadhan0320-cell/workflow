import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { storageMove } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  const slip = id ? await prisma.slipGaji.findUnique({ where: { id } }) : null;
  if (!slip) return NextResponse.json({ status: 404, message: "Slip tidak ditemukan" }, { status: 404 });

  let nextKey = slip.storage_key;
  if (slip.storage_key && slip.storage_key.startsWith("payroll/submitted/")) {
    nextKey = slip.storage_key.replace("payroll/submitted/", "payroll/acc/");
    await storageMove(slip.storage_key, nextKey);
  }

  const updated = await prisma.slipGaji.update({
    where: { id: slip.id },
    data: { status: "acc", storage_key: nextKey },
  });

  return NextResponse.json({ status: 200, message: "Slip di-ACC", data: updated });
}
