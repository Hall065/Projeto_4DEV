import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildSpreadsheetData,
  createSpreadsheetBlob,
} from '../src/lib/spreadsheet-export.ts';

test('builds a typed sheet with a stable header order', () => {
  const sheet = buildSpreadsheetData([
    { nome: 'Ana', faltas: 2, ativo: true },
    { nome: 'Beto', turma: 'A' },
  ]);

  assert.deepEqual(
    sheet[0].map((cell) => cell.value),
    ['nome', 'faltas', 'ativo', 'turma']
  );
  assert.equal(sheet[1][1].value, 2);
  assert.equal(sheet[1][2].value, true);
  assert.equal(sheet[2][1].value, '');
});

test('creates a valid XLSX zip and supports an empty report', async () => {
  const blob = await createSpreadsheetBlob([]);
  const bytes = new Uint8Array(await blob.arrayBuffer());

  assert.equal(blob.type, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  assert.equal(String.fromCharCode(bytes[0], bytes[1]), 'PK');
  assert.ok(bytes.length > 1000);
});
