"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  THEME_COLORS,
  THEME_COOKIE,
  type ResolvedTheme,
  type Theme,
} from "@/lib/theme";

type ThemeContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const SYSTEM_THEME_COLORS: Array<{
  media: string;
  color: string;
}> = [
  { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
  { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
];

function syncThemeColor(theme: Theme) {
  const existing = Array.from(
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
  );

  if (theme === "system") {
    const retained = new Set<HTMLMetaElement>();

    for (const themeColor of SYSTEM_THEME_COLORS) {
      let meta = existing.find(
        (candidate) => candidate.getAttribute("media") === themeColor.media
      );

      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "theme-color";
        meta.media = themeColor.media;
        document.head.append(meta);
      }

      meta.content = themeColor.color;
      retained.add(meta);
    }

    existing
      .filter((meta) => !retained.has(meta))
      .forEach((meta) => meta.remove());
    return;
  }

  const resolvedTheme: ResolvedTheme = theme;
  const meta = existing[0] ?? document.createElement("meta");
  meta.removeAttribute("media");
  meta.content = THEME_COLORS[resolvedTheme];

  if (!meta.isConnected) {
    document.head.append(meta);
  }

  existing.slice(1).forEach((extra) => extra.remove());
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
