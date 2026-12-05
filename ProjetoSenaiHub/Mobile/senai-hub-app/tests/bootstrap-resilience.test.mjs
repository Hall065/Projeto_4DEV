import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('auth hydration has a bounded fallback instead of an infinite splash', () => {
  const source = fs.readFileSync(path.join(root, 'src/stores/auth.store.ts'), 'utf8');

  assert.match(source, /AUTH_HYDRATION_TIMEOUT_MS/);
  assert.match(source, /withTimeout\(\s*authService\.initializeAuth\(\)/);
  assert.match(source, /isInitialized: true/);
});

test('preference hydration has a bounded fallback', () => {
  const source = fs.readFileSync(path.join(root, 'src/stores/app.store.ts'), 'utf8');

  assert.match(source, /PREFERENCES_HYDRATION_TIMEOUT_MS/);
  assert.match(source, /Promise\.race/);
  assert.match(source, /preferencesInitialized: true/);
});
