import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const uploaded = {
  secure_url: 'https://res.cloudinary.com/test/image/upload/example.jpg',
  public_id: 'senai-hub/owner/aluno/nonce',
  resource_type: 'image',
  format: 'jpg',
  bytes: 1024,
  delete_token: 'delete-token',
  cloud_name: 'test-cloud',
  owner_id: 'server-owner-id',
};

function setupService({ insertError = null, profileError = null } = {}) {
  const calls = { cloudDeletes: [], databaseDeletes: [], inserts: [], profileUpdates: [] };
  const cloudinary = {
    uploadToCloudinary: async () => uploaded,
    deleteCloudinaryUpload: async (...args) => {
      calls.cloudDeletes.push(args);
      return true;
    },
  };
  const table = {
    insert: (payload) => {
      calls.inserts.push(payload);
      return {
        select: () => ({
          single: async () => ({
            data: insertError ? null : { id: 'arquivo-id' },
            error: insertError,
          }),
        }),
      };
    },
    delete: () => ({
      eq: async (...args) => {
        calls.databaseDeletes.push(args);
        return { error: null };
      },
    }),
  };
  const mocks = {
    '@/lib/cloudinary': cloudinary,
    '@/lib/supabase': { supabase: { schema: () => ({ from: () => table }) } },
    '@/services/hub.service': {
      updateUserPhoto: async (...args) => {
        calls.profileUpdates.push(args);
        if (profileError) throw profileError;
      },
    },
  };
  const compiled = ts.transpileModule(
    fs.readFileSync(new URL('../src/services/upload.service.ts', import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
  ).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(
    (name) => mocks[name],
    module,
    module.exports
  );
  return { calls, service: module.exports.uploadService };
}

test('metadata usa owner calculado pelo servidor, nunca identidade fornecida pela UI', async () => {
  const { calls, service } = setupService();
  const result = await service.uploadAndSave('file:///photo.jpg', 'aluno', {
    tipo: 'aluno',
    id: 'target-id',
  });
  assert.equal(result.arquivoId, 'arquivo-id');
  assert.equal(calls.inserts[0].enviado_por, 'server-owner-id');
  assert.equal(calls.inserts[0].relacionamento_id, 'target-id');
});

test('falha ao inserir metadata remove o asset pelo delete token', async () => {
  const insertError = new Error('RLS denied');
  const { calls, service } = setupService({ insertError });
  await assert.rejects(
    service.uploadAndSave('file:///photo.jpg', 'aluno', { id: 'target-id' }),
    insertError
  );
  assert.deepEqual(calls.cloudDeletes, [['test-cloud', 'delete-token']]);
});

test('falha ao vincular foto de perfil compensa banco e Cloudinary', async () => {
  const profileError = new Error('profile update failed');
  const { calls, service } = setupService({ profileError });
  await assert.rejects(service.uploadProfilePhoto('file:///photo.jpg', 'target-id'), profileError);
  assert.deepEqual(calls.databaseDeletes, [['id', 'arquivo-id']]);
  assert.deepEqual(calls.cloudDeletes, [['test-cloud', 'delete-token']]);
});
