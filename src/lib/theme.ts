export type ThemePreference = 'light dark' | 'light' | 'dark'

const STORAGE_KEY = 'color-scheme'

export function readStoredTheme(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* ignore blocked storage */
  }
  return 'light dark'
}

export function applyTheme(preference: ThemePreference): void {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) meta.setAttribute('content', preference)
  try {
    if (preference === 'light dark') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, preference)
  } catch {
    /* ignore blocked storage */
  }
}

export function resolvedTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') return preference
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
