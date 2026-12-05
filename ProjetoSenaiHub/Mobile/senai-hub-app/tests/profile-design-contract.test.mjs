import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const profileSource = fs.readFileSync(new URL('../app/perfil.tsx', import.meta.url), 'utf8');
const headerSource = fs.readFileSync(
  new URL('../src/components/layout/AppHeader.tsx', import.meta.url),
  'utf8',
);

test('perfil profissional preserva identidade, hierarquia e atalhos essenciais', () => {
  assert.match(profileSource, /useSafeAreaInsets/);
  assert.match(profileSource, /CONTA VERIFICADA/);
  assert.match(profileSource, /function ProfileSection/);
  assert.match(profileSource, /function PreferenceTile/);
  assert.match(profileSource, /function ProfileInfoRow/);
  assert.match(profileSource, /function ActionRow/);
  assert.match(profileSource, /accessibilityLabel=\{t\('Trocar foto de perfil'\)\}/);
});

test('perfil mantém ações funcionais de tema, idioma, edição e segurança', () => {
  assert.match(profileSource, /onPress=\{toggleThemeMode\}/);
  assert.match(profileSource, /onPress=\{openLanguageModal\}/);
  assert.match(profileSource, /setEditing\(true\)/);
  assert.match(profileSource, /router\.push\('\/recuperar-senha'/);
  assert.match(profileSource, /onPress=\{handleLogout\}/);
});

test('cabeçalho mostra somente a foto circular e centralizada no botão de perfil', () => {
  assert.doesNotMatch(headerSource, /const profileName/);
  assert.doesNotMatch(headerSource, /styles\.profileName/);
  assert.match(headerSource, /profile:\s*\{\s*width: touchTarget\.min,\s*height: touchTarget\.min,/s);
  assert.match(headerSource, /avatar:\s*\{\s*width: 38,\s*height: 38,\s*borderRadius: 19,/s);
});
