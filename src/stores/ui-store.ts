import { create } from "zustand";
import type { Page } from "../types";

interface UIState {
  currentPage: Page;
  setPage: (page: Page) => void;
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  showAddProgram: boolean;
  setShowAddProgram: (show: boolean) => void;
  composeEmailCoach: string | null;
  setComposeEmailCoach: (id: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  currentPage: "dashboard",
  setPage: (page) => set({ currentPage: page }),
  sidebarOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  searchQuery: "",
  setSearchQuery: (q) => set({ searchQuery: q }),
  showAddProgram: false,
  setShowAddProgram: (show) => set({ showAddProgram: show }),
  composeEmailCoach: null,
  setComposeEmailCoach: (id) => set({ composeEmailCoach: id }),
}));
