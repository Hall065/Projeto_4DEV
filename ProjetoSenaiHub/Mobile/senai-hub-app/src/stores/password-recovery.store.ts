import { create } from 'zustand';

export type PasswordRecoveryStatus = 'idle' | 'exchanging' | 'ready' | 'error';

type PasswordRecoveryState = {
  status: PasswordRecoveryStatus;
  error: string | null;
  setExchanging: () => void;
  setReady: () => void;
  setError: (error: string) => void;
  reset: () => void;
};

export const usePasswordRecoveryStore = create<PasswordRecoveryState>((set) => ({
  status: 'idle',
  error: null,
  setExchanging: () => set({ status: 'exchanging', error: null }),
  setReady: () => set({ status: 'ready', error: null }),
  setError: (error) => set({ status: 'error', error }),
  reset: () => set({ status: 'idle', error: null }),
}));
