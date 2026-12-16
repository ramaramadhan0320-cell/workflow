import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { canTransitionTaskStatus, isValidTaskStatus } from "@/lib/task-workflow";
import { handlePrismaError } from "@/lib/prisma-error";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return NextResponse.json({ status: 400, message: "Task id wajib" }, { status: 400 });

  if (body.status !== undefined) {
    const nextStatus = String(body.status).toLowerCase();
    if (!isValidTaskStatus(nextStatus)) {
      return NextResponse.json({ status: 400, message: "Status task tidak valid" }, { status: 400 });
    }
    const paidCount = await prisma.payment.count({ where: { task_id: id, status: "paid" } });
    if (!canTransitionTaskStatus(nextStatus, paidCount)) {
      return NextResponse.json(
        { status: 400, message: "Pembayaran harus dikonfirmasi lunas (paid) sebelum masuk tahap proses" },
        { status: 400 }
      );
    }
  }

  try {
    const updated = await prisma.task.update({
      where: { id },
      data: {
        task_name: body.task_name ?? undefined,
        consumer: body.consumer ?? undefined,
        status: body.status ? String(body.status).toLowerCase() : undefined,
        note: body.note ?? undefined,
      },
    });
    return NextResponse.json({ status: 200, message: "Task updated", data: updated });
  } catch (err) {
    return handlePrismaError(err);
  }
}
