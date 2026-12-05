import { create } from 'zustand';
import type { AuthSession } from '@/types/auth.types';
import * as authService from '@/services/auth.service';
import { stopStudentGeofence } from '@/tasks/geofenceTask';

interface AuthState {
  session: AuthSession | null;
  isLoading: boolean;
  isInitialized: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  setSession: (session: AuthSession | null) => void;
}

const AUTH_HYDRATION_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(message)), timeoutMs);
    }),
  ]);
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  isLoading: false,
  isInitialized: false,

  setSession: (session) => set({ session }),

  login: async (email, password) => {
    set({ isLoading: true });
    const { session, error } = await authService.login(email, password);
    set({ session, isLoading: false });
    return error;
  },

  logout: async () => {
    await stopStudentGeofence();
    await authService.logout();
    set({ session: null });
  },

  hydrate: async () => {
    try {
      set({ isLoading: true });
      const session = await withTimeout(
        authService.initializeAuth(),
        AUTH_HYDRATION_TIMEOUT_MS,
        'Tempo limite ao restaurar a sessao.'
      );
      if (session) {
        const fullSession = await withTimeout(
          authService.getCurrentSession(),
          AUTH_HYDRATION_TIMEOUT_MS,
          'Tempo limite ao carregar o perfil.'
        );
        set({ session: fullSession, isLoading: false, isInitialized: true });
      } else {
        set({ session: null, isLoading: false, isInitialized: true });
      }
    } catch (error) {
      console.error('[AuthStore] Erro ao inicializar sessão:', error);
      set({ session: null, isLoading: false, isInitialized: true });
    }
  },
}));
