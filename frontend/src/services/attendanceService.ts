import { useAuthStore } from '@/store/auth'
import { apiClient } from '@/lib/api'
import {
  AttendanceRecord,
  AttendanceClass,
  AttendanceSubject,
  AttendanceMarkingSession,
  AttendanceSummary,
  AttendanceFilters,
  AttendanceStats,
  StudentAttendanceReport,
  AttendanceAlert,
  AttendancePeriod,
  AttendancePolicy,
  BulkAttendanceOperation,
  AttendanceExportOptions,
  AttendanceImportData,
  AttendanceImportResult,
  AttendanceDashboardData,
  AttendanceCalendarData,
  MarkAttendanceForm,
  BiometricAttendanceData,
  OfflineAttendanceData,
  AttendanceUpdate,
  AttendanceStudent
} from '@/types/attendance'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

export interface PaginatedAttendanceResponse {
  data: AttendanceRecord[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

class AttendanceService {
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

  private getAuthHeadersForFile() {
    const token = useAuthStore.getState().token
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      'Authorization': `Bearer ${token}`
    }
  }

  private handleAuthError() {
    useAuthStore.getState().logout()
    window.location.href = '/auth/login'
  }

  // Fetch attendance records with filters and pagination
  async fetchAttendanceRecords(filters: AttendanceFilters = {}): Promise<PaginatedAttendanceResponse> {
    try {
      const params: Record<string, any> = {}

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params[key] = value.toString()
        }
      })

      const response = await apiClient.getAttendance(params)
      return response as PaginatedAttendanceResponse
    } catch (error: any) {
      console.error('Error fetching attendance records:', error)
      if (error.status === 401) {
        this.handleAuthError()
      }
      return { data: [], pagination: { page: 1, limit: 30, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } }
    }
  }

  // Fetch attendance dashboard data
  async fetchDashboardData(): Promise<AttendanceDashboardData | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/dashboard`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      throw error
    }
  }

  // Fetch attendance classes for the logged-in teacher
  async fetchAttendanceClasses(): Promise<AttendanceClass[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/classes`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return []
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching attendance classes:', error)
      return []
    }
  }

  // Fetch subjects for a specific class
  async fetchClassSubjects(classId: string): Promise<AttendanceSubject[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/classes/${classId}/subjects`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return []
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching class subjects:', error)
      return []
    }
  }

  // Start attendance marking session
  async startAttendanceSession(classId: string, date: string, subjectId?: string, period?: number): Promise<AttendanceMarkingSession | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/sessions/start`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ classId, date, subjectId, period }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        const errorData = await response.json()
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error starting attendance session:', error)
      throw error
    }
  }

  // Mark attendance for students
  async markAttendance(attendanceData: MarkAttendanceForm): Promise<AttendanceMarkingSession | null> {
    try {
      const response = await apiClient.markAttendance(attendanceData)
      return response
    } catch (error: any) {
      console.error('Error marking attendance:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return null
      }
      throw error
    }
  }

  // Update individual attendance record
  async updateAttendanceRecord(recordId: string, updateData: Partial<AttendanceRecord>): Promise<AttendanceRecord | null> {
    try {
      const response = await apiClient.updateAttendance(recordId, updateData)
      return response
    } catch (error: any) {
      console.error('Error updating attendance record:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return null
      }
      throw error
    }
  }

  // Bulk attendance operations
  async bulkAttendanceOperation(operation: BulkAttendanceOperation): Promise<{ success: number; failed: number; errors?: string[] } | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/bulk`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(operation),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        const errorData = await response.json()
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error performing bulk attendance operation:', error)
      throw error
    }
  }

  // Lock attendance session
  async lockAttendanceSession(classId: string, date: string, subjectId?: string, period?: number): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/sessions/lock`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ classId, date, subjectId, period }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return false
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Error locking attendance session:', error)
      throw error
    }
  }

  // Fetch attendance statistics
  async fetchAttendanceStats(filters: AttendanceFilters = {}): Promise<AttendanceStats | null> {
    try {
      const params = new URLSearchParams()

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await fetch(`${API_BASE_URL}/attendance/stats?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error fetching attendance stats:', error)
      throw error
    }
  }

  // Fetch student attendance report
  async fetchStudentAttendanceReport(studentId: string, dateFrom?: string, dateTo?: string): Promise<StudentAttendanceReport | null> {
    try {
      const params = new URLSearchParams({ studentId })
      if (dateFrom) params.append('dateFrom', dateFrom)
      if (dateTo) params.append('dateTo', dateTo)

      const response = await fetch(`${API_BASE_URL}/attendance/reports/student?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error fetching student attendance report:', error)
      throw error
    }
  }

  // Fetch attendance alerts
  async fetchAttendanceAlerts(resolved: boolean = false): Promise<AttendanceAlert[]> {
    try {
      const params = new URLSearchParams({ resolved: resolved.toString() })

      const response = await fetch(`${API_BASE_URL}/attendance/alerts?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return []
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching attendance alerts:', error)
      return []
    }
  }

  // Resolve attendance alert
  async resolveAlert(alertId: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/alerts/${alertId}/resolve`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return false
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Error resolving alert:', error)
      throw error
    }
  }

  // Fetch attendance periods
  async fetchAttendancePeriods(gradeLevel?: string): Promise<AttendancePeriod[]> {
    try {
      const params = new URLSearchParams()
      if (gradeLevel) params.append('gradeLevel', gradeLevel)

      const response = await fetch(`${API_BASE_URL}/attendance/periods?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return []
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching attendance periods:', error)
      return []
    }
  }

  // Fetch attendance policies
  async fetchAttendancePolicies(): Promise<AttendancePolicy[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/policies`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return []
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching attendance policies:', error)
      return []
    }
  }

  // Create or update attendance policy
  async saveAttendancePolicy(policy: Partial<AttendancePolicy>): Promise<AttendancePolicy | null> {
    try {
      const url = policy.id
        ? `${API_BASE_URL}/attendance/policies/${policy.id}`
        : `${API_BASE_URL}/attendance/policies`

      const method = policy.id ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: this.getAuthHeaders(),
        body: JSON.stringify(policy),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        const errorData = await response.json()
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error saving attendance policy:', error)
      throw error
    }
  }

  // Export attendance data
  async exportAttendance(options: AttendanceExportOptions): Promise<string | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/export`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(options),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data.downloadUrl : null
    } catch (error) {
      console.error('Error exporting attendance:', error)
      throw error
    }
  }

  // Import attendance data
  async importAttendance(file: File): Promise<AttendanceImportResult | null> {
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`${API_BASE_URL}/attendance/import`, {
        method: 'POST',
        headers: this.getAuthHeadersForFile(),
        body: formData,
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error importing attendance:', error)
      throw error
    }
  }

  // Fetch calendar data for attendance
  async fetchAttendanceCalendar(classId: string, month: string, year: string): Promise<AttendanceCalendarData[]> {
    try {
      const params = new URLSearchParams({ classId, month, year })

      const response = await fetch(`${API_BASE_URL}/attendance/calendar?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return []
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching attendance calendar:', error)
      return []
    }
  }

  // Process biometric attendance
  async processBiometricAttendance(biometricData: BiometricAttendanceData): Promise<AttendanceRecord | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/biometric`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(biometricData),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        const errorData = await response.json()
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error processing biometric attendance:', error)
      throw error
    }
  }

  // Sync offline attendance data
  async syncOfflineAttendance(offlineData: OfflineAttendanceData[]): Promise<{ synced: number; failed: number; errors?: string[] } | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/sync`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ offlineData }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error syncing offline attendance:', error)
      throw error
    }
  }

  // Send parent notifications
  async sendParentNotification(studentId: string, message: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/attendance/notifications/parent`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ studentId, message }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return false
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Error sending parent notification:', error)
      throw error
    }
  }

  // Check if attendance can be marked for a date
  async canMarkAttendance(classId: string, date: string): Promise<{ canMark: boolean; reason?: string }> {
    try {
      const params = new URLSearchParams({ classId, date })

      const response = await fetch(`${API_BASE_URL}/attendance/can-mark?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return { canMark: false, reason: 'Authentication required' }
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : { canMark: false, reason: 'Unknown error' }
    } catch (error) {
      console.error('Error checking attendance marking permission:', error)
      return { canMark: false, reason: 'Network error' }
    }
  }

  // Get attendance summary for a class and date
  async getAttendanceSummary(classId: string, date: string, subjectId?: string, period?: number): Promise<AttendanceSummary | null> {
    try {
      const params = new URLSearchParams({ classId, date })
      if (subjectId) params.append('subjectId', subjectId)
      if (period) params.append('period', period.toString())

      const response = await fetch(`${API_BASE_URL}/attendance/summary?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error fetching attendance summary:', error)
      throw error
    }
  }
}

export const attendanceService = new AttendanceService()