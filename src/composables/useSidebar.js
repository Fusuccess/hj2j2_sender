import { ref } from 'vue'

const STORAGE_KEY = 'hj212-sidebar-collapsed'
const collapsed = ref(readStored())

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function persist(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value ? '1' : '0')
  } catch {
    /* ignore */
  }
}

function toggleCollapsed() {
  collapsed.value = !collapsed.value
  persist(collapsed.value)
}

function setCollapsed(value) {
  collapsed.value = !!value
  persist(collapsed.value)
}

export function useSidebar() {
  return { collapsed, toggleCollapsed, setCollapsed }
}
