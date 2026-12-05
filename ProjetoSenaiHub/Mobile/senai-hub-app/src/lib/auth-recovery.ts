import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import {
  claimPasswordRecoveryCode,
  parsePasswordRecoveryUrl,
  releasePasswordRecoveryCode,
} from '@/lib/auth-recovery-url';
import { usePasswordRecoveryStore } from '@/stores/password-recovery.store';

const RECOVERY_ROUTE = 'redefinir-senha';

export function getPasswordRecoveryRedirectUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return new URL(`/${RECOVERY_ROUTE}`, window.location.origin).toString();
  }
  return Linking.createURL(RECOVERY_ROUTE);
}

export function isPasswordRecoveryReady() {
  return usePasswordRecoveryStore.getState().status === 'ready';
}

export function isPasswordRecoveryActive() {
  return ['exchanging', 'ready'].includes(usePasswordRecoveryStore.getState().status);
}

export function markPasswordRecoveryReady() {
  usePasswordRecoveryStore.getState().setReady();
}

export function clearPasswordRecoveryState() {
  usePasswordRecoveryStore.getState().reset();
}

export async function handlePasswordRecoveryUrl(url: string) {
  const context =
    Platform.OS === 'web'
      ? { platform: 'web' as const, webOrigin: typeof window === 'undefined' ? '' : window.location.origin }
      : { platform: 'native' as const, allowDevelopmentSchemes: __DEV__ };
  const result = parsePasswordRecoveryUrl(url, context);

  if (result.kind === 'not_recovery') return false;
  if (result.kind === 'untrusted') {
    usePasswordRecoveryStore.getState().setError('Link de recuperacao invalido para este aplicativo.');
    return true;
  }
  if (result.kind === 'provider_error') {
    usePasswordRecoveryStore.getState().setError(
      result.description ?? 'O link de recuperacao expirou ou ja foi usado.'
    );
    return true;
  }
  if (result.kind === 'missing_code') {
    usePasswordRecoveryStore.getState().setError('Abra esta tela pelo link de recuperacao enviado por e-mail.');
    return true;
  }
  if (!claimPasswordRecoveryCode(result.code)) return true;

  usePasswordRecoveryStore.getState().setExchanging();
  const { error } = await supabase.auth.exchangeCodeForSession(result.code);
  if (error) {
    releasePasswordRecoveryCode(result.code);
    usePasswordRecoveryStore.getState().setError('O link de recuperacao expirou ou ja foi usado. Solicite um novo link.');
    return true;
  }

  usePasswordRecoveryStore.getState().setReady();
  return true;
}
