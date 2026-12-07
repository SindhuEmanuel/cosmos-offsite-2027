import { useSyncExternalStore } from 'react';

const KEY = 'cosmos-theme';
const subs = new Set();
const read = () => { try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } };
let theme = read();

export const applyTheme = () => { document.documentElement.dataset.theme = theme; };
export const toggleTheme = () => {
  theme = theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem(KEY, theme); } catch { /* ignore */ }
  applyTheme(); subs.forEach(f => f());
};
export const useTheme = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => theme);
