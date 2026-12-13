import { describe, it, expect } from "vitest";
import { validateTaskPayment } from "../app/payment/store/route";

describe("Module 4: Task & Task Payment", () => {
  it("validates task payment fields strictly", () => {
    expect(validateTaskPayment({ task_id: 1, amount: 50000, payment_method: "transfer", status: "paid" })).toBeNull();
    expect(validateTaskPayment({ task_id: 0, amount: 50000, payment_method: "cash", status: "unpaid" })).toBeTruthy();
    expect(validateTaskPayment({ task_id: 1, amount: -10, payment_method: "cash", status: "unpaid" })).toBeTruthy();
    expect(validateTaskPayment({ task_id: 1, amount: 1000, payment_method: "crypto", status: "paid" })).toBeTruthy();
  });
});
