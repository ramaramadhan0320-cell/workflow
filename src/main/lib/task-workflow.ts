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
const STAGES_BEFORE_PAYMENT = new Set(["pending", "payment_pending"]);

export function canTransitionTaskStatus(nextStatus: string, paidPaymentCount: number): boolean {
  const norm = normalizeTaskStatus(nextStatus);
  if (!norm) return false;
  // A paid task cannot regress to a pre-payment stage.
  if (paidPaymentCount > 0 && STAGES_BEFORE_PAYMENT.has(norm)) return false;
  if (STAGES_REQUIRING_PAYMENT.has(norm) && paidPaymentCount <= 0) return false;
  return true;
}
