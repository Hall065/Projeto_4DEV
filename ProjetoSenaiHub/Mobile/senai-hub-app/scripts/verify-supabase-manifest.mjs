import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(projectRoot, 'supabase', 'deployment-manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));

async function sha256(relativePath) {
  const content = await readFile(path.join(projectRoot, relativePath));
  return createHash('sha256').update(content).digest('hex');
}

const migrationDirectory = path.join(projectRoot, 'supabase', 'migrations');
const actualMigrations = (await readdir(migrationDirectory))
  .filter((file) => file.endsWith('.sql'))
  .sort();
const declaredMigrations = manifest.migrations.map(({ file }) => file).sort();
assert.deepEqual(actualMigrations, declaredMigrations, 'Atualize deployment-manifest.json ao criar ou remover migrations.');

for (const migration of manifest.migrations) {
  const actualHash = await sha256(`supabase/migrations/${migration.file}`);
  assert.equal(actualHash, migration.sha256, `Checksum divergente: ${migration.file}`);
}

for (const fn of manifest.functions) {
  if (fn.classification === 'stub') {
    assert.equal(fn.deploy, false, `Stub nao pode entrar no deploy: ${fn.name}`);
  }
  for (const file of fn.files ?? []) {
    const actualHash = await sha256(file.path);
    assert.equal(actualHash, file.sha256, `Checksum divergente: ${file.path}`);
  }
}

console.log(`Manifesto Supabase valido: ${actualMigrations.length} migrations e ${manifest.functions.length} funcoes classificadas.`);
