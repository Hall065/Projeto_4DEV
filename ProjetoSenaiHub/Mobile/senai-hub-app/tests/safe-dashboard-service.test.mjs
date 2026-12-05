import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ts = require('typescript');

function loadService(rpcResult) {
  const calls = [];
  const mocks = {
    '@/lib/supabase': {
      supabase: {
        schema: (schema) => ({
          rpc: async (name) => {
            calls.push([schema, name]);
            return rpcResult;
          },
        }),
      },
    },
  };
  const compiled = ts.transpileModule(
    fs.readFileSync(new URL('../src/services/safe.service.ts', import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
  ).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(
    (name) => mocks[name],
    module,
    module.exports
  );
  return { calls, service: module.exports.safeService };
}

test('dashboard usa RPC server-side e preserva contagens acima de 100', async () => {
  const recent = [{ id: 'recent-1', status: 'finalizado' }];
  const { calls, service } = loadService({
    data: {
      total: 275,
      aguardandoProfessor: 125,
      liberadoPortaria: 70,
      finalizadosHoje: 42,
      negados: 38,
      recentes: recent,
    },
    error: null,
  });
  const dashboard = await service.getDashboard();
  assert.deepEqual(calls, [['safe', 'dashboard_metrics']]);
  assert.equal(dashboard.total, 275);
  assert.equal(dashboard.aguardandoProfessor, 125);
  assert.deepEqual(dashboard.recentes, recent);
});

test('dashboard propaga falha do RPC sem usar lista truncada como fallback', async () => {
  const rpcError = new Error('permission denied');
  const { service } = loadService({ data: null, error: rpcError });
  await assert.rejects(service.getDashboard(), rpcError);
});
