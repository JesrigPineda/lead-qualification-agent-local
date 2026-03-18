import { z } from "zod";

const estimateSchema = z.object({
  amount: z.number().positive(),
  months: z.number().int().positive(),
  rate: z.number().nonnegative()
});

export function estimateMonthlyPayment(amount: number, months: number, rate: number) {
  const input = estimateSchema.parse({ amount, months, rate });
  const monthlyRate = input.rate / 12 / 100;

  if (monthlyRate === 0) {
    const payment = input.amount / input.months;
    return {
      payment: Number(payment.toFixed(2)),
      monthlyRate,
      totalPayment: Number((payment * input.months).toFixed(2))
    };
  }

  const factor = Math.pow(1 + monthlyRate, input.months);
  const payment = input.amount * ((monthlyRate * factor) / (factor - 1));
  return {
    payment: Number(payment.toFixed(2)),
    monthlyRate,
    totalPayment: Number((payment * input.months).toFixed(2))
  };
}
