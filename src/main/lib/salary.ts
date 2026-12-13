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
