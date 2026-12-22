import { prisma } from "@/lib/prisma";
import { getJakartaDate } from "@/lib/date";

const DAY_MS = 86_400_000;

/**
 * Dates in [start, end] (UTC-midnight day stamps) that have no attendance row.
 * Pure helper so the alfa rule can be unit tested.
 */
export function missingAlfaDates(existing: number[], start: number, end: number): Date[] {
  const taken = new Set(existing);
  const missing: Date[] = [];
  for (let t = start; t <= end; t += DAY_MS) {
    if (!taken.has(t)) missing.push(new Date(t));
  }
  return missing;
}

/**
 * Records "alfa" for past days of the current (Jakarta) month with no
 * attendance row. Today is never touched: a check-in during the day keeps the
 * day as hadir/izin/sakit, and only after midnight does a missing day become alfa.
 */
export async function materializeAlfa(userId: number): Promise<number> {
  const today = getJakartaDate();
  const monthStart = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1);
  const yesterday = today.getTime() - DAY_MS;
  if (yesterday < monthStart) return 0;

  const existing = await prisma.kehadiran
    .findMany({
      where: { user_id: userId, tanggal: { gte: new Date(monthStart), lte: new Date(yesterday) } },
      select: { tanggal: true },
    })
    .catch(() => []);

  const missing = missingAlfaDates(
    existing.map((r) => r.tanggal.getTime()),
    monthStart,
    yesterday
  );
  if (missing.length === 0) return 0;

  const result = await prisma.kehadiran
    .createMany({
      data: missing.map((tanggal) => ({
        user_id: userId,
        tanggal,
        status: "alfa",
        jam_masuk: null,
        metode: "auto_alfa",
      })),
      skipDuplicates: true,
    })
    .catch(() => ({ count: 0 }));

  return result.count;
}
