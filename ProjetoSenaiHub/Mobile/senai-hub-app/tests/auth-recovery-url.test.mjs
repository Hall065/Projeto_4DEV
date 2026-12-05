import assert from 'node:assert/strict';
import test from 'node:test';

import {
  claimPasswordRecoveryCode,
  parsePasswordRecoveryUrl,
  releasePasswordRecoveryCode,
} from '../src/lib/auth-recovery-url.ts';

const web = { platform: 'web', webOrigin: 'https://app.senaihub.example' };
const native = { platform: 'native', allowDevelopmentSchemes: false };

test('accepts a same-origin web PKCE recovery link', () => {
  assert.deepEqual(
    parsePasswordRecoveryUrl('https://app.senaihub.example/redefinir-senha?code=pkce-code', web),
    { kind: 'code', code: 'pkce-code' }
  );
});

test('rejects a recovery route from another web origin', () => {
  assert.deepEqual(
    parsePasswordRecoveryUrl('https://evil.example/redefinir-senha?code=stolen', web),
    { kind: 'untrusted' }
  );
});

test('accepts the production native scheme', () => {
  assert.deepEqual(
    parsePasswordRecoveryUrl('senaihubapp://redefinir-senha?code=native-code', native),
    { kind: 'code', code: 'native-code' }
  );
});

test('allows Expo schemes only in development', () => {
  const url = 'exp://127.0.0.1:8081/--/redefinir-senha?code=dev-code';
  assert.deepEqual(parsePasswordRecoveryUrl(url, native), { kind: 'untrusted' });
  assert.deepEqual(
    parsePasswordRecoveryUrl(url, { platform: 'native', allowDevelopmentSchemes: true }),
    { kind: 'code', code: 'dev-code' }
  );
});

test('returns provider errors without exposing them as PKCE codes', () => {
  assert.deepEqual(
    parsePasswordRecoveryUrl(
      'senaihubapp://redefinir-senha?error=access_denied&error_code=otp_expired&error_description=Expired',
      native
    ),
    { kind: 'provider_error', description: 'Expired' }
  );
});

test('requires a code and ignores unrelated routes or malformed URLs', () => {
  assert.deepEqual(
    parsePasswordRecoveryUrl('senaihubapp://redefinir-senha', native),
    { kind: 'missing_code' }
  );
  assert.deepEqual(parsePasswordRecoveryUrl('senaihubapp://login?code=x', native), {
    kind: 'not_recovery',
  });
  assert.deepEqual(parsePasswordRecoveryUrl('not a url', native), { kind: 'not_recovery' });
});

test('claims a recovery code once and permits retry after release', () => {
  const code = `single-use-${Date.now()}`;
  assert.equal(claimPasswordRecoveryCode(code), true);
  assert.equal(claimPasswordRecoveryCode(code), false);
  releasePasswordRecoveryCode(code);
  assert.equal(claimPasswordRecoveryCode(code), true);
  releasePasswordRecoveryCode(code);
});
