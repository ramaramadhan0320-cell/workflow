import { describe, it, expect } from "vitest";
import { missingAlfaDates } from "../lib/attendance";

const DAY = 86_400_000;
const start = Date.UTC(2026, 0, 1);
const iso = (dates: Date[]) => dates.map((d) => d.toISOString().slice(0, 10));

describe("Alfa materialization", () => {
  it("marks every past day without an attendance row", () => {
    expect(iso(missingAlfaDates([], start, start + 2 * DAY))).toEqual([
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
    ]);
  });

  it("keeps days that already have a record (hadir/izin/sakit)", () => {
    expect(iso(missingAlfaDates([start, start + 2 * DAY], start, start + 2 * DAY))).toEqual([
      "2026-01-02",
    ]);
  });

  it("never marks today or an empty range", () => {
    expect(missingAlfaDates([], start, start - DAY)).toEqual([]);
  });
});
