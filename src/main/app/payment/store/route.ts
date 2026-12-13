import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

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
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const error = validateTaskPayment(body);
  if (error) return NextResponse.json({ status: 400, message: error }, { status: 400 });

  const created = await prisma.payment.create({
    data: {
      task_id: Number(body.task_id),
      amount: Number(body.amount),
      payment_method: String(body.payment_method),
      status: String(body.status || "unpaid"),
      payment_date: body.payment_date ? new Date(String(body.payment_date)) : new Date(),
    },
  });

  return NextResponse.json({ status: 201, message: "Payment saved", data: created }, { status: 201 });
}
