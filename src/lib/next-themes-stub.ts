
"use client";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return children as React.ReactElement;
}

export function useTheme() {
  return { theme: "dark", setTheme: () => { }, resolvedTheme: "dark", themes: ["dark", "light"], systemTheme: "dark" };
}
