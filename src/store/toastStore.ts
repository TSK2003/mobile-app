import { create } from 'zustand';
import { InAppToast } from '@/types';

interface ToastState {
  currentToast: InAppToast | null;
  showToast: (toast: Omit<InAppToast, 'id'>) => void;
  dismissToast: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  currentToast: null,
  showToast: (toast) =>
    set({
      currentToast: {
        ...toast,
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      },
    }),
  dismissToast: () => set({ currentToast: null }),
}));
