import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const ROUTES = {
  login: '/login',
  hub: '/hub',
  connect: {
    index: '/connect', alunos: '/connect/alunos', professores: '/connect/professores',
    usuarios: '/connect/usuarios', turmas: '/connect/turmas', cursos: '/connect/cursos',
    empresas: '/connect/empresas', frequencia: '/connect/frequencia',
    gerenciarFrequencia: '/connect/gerenciar-frequencia', relatorios: '/connect/relatorios',
    localizacao: '/connect/localizacao', contratos: '/connect/contratos',
    contratoAlunos: '/connect/contrato-alunos', salario: '/connect/salario',
  },
  grid: {
    index: '/grid', chamados: '/grid/chamados', tarefas: '/grid/tarefas',
    relatorios: '/grid/relatorios', estoque: '/grid/estoque',
    mapaTarefas: '/grid/mapa-tarefas', usuarios: '/grid/usuarios',
  },
  safe: {
    index: '/safe', autorizacoes: '/safe/autorizacoes',
    aprovacoes: '/safe/aprovacoes', portaria: '/safe/portaria',
  },
  aluno: { dashboard: '/aluno/dashboard' },
};

const compiled = ts.transpileModule(
  fs.readFileSync(new URL('../src/lib/permissions.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
).outputText;
const module = { exports: {} };
const mocks = {
  '@/constants/roles': { ROLE_APPLICATION_ACCESS: {} },
  '@/constants/routes': { ROUTES },
  '@/lib/studentRole': { isStudentRole: (role) => role === 'aluno' || role === 'connect_aluno' },
};
new Function('require', 'module', 'exports', compiled)(
  (name) => mocks[name],
  module,
  module.exports
);
const permissions = module.exports;

const shortcutModule = { exports: {} };
const shortcutsCompiled = ts.transpileModule(
  fs.readFileSync(new URL('../src/lib/operationalShortcuts.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
).outputText;
new Function('require', 'module', 'exports', shortcutsCompiled)(
  (name) => name === '@/lib/permissions' ? permissions : mocks[name],
  shortcutModule,
  shortcutModule.exports
);

test('atalhos respeitam perfil, módulos autorizados e contexto do Nexus', () => {
  const { getOperationalShortcuts } = shortcutModule.exports;
  const aplicacoes = [{ aplicacao_codigo: 'senai_connect' }, { aplicacao_codigo: 'senai_grid' }];
  assert.deepEqual(getOperationalShortcuts(null), []);
  assert.deepEqual(getOperationalShortcuts({ perfil: { tipo: 'aluno' }, aplicacoes }), []);
  const admin = { perfil: { tipo: 'admin' }, aplicacoes };
  assert.equal(getOperationalShortcuts(admin, '/connect/turmas')[0].pathname, ROUTES.connect.frequencia);
  assert.deepEqual(getOperationalShortcuts(admin, '/grid/tarefas').map(({ params }) => params), [{ scope: 'mine' }]);
  assert.deepEqual(getOperationalShortcuts(admin, '/grid-extra'), []);
  assert.deepEqual(getOperationalShortcuts({ ...admin, aplicacoes: [aplicacoes[0]] }, '/grid/tarefas'), []);
});

test('sessao ausente vai ao login e aliases de aluno vao ao painel restrito', () => {
  assert.equal(permissions.getPostLoginRoute(null), ROUTES.login);
  for (const role of ['aluno', 'connect_aluno']) {
    assert.equal(
      permissions.getPostLoginRoute({ perfil: { tipo: role } }),
      ROUTES.aluno.dashboard
    );
    assert.equal(permissions.canAccessConnectRoute(role, ROUTES.connect.index), false);
  }
});

test('professor acessa somente o recorte Connect e Grid permitido', () => {
  assert.equal(permissions.canAccessConnectRoute('professor', ROUTES.connect.turmas), true);
  assert.equal(permissions.canAccessConnectRoute('professor', ROUTES.connect.usuarios), false);
  assert.equal(permissions.canAccessGridRoute('professor', ROUTES.grid.chamados), true);
  assert.equal(permissions.canAccessGridRoute('professor', ROUTES.grid.usuarios), false);
});

test('empresa e papeis SAFE nao atravessam rotas administrativas', () => {
  assert.equal(permissions.canAccessConnectRoute('empresa', ROUTES.connect.contratos), true);
  assert.equal(permissions.canAccessConnectRoute('empresa', ROUTES.connect.alunos), false);
  assert.equal(permissions.canAccessSafeRoute('safe_portaria', ROUTES.safe.portaria), true);
  assert.equal(permissions.canAccessSafeRoute('safe_portaria', ROUTES.safe.autorizacoes), false);
  assert.equal(permissions.canAccessSafeRoute('admin', ROUTES.safe.aprovacoes), false);
});
