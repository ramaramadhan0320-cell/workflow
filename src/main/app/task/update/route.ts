import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { canTransitionTaskStatus, normalizeTaskStatus } from "@/lib/task-workflow";
import { handlePrismaError } from "@/lib/prisma-error";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return NextResponse.json({ status: 400, message: "Task id wajib" }, { status: 400 });

  let nextStatus = undefined;
  if (body.status !== undefined) {
    const parsed = normalizeTaskStatus(String(body.status));
    if (!parsed) {
      return NextResponse.json({ status: 400, message: "Status task tidak valid" }, { status: 400 });
    }
    const paidCount = await prisma.payment.count({ where: { task_id: id, status: "paid" } });
    if (!canTransitionTaskStatus(parsed, paidCount)) {
      const message =
        paidCount > 0
          ? "Task yang sudah dibayar tidak bisa kembali ke pending atau payment pending"
          : "Pembayaran harus dikonfirmasi lunas (paid) sebelum status proses, finishing, atau done";
      return NextResponse.json({ status: 400, message }, { status: 400 });
    }
    nextStatus = parsed;
  }

  try {
    const updated = await prisma.task.update({
      where: { id },
      data: {
        task_name: body.task_name ?? undefined,
        consumer: body.consumer ?? undefined,
        status: nextStatus,
        note: body.note ?? undefined,
      },
    });
    return NextResponse.json({ status: 200, message: "Task updated", data: updated });
  } catch (err) {
    return handlePrismaError(err);
  }
}
