import { useAuthStore } from '@/store/auth'
import { apiClient } from '@/lib/api'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

export interface Exam {
  _id: string
  title: string
  subject: string
  gradeLevel: string
  teacher: string
  date: string
  startTime: string
  duration: number
  totalMarks: number
  status: 'Draft' | 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled'
  studentsEnrolled: number
  studentsCompleted: number
  averageScore?: number
  passingScore: number
  examType: 'Final' | 'Mid-term' | 'Quiz' | 'Practical' | 'Assignment'
  description: string
}

export interface ExamFilters {
  page?: number
  limit?: number
  search?: string
  subject?: string
  gradeLevel?: string
  examType?: string
  status?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

class ExamService {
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

  async fetchExams(filters: ExamFilters = {}): Promise<{ data: Exam[], pagination: any }> {
    try {
      const params: Record<string, any> = {}

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params[key] = value.toString()
        }
      })

      const response = await apiClient.getExams(params)
      return response as { data: Exam[], pagination: any }
    } catch (error: any) {
      console.error('Error fetching exams:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
      }
      return { data: [], pagination: {} }
    }
  }

  async fetchExamById(id: string): Promise<Exam | null> {
    try {
      const response = await apiClient.getExam(id)
      return response
    } catch (error: any) {
      console.error('Error fetching exam:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
        return null
      }
      throw error
    }
  }

  async createExam(examData: Partial<Exam>): Promise<Exam | null> {
    try {
      const response = await apiClient.createExam(examData)
      return response
    } catch (error: any) {
      console.error('Error creating exam:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
        return null
      }
      throw error
    }
  }

  async updateExam(id: string, examData: Partial<Exam>): Promise<Exam | null> {
    try {
      const response = await apiClient.updateExam(id, examData)
      return response
    } catch (error: any) {
      console.error('Error updating exam:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
        return null
      }
      throw error
    }
  }

  async deleteExam(id: string): Promise<boolean> {
    try {
      await apiClient.deleteExam(id)
      return true
    } catch (error: any) {
      console.error('Error deleting exam:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
        return false
      }
      throw error
    }
  }

  async fetchUpcomingExams(days: number = 7): Promise<Exam[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/exams/upcoming/list?days=${days}`, {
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
      console.error('Error fetching upcoming exams:', error)
      return []
    }
  }

  async publishResults(id: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/exams/${id}/publish-results`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return false
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Error publishing results:', error)
      throw error
    }
  }

  async cancelExam(id: string, reason: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/exams/${id}/cancel`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ reason }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return false
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Error cancelling exam:', error)
      throw error
    }
  }

  async postponeExam(id: string, newDate: string, reason: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/exams/${id}/postpone`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ newDate, reason }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return false
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Error postponing exam:', error)
      throw error
    }
  }
}

export const examService = new ExamService()