import { describe, expect, it } from "vitest";
import { estimateMonthlyPayment } from "../tools/estimateMonthlyPayment.js";

describe("estimateMonthlyPayment", () => {
  it("calculates a monthly payment", () => {
    const result = estimateMonthlyPayment(240000, 48, 12.9);
    expect(result.payment).toBeGreaterThan(0);
    expect(result.totalPayment).toBeGreaterThan(240000);
  });
});
