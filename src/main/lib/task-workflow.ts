import { TaskStatus } from "@prisma/client";

export const TASK_STATUSES = [
  "pending",
  "payment_pending",
  "proses",
  "finishing",
  "done",
] as const;

export function normalizeTaskStatus(input: string): TaskStatus | null {
  const s = input.trim().toLowerCase().replace(/\s+/g, "_");
  if ((TASK_STATUSES as readonly string[]).includes(s)) return s as TaskStatus;
  return null;
}

export function isValidTaskStatus(status: string): boolean {
  return normalizeTaskStatus(status) !== null;
}

const STAGES_REQUIRING_PAYMENT = new Set(["proses", "finishing", "done"]);

export function canTransitionTaskStatus(nextStatus: string, paidPaymentCount: number): boolean {
  const norm = normalizeTaskStatus(nextStatus);
  if (!norm) return false;
  if (STAGES_REQUIRING_PAYMENT.has(norm) && paidPaymentCount <= 0) return false;
  return true;
}
