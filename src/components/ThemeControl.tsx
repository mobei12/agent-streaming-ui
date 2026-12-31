import { useEffect, useState } from 'react'
import { applyTheme, readStoredTheme, type ThemePreference } from '../lib/theme'

export function ThemeControl() {
  const [preference, setPreference] = useState<ThemePreference>(() =>
    typeof document === 'undefined' ? 'light dark' : readStoredTheme(),
  )

  useEffect(() => {
    applyTheme(preference)
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'color-scheme') setPreference(readStoredTheme())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [preference])

  return (
    <label className="theme-control">
      <span className="visually-hidden">配色</span>
      <select
        value={preference}
        onChange={(event) => setPreference(event.target.value as ThemePreference)}
        aria-label="配色方案"
      >
        <option value="light dark">系统</option>
        <option value="light">浅色</option>
        <option value="dark">深色</option>
      </select>
    </label>
  )
}
