export type Theme = "system" | "dark" | "light";
export type ResolvedTheme = Exclude<Theme, "system">;

export const THEME_COOKIE = "theme";

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  dark: "#101010",
  light: "#faf8f5",
};

export function getTheme(value?: string): Theme {
  return isTheme(value) ? value : "system";
}

export function isTheme(value: string | undefined): value is Theme {
  return value === "system" || value === "dark" || value === "light";
}
