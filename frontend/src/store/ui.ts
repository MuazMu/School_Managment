import { create } from 'zustand'

interface UIState {
  sidebarOpen: boolean
  mobileMenuOpen: boolean
  theme: 'light'
  notifications: Array<{
    id: string
    title: string
    message: string
    type: 'info' | 'success' | 'warning' | 'error'
    timestamp: Date
    read: boolean
  }>
  loading: Record<string, boolean>
}

interface UIStore extends UIState {
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  toggleMobileMenu: () => void
  setMobileMenuOpen: (open: boolean) => void
  setTheme: (theme: 'light') => void
  addNotification: (notification: Omit<UIState['notifications'][0], 'id' | 'timestamp' | 'read'>) => void
  markNotificationRead: (id: string) => void
  removeNotification: (id: string) => void
  clearNotifications: () => void
  setLoading: (key: string, loading: boolean) => void
  getLoading: (key: string) => boolean
}

export const useUIStore = create<UIStore>((set, get) => ({
  sidebarOpen: true,
  mobileMenuOpen: false,
  theme: 'light',
  notifications: [],
  loading: {},

  toggleSidebar: () => {
    set((state) => ({ sidebarOpen: !state.sidebarOpen }))
  },

  setSidebarOpen: (open: boolean) => {
    set({ sidebarOpen: open })
  },

  toggleMobileMenu: () => {
    set((state) => ({ mobileMenuOpen: !state.mobileMenuOpen }))
  },

  setMobileMenuOpen: (open: boolean) => {
    set({ mobileMenuOpen: open })
  },

  setTheme: (theme: 'light') => {
    set({ theme })
  },

  addNotification: (notification) => {
    const newNotification = {
      ...notification,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      read: false,
    }
    set((state) => ({
      notifications: [newNotification, ...state.notifications],
    }))
  },

  markNotificationRead: (id: string) => {
    set((state) => ({
      notifications: state.notifications.map((notif) =>
        notif.id === id ? { ...notif, read: true } : notif
      ),
    }))
  },

  removeNotification: (id: string) => {
    set((state) => ({
      notifications: state.notifications.filter((notif) => notif.id !== id),
    }))
  },

  clearNotifications: () => {
    set({ notifications: [] })
  },

  setLoading: (key: string, loading: boolean) => {
    set((state) => ({
      loading: { ...state.loading, [key]: loading },
    }))
  },

  getLoading: (key: string) => {
    return get().loading[key] || false
  },
}))