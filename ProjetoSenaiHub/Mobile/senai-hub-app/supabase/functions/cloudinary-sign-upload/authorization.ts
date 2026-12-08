export const UPLOAD_PURPOSES = [
  'perfil',
  'aluno',
  'chamado',
  'contrato',
  'justificativa',
  'evidencia_conclusao',
] as const;

export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
] as const;
export const ALLOWED_IMAGE_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'heic'] as const;

const ACTIVE_STATUSES = new Set(['ativo', 'active']);
const PROFILE_MANAGERS = new Set([
  'admin', 'direcao', 'secretaria', 'connect_secretaria', 'connect_diretor',
  'connect_aqv', 'gerente_manutencao', 'grid_chefe',
]);
const CONNECT_MANAGERS = new Set([
  'admin', 'direcao', 'secretaria', 'connect_secretaria', 'connect_diretor', 'connect_aqv',
]);
const CONNECT_ROLES = new Set([
  ...CONNECT_MANAGERS,
  'professor', 'empresa', 'connect_professor', 'connect_empresa', 'connect_aluno',
]);
const GRID_ROLES = new Set([
  'admin', 'direcao', 'professor', 'manutencao', 'gerente_manutencao',
  'grid_chefe', 'grid_funcionario', 'grid_professor', 'grid_secretaria',
]);

function normalize(value: unknown) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, '_');
}

export function parseUploadPurpose(value: unknown): UploadPurpose | null {
  const normalized = normalize(value);
  return UPLOAD_PURPOSES.includes(normalized as UploadPurpose)
    ? (normalized as UploadPurpose)
    : null;
}

export const ALLOWED_RAW_MIME_TYPES = [
  'application/pdf',
  'image/gif',
] as const;

export type UploadAuthorizationInput = {
  callerId: string;
  callerRole: unknown;
  callerStatus: unknown;
  purpose: UploadPurpose;
  targetId: string;
  resourceType: unknown;
  mimeType: unknown;
  bytes: unknown;
};

export type UploadAuthorizationDecision =
  | { allowed: true; mimeType: string; bytes: number }
  | {
      allowed: false;
      reason: 'inactive_caller' | 'invalid_file' | 'invalid_target' | 'role_not_allowed';
    };

export function authorizeUpload(input: UploadAuthorizationInput): UploadAuthorizationDecision {
  if (!ACTIVE_STATUSES.has(normalize(input.callerStatus))) {
    return { allowed: false, reason: 'inactive_caller' };
  }

  const role = normalize(input.callerRole);
  const mimeType = String(input.mimeType ?? '').trim().toLowerCase();
  const bytes = Number(input.bytes);
  const resourceType = input.resourceType === 'raw' ? 'raw' : input.resourceType === 'image' ? 'image' : null;
  const mimeOk =
    resourceType === 'image'
      ? ALLOWED_IMAGE_MIME_TYPES.includes(mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])
      : resourceType === 'raw'
        ? ALLOWED_RAW_MIME_TYPES.includes(mimeType as (typeof ALLOWED_RAW_MIME_TYPES)[number]) ||
          mimeType.startsWith('application/')
        : false;
  if (
    !resourceType ||
    !mimeOk ||
    !Number.isSafeInteger(bytes) ||
    bytes <= 0 ||
    bytes > MAX_UPLOAD_BYTES
  ) {
    return { allowed: false, reason: 'invalid_file' };
  }

  if (!input.targetId) return { allowed: false, reason: 'invalid_target' };

  const allowed = (() => {
    if (input.purpose === 'perfil') {
      return input.targetId === input.callerId || PROFILE_MANAGERS.has(role);
    }
    if (input.purpose === 'aluno' || input.purpose === 'contrato') {
      return CONNECT_MANAGERS.has(role);
    }
    if (input.purpose === 'justificativa') return CONNECT_ROLES.has(role);
    return GRID_ROLES.has(role);
  })();

  return allowed
    ? { allowed: true, mimeType, bytes }
    : { allowed: false, reason: 'role_not_allowed' };
}

export function buildSignedUploadParams(input: {
  callerId: string;
  purpose: UploadPurpose;
  targetId: string;
  timestamp: number;
  nonce: string;
  uploadPreset: string;
  resourceType?: 'image' | 'raw';
}) {
  const params: Record<string, string> = {
    context: `owner_id=${input.callerId}|purpose=${input.purpose}|target_id=${input.targetId}`,
    overwrite: 'false',
    public_id: `senai-hub/${input.callerId}/${input.purpose}/${input.nonce}`,
    return_delete_token: 'true',
    timestamp: String(input.timestamp),
    upload_preset: input.uploadPreset,
  };
  if ((input.resourceType ?? 'image') === 'image') {
    params.allowed_formats = ALLOWED_IMAGE_FORMATS.join(',');
  }
  return params;
}

export function serializeSignatureParams(params: Record<string, string>) {
  return Object.entries(params)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
}
