const dayMs = 86_400_000;
const presence = new Set(['p', 'presente', 'present']);
const absences = new Set(['fj', 'fi', 'falta_justificada', 'falta_injustificada', 'justified', 'absent']);

type AttendanceRecord = { data_aula?: string | null; data?: string | null; status?: string | null };
type Totals = { records: number; classified: number; present: number };

export function buildAttendanceReport(records: AttendanceRecord[], days: 7 | 30 | 90) {
  const daily = new Map<number, Totals>();
  for (const record of records) {
    const dates = [record.data_aula, record.data];
    const day = dates.map((date) => {
      const key = date?.slice(0, 10) ?? '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN;
      const timestamp = Date.parse(key);
      return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === key ? timestamp : NaN;
    }).find(Number.isFinite);
    if (day === undefined) continue;
    const totals = daily.get(day) ?? { records: 0, classified: 0, present: 0 };
    const status = record.status?.trim().toLowerCase() ?? '';
    totals.records++;
    if (presence.has(status)) {
      totals.present++;
      totals.classified++;
    } else if (absences.has(status)) {
      totals.classified++;
    }
    daily.set(day, totals);
  }
  const end = Math.max(...daily.keys());
  if (!Number.isFinite(end)) return [];

  return Array.from({ length: days }, (_, index) => {
    const date = end - (days - 1 - index) * dayMs;
    const totals = daily.get(date);
    const key = new Date(date).toISOString().slice(0, 10);
    return {
      key,
      label: `${key.slice(8, 10)}/${key.slice(5, 7)}`,
      records: totals?.records ?? null,
      classified: totals?.classified ?? 0,
      present: totals?.present ?? 0,
      rate: totals?.classified ? 100 * totals.present / totals.classified : null,
    };
  });
}
