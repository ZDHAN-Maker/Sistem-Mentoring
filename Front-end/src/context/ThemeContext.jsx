import React, { useEffect, useState } from "react";
import { ACCENT_PRESETS, ThemeContext } from "./useTheme";

const THEME_STORAGE_KEY = "maccalos_console_theme_v2";
const ACCENT_STORAGE_KEY = "maccalos_accent";

function resolveInitialTheme() {
  if (typeof window === "undefined") return "dark";
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return "dark";
}

function resolveInitialAccent() {
  if (typeof window === "undefined") return "gold";
  const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY);
  if (ACCENT_PRESETS.some((p) => p.id === saved)) return saved;
  return "gold";
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(resolveInitialTheme);
  const [accent, setAccentState] = useState(resolveInitialAccent);

  const accentObj =
    ACCENT_PRESETS.find((p) => p.id === accent) || ACCENT_PRESETS[0];

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.accent = accentObj.id;
    root.style.setProperty("--maccalos-accent", accentObj.hex);
    root.style.setProperty("--maccalos-accent-hover", accentObj.hover);
    root.style.setProperty("--maccalos-accent-soft", accentObj.soft);
    root.style.setProperty("--maccalos-accent-border", accentObj.border);
    root.style.setProperty("--maccalos-accent-glow", accentObj.glow);
    root.style.setProperty("--maccalos-accent-fg", accentObj.fg);
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEY, accentObj.id);
    } catch {
      // ignore storage errors
    }
  }, [accentObj]);

  const setTheme = (next) => {
    setThemeState(next === "light" ? "light" : "dark");
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const setAccent = (nextId) => {
    if (ACCENT_PRESETS.some((p) => p.id === nextId)) {
      setAccentState(nextId);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === "dark",
        accent,
        accentObj,
        toggleTheme,
        setTheme,
        setAccent,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
