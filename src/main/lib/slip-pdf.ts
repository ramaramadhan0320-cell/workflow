import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function generateSlipPdf(data: {
  username: string;
  periode: string;
  bank: string;
  rekening: string;
  base: number;
  totalBonus: number;
  totalCashbon: number;
  attendanceDeduction: number;
  net: number;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([420, 420]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const fmt = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
  let y = 370;

  page.drawText("SLIP GAJI RESMI — WORKFLOW ERP", { x: 40, y, size: 14, font: bold, color: rgb(0.1, 0.1, 0.2) });
  y -= 28;

  const lines: [string, string][] = [
    ["Karyawan", data.username],
    ["Periode", data.periode],
    ["Rekening", `${data.bank || "-"} / ${data.rekening || "-"}`],
    ["Gaji Pokok", fmt(data.base)],
    ["Total Bonus", fmt(data.totalBonus)],
    ["Total Cashbon", `- ${fmt(data.totalCashbon)}`],
    ["Potongan Kehadiran", `- ${fmt(data.attendanceDeduction)}`],
    ["GAJI BERSIH (THP)", fmt(data.net)],
  ];

  for (const [label, val] of lines) {
    const isTotal = label.startsWith("GAJI BERSIH");
    page.drawText(label, { x: 40, y, size: isTotal ? 12 : 10, font: isTotal ? bold : font });
    page.drawText(val, { x: 220, y, size: isTotal ? 12 : 10, font: isTotal ? bold : font });
    y -= isTotal ? 28 : 22;
  }

  return doc.save();
}
