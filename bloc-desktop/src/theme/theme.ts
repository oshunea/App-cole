export type ThemeChoice = 'dark' | 'light' | 'system';
const KEY = 'bloc.theme';

/** Sombre par défaut ; « system » suit le réglage Windows. */
export function loadTheme(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'dark' || v === 'light' || v === 'system') return v;
  } catch { /* stockage indisponible */ }
  return 'dark';
}

export function applyTheme(choice: ThemeChoice): void {
  const resolved =
    choice === 'system'
      ? matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      : choice;
  document.documentElement.dataset.theme = resolved;
  try { localStorage.setItem(KEY, choice); } catch { /* ignoré */ }
}
