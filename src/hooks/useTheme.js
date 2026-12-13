import { useCallback, useEffect, useState } from 'react';
import { readStorage, writeStorage, STORAGE_KEYS } from '../utils/storage.js';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function systemPrefersDark() {
  return typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches;
}

function getInitialTheme() {
  const saved = readStorage(STORAGE_KEYS.theme);
  if (saved === 'dark' || saved === 'light') return saved;
  return systemPrefersDark() ? 'dark' : 'light';
}

/**
 * Light/dark theme using Tailwind's class strategy.
 * - First visit: follows the OS preference (and keeps following it live).
 * - After the user toggles: their choice is saved and wins from then on.
 */
export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  // Reflect the theme on <html> so `dark:` utilities and native controls switch.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, [theme]);

  // Follow OS changes only while the user hasn't chosen explicitly.
  useEffect(() => {
    const media = window.matchMedia?.(DARK_QUERY);
    if (!media) return undefined;
    const handleChange = (event) => {
      if (!readStorage(STORAGE_KEYS.theme)) setTheme(event.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      writeStorage(STORAGE_KEYS.theme, next); // idempotent, safe under StrictMode
      return next;
    });
  }, []);

  return { theme, isDark: theme === 'dark', toggleTheme };
}
