const RECOVERY_ROUTE = 'redefinir-senha';
const claimedCodes = new Set<string>();

export type RecoveryUrlContext =
  | { platform: 'web'; webOrigin: string }
  | { platform: 'native'; allowDevelopmentSchemes: boolean };

export type RecoveryUrlResult =
  | { kind: 'not_recovery' }
  | { kind: 'untrusted' }
  | { kind: 'provider_error'; description: string | null }
  | { kind: 'missing_code' }
  | { kind: 'code'; code: string };

function isRecoveryRoute(parsed: URL) {
  const routeSegments = [parsed.hostname, ...parsed.pathname.split('/')]
    .filter(Boolean)
    .map((segment) => segment.toLowerCase());

  return routeSegments.includes(RECOVERY_ROUTE);
}

function isTrustedUrl(parsed: URL, context: RecoveryUrlContext) {
  if (context.platform === 'web') {
    try {
      return parsed.origin === new URL(context.webOrigin).origin;
    } catch {
      return false;
    }
  }

  const scheme = parsed.protocol.replace(/:$/, '').toLowerCase();
  return (
    scheme === 'senaihubapp' ||
    (context.allowDevelopmentSchemes && (scheme === 'exp' || scheme === 'exps'))
  );
}

export function parsePasswordRecoveryUrl(
  url: string,
  context: RecoveryUrlContext
): RecoveryUrlResult {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { kind: 'not_recovery' };
  }

  if (!isRecoveryRoute(parsed)) return { kind: 'not_recovery' };
  if (!isTrustedUrl(parsed, context)) return { kind: 'untrusted' };

  if (parsed.searchParams.has('error') || parsed.searchParams.has('error_code')) {
    return {
      kind: 'provider_error',
      description: parsed.searchParams.get('error_description'),
    };
  }

  const code = parsed.searchParams.get('code')?.trim();
  return code ? { kind: 'code', code } : { kind: 'missing_code' };
}

export function claimPasswordRecoveryCode(code: string) {
  if (claimedCodes.has(code)) return false;
  claimedCodes.add(code);
  return true;
}

export function releasePasswordRecoveryCode(code: string) {
  claimedCodes.delete(code);
}
