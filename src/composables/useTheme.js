import { ref } from 'vue'

const STORAGE_KEY = 'hj212-theme'
const theme = ref(readStoredTheme())

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'dark' || stored === 'light') return stored
  } catch {
    /* ignore */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(value) {
  document.documentElement.classList.toggle('dark', value === 'dark')
  document.documentElement.dataset.theme = value
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    /* ignore */
  }
}

function initTheme() {
  applyTheme(theme.value)
}

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  applyTheme(theme.value)
}

function setTheme(value) {
  if (value !== 'light' && value !== 'dark') return
  theme.value = value
  applyTheme(value)
}

export function useTheme() {
  return { theme, toggleTheme, setTheme, initTheme }
}
