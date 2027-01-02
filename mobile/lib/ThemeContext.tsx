import React, { createContext, useContext, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

type Palette = {
  mode: ThemeMode;
  bg: string;
  surface: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
};

const DARK_PALETTE: Palette = {
  mode: 'dark',
  bg: '#020617',
  surface: '#0f172a',
  card: '#0f172a',
  cardAlt: '#1e293b',
  border: '#1e293b',
  text: '#f8fafc',
  textMuted: '#94a3b8',
  accent: '#059669',
  accentSoft: 'rgba(16, 185, 129, 0.14)',
  accentText: '#34d399',
};

const LIGHT_PALETTE: Palette = {
  mode: 'light',
  bg: '#f8fafc',
  surface: '#ffffff',
  card: '#ffffff',
  cardAlt: '#f1f5f9',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  accent: '#059669',
  accentSoft: '#ecfdf5',
  accentText: '#047857',
};

type ThemeCtx = {
  theme: ThemeMode;
  colors: Palette;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeCtx>({
  theme: 'dark',
  colors: DARK_PALETTE,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const colors = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
