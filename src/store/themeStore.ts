import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'default' | 'green' | 'blue' | 'red'
export type ColorScheme = 'light' | 'dark'

interface ThemeState {
  theme: Theme
  colorScheme: ColorScheme
  setTheme: (t: Theme) => void
  setColorScheme: (scheme: ColorScheme) => void
  toggleColorScheme: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'default',
      colorScheme: 'light',
      setTheme: (t) => set({ theme: t }),
      setColorScheme: (scheme) => set({ colorScheme: scheme }),
      toggleColorScheme: () =>
        set({ colorScheme: get().colorScheme === 'dark' ? 'light' : 'dark' }),
    }),
    {
      name: 'KingFisher Tech-theme',
      migrate: (persisted) => {
        const state = (persisted ?? {}) as Partial<ThemeState>
        return {
          theme: state.theme === 'green' || state.theme === 'blue' || state.theme === 'red'
            ? state.theme
            : 'default',
          colorScheme: state.colorScheme === 'dark' ? 'dark' : 'light',
        }
      },
      version: 2,
    },
  ),
)
