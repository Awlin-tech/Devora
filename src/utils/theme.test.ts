import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_STORAGE_KEY,
  applyThemeMode,
  nextThemeMode,
  readStoredTheme,
  type ThemeRootElementLike,
  type ThemeStorageLike,
} from './theme';

function createMockStorage(initial: Record<string, string> = {}): ThemeStorageLike & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key: string, value: string) {
      data[key] = value;
    },
  };
}

function createMockRoot(initialClasses: string[] = []): ThemeRootElementLike & {
  classes: Set<string>;
} {
  const classes = new Set<string>(initialClasses);
  return {
    classes,
    classList: {
      add(token: string) {
        classes.add(token);
      },
      remove(token: string) {
        classes.delete(token);
      },
    },
    style: {
      colorScheme: '',
    },
    dataset: {},
  };
}

test('readStoredTheme reads valid stored modes and falls back to light safely', () => {
  assert.equal(readStoredTheme(createMockStorage({ [THEME_STORAGE_KEY]: 'dark' })), 'dark');
  assert.equal(readStoredTheme(createMockStorage({ [THEME_STORAGE_KEY]: 'light' })), 'light');
  assert.equal(readStoredTheme(createMockStorage({ [THEME_STORAGE_KEY]: 'invalid' })), 'light');
  assert.equal(readStoredTheme(createMockStorage()), 'light');
  assert.equal(
    readStoredTheme({
      getItem() {
        throw new Error('Blocked');
      },
      setItem() {},
    }),
    'light'
  );
});

test('applyThemeMode toggles dark class, sets colorScheme/dataset, and persists localStorage', () => {
  const root = createMockRoot();
  const storage = createMockStorage();

  applyThemeMode('dark', root, storage);
  assert.equal(root.classes.has('dark'), true);
  assert.equal(root.style.colorScheme, 'dark');
  assert.equal(root.dataset?.theme, 'dark');
  assert.equal(storage.data[THEME_STORAGE_KEY], 'dark');

  applyThemeMode('light', root, storage);
  assert.equal(root.classes.has('dark'), false);
  assert.equal(root.style.colorScheme, 'light');
  assert.equal(root.dataset?.theme, 'light');
  assert.equal(storage.data[THEME_STORAGE_KEY], 'light');
});

test('nextThemeMode alternates between light and dark', () => {
  assert.equal(nextThemeMode('light'), 'dark');
  assert.equal(nextThemeMode('dark'), 'light');
});
