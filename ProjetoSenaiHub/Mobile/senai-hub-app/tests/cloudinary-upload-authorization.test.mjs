import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_UPLOAD_BYTES,
  authorizeUpload,
  buildSignedUploadParams,
  parseUploadPurpose,
  serializeSignatureParams,
} from '../supabase/functions/cloudinary-sign-upload/authorization.ts';

const callerId = '00000000-0000-0000-0000-000000000001';
const targetId = '00000000-0000-0000-0000-000000000002';

function decision(overrides = {}) {
  return authorizeUpload({
    callerId,
    callerRole: 'admin',
    callerStatus: 'ativo',
    purpose: 'perfil',
    targetId: callerId,
    resourceType: 'image',
    mimeType: 'image/jpeg',
    bytes: 1024,
    ...overrides,
  });
}

test('aceita somente finalidades conhecidas', () => {
  assert.equal(parseUploadPurpose(' perfil '), 'perfil');
  assert.equal(parseUploadPurpose('avatar'), null);
  assert.equal(parseUploadPurpose(undefined), null);
});

test('permite foto do proprio perfil e gestor autorizado no perfil de terceiro', () => {
  assert.equal(decision().allowed, true);
  assert.equal(decision({ targetId, callerRole: 'connect_secretaria' }).allowed, true);
});

test('recusa perfil inativo antes de assinar', () => {
  assert.deepEqual(decision({ callerStatus: 'inativo' }), {
    allowed: false,
    reason: 'inactive_caller',
  });
});

test('recusa arquivo vazio, acima de 8 MB, MIME proibido e resource type invalido', () => {
  for (const overrides of [
    { bytes: 0 },
    { bytes: MAX_UPLOAD_BYTES + 1 },
    { mimeType: 'image/svg+xml' },
    { mimeType: 'application/pdf' }, // PDF so e valido como resourceType=raw
    { resourceType: 'video' },
  ]) {
    assert.deepEqual(decision(overrides), { allowed: false, reason: 'invalid_file' });
  }
});

test('permite PDF raw para Hub (contratos) com papel autorizado', () => {
  assert.equal(
    decision({
      purpose: 'contrato',
      callerRole: 'secretaria',
      targetId,
      resourceType: 'raw',
      mimeType: 'application/pdf',
    }).allowed,
    true
  );
});

test('assinatura de imagem inclui allowed_formats; raw nao inclui', () => {
  const imageParams = buildSignedUploadParams({
    callerId,
    purpose: 'chamado',
    targetId,
    timestamp: 1_700_000_000,
    nonce: 'nonce-img',
    uploadPreset: 'senai_hub_signed',
    resourceType: 'image',
  });
  const rawParams = buildSignedUploadParams({
    callerId,
    purpose: 'contrato',
    targetId,
    timestamp: 1_700_000_000,
    nonce: 'nonce-raw',
    uploadPreset: 'senai_hub_signed',
    resourceType: 'raw',
  });
  assert.ok(imageParams.allowed_formats);
  assert.equal(rawParams.allowed_formats, undefined);
});

test('recusa papel sem permissao para a area solicitada', () => {
  assert.deepEqual(
    decision({ purpose: 'aluno', callerRole: 'connect_professor', targetId }),
    { allowed: false, reason: 'role_not_allowed' }
  );
  assert.deepEqual(
    decision({ purpose: 'chamado', callerRole: 'connect_aluno', targetId }),
    { allowed: false, reason: 'role_not_allowed' }
  );
});

test('permite papeis operacionais somente nas finalidades correspondentes', () => {
  assert.equal(decision({ purpose: 'aluno', callerRole: 'connect_aqv', targetId }).allowed, true);
  assert.equal(decision({ purpose: 'chamado', callerRole: 'grid_funcionario', targetId }).allowed, true);
});

test('public_id e contexto sao derivados no servidor e overwrite permanece bloqueado', () => {
  const params = buildSignedUploadParams({
    callerId,
    purpose: 'chamado',
    targetId,
    timestamp: 1_700_000_000,
    nonce: 'nonce-a',
    uploadPreset: 'signed-preset',
  });
  assert.equal(params.public_id, `senai-hub/${callerId}/chamado/nonce-a`);
  assert.equal(params.overwrite, 'false');
  assert.equal(params.return_delete_token, 'true');
  assert.match(params.context, new RegExp(`owner_id=${callerId}`));
  assert.match(params.context, new RegExp(`target_id=${targetId}`));
});

test('cada autorizacao usa public_id unico para impedir replay destrutivo', () => {
  const common = {
    callerId,
    purpose: /** @type {const} */ ('chamado'),
    targetId,
    timestamp: 1_700_000_000,
    uploadPreset: 'signed-preset',
  };
  const first = buildSignedUploadParams({ ...common, nonce: 'nonce-a' });
  const second = buildSignedUploadParams({ ...common, nonce: 'nonce-b' });
  assert.notEqual(first.public_id, second.public_id);
  assert.equal(first.overwrite, 'false');
  assert.equal(second.overwrite, 'false');
});

test('serializacao da assinatura e deterministica e nao inclui segredo', () => {
  const serialized = serializeSignatureParams({
    timestamp: '1700000000',
    overwrite: 'false',
    public_id: 'senai-hub/example',
  });
  assert.equal(
    serialized,
    'overwrite=false&public_id=senai-hub/example&timestamp=1700000000'
  );
  assert.doesNotMatch(serialized, /secret|api_key/i);
});
