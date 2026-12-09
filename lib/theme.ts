export type Theme = "system" | "dark" | "light";
export type ResolvedTheme = Exclude<Theme, "system">;

export const THEME_COOKIE = "theme";

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  dark: "#101010",
  light: "#faf8f5",
};

export function getThemeColorMetas(
  theme: Theme
): string | Array<{ media: string; color: string }> {
  if (theme === "system") {
    return [
      { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
      { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
    ];
  }
  return THEME_COLORS[theme];
}

export function getTheme(value?: string): Theme {
  return isTheme(value) ? value : "system";
}

export function isTheme(value: string | undefined): value is Theme {
  return value === "system" || value === "dark" || value === "light";
}
