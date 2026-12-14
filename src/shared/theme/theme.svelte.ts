// Light/dark theme: a `data-theme` attribute on <html>, matched by the
// `:root[data-theme="dark"]` overrides in index.css. Runes counterpart of the
// prototype's theme.ts + useTheme.ts.
import { readStorage, writeStorage } from "../data/storage";

export type Theme = "light" | "dark";

const THEME_KEY = "ai_gateway_theme";

function storedTheme(): Theme {
  const raw = readStorage("local", THEME_KEY);
  return raw === "dark" || raw === "light" ? raw : "light";
}

function applyTheme(next: Theme): void {
  document.documentElement.setAttribute("data-theme", next);
}

function createTheme() {
  let value = $state<Theme>(storedTheme());

  return {
    get value(): Theme { return value; },
    set(next: Theme): void {
      value = next;
      writeStorage("local", THEME_KEY, next);
      applyTheme(next);
    },
    // Called in main.ts before mount so the attribute is set before first paint.
    applyStoredTheme(): void {
      applyTheme(value);
    },
  };
}

export const theme = createTheme();
