import assert from 'node:assert/strict';
import test from 'node:test';
import { usePasswordRecoveryStore } from '../src/stores/password-recovery.store.ts';

test('store de recuperacao percorre estados sem preservar erro antigo', () => {
  const store = usePasswordRecoveryStore;
  store.getState().reset();
  assert.deepEqual(
    { status: store.getState().status, error: store.getState().error },
    { status: 'idle', error: null }
  );

  store.getState().setExchanging();
  assert.equal(store.getState().status, 'exchanging');
  store.getState().setError('codigo invalido');
  assert.deepEqual(
    { status: store.getState().status, error: store.getState().error },
    { status: 'error', error: 'codigo invalido' }
  );

  store.getState().setExchanging();
  store.getState().setReady();
  assert.deepEqual(
    { status: store.getState().status, error: store.getState().error },
    { status: 'ready', error: null }
  );
});
