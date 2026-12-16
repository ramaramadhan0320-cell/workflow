export function calculateDailyBalance(
  modalAwal: number,
  rows: Array<{ harga?: unknown; harga_masuk?: unknown }>
) {
  const totalMasuk = rows.reduce((s, r) => s + Number(r.harga_masuk || 0), 0);
  const totalKeluar = rows.reduce((s, r) => s + Number(r.harga || 0), 0);
  const modal = Number(modalAwal || 0);
  return {
    modalAwal: modal,
    totalMasuk,
    totalKeluar,
    balance: modal + totalMasuk - totalKeluar,
  };
}
