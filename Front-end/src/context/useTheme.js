import { createContext, useContext } from "react";

export const ACCENT_PRESETS = [
  {
    id: "gold",
    label: "Sovereign Gold",
    hex: "#F4B840",
    hover: "#EAB308",
    soft: "rgba(244, 184, 64, 0.14)",
    border: "rgba(244, 184, 64, 0.34)",
    glow: "rgba(244, 184, 64, 0.28)",
    fg: "#0B0C0E",
  },
  {
    id: "orange",
    label: "Volt Orange",
    hex: "#F97316",
    hover: "#EA580C",
    soft: "rgba(249, 115, 22, 0.15)",
    border: "rgba(249, 115, 22, 0.36)",
    glow: "rgba(249, 115, 22, 0.30)",
    fg: "#0B0C0E",
  },
  {
    id: "violet",
    label: "Electric Violet",
    hex: "#8B5CF6",
    hover: "#7C3AED",
    soft: "rgba(139, 92, 246, 0.16)",
    border: "rgba(139, 92, 246, 0.36)",
    glow: "rgba(139, 92, 246, 0.30)",
    fg: "#FFFFFF",
  },
  {
    id: "cyan",
    label: "Pulse Cyan",
    hex: "#06B6D4",
    hover: "#0891B2",
    soft: "rgba(6, 182, 212, 0.15)",
    border: "rgba(6, 182, 212, 0.35)",
    glow: "rgba(6, 182, 212, 0.28)",
    fg: "#0B0C0E",
  },
  {
    id: "crimson",
    label: "Signal Crimson",
    hex: "#EF4444",
    hover: "#DC2626",
    soft: "rgba(239, 68, 68, 0.15)",
    border: "rgba(239, 68, 68, 0.35)",
    glow: "rgba(239, 68, 68, 0.28)",
    fg: "#FFFFFF",
  },
];

export const ThemeContext = createContext({
  theme: "dark",
  isDark: true,
  accent: "gold",
  accentObj: ACCENT_PRESETS[0],
  toggleTheme: () => {},
  setTheme: () => {},
  setAccent: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}
