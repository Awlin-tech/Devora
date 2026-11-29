import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import {
  THEME_STORAGE_KEY,
  applyThemeMode,
  isThemeMode,
  nextThemeMode,
  readStoredTheme,
  type ThemeMode,
} from '../utils/theme';

export type { ThemeMode };

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSafeLocalStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function getSafeRoot(): HTMLElement | null {
  return typeof document !== 'undefined' ? document.documentElement : null;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() =>
    readStoredTheme(getSafeLocalStorage())
  );

  useLayoutEffect(() => {
    applyThemeMode(theme, getSafeRoot(), getSafeLocalStorage());
  }, [theme]);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === THEME_STORAGE_KEY && isThemeMode(event.newValue)) {
        applyThemeMode(event.newValue, getSafeRoot(), null);
        setThemeState(event.newValue);
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    applyThemeMode(mode, getSafeRoot(), getSafeLocalStorage());
    setThemeState(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = nextThemeMode(prev);
      applyThemeMode(next, getSafeRoot(), getSafeLocalStorage());
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
