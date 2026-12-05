export const IDENTITY_ACTIONS = ['create', 'update_profile', 'update_password', 'delete'] as const;
export type IdentityAction = (typeof IDENTITY_ACTIONS)[number];

export const USER_ROLES = [
  'admin',
  'aluno',
  'professor',
  'secretaria',
  'direcao',
  'empresa',
  'manutencao',
  'gerente_manutencao',
  'connect_professor',
  'connect_secretaria',
  'connect_aqv',
  'connect_empresa',
  'connect_aluno',
  'grid_chefe',
  'grid_funcionario',
  'connect_diretor',
  'grid_professor',
  'grid_secretaria',
  'safe_aqv',
  'safe_professor',
  'safe_portaria',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['ativo', 'inativo', 'bloqueado', 'pendente'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

const ACTIVE_CALLER_STATUSES = new Set(['ativo', 'active']);
const ALL_MANAGEABLE_ROLES = new Set<UserRole>(USER_ROLES);

const ROLE_TARGETS: Readonly<Partial<Record<UserRole, ReadonlySet<UserRole>>>> = {
  admin: ALL_MANAGEABLE_ROLES,
  direcao: new Set([
    'secretaria',
    'professor',
    'aluno',
    'empresa',
    'manutencao',
    'gerente_manutencao',
    'connect_professor',
    'connect_secretaria',
    'connect_aqv',
    'connect_empresa',
    'connect_aluno',
    'grid_chefe',
    'grid_funcionario',
    'connect_diretor',
    'grid_professor',
    'grid_secretaria',
    'safe_aqv',
    'safe_professor',
    'safe_portaria',
  ]),
  connect_diretor: new Set([
    'connect_secretaria',
    'connect_aqv',
    'connect_professor',
    'connect_empresa',
    'connect_aluno',
  ]),
  secretaria: new Set([
    'professor',
    'aluno',
    'empresa',
    'connect_professor',
    'connect_empresa',
    'connect_aluno',
  ]),
  connect_secretaria: new Set([
    'connect_professor',
    'connect_empresa',
    'connect_aluno',
  ]),
  connect_aqv: new Set([
    'connect_professor',
    'connect_empresa',
    'connect_aluno',
    'safe_professor',
    'safe_portaria',
  ]),
  gerente_manutencao: new Set(['manutencao', 'grid_funcionario']),
  grid_chefe: new Set(['manutencao', 'grid_funcionario']),
};

function normalize(value: unknown) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, '_');
}

export function parseIdentityAction(value: unknown): IdentityAction | null {
  const normalized = normalize(value || 'create');
  return IDENTITY_ACTIONS.includes(normalized as IdentityAction)
    ? (normalized as IdentityAction)
    : null;
}

export function parseUserRole(value: unknown): UserRole | null {
  const normalized = normalize(value);
  return USER_ROLES.includes(normalized as UserRole) ? (normalized as UserRole) : null;
}

export function parseUserStatus(value: unknown): UserStatus | null {
  const normalized = normalize(value);
  return USER_STATUSES.includes(normalized as UserStatus) ? (normalized as UserStatus) : null;
}

export function isActiveCallerStatus(value: unknown) {
  return ACTIVE_CALLER_STATUSES.has(normalize(value));
}

export function getManageableRoles(callerRole: unknown): UserRole[] {
  const parsedCallerRole = parseUserRole(callerRole);
  if (!parsedCallerRole) return [];
  return [...(ROLE_TARGETS[parsedCallerRole] ?? [])];
}

export type AuthorizationInput = {
  action: IdentityAction;
  callerId: string;
  callerRole: unknown;
  callerStatus: unknown;
  targetId?: string | null;
  targetRole: unknown;
};

export type AuthorizationDecision =
  | { allowed: true; callerRole: UserRole; targetRole: UserRole }
  | { allowed: false; reason: 'inactive_caller' | 'invalid_role' | 'self_management' | 'role_not_allowed' };

export function authorizeIdentityAction(input: AuthorizationInput): AuthorizationDecision {
  if (!isActiveCallerStatus(input.callerStatus)) {
    return { allowed: false, reason: 'inactive_caller' };
  }

  const callerRole = parseUserRole(input.callerRole);
  const targetRole = parseUserRole(input.targetRole);
  if (!callerRole || !targetRole) {
    return { allowed: false, reason: 'invalid_role' };
  }

  if (input.action !== 'create' && input.targetId && input.targetId === input.callerId) {
    return { allowed: false, reason: 'self_management' };
  }

  if (!ROLE_TARGETS[callerRole]?.has(targetRole)) {
    return { allowed: false, reason: 'role_not_allowed' };
  }

  return { allowed: true, callerRole, targetRole };
}
