import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
const source = fs.readFileSync(new URL('../app/aluno/perfil.tsx', import.meta.url), 'utf8');
test('perfil do aluno possui hierarquia acadêmica', () => { assert.match(source, /IDENTIDADE ACADÊMICA/); assert.match(source, /Resumo acadêmico/); assert.match(source, /Contrato de aprendizagem/); });
test('perfil preserva localização e saída', () => { assert.match(source, /setStudentLocationConsent/); assert.match(source, /Revogar consentimento/); assert.match(source, /await logout/); });
