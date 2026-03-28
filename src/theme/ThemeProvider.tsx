import React, { createContext, useContext, useMemo, useState } from "react";
import { lightTheme, darkTheme, type Theme } from "./tokens";

type ThemeMode = "light" | "dark" | "system";

interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");

  // TODO: hook into Appearance.getColorScheme() for "system" mode
  const isDark = mode === "dark";
  const theme = useMemo(() => (isDark ? darkTheme : lightTheme), [isDark]);

  return (
    <ThemeContext.Provider value={{ theme, mode, setMode, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

// Shorthand for just the theme object
export function useColors() {
  return useTheme().theme.colors;
}

export function useSpacing() {
  return useTheme().theme.spacing;
}
