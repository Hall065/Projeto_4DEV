import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const compiled = ts.transpileModule(
  fs.readFileSync(new URL('../src/stores/safe.store.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
).outputText;
const professor = { status: 'aguardando_professor' };
const portaria = { status: 'liberado_portaria' };
const pending = { id: 'synthetic-authorization', ...professor };

function loadStore(safeService) {
  const { create } = require('zustand');
  const auth = create(() => ({ session: null }));
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(
    (name) => ({
      '@/services/safe.service': { safeService },
      '@/stores/auth.store': { useAuthStore: auth },
    })[name] ?? require(name),
    module,
    module.exports
  );
  return { state: module.exports.useSafeStore.getState, auth };
}

test('SAFE aceita uma decisão por vez e retira da fila após resposta confirmada', async () => {
  let submitted = 0;
  const decision = Promise.withResolvers();
  const { state } = loadStore({
    listAuthorizations: async () => submitted ? [] : [pending],
    decideAsProfessor: () => {
      submitted += 1;
      return decision.promise;
    },
  });
  await state().loadAuthorizations(professor);
  const first = state().decideAsProfessor(pending.id, true);
  assert.equal(await state().decideAsProfessor(pending.id, false), false);
  assert.equal(submitted, 1);
  decision.resolve({ ...pending, status: 'finalizado' });
  assert.equal(await first, true);
  assert.deepEqual(state().authorizations, []);
  assert.equal(state().submittingId, null);
});

test('SAFE exige renovar a fila depois de uma resposta de gravação incerta', async () => {
  let submitted = 0;
  const { state } = loadStore({
    listAuthorizations: async () => [pending],
    decideAsProfessor: async () => {
      submitted += 1;
      throw new Error('network disconnected');
    },
  });
  await state().loadAuthorizations(professor);
  assert.equal(await state().decideAsProfessor(pending.id, true), false);
  assert.match(state().error, /Atualize a fila/);
  assert.equal(await state().decideAsProfessor(pending.id, true), false);
  assert.equal(submitted, 1);
  await state().loadAuthorizations(professor);
  assert.equal(state().error, null);
  assert.equal(await state().decideAsProfessor(pending.id, true), false);
  assert.equal(submitted, 2);
});

test('SAFE ignora a resposta de uma fila quando outra fila foi solicitada', async () => {
  const older = Promise.withResolvers();
  const released = { id: 'synthetic-exit', ...portaria };
  const { state } = loadStore({
    listAuthorizations: ({ status }) => status === professor.status ? older.promise : Promise.resolve([released]),
  });
  const first = state().loadAuthorizations(professor);
  await state().loadAuthorizations(portaria);
  older.resolve([pending]);
  await first;
  assert.deepEqual(state().authorizations, [released]);
  assert.equal(await state().decideAsProfessor(pending.id, true), false);
});

test('SAFE limpa a fila e descarta leituras pendentes ao trocar de conta', async () => {
  const older = Promise.withResolvers();
  const { auth, state } = loadStore({
    listAuthorizations: async ({ status }) => status === professor.status ? [pending] : older.promise,
  });
  auth.setState({ session: { userId: 'synthetic-a' } });
  await state().loadAuthorizations(professor);
  assert.equal(state().authorizations.length, 1);
  const first = state().loadAuthorizations(portaria);
  auth.setState({ session: { userId: 'synthetic-b' } });
  older.resolve([pending]);
  await first;
  assert.deepEqual(state().authorizations, []);
  assert.equal(state().authorizationFilters, undefined);
});
