import Constants from 'expo-constants';

function trimEnv(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']|["']$/g, '');
}

const extra = Constants.expoConfig?.extra as
  | { supabaseUrl?: string; supabaseAnonKey?: string; supabasePublishableKey?: string }
  | undefined;

export const supabaseUrl = trimEnv(
  extra?.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL
).replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');

/**
 * Apenas chave publica do cliente (Publishable ou legacy anon).
 * Nunca use service_role / senha Postgres no app Mobile.
 *
 * Preferencia: EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 * Compat: EXPO_PUBLIC_SUPABASE_ANON_KEY
 */
export const supabaseAnonKey = trimEnv(
  extra?.supabasePublishableKey ??
    extra?.supabaseAnonKey ??
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabaseAuthStorageKey = (() => {
  try {
    const projectRef = new URL(supabaseUrl).hostname.split('.')[0];
    return `sb-${projectRef}-auth-token`;
  } catch {
    return 'senai-hub-supabase-auth-token';
  }
})();

/** Apenas para diagnóstico em dev (não expõe a chave inteira). */
export function getSupabaseKeyHint(): string {
  if (!supabaseAnonKey) return 'não configurada';
  if (supabaseAnonKey.startsWith('sb_publishable_')) return 'publishable (ok)';
  if (supabaseAnonKey.startsWith('eyJ')) return 'anon JWT (legacy)';
  return 'formato desconhecido';
}
