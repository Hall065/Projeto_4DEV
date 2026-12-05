import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  authorizeIdentityAction,
  parseIdentityAction,
  parseUserRole,
  parseUserStatus,
  type IdentityAction,
} from './authorization.ts';

const MIN_PASSWORD_LENGTH = 12;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ACTION_FIELDS: Record<IdentityAction, ReadonlySet<string>> = {
  create: new Set([
    'action', 'email', 'password', 'senha', 'nome', 'tipo', 'tipo_usuario',
    'email_institucional', 'telefone', 'cpf', 'status',
  ]),
  update_profile: new Set([
    'action', 'user_id', 'nome', 'tipo', 'tipo_usuario', 'email_institucional',
    'telefone', 'cpf', 'status',
  ]),
  update_password: new Set(['action', 'user_id', 'password', 'senha']),
  delete: new Set(['action', 'user_id']),
};

type JsonRecord = Record<string, unknown>;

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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
    'Content-Type': 'application/json',
    Vary: 'Origin',
  };
  if (origin && isOriginAllowed(req)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function json(req: Request, status: number, body: JsonRecord) {
  return new Response(JSON.stringify(body), { status, headers: responseHeaders(req) });
}

function normalizeText(value: unknown, maxLength: number) {
  const text = String(value ?? '').trim();
  return text && text.length <= maxLength ? text : null;
}

function getPassword(body: JsonRecord) {
  const raw = body.password ?? body.senha;
  return typeof raw === 'string' && raw.length > 0 ? raw : null;
}

function getBearerToken(req: Request) {
  const authorization = req.headers.get('authorization') ?? '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? null;
}

async function readBody(req: Request): Promise<JsonRecord | null> {
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
    return body as JsonRecord;
  } catch {
    return null;
  }
}

function hasOnlyAllowedFields(body: JsonRecord, action: IdentityAction) {
  return Object.keys(body).every((key) => ACTION_FIELDS[action].has(key));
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
  if (!supabaseUrl || !serviceRoleKey) {
    return json(req, 500, { error: 'Servico indisponivel.', code: 'server_misconfigured' });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const token = getBearerToken(req);
  if (!token) {
    return json(req, 401, { error: 'Usuario nao autenticado.', code: 'missing_token' });
  }

  const { data: callerData, error: callerError } = await supabase.auth.getUser(token);
  if (callerError || !callerData.user) {
    return json(req, 401, { error: 'Sessao invalida.', code: 'invalid_session' });
  }

  const { data: callerProfile, error: callerProfileError } = await supabase
    .schema('hub')
    .from('usuarios')
    .select('tipo_usuario, status')
    .eq('id', callerData.user.id)
    .maybeSingle();

  if (callerProfileError || !callerProfile) {
    return json(req, 403, { error: 'Perfil administrativo indisponivel.', code: 'caller_profile_missing' });
  }

  const body = await readBody(req);
  if (!body) {
    return json(req, 400, { error: 'Corpo JSON invalido.', code: 'invalid_json' });
  }

  const action = parseIdentityAction(body.action);
  if (!action) {
    return json(req, 400, { error: 'Acao invalida.', code: 'invalid_action' });
  }
  if (!hasOnlyAllowedFields(body, action)) {
    return json(req, 400, { error: 'A requisicao contem campos nao permitidos.', code: 'unknown_fields' });
  }

  const audit = async (input: {
    targetId?: string | null;
    targetRole?: string | null;
    outcome: 'success' | 'denied' | 'failed';
    reasonCode?: string | null;
  }) => {
    await supabase.schema('hub').from('admin_identity_audit').insert({
      actor_id: callerData.user.id,
      target_id: input.targetId ?? null,
      action,
      target_role: input.targetRole ?? null,
      outcome: input.outcome,
      reason_code: input.reasonCode ?? null,
    });
  };

  const deny = async (
    reason: string,
    targetId?: string | null,
    targetRole?: string | null,
    status = 403
  ) => {
    await audit({ targetId, targetRole, outcome: 'denied', reasonCode: reason });
    return json(req, status, { error: 'Sem permissao para esta operacao.', code: reason });
  };

  if (action === 'create') {
    const targetRole = parseUserRole(body.tipo_usuario ?? body.tipo);
    const targetStatus = parseUserStatus(body.status ?? 'ativo');
    if (!targetRole || !targetStatus) {
      return deny('invalid_target_attributes', null, normalizeText(body.tipo_usuario ?? body.tipo, 64), 400);
    }

    const authorization = authorizeIdentityAction({
      action,
      callerId: callerData.user.id,
      callerRole: callerProfile.tipo_usuario,
      callerStatus: callerProfile.status,
      targetRole,
    });
    if (!authorization.allowed) {
      return deny(authorization.reason, null, targetRole);
    }

    const email = normalizeText(body.email, 254)?.toLowerCase() ?? null;
    const nome = normalizeText(body.nome, 160);
    const emailInstitucional = normalizeText(body.email_institucional, 254)?.toLowerCase() ?? email;
    const telefone = normalizeText(body.telefone, 32);
    const cpf = normalizeText(body.cpf, 32);
    const password = getPassword(body);

    if (!email || !EMAIL_PATTERN.test(email) || !nome || !emailInstitucional || !EMAIL_PATTERN.test(emailInstitucional)) {
      return json(req, 400, { error: 'Dados obrigatorios invalidos.', code: 'invalid_create_payload' });
    }
    if (password && password.length < MIN_PASSWORD_LENGTH) {
      return json(req, 400, {
        error: `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
        code: 'weak_password',
      });
    }

    const userMetadata = {
      nome,
      tipo_usuario: targetRole,
      email_institucional: emailInstitucional,
      telefone,
      cpf,
    };

    const authResult = password
      ? await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: userMetadata,
        })
      : await supabase.auth.admin.inviteUserByEmail(email, { data: userMetadata });

    const userId = authResult.data?.user?.id ?? null;
    if (authResult.error || !userId) {
      await audit({ targetRole, outcome: 'failed', reasonCode: 'auth_create_failed' });
      return json(req, 400, { error: 'Nao foi possivel criar ou convidar o usuario.', code: 'auth_create_failed' });
    }

    const { error: profileError } = await supabase.schema('hub').from('usuarios').upsert(
      {
        id: userId,
        nome,
        email,
        email_institucional: emailInstitucional,
        tipo_usuario: targetRole,
        status: targetStatus,
        telefone,
        cpf,
      },
      { onConflict: 'id' }
    );

    if (profileError) {
      await supabase.auth.admin.deleteUser(userId);
      await audit({ targetId: userId, targetRole, outcome: 'failed', reasonCode: 'profile_create_failed' });
      return json(req, 400, { error: 'Nao foi possivel concluir o perfil do usuario.', code: 'profile_create_failed' });
    }

    await audit({ targetId: userId, targetRole, outcome: 'success' });
    return json(req, 200, { userId, onboarding: password ? 'password' : 'invite' });
  }

  const targetUserId = normalizeText(body.user_id, 36);
  if (!targetUserId || !UUID_PATTERN.test(targetUserId)) {
    return json(req, 400, { error: 'Usuario de destino invalido.', code: 'invalid_target_id' });
  }

  const { data: targetProfile, error: targetProfileError } = await supabase
    .schema('hub')
    .from('usuarios')
    .select('id, tipo_usuario, status')
    .eq('id', targetUserId)
    .maybeSingle();

  const targetRole = parseUserRole(targetProfile?.tipo_usuario);
  if (targetProfileError || !targetProfile || !targetRole) {
    return json(req, 404, { error: 'Usuario de destino nao encontrado.', code: 'target_not_found' });
  }

  const authorization = authorizeIdentityAction({
    action,
    callerId: callerData.user.id,
    callerRole: callerProfile.tipo_usuario,
    callerStatus: callerProfile.status,
    targetId: targetUserId,
    targetRole,
  });
  if (!authorization.allowed) {
    return deny(authorization.reason, targetUserId, targetRole);
  }

  if (action === 'update_profile') {
    const requestedRole = parseUserRole(body.tipo_usuario ?? body.tipo ?? targetRole);
    const requestedStatus = parseUserStatus(body.status ?? targetProfile.status);
    if (!requestedRole || !requestedStatus) {
      return deny('invalid_target_attributes', targetUserId, normalizeText(body.tipo_usuario ?? body.tipo, 64), 400);
    }

    const destinationAuthorization = authorizeIdentityAction({
      action,
      callerId: callerData.user.id,
      callerRole: callerProfile.tipo_usuario,
      callerStatus: callerProfile.status,
      targetId: targetUserId,
      targetRole: requestedRole,
    });
    if (!destinationAuthorization.allowed) {
      return deny(destinationAuthorization.reason, targetUserId, requestedRole);
    }

    const updatePayload: JsonRecord = {
      tipo_usuario: requestedRole,
      status: requestedStatus,
    };
    for (const [field, maxLength] of [
      ['nome', 160],
      ['email_institucional', 254],
      ['telefone', 32],
      ['cpf', 32],
    ] as const) {
      if (field in body) {
        const value = normalizeText(body[field], maxLength);
        if ((field === 'nome' || field === 'email_institucional') && !value) {
          return json(req, 400, { error: 'Dados de perfil invalidos.', code: 'invalid_profile_payload' });
        }
        if (field === 'email_institucional' && value && !EMAIL_PATTERN.test(value)) {
          return json(req, 400, { error: 'E-mail institucional invalido.', code: 'invalid_profile_email' });
        }
        updatePayload[field] = value;
      }
    }

    const { error } = await supabase
      .schema('hub')
      .from('usuarios')
      .update(updatePayload)
      .eq('id', targetUserId);
    if (error) {
      await audit({ targetId: targetUserId, targetRole: requestedRole, outcome: 'failed', reasonCode: 'profile_update_failed' });
      return json(req, 400, { error: 'Nao foi possivel atualizar o perfil.', code: 'profile_update_failed' });
    }

    await audit({ targetId: targetUserId, targetRole: requestedRole, outcome: 'success' });
    return json(req, 200, { userId: targetUserId });
  }

  if (action === 'update_password') {
    const password = getPassword(body);
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      return json(req, 400, {
        error: `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
        code: 'weak_password',
      });
    }

    const { error } = await supabase.auth.admin.updateUserById(targetUserId, { password });
    if (error) {
      await audit({ targetId: targetUserId, targetRole, outcome: 'failed', reasonCode: 'password_update_failed' });
      return json(req, 400, { error: 'Nao foi possivel alterar a senha.', code: 'password_update_failed' });
    }

    await audit({ targetId: targetUserId, targetRole, outcome: 'success' });
    return json(req, 200, { userId: targetUserId });
  }

  const { error: deleteAuthError } = await supabase.auth.admin.deleteUser(targetUserId);
  if (deleteAuthError && !deleteAuthError.message.toLowerCase().includes('not found')) {
    await audit({ targetId: targetUserId, targetRole, outcome: 'failed', reasonCode: 'auth_delete_failed' });
    return json(req, 400, { error: 'Nao foi possivel excluir o acesso do usuario.', code: 'auth_delete_failed' });
  }

  const { error: deleteProfileError } = await supabase.schema('hub').from('usuarios').delete().eq('id', targetUserId);
  if (deleteProfileError) {
    await audit({ targetId: targetUserId, targetRole, outcome: 'failed', reasonCode: 'profile_cleanup_failed' });
    return json(req, 409, { error: 'O acesso foi removido, mas o perfil exige limpeza.', code: 'profile_cleanup_failed' });
  }

  await audit({ targetId: targetUserId, targetRole, outcome: 'success' });
  return json(req, 200, { userId: targetUserId });
});
