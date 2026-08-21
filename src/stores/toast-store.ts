import { create } from "zustand";

export type ToastType = "success" | "error";
export interface Toast { id: number; msg: string; type: ToastType; }

interface ToastState {
  toast: Toast | null;
  hiding: boolean;
  push: (msg: string, type?: ToastType) => void;
  hide: () => void;
  dismiss: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  hiding: false,
  push: (msg, type = "success") => set({ toast: { id: Date.now(), msg, type }, hiding: false }),
  hide: () => set({ hiding: true }),
  dismiss: () => set({ toast: null, hiding: false }),
}));
