import { apiClient } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import {
  Student,
  StudentFilters,
  StudentStats,
  CreateStudentData,
  UpdateStudentData,
  BulkStudentOperation,
  StudentImportData,
  StudentExportOptions,
  ClassOption
} from '@/types/student'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

export interface PaginatedStudentsResponse {
  data: Student[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

class StudentService {
  private getAuthHeaders() {
    const token = localStorage.getItem('auth_token')
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }

  private getAuthHeadersForFile() {
    const token = localStorage.getItem('auth_token')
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

  // Fetch students with filters and pagination
  async fetchStudents(filters: StudentFilters = {}): Promise<PaginatedStudentsResponse> {
    try {
      const params: Record<string, any> = {}

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params[key] = value.toString()
        }
      })

      const response = await apiClient.getStudents(params)

      // Transform backend response to frontend format
      if (response.success && response.data) {
        return {
          data: response.data.students || [],
          pagination: {
            page: response.data.pagination?.page || 1,
            limit: response.data.pagination?.limit || 30,
            total: response.data.pagination?.total || 0,
            totalPages: response.data.pagination?.pages || 0,
            hasNextPage: (response.data.pagination?.page || 1) < (response.data.pagination?.pages || 0),
            hasPrevPage: (response.data.pagination?.page || 1) > 1
          }
        }
      }

      return { data: [], pagination: { page: 1, limit: 30, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } }
    } catch (error: any) {
      console.error('Error fetching students:', error)
      if (error.status === 401) {
        this.handleAuthError()
      }
      return { data: [], pagination: { page: 1, limit: 30, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } }
    }
  }

  // Fetch single student by ID
  async fetchStudentById(id: string): Promise<Student | null> {
    try {
      const response = await apiClient.getStudent(id)
      return response
    } catch (error: any) {
      console.error('Error fetching student:', error)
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

  // Create new student
  async createStudent(studentData: CreateStudentData): Promise<Student | null> {
    try {
      // Transform frontend data structure to backend format
      const backendData = {
        firstName: studentData.firstName,
        lastName: studentData.lastName,
        email: studentData.email,
        dateOfBirth: studentData.dateOfBirth,
        gender: studentData.gender.toLowerCase(), // Backend expects lowercase
        gradeLevel: studentData.gradeLevel,
        section: studentData.section,
        branchId: 'MAIN', // TODO: Get actual branch ID from context or user selection
        guardianInfo: [{
          name: `${studentData.guardianFirstName} ${studentData.guardianLastName}`,
          relationship: studentData.guardianRelationship.toLowerCase(),
          contact: {
            phone: studentData.guardianPhone,
            email: studentData.guardianEmail || null
          },
          isPrimary: true,
          emergencyContact: true
        }],
        address: {
          street: studentData.address,
          city: studentData.city,
          state: studentData.state,
          zipCode: studentData.zipCode,
          country: 'USA' // Default country
        }
      }

      const response = await apiClient.createStudent(backendData)
      if (response.success && response.data) {
        return response.data
      }
      return null
    } catch (error: any) {
      console.error('Error creating student:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return null
      }
      throw error
    }
  }

  // Update student
  async updateStudent(studentData: UpdateStudentData): Promise<Student | null> {
    try {
      const { id, ...updateData } = studentData
      const response = await apiClient.updateStudent(id, updateData)
      return response
    } catch (error: any) {
      console.error('Error updating student:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return null
      }
      throw error
    }
  }

  // Delete student
  async deleteStudent(id: string): Promise<boolean> {
    try {
      await apiClient.deleteStudent(id)
      return true
    } catch (error: any) {
      console.error('Error deleting student:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return false
      }
      throw error
    }
  }

  // Bulk operations
  async bulkOperation(operation: BulkStudentOperation): Promise<{ success: number; failed: number; errors?: string[] } | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/students/bulk`, {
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

  // Upload student photo
  async uploadStudentPhoto(studentId: string, photo: File): Promise<{ profileImage: string } | null> {
    try {
      const formData = new FormData()
      formData.append('photo', photo)

      const response = await fetch(`${API_BASE_URL}/students/${studentId}/photo`, {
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
      console.error('Error uploading student photo:', error)
      throw error
    }
  }

  // Fetch student statistics
  async fetchStudentStats(): Promise<StudentStats | null> {
    try {
      const token = localStorage.getItem('auth_token')
      if (!token) {
        throw new Error('No authentication token found')
      }

      const response = await fetch(`${API_BASE_URL}/students/stats/overview`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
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
      console.error('Error fetching student stats:', error)
      throw error
    }
  }

  // Search students with advanced filters
  async searchStudents(query: string, filters: Omit<StudentFilters, 'search'> = {}): Promise<Student[]> {
    try {
      const searchFilters = { ...filters, search: query, limit: 100 }
      const response = await this.fetchStudents(searchFilters)
      return response.data
    } catch (error) {
      console.error('Error searching students:', error)
      throw error
    }
  }

  // Check for duplicate student ID
  async checkDuplicateStudentId(studentId: string, excludeId?: string): Promise<boolean> {
    try {
      const params = new URLSearchParams({ studentId })
      if (excludeId) {
        params.append('excludeId', excludeId)
      }

      const response = await fetch(`${API_BASE_URL}/students/check-duplicate?${params.toString()}`, {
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
      console.error('Error checking duplicate student ID:', error)
      return false
    }
  }

  // Import students from CSV/Excel
  async importStudents(file: File): Promise<{ success: number; failed: number; errors?: string[] } | null> {
    try {
      const response = await apiClient.bulkImportStudents(file)
      if (response.success && response.data) {
        return response.data
      }
      return null
    } catch (error: any) {
      console.error('Error importing students:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return null
      }
      throw error
    }
  }

  // Export students
  async exportStudents(options: StudentExportOptions): Promise<string | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/students/export`, {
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
      console.error('Error exporting students:', error)
      throw error
    }
  }

  // Fetch available classes
  async fetchClasses(): Promise<ClassOption[]> {
    try {
      const response = await apiClient.getClasses({ limit: 1000 })
      return response.success ? response.data : []
    } catch (error: any) {
      console.error('Error fetching classes:', error)
      if (error.status === 401) {
        this.handleAuthError()
        return []
      }
      return []
    }
  }

  // Generate student ID
  async generateStudentId(gradeLevel: string): Promise<string | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/students/generate-id`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ gradeLevel }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          this.handleAuthError()
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data.studentId : null
    } catch (error) {
      console.error('Error generating student ID:', error)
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

      const response = await fetch(`${API_BASE_URL}/students/validate-email?${params.toString()}`, {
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
}

export const studentService = new StudentService()