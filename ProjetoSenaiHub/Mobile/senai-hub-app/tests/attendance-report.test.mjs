import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAttendanceReport } from '../src/utils/attendanceReport.ts';

test('maintains daily gaps, real zero rates, and classified denominators', () => {
  const rows = [
    { data_aula: '2026-11-14', status: ' FJ ' },
    { data: '2026-11-14', status: 'desconhecido' },
    { data: '2026-11-12', status: 'P' },
    { data: '2026-11-12', status: 'fi' },
    { data_aula: '2026-02-30', data: '2026-11-12', status: 'present' },
    { data: '2026-11-10', status: null },
  ];
  const series = buildAttendanceReport(rows, 7);
  assert.equal(series.length, 7);
  assert.equal(series[0].key, '2026-11-08');
  assert.equal(series.at(-1).rate, 0);
  assert.equal(series.at(-1).classified, 1);
  assert.equal(series.at(-1).records, 2);
  assert.equal(series.at(-2).records, null);
  assert.equal(series.at(-2).rate, null);
  assert.equal(Math.round(series.at(-3).rate), 67);
  assert.equal(series.find(({ key }) => key === '2026-11-10').rate, null);
  assert.equal(buildAttendanceReport(rows, 90).length, 90);
});

test('rejects invalid dates rather than anchoring a misleading period', () => {
  assert.deepEqual(buildAttendanceReport([{ data: '2026-02-30' }, { data: 'not a date' }], 30), []);
});
