import { createContext, useContext } from 'react'

interface SidebarValue {
  collapsed: boolean
  toggle: () => void
}

export const SidebarContext = createContext<SidebarValue | null>(null)

export function useSidebar(): SidebarValue {
  const ctx = useContext(SidebarContext)
  if (!ctx) throw new Error('useSidebar harus dipakai di dalam SidebarContext')
  return ctx
}
