import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forbidden, getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";
import { getJakartaDate } from "@/lib/date";

const ALLOWED_METHODS = new Set(["transfer", "cash", "e-wallet"]);
const ALLOWED_STATUS = new Set(["unpaid", "paid"]);

export function validateTaskPayment(body: Record<string, unknown>): string | null {
  if (!Number(body.task_id)) return "task_id wajib berupa angka";
  if (!Number(body.amount) || Number(body.amount) <= 0) return "amount harus lebih dari 0";
  if (!ALLOWED_METHODS.has(String(body.payment_method || ""))) {
    return "payment_method harus transfer, cash, atau e-wallet";
  }
  if (!ALLOWED_STATUS.has(String(body.status || "unpaid"))) {
    return "status harus unpaid atau paid";
  }
  return null;
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();
  if (!isAdmin(auth)) return forbidden();

  const body = await req.json().catch(() => ({}));
  const error = validateTaskPayment(body);
  if (error) return NextResponse.json({ status: 400, message: error }, { status: 400 });

  const paymentId = Number(body.id) || null;
  const taskId = Number(body.task_id);
  const amount = Number(body.amount);
  const status = String(body.status || "unpaid");
  const paymentMethod = String(body.payment_method);
  const paymentDate = body.payment_date ? new Date(String(body.payment_date)) : getJakartaDate();

  if (Number.isNaN(paymentDate.getTime())) {
    return NextResponse.json({ status: 400, message: "tanggal pembayaran tidak valid" }, { status: 400 });
  }

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return NextResponse.json({ status: 404, message: "Task tidak ditemukan" }, { status: 404 });

  // Editing an existing draft: only allowed while it is still unpaid.
  if (paymentId) {
    const existing = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!existing || existing.task_id !== taskId) {
      return NextResponse.json({ status: 404, message: "Pembayaran tidak ditemukan" }, { status: 404 });
    }
    if (existing.status === "paid") {
      return NextResponse.json(
        { status: 409, message: "Pembayaran sudah lunas dan tidak bisa diubah" },
        { status: 409 }
      );
    }

    if (status === "paid") {
      const [updated] = await prisma.$transaction([
        prisma.payment.update({
          where: { id: paymentId },
          data: { amount, payment_method: paymentMethod, status, payment_date: paymentDate },
        }),
        prisma.task.update({ where: { id: taskId }, data: { status: "proses" } }),
        prisma.report.create({
          data: {
            user_id: Number(auth.sub),
            nama_transaksi: `Pembayaran Task #${task.id}: ${task.task_name}`,
            harga: 0,
            harga_masuk: amount,
            tanggal_transaksi: paymentDate,
            tipe_transaksi: "pemasukan",
            source_type: "sistem",
          },
        }),
      ]);
      return NextResponse.json(
        { status: 200, message: "Pembayaran lunas, task masuk proses & tercatat di laporan", data: updated },
        { status: 200 }
      );
    }

    const updated = await prisma.payment.update({
      where: { id: paymentId },
      data: { amount, payment_method: paymentMethod, status, payment_date: paymentDate },
    });
    return NextResponse.json({ status: 200, message: "Draft pembayaran diperbarui", data: updated });
  }

  if (status === "paid") {
    const alreadyPaid = await prisma.payment.findFirst({ where: { task_id: taskId, status: "paid" } });
    if (alreadyPaid) {
      return NextResponse.json(
        { status: 409, message: "Task ini sudah memiliki pembayaran lunas" },
        { status: 409 }
      );
    }

    const [created] = await prisma.$transaction([
      prisma.payment.create({
        data: { task_id: taskId, amount, payment_method: paymentMethod, status, payment_date: paymentDate },
      }),
      prisma.task.update({ where: { id: taskId }, data: { status: "proses" } }),
      prisma.report.create({
        data: {
          user_id: Number(auth.sub),
          nama_transaksi: `Pembayaran Task #${task.id}: ${task.task_name}`,
          harga: 0,
          harga_masuk: amount,
          tanggal_transaksi: paymentDate,
          tipe_transaksi: "pemasukan",
          source_type: "sistem",
        },
      }),
    ]);
    return NextResponse.json(
      { status: 201, message: "Pembayaran lunas, task masuk proses & tercatat di laporan", data: created },
      { status: 201 }
    );
  }

  const created = await prisma.payment.create({
    data: { task_id: taskId, amount, payment_method: paymentMethod, status, payment_date: paymentDate },
  });
  return NextResponse.json({ status: 201, message: "Draft pembayaran disimpan", data: created }, { status: 201 });
}
