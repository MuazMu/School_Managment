import { useAuthStore } from '@/store/auth'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

export interface StudentIdCard {
  id: string
  studentId: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  gradeLevel: string
  section: string
  dateOfBirth: string
  address: string
  emergencyContact: string
  bloodGroup: string
  status: 'Active' | 'Inactive'
  enrollmentDate: string
  profileImage: string
  qrCode: string
  cardStatus: 'Issued' | 'Pending' | 'Expired' | 'Damaged' | 'Lost'
  lastPrinted?: string
}

export interface StudentIdCardFilters {
  page?: number
  limit?: number
  search?: string
  gradeLevel?: string
  section?: string
  cardStatus?: string
  bloodGroup?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface CardStats {
  totalStudents: number
  statusBreakdown: {
    Issued: number
    Pending: number
    Expired: number
    Damaged: number
    Lost: number
  }
  expiringSoon: number
  issued: number
  pending: number
  needsReplacement: number
}

class StudentIdCardService {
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

  async fetchStudentCards(filters: StudentIdCardFilters = {}): Promise<{ data: StudentIdCard[], pagination: any }> {
    try {
      const params = new URLSearchParams()

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await fetch(`${API_BASE_URL}/student-id-cards?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return { data: [], pagination: {} }
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result : { data: [], pagination: {} }
    } catch (error) {
      console.error('Error fetching student ID cards:', error)
      throw error
    }
  }

  async fetchStudentCardById(id: string): Promise<StudentIdCard | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/student-id-cards/${id}`, {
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
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error fetching student ID card:', error)
      throw error
    }
  }

  async generateCards(studentIds: string[]): Promise<{ cardsGenerated: number, cards: any[] } | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/student-id-cards/generate`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ studentIds }),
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
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error generating student ID cards:', error)
      throw error
    }
  }

  async updateCardStatus(id: string, cardStatus: string, reason?: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/student-id-cards/${id}/status`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ cardStatus, reason }),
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
      console.error('Error updating card status:', error)
      throw error
    }
  }

  async bulkUpdateCardStatus(studentIds: string[], cardStatus: string, reason?: string): Promise<{ updated: number } | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/student-id-cards/bulk/status`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ studentIds, cardStatus, reason }),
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
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error bulk updating card status:', error)
      throw error
    }
  }

  async uploadPhoto(id: string, photo: File): Promise<{ profileImage: string } | null> {
    try {
      const formData = new FormData()
      formData.append('photo', photo)

      const token = useAuthStore.getState().token
      const response = await fetch(`${API_BASE_URL}/student-id-cards/${id}/photo`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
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
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error uploading photo:', error)
      throw error
    }
  }

  async fetchCardStats(): Promise<CardStats | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/student-id-cards/stats/overview`, {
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
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error fetching card stats:', error)
      throw error
    }
  }

  async printCard(studentId: string): Promise<boolean> {
    try {
      // This would typically generate a printable PDF or send to printer
      const response = await this.generateCards([studentId])
      return response !== null
    } catch (error) {
      console.error('Error printing card:', error)
      return false
    }
  }

  async downloadCard(studentId: string): Promise<string | null> {
    try {
      // This would typically return a downloadable file URL
      const response = await this.generateCards([studentId])
      if (response && response.cards.length > 0) {
        // Return a mock download URL - in real implementation this would be a PDF/image file
        return `/api/student-id-cards/download/${studentId}`
      }
      return null
    } catch (error) {
      console.error('Error downloading card:', error)
      return null
    }
  }

  async scanQrCode(qrCode: string): Promise<StudentIdCard | null> {
    try {
      // Extract student ID from QR code
      const studentId = qrCode.replace('QR_', '')

      const response = await fetch(`${API_BASE_URL}/students?search=${studentId}&limit=1`, {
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
      if (result.success && result.data && result.data.length > 0) {
        return result.data[0]
      }
      return null
    } catch (error) {
      console.error('Error scanning QR code:', error)
      return null
    }
  }
}

export const studentIdCardService = new StudentIdCardService()