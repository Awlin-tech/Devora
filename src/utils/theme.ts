export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'devora_theme';

export interface ThemeStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ThemeRootElementLike {
  classList: {
    add(token: string): void;
    remove(token: string): void;
  };
  style: {
    colorScheme: string;
  };
  dataset?: Record<string, string | undefined>;
}

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark';
}

export function nextThemeMode(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}

export function readStoredTheme(storage?: ThemeStorageLike | null): ThemeMode {
  if (!storage) return 'light';
  try {
    const saved = storage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(saved) ? saved : 'light';
  } catch {
    return 'light';
  }
}

export function applyThemeMode(
  mode: ThemeMode,
  root?: ThemeRootElementLike | null,
  storage?: ThemeStorageLike | null
): void {
  if (root) {
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = mode;
    if (root.dataset) {
      root.dataset.theme = mode;
    }
  }

  if (storage) {
    try {
      storage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage write restrictions (e.g. private browsing / quota)
    }
  }
}
