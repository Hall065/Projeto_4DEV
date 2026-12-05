import {
  getManageableRoles,
  parseUserRole,
  type UserRole,
} from '../../supabase/functions/create-user-profile/authorization';

export function getManageableIdentityRoles(callerRole: unknown): UserRole[] {
  return getManageableRoles(callerRole);
}

export function canManageIdentityRole(callerRole: unknown, targetRole: unknown) {
  const parsedTargetRole = parseUserRole(targetRole);
  return Boolean(parsedTargetRole && getManageableRoles(callerRole).includes(parsedTargetRole));
}
