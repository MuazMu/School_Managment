import { useAuthStore } from '@/store/auth'
import { apiClient } from '@/lib/api'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

export interface DashboardStats {
  totalStudents: number
  totalTeachers: number
  monthlyRevenue: number
  attendanceRate: number
  systemUptime: number
}

export interface DashboardModule {
  id: string
  title: string
  description: string
  stats: {
    value: string
    label: string
    trend: string
  }
}

export interface QuickAction {
  id: string
  title: string
  icon: string
  link: string
}

export interface Notification {
  id: string
  type: 'info' | 'warning' | 'error' | 'success'
  title: string
  message: string
  timestamp: string
  read: boolean
  priority: 'low' | 'medium' | 'high'
}

class DashboardService {
  private getAuthHeaders() {
    const token = useAuthStore.getState().token
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }

  async fetchDashboardData(userRole: string): Promise<any> {
    try {
      let endpoint = '/dashboard/summary'

      // Use role-specific endpoint based on user role
      switch (userRole) {
        case 'super_admin':
        case 'admin':
          endpoint = '/dashboard/admin'
          break
        case 'teacher':
          endpoint = '/dashboard/teacher'
          break
        case 'student':
          endpoint = '/dashboard/student'
          break
        case 'parent':
          endpoint = '/dashboard/parent'
          break
        default:
          endpoint = '/dashboard/summary'
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      throw error
    }
  }

  async fetchQuickActions(): Promise<QuickAction[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/dashboard/quick-actions`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return []
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching quick actions:', error)
      return []
    }
  }

  async fetchNotifications(limit: number = 10, offset: number = 0): Promise<{ notifications: Notification[], total: number, unreadCount: number }> {
    try {
      const response = await fetch(`${API_BASE_URL}/dashboard/notifications?limit=${limit}&offset=${offset}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return { notifications: [], total: 0, unreadCount: 0 }
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : { notifications: [], total: 0, unreadCount: 0 }
    } catch (error) {
      console.error('Error fetching notifications:', error)
      return { notifications: [], total: 0, unreadCount: 0 }
    }
  }

  async fetchRealtimeUpdates(): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/dashboard/realtime`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.updates : null
    } catch (error) {
      console.error('Error fetching realtime updates:', error)
      return null
    }
  }

  async fetchDashboardStats(metric?: string, startDate?: string, endDate?: string, groupBy?: string): Promise<any> {
    try {
      // Use the main dashboard stats endpoint from API client
      const response = await apiClient.getDashboardStats()
      return response
    } catch (error: any) {
      console.error('Error fetching dashboard stats:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
      }
      return null
    }
  }

  // Transform backend data to match frontend expectations
  transformDashboardData(backendData: any, userRole: string): DashboardStats {
    if (!backendData) {
      return {
        totalStudents: 0,
        totalTeachers: 0,
        monthlyRevenue: 0,
        attendanceRate: 0,
        systemUptime: 96.5
      }
    }

    // Admin dashboard transformation
    if (['super_admin', 'admin'].includes(userRole)) {
      return {
        totalStudents: backendData.totalStudents || 0,
        totalTeachers: backendData.totalTeachers || 0,
        monthlyRevenue: backendData.monthlyRevenue || 0,
        attendanceRate: backendData.attendanceRate || 0,
        systemUptime: 96.5 // This could come from a system health endpoint
      }
    }

    // Teacher dashboard transformation
    if (userRole === 'teacher') {
      return {
        totalStudents: backendData.totalStudents || 0,
        totalTeachers: 1,
        monthlyRevenue: 0,
        attendanceRate: backendData.classAttendanceRate || 0,
        systemUptime: 96.5
      }
    }

    // Student dashboard transformation
    if (userRole === 'student') {
      return {
        totalStudents: 1,
        totalTeachers: backendData.totalTeachers || 0,
        monthlyRevenue: 0,
        attendanceRate: backendData.personalAttendanceRate || 0,
        systemUptime: 96.5
      }
    }

    // Parent dashboard transformation
    if (userRole === 'parent') {
      return {
        totalStudents: backendData.totalChildren || 0,
        totalTeachers: backendData.totalTeachers || 0,
        monthlyRevenue: 0,
        attendanceRate: backendData.childrenAttendanceRate || 0,
        systemUptime: 96.5
      }
    }

    return {
      totalStudents: 0,
      totalTeachers: 0,
      monthlyRevenue: 0,
      attendanceRate: 0,
      systemUptime: 96.5
    }
  }
}

export const dashboardService = new DashboardService()