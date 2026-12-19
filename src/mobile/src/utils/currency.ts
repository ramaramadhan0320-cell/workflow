// Indonesian rupiah formatting without relying on Intl, which is uneven
// across Hermes platforms.
export function formatRupiah(value: number): string {
  const sign = value < 0 ? '-' : ''
  const digits = Math.abs(Math.round(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${sign}Rp ${digits}`
}
