import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createTypography,
  DARK_COLORS,
  LIGHT_COLORS,
  ThemeColors,
  ThemeTypography,
} from '../theme/tokens';

export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = '@onestore_theme_mode';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  typography: ThemeTypography;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setModeState(stored);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const isDark =
    mode === 'dark' || (mode === 'system' && systemScheme === 'dark');

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = isDark ? 'light' : 'dark';
    setMode(next);
  }, [isDark, setMode]);

  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;
  const typography = useMemo(() => createTypography(colors), [colors]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark,
      colors,
      typography,
      setMode,
      toggleTheme,
    }),
    [mode, isDark, colors, typography, setMode, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}

/**
 * Memoizes a component stylesheet against the active light/dark theme tokens.
 */
export function useThemedStyles<T>(
  factory: (
    colors: ThemeColors,
    typography: ThemeTypography,
    isDark: boolean
  ) => T
): T {
  const { colors, typography, isDark } = useTheme();
  return useMemo(
    () => factory(colors, typography, isDark),
    [factory, colors, typography, isDark]
  );
}
