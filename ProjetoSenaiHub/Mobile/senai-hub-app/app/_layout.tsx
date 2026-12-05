import { Stack } from 'expo-router';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ChatbotPortal } from '@/components/chatbot';
import { LoadingState } from '@/components/common/VisualPrimitives';
import { ConfirmDialogProvider } from '@/hooks/useConfirmDialog';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useAppStore } from '@/stores/app.store';
import { useAuthStore } from '@/stores/auth.store';
import { startStudentGeofence } from '@/tasks/geofenceTask';
import { supabase } from '@/lib/supabase';
import {
  handlePasswordRecoveryUrl,
  isPasswordRecoveryActive,
  markPasswordRecoveryReady,
} from '@/lib/auth-recovery';
import { getCurrentSession } from '@/services/auth.service';

export default function RootLayout() {
  const { hydrate, isInitialized, session, setSession } = useAuthStore();
  const { hydratePreferences, preferencesInitialized } = useAppStore();
  const theme = useThemeColors();

  useEffect(() => {
    let active = true;
    const authSubscription = supabase.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        markPasswordRecoveryReady();
        setSession(null);
        return;
      }
      if (event === 'SIGNED_OUT') {
        setSession(null);
        return;
      }
      if (isPasswordRecoveryActive()) {
        setSession(null);
        return;
      }
      if (['SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED'].includes(event)) {
        setTimeout(() => {
          if (!active) return;
          getCurrentSession()
            .then((nextSession) => {
              if (active) setSession(nextSession);
            })
            .catch(() => {
              if (active) setSession(null);
            });
        }, 0);
      }
    });

    const processUrl = (url: string | null) => {
      if (!url) return;
      handlePasswordRecoveryUrl(url).catch(() => undefined);
    };
    const linkingSubscription = Linking.addEventListener('url', ({ url }) => processUrl(url));

    hydrate();
    Linking.getInitialURL().then(processUrl).catch(() => undefined);

    return () => {
      active = false;
      authSubscription.data.subscription.unsubscribe();
      linkingSubscription.remove();
    };
  }, [hydrate, setSession]);

  useEffect(() => {
    hydratePreferences();
  }, [hydratePreferences]);

  useEffect(() => {
    startStudentGeofence(session).catch((error) => {
      console.warn('[Geofence] Nao foi possivel iniciar o monitoramento:', error);
    });
  }, [session]);

  if (!isInitialized || !preferencesInitialized) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.appBackground }}>
            <LoadingState label="Preparando o SENAI Hub..." />
          </View>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ConfirmDialogProvider>
          <View style={{ flex: 1, position: 'relative' }}>
            <Stack
              screenOptions={{
                headerShown: false,
                animation: 'fade_from_bottom',
                contentStyle: { backgroundColor: theme.appBackground },
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="login" />
              <Stack.Screen name="recuperar-senha" />
              <Stack.Screen name="redefinir-senha" />
              <Stack.Screen name="hub" />
              <Stack.Screen name="connect" />
              <Stack.Screen name="grid" />
              <Stack.Screen name="safe" />
              <Stack.Screen name="aluno" />
              <Stack.Screen name="perfil" />
            </Stack>
            <ChatbotPortal />
          </View>
          <StatusBar style="light" />
        </ConfirmDialogProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
