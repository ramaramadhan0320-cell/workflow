export function calculateNetSalary(
  baseSalary: number,
  bonuses: number[],
  cashbons: number[]
): { base: number; totalBonus: number; totalCashbon: number; net: number } {
  const totalBonus = bonuses.reduce((sum, n) => sum + Number(n || 0), 0);
  const totalCashbon = cashbons.reduce((sum, n) => sum + Number(n || 0), 0);
  const base = Number(baseSalary || 0);
  return {
    base,
    totalBonus,
    totalCashbon,
    net: Math.max(0, base + totalBonus - totalCashbon),
  };
}

export function calculateMonthlyPayroll(input: {
  baseSalary: number;
  bonuses: number[];
  cashbons: number[];
  sakitDays: number;
  izinDays: number;
  proRataDays?: number | null;
}) {
  const base = Number(input.baseSalary || 0);
  const dailyRate = base / 30;
  const effectiveBase =
    input.proRataDays && input.proRataDays > 0 ? Math.round(dailyRate * input.proRataDays) : base;
  const totalBonus = input.bonuses.reduce((s, n) => s + Number(n || 0), 0);
  const totalCashbon = input.cashbons.reduce((s, n) => s + Number(n || 0), 0);
  const attendanceDeduction = Math.round(input.sakitDays * 0.5 * dailyRate + input.izinDays * dailyRate);
  const net = Math.max(0, Math.round(effectiveBase + totalBonus - totalCashbon - attendanceDeduction));

  return {
    base: effectiveBase,
    dailyRate: Math.round(dailyRate),
    totalBonus,
    totalCashbon,
    attendanceDeduction,
    net,
  };
}

export function getMonthEndPayoutDate(year: number, month1Based: number): Date {
  // Day 0 of next month = last calendar day of current month
  const lastDay = new Date(Date.UTC(year, month1Based, 0));
  const dow = lastDay.getUTCDay(); // 0 = Sun, 6 = Sat
  if (dow === 6) lastDay.setUTCDate(lastDay.getUTCDate() - 1);
  if (dow === 0) lastDay.setUTCDate(lastDay.getUTCDate() - 2);
  return lastDay;
}
