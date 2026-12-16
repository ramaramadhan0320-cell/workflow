export const TASK_STATUSES = [
  "pending",
  "payment pending",
  "proses",
  "finishing",
  "done",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export function isValidTaskStatus(status: string): status is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(status);
}

export function canTransitionTaskStatus(nextStatus: string, paidPaymentCount: number): boolean {
  if (nextStatus === "proses" && paidPaymentCount <= 0) return false;
  return true;
}
