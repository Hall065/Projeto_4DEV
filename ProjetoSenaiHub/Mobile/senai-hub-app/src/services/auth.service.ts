import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { clearSupabaseAuthStorage } from '@/lib/supabase-auth-storage';
import { supabaseAuthStorageKey } from '@/lib/supabase-config';
import { fetchUserProfile, fetchUserApplications } from '@/services/hub.service';
import type { AuthSession } from '@/types/auth.types';
import { mapAuthErrorMessage } from '@/lib/auth-errors';
import {
  clearPasswordRecoveryState,
  getPasswordRecoveryRedirectUrl,
  isPasswordRecoveryReady,
} from '@/lib/auth-recovery';

function isInvalidRefreshTokenError(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: string; message?: string };
  const message = record.message?.toLowerCase() ?? '';
  return (
    record.code === 'refresh_token_not_found' ||
    record.code === 'refresh_token_already_used' ||
    message.includes('invalid refresh token') ||
    message.includes('refresh token not found')
  );
}

async function clearLocalAuthSession() {
  await clearSupabaseAuthStorage(supabaseAuthStorageKey);
}

// Inicializa a sessão e descarta tokens locais revogados ou antigos.
export async function initializeAuth() {
  if (!isSupabaseConfigured) return null;
  try {
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error) {
      await clearLocalAuthSession();
      if (!isInvalidRefreshTokenError(error)) {
        console.warn('[AuthService] Sessão local inválida:', error.message);
      }
      return null;
    }

    return session;

  } catch (err) {
    await clearLocalAuthSession();
    if (!isInvalidRefreshTokenError(err)) {
      console.warn('[AuthService] Erro ao inicializar auth:', err);
    }
    return null;
  }
}

// Login
export async function login(email: string, password: string): Promise<{ session: AuthSession | null; error: string | null }> {
  try {
    if (!isSupabaseConfigured) {
      return { session: null, error: 'Supabase nao configurado. Verifique as variaveis publicas do ambiente.' };
    }
    const normalizedEmail = email.trim().toLowerCase();
    
    // 1. Autenticar via Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authError) {
      return { session: null, error: mapAuthErrorMessage(authError.message) };
    }

    if (!authData.user) {
      return { session: null, error: 'Usuário não autenticado.' };
    }

    // 2. Buscar perfil em hub.usuarios
    const perfil = await fetchUserProfile(normalizedEmail);

    if (!perfil) {
      await supabase.auth.signOut();
      return { 
        session: null, 
        error: 'Perfil não encontrado em hub.usuarios.' 
      };
    }

    // 3. Verificar se está ativo
    if (perfil.status !== 'ativo') {
      await supabase.auth.signOut();
      return { 
        session: null, 
        error: perfil.status === 'bloqueado' 
          ? 'Sua conta está bloqueada. Contate o administrador.' 
          : 'Sua conta está inativa. Contate o administrador.'
      };
    }

    // 4. Buscar aplicações liberadas em hub.usuario_aplicacoes
    const aplicacoes = await fetchUserApplications(authData.user.id);

    return {
      session: {
        userId: authData.user.id,
        email: authData.user.email ?? normalizedEmail,
        perfil,
        aplicacoes: aplicacoes ?? [],
      },
      error: null,
    };
  } catch (err: any) {
    console.error('[AuthService] Erro no login:', err);
    return { session: null, error: 'Erro inesperado ao realizar login.' };
  }
}

export async function resetPasswordForEmail(email: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) {
    return { error: 'Supabase nao configurado. Verifique as variaveis publicas do ambiente.' };
  }
  const normalizedEmail = email.trim().toLowerCase();
  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo: getPasswordRecoveryRedirectUrl(),
  });

  return {
    error: error ? 'Nao foi possivel enviar o link agora. Tente novamente em alguns minutos.' : null,
  };
}

export async function updatePassword(password: string): Promise<{ error: string | null }> {
  if (!isPasswordRecoveryReady()) {
    return { error: 'Abra esta tela pelo link de recuperacao enviado por e-mail.' };
  }
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    clearPasswordRecoveryState();
    return { error: 'A sessao de recuperacao expirou. Solicite um novo link.' };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (!error) {
    await supabase.auth.signOut({ scope: 'local' });
    clearPasswordRecoveryState();
  }

  return {
    error: error ? mapAuthErrorMessage(error.message) : null,
  };
}

// Logout
export async function logout() {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) await clearLocalAuthSession();
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) return null;

  const userEmail = data.session.user.email;
  if (!userEmail) return null;

  const perfil = await fetchUserProfile(userEmail);
  if (!perfil) return null;

  const aplicacoes = await fetchUserApplications(data.session.user.id);

  return {
    userId: data.session.user.id,
    email: data.session.user.email ?? '',
    perfil,
    aplicacoes,
  };
}
