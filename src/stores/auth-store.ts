import { create } from "zustand";

interface AuthState {
  isLoggedIn: boolean;
  userEmail: string;
  login: (email: string) => void;
  logout: () => void;
  init: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isLoggedIn: false,
  userEmail: "",
  login: (email: string) => set({ isLoggedIn: true, userEmail: email }),
  logout: () => {
    localStorage.removeItem("sf_session");
    localStorage.removeItem("sf_user_email");
    set({ isLoggedIn: false, userEmail: "" });
  },
  init: () => {
    const session = localStorage.getItem("sf_session");
    const email = localStorage.getItem("sf_user_email");
    if (session && email) set({ isLoggedIn: true, userEmail: email });
  },
}));
