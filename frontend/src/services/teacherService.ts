import { useAuthStore } from '@/store/auth'
import { apiClient } from '@/lib/api'
import {
  Teacher,
  TeacherFilters,
  TeacherStats,
  CreateTeacherData,
  UpdateTeacherData,
  BulkTeacherOperation,
  TeacherImportData,
  TeacherExportOptions,
  DepartmentOption,
  SubjectOption,
  ClassOption,
  TeacherAssignmentRequest,
  TeacherWorkloadAnalysis,
  TeacherPerformanceMetrics,
  AssignmentConflict,
  TeacherSchedule,
  TeacherOperationResult
} from '@/types/teacher'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

export interface PaginatedTeachersResponse {
  data: Teacher[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

class TeacherService {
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

  // Fetch teachers with filters and pagination
  async fetchTeachers(filters: TeacherFilters = {}): Promise<PaginatedTeachersResponse> {
    try {
      const params: Record<string, any> = {}

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params[key] = value.toString()
        }
      })

      const response = await apiClient.getTeachers(params)
      return response as PaginatedTeachersResponse
    } catch (error: any) {
      console.error('Error fetching teachers:', error)
      if (error.status === 401) {
        this.handleAuthError()
      }
      return { data: [], pagination: { page: 1, limit: 30, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } }
    }
  }

  // Fetch single teacher by ID
  async fetchTeacherById(id: string): Promise<Teacher | null> {
    try {
      const response = await apiClient.getTeacher(id)
      return response
    } catch (error: any) {
      console.error('Error fetching teacher:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return null
      }
      if (error.status === 404) {
        return null
      }
      throw error
    }
  }

  // Create new teacher
  async createTeacher(teacherData: CreateTeacherData): Promise<Teacher | null> {
    try {
      const response = await apiClient.createTeacher(teacherData)
      return response
    } catch (error: any) {
      console.error('Error creating teacher:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return null
      }
      throw error
    }
  }

  // Update teacher
  async updateTeacher(teacherData: UpdateTeacherData): Promise<Teacher | null> {
    try {
      const { id, ...updateData } = teacherData
      const response = await apiClient.updateTeacher(id, updateData)
      return response
    } catch (error: any) {
      console.error('Error updating teacher:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return null
      }
      throw error
    }
  }

  // Delete teacher
  async deleteTeacher(id: string): Promise<boolean> {
    try {
      await apiClient.deleteTeacher(id)
      return true
    } catch (error: any) {
      console.error('Error deleting teacher:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return false
      }
      throw error
    }
  }

  // Bulk operations
  async bulkOperation(operation: BulkTeacherOperation): Promise<TeacherOperationResult | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/bulk`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(operation),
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
      console.error('Error performing bulk operation:', error)
      throw error
    }
  }

  // Upload teacher photo
  async uploadTeacherPhoto(teacherId: string, photo: File): Promise<{ profileImage: string } | null> {
    try {
      const formData = new FormData()
      formData.append('photo', photo)

      const response = await fetch(`${API_BASE_URL}/teachers/${teacherId}/photo`, {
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
      console.error('Error uploading teacher photo:', error)
      throw error
    }
  }

  // Fetch teacher statistics
  async fetchTeacherStats(): Promise<TeacherStats | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/stats/overview`, {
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
      console.error('Error fetching teacher stats:', error)
      throw error
    }
  }

  // Search teachers with advanced filters
  async searchTeachers(query: string, filters: Omit<TeacherFilters, 'search'> = {}): Promise<Teacher[]> {
    try {
      const searchFilters = { ...filters, search: query, limit: 100 }
      const response = await this.fetchTeachers(searchFilters)
      return response.data
    } catch (error) {
      console.error('Error searching teachers:', error)
      throw error
    }
  }

  // Check for duplicate employee ID
  async checkDuplicateEmployeeId(employeeId: string, excludeId?: string): Promise<boolean> {
    try {
      const params = new URLSearchParams({ employeeId })
      if (excludeId) {
        params.append('excludeId', excludeId)
      }

      const response = await fetch(`${API_BASE_URL}/teachers/check-duplicate?${params.toString()}`, {
        method: 'GET',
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
      return result.success ? result.data.isDuplicate : false
    } catch (error) {
      console.error('Error checking duplicate employee ID:', error)
      return false
    }
  }

  // Import teachers from CSV/Excel
  async importTeachers(file: File): Promise<TeacherOperationResult | null> {
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`${API_BASE_URL}/teachers/import`, {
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
      console.error('Error importing teachers:', error)
      throw error
    }
  }

  // Export teachers
  async exportTeachers(options: TeacherExportOptions): Promise<string | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/export`, {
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
      console.error('Error exporting teachers:', error)
      throw error
    }
  }

  // Fetch available departments
  async fetchDepartments(): Promise<DepartmentOption[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/departments?limit=1000`, {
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
      console.error('Error fetching departments:', error)
      return []
    }
  }

  // Fetch available subjects
  async fetchSubjects(): Promise<SubjectOption[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/subjects?limit=1000`, {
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
      console.error('Error fetching subjects:', error)
      return []
    }
  }

  // Fetch available classes
  async fetchClasses(): Promise<ClassOption[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/classes?limit=1000`, {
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
      console.error('Error fetching classes:', error)
      return []
    }
  }

  // Generate employee ID
  async generateEmployeeId(department: string): Promise<string | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/generate-id`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ department }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data.employeeId : null
    } catch (error) {
      console.error('Error generating employee ID:', error)
      return null
    }
  }

  // Validate email uniqueness
  async validateEmailUniqueness(email: string, excludeId?: string): Promise<boolean> {
    try {
      const params = new URLSearchParams({ email })
      if (excludeId) {
        params.append('excludeId', excludeId)
      }

      const response = await fetch(`${API_BASE_URL}/teachers/validate-email?${params.toString()}`, {
        method: 'GET',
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
      return result.success ? result.data.isUnique : false
    } catch (error) {
      console.error('Error validating email uniqueness:', error)
      return false
    }
  }

  // Assignment Management
  async assignTeacherToClass(assignmentRequest: TeacherAssignmentRequest): Promise<Teacher | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/assignments`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(assignmentRequest),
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
      console.error('Error assigning teacher:', error)
      throw error
    }
  }

  // Remove teacher assignment
  async removeTeacherAssignment(teacherId: string, assignmentId: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/${teacherId}/assignments/${assignmentId}`, {
        method: 'DELETE',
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
      console.error('Error removing teacher assignment:', error)
      throw error
    }
  }

  // Check assignment conflicts
  async checkAssignmentConflicts(assignmentRequest: TeacherAssignmentRequest): Promise<AssignmentConflict[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/assignments/check-conflicts`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(assignmentRequest),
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
      console.error('Error checking assignment conflicts:', error)
      return []
    }
  }

  // Get teacher workload analysis
  async getTeacherWorkloadAnalysis(teacherId: string): Promise<TeacherWorkloadAnalysis | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/${teacherId}/workload`, {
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
      console.error('Error fetching teacher workload:', error)
      throw error
    }
  }

  // Get teacher schedule
  async getTeacherSchedule(teacherId: string): Promise<TeacherSchedule | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/${teacherId}/schedule`, {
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
      console.error('Error fetching teacher schedule:', error)
      throw error
    }
  }

  // Get teacher performance metrics
  async getTeacherPerformanceMetrics(teacherId: string): Promise<TeacherPerformanceMetrics | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/${teacherId}/performance`, {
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
      console.error('Error fetching teacher performance metrics:', error)
      throw error
    }
  }

  // Get teachers available for assignment
  async getAvailableTeachers(subjectId?: string, gradeLevel?: string): Promise<Teacher[]> {
    try {
      const params = new URLSearchParams()
      if (subjectId) params.append('subjectId', subjectId)
      if (gradeLevel) params.append('gradeLevel', gradeLevel)

      const response = await fetch(`${API_BASE_URL}/teachers/available?${params.toString()}`, {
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
      console.error('Error fetching available teachers:', error)
      return []
    }
  }

  // Update teacher status
  async updateTeacherStatus(teacherId: string, status: Teacher['status']): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/teachers/${teacherId}/status`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ status }),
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
      console.error('Error updating teacher status:', error)
      throw error
    }
  }
}

export const teacherService = new TeacherService()