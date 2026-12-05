import assert from 'node:assert/strict';
import test from 'node:test';
import {
  authorizeIdentityAction,
  getManageableRoles,
  parseIdentityAction,
  parseUserRole,
  parseUserStatus,
} from '../supabase/functions/create-user-profile/authorization.ts';

const callerId = '00000000-0000-0000-0000-000000000001';
const targetId = '00000000-0000-0000-0000-000000000002';

function decision(overrides = {}) {
  return authorizeIdentityAction({
    action: 'create',
    callerId,
    callerRole: 'admin',
    callerStatus: 'ativo',
    targetId,
    targetRole: 'connect_aluno',
    ...overrides,
  });
}

test('rejeita actions, papeis e status fora das allowlists', () => {
  assert.equal(parseIdentityAction('promote'), null);
  assert.equal(parseUserRole('super_admin'), null);
  assert.equal(parseUserStatus('enabled'), null);
  assert.equal(parseIdentityAction(undefined), 'create');
});

test('recusa caller inativo antes de qualquer operacao administrativa', () => {
  assert.deepEqual(decision({ callerStatus: 'inativo' }), {
    allowed: false,
    reason: 'inactive_caller',
  });
});

test('connect_secretaria e connect_aqv nao criam admin nem direcao', () => {
  for (const callerRole of ['connect_secretaria', 'connect_aqv']) {
    for (const targetRole of ['admin', 'direcao', 'connect_diretor']) {
      assert.equal(decision({ callerRole, targetRole }).allowed, false);
    }
  }
});

test('connect_secretaria e connect_aqv gerenciam apenas papeis operacionais inferiores', () => {
  assert.equal(decision({ callerRole: 'connect_secretaria', targetRole: 'connect_aluno' }).allowed, true);
  assert.equal(decision({ callerRole: 'connect_secretaria', targetRole: 'connect_secretaria' }).allowed, false);
  assert.equal(decision({ callerRole: 'connect_aqv', targetRole: 'safe_professor' }).allowed, true);
  assert.equal(decision({ callerRole: 'connect_aqv', targetRole: 'connect_aqv' }).allowed, false);
});

test('grid_chefe e gerente gerenciam somente manutencao abaixo do proprio privilegio', () => {
  for (const callerRole of ['grid_chefe', 'gerente_manutencao']) {
    assert.equal(decision({ callerRole, targetRole: 'grid_funcionario' }).allowed, true);
    assert.equal(decision({ callerRole, targetRole: 'manutencao' }).allowed, true);
    assert.equal(decision({ callerRole, targetRole: 'grid_chefe' }).allowed, false);
    assert.equal(decision({ callerRole, targetRole: 'admin' }).allowed, false);
  }
});

test('bloqueia edicao, reset ou exclusao administrativa da propria conta', () => {
  for (const action of ['update_profile', 'update_password', 'delete']) {
    assert.deepEqual(decision({ action, targetId: callerId, targetRole: 'admin' }), {
      allowed: false,
      reason: 'self_management',
    });
  }
});

test('somente admin tem autorizacao explicita para administrar outro admin', () => {
  assert.equal(decision({ callerRole: 'admin', targetRole: 'admin' }).allowed, true);
  assert.equal(decision({ callerRole: 'direcao', targetRole: 'admin' }).allowed, false);
  assert.equal(decision({ callerRole: 'secretaria', targetRole: 'admin' }).allowed, false);
});

test('exponibiliza a mesma matriz para filtragem segura da UI', () => {
  assert.deepEqual(getManageableRoles('grid_chefe').sort(), ['grid_funcionario', 'manutencao']);
  assert.equal(getManageableRoles('connect_secretaria').includes('admin'), false);
  assert.equal(getManageableRoles('admin').includes('admin'), true);
});
