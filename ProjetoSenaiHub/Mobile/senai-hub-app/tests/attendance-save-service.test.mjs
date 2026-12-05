import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const compiled = ts.transpileModule(
  fs.readFileSync(new URL('../src/services/connect.service.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
).outputText;

const turmaId = '10000000-0000-0000-0000-000000000001';
const alunoId = '10000000-0000-0000-0000-000000000002';
const aulaId = '10000000-0000-0000-0000-000000000003';
const input = {
  turmaId,
  dataAula: '2026-11-16',
  quantidadeAulas: 4,
  registros: [{ alunoId, status: 'falta_justificada', missedLessons: 2 }],
};

function loadService({ afterInsert, afterUpsert } = {}) {
  const calls = [];
  let aula = null;
  let frequencias = [];
  const supabase = {
    schema(name) {
      assert.equal(name, 'connect');
      return {
        from(table) {
          return {
            select() {
              calls.push([table, 'select']);
              const query = {
                eq: () => query,
                maybeSingle: async () => ({ data: aula, error: null }),
                then: (resolve) => resolve({ data: frequencias, error: null }),
              };
              return query;
            },
            insert(payload) {
              calls.push([table, 'insert', payload]);
              return { select: () => ({ single: async () => {
                const result = afterInsert?.(payload);
                if (result?.rejected) return { error: result.error };
                aula = { id: aulaId, ...payload };
                return { data: aula, error: result?.error ?? null };
              } }) };
            },
            async upsert(rows, options) {
              assert.equal(options.onConflict, 'aula_id,aluno_id');
              calls.push([table, 'upsert', rows]);
              const result = afterUpsert?.(rows);
              if (!result?.rejected) frequencias = rows;
              return { error: result?.error ?? null };
            },
            delete() {
              calls.push([table, 'delete']);
              return { eq: async () => { aula = null; frequencias = []; } };
            },
          };
        },
      };
    },
  };
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(
    (name) => name === '@/lib/supabase' ? { supabase } : {},
    module,
    module.exports
  );
  return { calls, service: module.exports.connectService };
}

test('a frequência já gravada permanece após perda da resposta', async () => {
  const { calls, service } = loadService({
    afterUpsert: () => ({ error: { message: 'Failed to fetch' } }),
  });
  await assert.rejects(service.saveChamada(input), /Failed to fetch/);
  assert.deepEqual(calls.map(([table, op]) => [table, op]), [
    ['aulas', 'select'], ['aulas', 'insert'], ['frequencias', 'upsert'],
  ]);
  const atual = await service.getChamada(turmaId, input.dataAula);
  assert.equal(atual.id, aulaId);
  assert.deepEqual(atual.registros, [{ alunoId, status: 'falta_justificada', missedLessons: 2 }]);
});

test('perder a resposta da criação da aula não dispara outra criação', async () => {
  const { calls, service } = loadService({
    afterInsert: () => ({ error: { message: 'Failed to fetch' } }),
  });
  await assert.rejects(service.saveChamada(input), { message: 'Failed to fetch' });
  assert.deepEqual(calls.map(([, operation]) => operation), ['select', 'insert']);
  assert.equal((await service.getChamada(turmaId, input.dataAula)).id, aulaId);
});

test('o formato antigo só é tentado quando o banco informa coluna ausente', async () => {
  const absent = (column) => ({
    rejected: true,
    error: { code: 'PGRST204', message: `Could not find the '${column}' column in the schema cache` },
  });
  const { calls, service } = loadService({
    afterInsert: (row) => 'lessons_count' in row ? absent('lessons_count') : null,
    afterUpsert: ([row]) => 'missed_lessons' in row ? absent('missed_lessons') : null,
  });
  assert.deepEqual(await service.saveChamada(input), { id: aulaId, created: true });
  assert.deepEqual(calls.map(([, operation]) => operation), ['select', 'insert', 'insert', 'upsert', 'upsert']);
  assert.deepEqual((await service.getChamada(turmaId, input.dataAula)).registros, [
    { alunoId, status: 'falta_justificada', missedLessons: 2 },
  ]);
});

test('a frequência rejeita identificador inválido antes de gravar a aula', async () => {
  const { calls, service } = loadService();
  await assert.rejects(service.saveChamada({
    ...input,
    registros: [{ ...input.registros[0], alunoId: 'invalid' }],
  }));
  assert.deepEqual(calls, []);
});
