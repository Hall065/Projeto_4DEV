import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  authorizeUpload,
  buildSignedUploadParams,
  parseUploadPurpose,
  serializeSignatureParams,
} from './authorization.ts';

type JsonRecord = Record<string, unknown>;
// O projeto possui identificadores UUID legados sem os bits RFC de versao/variante.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USER_ALLOWED_FIELDS = new Set(['purpose', 'targetId', 'resourceType', 'mimeType', 'bytes']);
const HUB_ALLOWED_FIELDS = new Set([
  'purpose',
  'targetId',
  'resourceType',
  'mimeType',
  'bytes',
  'callerId',
  'callerRole',
  'callerStatus',
]);

function getAllowedOrigins() {
  return new Set(
    (Deno.env.get('CORS_ALLOWED_ORIGINS') ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  );
}

function isOriginAllowed(req: Request) {
  const origin = req.headers.get('origin');
  return !origin || getAllowedOrigins().has(origin);
}

function responseHeaders(req: Request) {
  const origin = req.headers.get('origin');
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-hub-upload-token',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json',
    Vary: 'Origin',
  };
  if (origin && isOriginAllowed(req)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(req: Request, status: number, body: JsonRecord) {
  return new Response(JSON.stringify(body), { status, headers: responseHeaders(req) });
}

function bearerToken(req: Request) {
  return req.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() ?? null;
}

function isHubServiceCall(req: Request) {
  const expected = Deno.env.get('HUB_UPLOAD_SERVICE_TOKEN')?.trim();
  const provided = req.headers.get('x-hub-upload-token')?.trim();
  return Boolean(expected && provided && expected === provided);
}

async function readBody(req: Request): Promise<JsonRecord | null> {
  try {
    const body = await req.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as JsonRecord) : null;
  } catch {
    return null;
  }
}

async function sha256Hex(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

serve(async (req) => {
  if (!isOriginAllowed(req)) {
    return json(req, 403, { error: 'Origem nao permitida.', code: 'origin_not_allowed' });
  }
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: responseHeaders(req) });
  }
  if (req.method !== 'POST') {
    return json(req, 405, { error: 'Metodo nao permitido.', code: 'method_not_allowed' });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET');
  const apiKey = Deno.env.get('CLOUDINARY_API_KEY');
  const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME');
  const uploadPreset = Deno.env.get('CLOUDINARY_SIGNED_UPLOAD_PRESET');
  if (!supabaseUrl || !serviceRoleKey || !apiSecret || !apiKey || !cloudName || !uploadPreset) {
    return json(req, 500, { error: 'Servico indisponivel.', code: 'server_misconfigured' });
  }

  const hubService = isHubServiceCall(req);
  const token = bearerToken(req);
  if (!hubService && !token) {
    return json(req, 401, { error: 'Usuario nao autenticado.', code: 'missing_token' });
  }

  const body = await readBody(req);
  const allowedFields = hubService ? HUB_ALLOWED_FIELDS : USER_ALLOWED_FIELDS;
  if (!body || !Object.keys(body).every((field) => allowedFields.has(field))) {
    return json(req, 400, { error: 'Solicitacao invalida.', code: 'invalid_request' });
  }

  const purpose = parseUploadPurpose(body.purpose);
  const targetId =
    typeof body.targetId === 'string' && UUID_PATTERN.test(body.targetId) ? body.targetId : null;
  if (!purpose || !targetId) {
    return json(req, 400, { error: 'Solicitacao invalida.', code: 'invalid_request' });
  }

  const resourceType =
    body.resourceType === 'raw' || body.resourceType === 'image' ? body.resourceType : null;
  if (!resourceType) {
    return json(req, 400, { error: 'Solicitacao invalida.', code: 'invalid_request' });
  }
  // Mobile clients remain image-only; Hub Laravel may sign raw (PDF) via service token.
  if (!hubService && resourceType !== 'image') {
    return json(req, 400, { error: 'Solicitacao invalida.', code: 'invalid_request' });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let callerId: string;
  let callerRole: unknown;
  let callerStatus: unknown;

  if (hubService) {
    const serviceCallerId =
      typeof body.callerId === 'string' && UUID_PATTERN.test(body.callerId) ? body.callerId : null;
    if (!serviceCallerId) {
      return json(req, 400, { error: 'Solicitacao invalida.', code: 'invalid_request' });
    }
    callerId = serviceCallerId;
    callerRole = body.callerRole ?? 'admin';
    callerStatus = body.callerStatus ?? 'ativo';
  } else {
    const { data: callerData, error: callerError } = await supabase.auth.getUser(token!);
    if (callerError || !callerData.user) {
      return json(req, 401, { error: 'Sessao invalida.', code: 'invalid_session' });
    }

    const { data: profile, error: profileError } = await supabase
      .schema('hub')
      .from('usuarios')
      .select('tipo_usuario,status')
      .eq('id', callerData.user.id)
      .maybeSingle();
    if (profileError || !profile) {
      return json(req, 403, { error: 'Perfil sem permissao.', code: 'profile_not_allowed' });
    }

    callerId = callerData.user.id;
    callerRole = profile.tipo_usuario;
    callerStatus = profile.status;
  }

  const decision = authorizeUpload({
    callerId,
    callerRole,
    callerStatus,
    purpose,
    targetId,
    resourceType,
    mimeType: body.mimeType,
    bytes: body.bytes,
  });
  if (!decision.allowed) {
    return json(req, 403, { error: 'Upload nao autorizado.', code: decision.reason });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const uploadParams = buildSignedUploadParams({
    callerId,
    purpose,
    targetId,
    timestamp,
    nonce: crypto.randomUUID(),
    uploadPreset,
    resourceType,
  });
  const signature = await sha256Hex(`${serializeSignatureParams(uploadParams)}${apiSecret}`);

  return json(req, 200, {
    apiKey,
    cloudName,
    expiresAt: timestamp + 300,
    ownerId: callerId,
    resourceType,
    signature,
    uploadParams,
  });
});
