import { getAccounts, saveAccounts, storageKey } from "../lib/storage";
import type { Account } from "../types";

export function register(email: string, password: string): boolean {
  const accounts = getAccounts();
  if (accounts.find(a => a.email === email)) return false;
  const id = crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  accounts.push({ id, email, password });
  saveAccounts(accounts);
  localStorage.setItem("sf_session", id);
  localStorage.setItem("sf_user_email", email);
  return true;
}

export function login(email: string, password: string): boolean {
  const accounts = getAccounts();
  const account = accounts.find(a => a.email === email && a.password === password);
  if (!account) return false;
  localStorage.setItem("sf_session", account.id);
  localStorage.setItem("sf_user_email", email);
  const pairs: [string, string][] = [["sf_player","player"],["sf_template","template"],["sf_coaches","coaches"],["sf_tracking","tracking"],["sf_gmail_user","gmail_user"],["sf_gmail_pass","gmail_pass"]];
  for (const [oldKey, base] of pairs) {
    const newKey = storageKey(base);
    if (localStorage.getItem(oldKey) && !localStorage.getItem(newKey)) localStorage.setItem(newKey, localStorage.getItem(oldKey)!);
  }
  return true;
}

export function logout() {
  localStorage.removeItem("sf_session");
  localStorage.removeItem("sf_user_email");
}

export function currentUserId(): string | null {
  return localStorage.getItem("sf_session");
}
