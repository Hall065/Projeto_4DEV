import { create } from 'zustand';
import { safeService } from '@/services/safe.service';
import { useAuthStore } from '@/stores/auth.store';
import type {
  SafeAuthorization,
  SafeAuthorizationInput,
  SafeAuthorizationStatus,
  SafeDashboard,
  SafeStudent,
} from '@/types/safe.types';

interface SafeState {
  dashboard: SafeDashboard | null;
  dashboardLoading: boolean;
  dashboardError: string | null;
  authorizations: SafeAuthorization[];
  students: SafeStudent[];
  loading: boolean;
  loadingMore: boolean;
  hasMoreAuthorizations: boolean;
  authorizationPage: number;
  authorizationRequest: number;
  authorizationFilters?: { status?: SafeAuthorizationStatus; search?: string };
  submittingId: string | null;
  error: string | null;
  loadDashboard: () => Promise<void>;
  loadAuthorizations: (filters?: { status?: SafeAuthorizationStatus; search?: string }) => Promise<void>;
  loadMoreAuthorizations: () => Promise<void>;
  loadStudents: (search?: string) => Promise<void>;
  createAuthorization: (input: SafeAuthorizationInput) => Promise<void>;
  decideAsProfessor: (id: string, approve: boolean) => Promise<boolean>;
  decideAsPortaria: (id: string, approve: boolean) => Promise<boolean>;
  clearError: () => void;
}

function message(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) return String((error as { message?: unknown }).message ?? '');
  return 'Nao foi possivel concluir a operacao do Safe.';
}

let sessionRevision = 0;

export const useSafeStore = create<SafeState>((set, get) => {
  async function decide(
    id: string,
    approve: boolean,
    status: SafeAuthorizationStatus,
    submit: (id: string, approve: boolean) => Promise<SafeAuthorization>
  ) {
    const current = get();
    if (current.submittingId || current.loading || current.loadingMore || current.error ||
      current.authorizationFilters?.status !== status ||
      !current.authorizations.some((item) => item.id === id && item.status === status)) return false;

    set({ submittingId: id, error: null });
    const revision = sessionRevision;
    try {
      await submit(id, approve);
      if (revision !== sessionRevision) return false;
      set((state) => ({ authorizations: state.authorizations.filter((item) => item.id !== id) }));
      if (get().authorizationFilters?.status === status) await get().loadAuthorizations({ status });
      return revision === sessionRevision;
    } catch {
      if (revision === sessionRevision && get().authorizationFilters?.status === status) {
        set({ error: 'Não foi possível confirmar a decisão. Atualize a fila para verificar a situação antes de repetir.' });
      }
      return false;
    } finally {
      if (revision === sessionRevision) set({ submittingId: null });
    }
  }

  return {
    dashboard: null,
    dashboardLoading: false,
    dashboardError: null,
    authorizations: [],
    students: [],
    loading: false,
    loadingMore: false,
    hasMoreAuthorizations: false,
    authorizationPage: 0,
    authorizationRequest: 0,
    authorizationFilters: undefined,
    submittingId: null,
    error: null,

    loadDashboard: async () => {
      const revision = sessionRevision;
      set({ dashboardLoading: true, dashboardError: null });
      try {
        const dashboard = await safeService.getDashboard();
        if (revision === sessionRevision) set({ dashboard });
      } catch (error) {
        if (revision === sessionRevision) set({ dashboardError: message(error) });
      } finally {
        if (revision === sessionRevision) set({ dashboardLoading: false });
      }
    },

    loadAuthorizations: async (filters) => {
      const state = get();
      const request = state.authorizationRequest + 1;
      const sameFilters = state.authorizationFilters?.status === filters?.status &&
        state.authorizationFilters?.search === filters?.search;
      set({
        authorizationRequest: request,
        authorizationFilters: filters,
        loading: true,
        loadingMore: false,
        error: null,
        ...(sameFilters ? {} : { authorizations: [], hasMoreAuthorizations: false, authorizationPage: 0 }),
      });
      try {
        const authorizations = await safeService.listAuthorizations(filters, 0);
        if (get().authorizationRequest !== request) return;
        set({
          authorizations,
          authorizationFilters: filters,
          authorizationPage: 0,
          hasMoreAuthorizations: authorizations.length === 50,
        });
      } catch (error) {
        if (get().authorizationRequest === request) set({ error: message(error) });
      } finally {
        if (get().authorizationRequest === request) set({ loading: false });
      }
    },

    loadMoreAuthorizations: async () => {
      const state = get();
      if (state.loading || state.loadingMore || state.submittingId || state.error || !state.hasMoreAuthorizations) return;
      set({ loadingMore: true, error: null });
      try {
        const nextPage = state.authorizationPage + 1;
        const next = await safeService.listAuthorizations(state.authorizationFilters, nextPage);
        if (get().authorizationRequest !== state.authorizationRequest) return;
        const known = new Set(state.authorizations.map((item) => item.id));
        set({
          authorizations: [...state.authorizations, ...next.filter((item) => !known.has(item.id))],
          authorizationPage: nextPage,
          hasMoreAuthorizations: next.length === 50,
        });
      } catch (error) {
        if (get().authorizationRequest === state.authorizationRequest) set({ error: message(error) });
      } finally {
        if (get().authorizationRequest === state.authorizationRequest) set({ loadingMore: false });
      }
    },

    loadStudents: async (search) => {
      const revision = sessionRevision;
      try {
        const students = await safeService.listStudents(search);
        if (revision === sessionRevision) set({ students });
      } catch (error) {
        if (revision === sessionRevision) set({ error: message(error) });
      }
    },

    createAuthorization: async (input) => {
      const revision = sessionRevision;
      set({ submittingId: 'create', error: null });
      try {
        await safeService.createAuthorization(input);
        if (revision === sessionRevision) {
          await Promise.all([get().loadDashboard(), get().loadAuthorizations()]);
        }
      } catch (error) {
        if (revision === sessionRevision) set({ error: message(error) });
        throw error;
      } finally {
        if (revision === sessionRevision) set({ submittingId: null });
      }
    },

    decideAsProfessor: (id, approve) => decide(id, approve, 'aguardando_professor', safeService.decideAsProfessor),
    decideAsPortaria: (id, approve) => decide(id, approve, 'liberado_portaria', safeService.decideAsPortaria),

    clearError: () => set({ error: null }),
  };
});

useAuthStore.subscribe(({ session }, { session: previous }) => {
  if (session?.userId === previous?.userId && session?.perfil?.tipo === previous?.perfil?.tipo) return;
  sessionRevision += 1;
  useSafeStore.setState((state) => ({
    ...useSafeStore.getInitialState(),
    authorizationRequest: state.authorizationRequest + 1,
  }));
});
