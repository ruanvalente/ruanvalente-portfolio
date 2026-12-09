"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { getThemeColorMetas, THEME_COOKIE, type Theme } from "@/lib/theme";

type ThemeContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function syncThemeColor(theme: Theme) {
  const existing = Array.from(
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
  );
  const themeColors = getThemeColorMetas(theme);
  const entries: Array<{ media?: string; color: string }> =
    typeof themeColors === "string" ? [{ color: themeColors }] : themeColors;
  const retained = new Set<HTMLMetaElement>();

  for (const entry of entries) {
    let meta = existing.find(
      (candidate) => candidate.getAttribute("media") === (entry.media ?? null)
    );

    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.append(meta);
    }

    if (entry.media) {
      // setAttribute: HTMLMetaElement has no `media` IDL attribute, so
      // assigning meta.media would only set an expando property.
      meta.setAttribute("media", entry.media);
    } else {
      meta.removeAttribute("media");
    }

    meta.content = entry.color;
    retained.add(meta);
  }

  existing
    .filter((meta) => !retained.has(meta))
    .forEach((meta) => meta.remove());
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  syncThemeColor(theme);
}

export function ThemeProvider({
  children,
  initialTheme,
}: {
  children: ReactNode;
  initialTheme: Theme;
}) {
  const [theme, setThemeState] = useState<Theme>(initialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setTheme = (newTheme: Theme) => {
    document.cookie = `${THEME_COOKIE}=${newTheme}; path=/; max-age=31536000; samesite=lax`;
    applyTheme(newTheme);
    setThemeState(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
