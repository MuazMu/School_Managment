import { useAuthStore } from '@/store/auth'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

class ApiClient {
  private baseURL: string

  constructor(baseURL: string) {
    this.baseURL = baseURL
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const { token } = useAuthStore.getState()

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    }

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, config)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new ApiError(response.status, errorData.message || 'Request failed', errorData)
      }

      return await response.json()
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError(0, 'Network error', { originalError: error })
    }
  }

  // Auth endpoints
  async login(credentials: { email: string; password: string }) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    })
  }

  async register(data: any) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async refreshToken() {
    return this.request('/auth/refresh', {
      method: 'POST',
    })
  }

  async logout() {
    return this.request('/auth/logout', {
      method: 'POST',
    })
  }

  async acceptInvite(token: string, data: any) {
    return this.request(`/auth/invite/accept/${token}`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Organization endpoints
  async getOrganizations() {
    return this.request('/organizations')
  }

  async getOrganization(id: string) {
    return this.request(`/organizations/${id}`)
  }

  async createOrganization(data: any) {
    return this.request('/organizations', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateOrganization(id: string, data: any) {
    return this.request(`/organizations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  // Branch endpoints
  async getBranches(organizationId: string) {
    return this.request(`/organizations/${organizationId}/branches`)
  }

  async getBranch(organizationId: string, branchId: string) {
    return this.request(`/organizations/${organizationId}/branches/${branchId}`)
  }

  async createBranch(organizationId: string, data: any) {
    return this.request(`/organizations/${organizationId}/branches`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateBranch(organizationId: string, branchId: string, data: any) {
    return this.request(`/organizations/${organizationId}/branches/${branchId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  // Student endpoints
  async getStudents(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/students${query}`)
  }

  async getStudent(id: string) {
    return this.request(`/students/${id}`)
  }

  async createStudent(data: any) {
    return this.request('/students', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateStudent(id: string, data: any) {
    return this.request(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteStudent(id: string) {
    return this.request(`/students/${id}`, {
      method: 'DELETE',
    })
  }

  async bulkImportStudents(file: File) {
    const formData = new FormData()
    formData.append('file', file)

    return this.request('/students/bulk-import', {
      method: 'POST',
      body: formData,
      headers: {}, // Remove Content-Type to let browser set it with boundary
    })
  }

  // Teacher endpoints
  async getTeachers(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/teachers${query}`)
  }

  async getTeacher(id: string) {
    return this.request(`/teachers/${id}`)
  }

  async createTeacher(data: any) {
    return this.request('/teachers', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateTeacher(id: string, data: any) {
    return this.request(`/teachers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteTeacher(id: string) {
    return this.request(`/teachers/${id}`, {
      method: 'DELETE',
    })
  }

  // Class endpoints
  async getClasses(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/classes${query}`)
  }

  async getClass(id: string) {
    return this.request(`/classes/${id}`)
  }

  async createClass(data: any) {
    return this.request('/classes', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateClass(id: string, data: any) {
    return this.request(`/classes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteClass(id: string) {
    return this.request(`/classes/${id}`, {
      method: 'DELETE',
    })
  }

  // Fee endpoints
  async getFees(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/fees${query}`)
  }

  async createFee(data: any) {
    return this.request('/fees', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateFee(id: string, data: any) {
    return this.request(`/fees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async payFee(id: string, data: any) {
    return this.request(`/fees/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Attendance endpoints
  async getAttendance(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/attendance${query}`)
  }

  async markAttendance(data: any) {
    return this.request('/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateAttendance(id: string, data: any) {
    return this.request(`/attendance/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  // Exam endpoints
  async getExams(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/exams${query}`)
  }

  async getExam(id: string) {
    return this.request(`/exams/${id}`)
  }

  async createExam(data: any) {
    return this.request('/exams', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateExam(id: string, data: any) {
    return this.request(`/exams/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteExam(id: string) {
    return this.request(`/exams/${id}`, {
      method: 'DELETE',
    })
  }

  // Grade endpoints
  async getGrades(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/grades${query}`)
  }

  async addGrade(data: any) {
    return this.request('/grades', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateGrade(id: string, data: any) {
    return this.request(`/grades/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  // Event endpoints
  async getEvents(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/events${query}`)
  }

  async getEvent(id: string) {
    return this.request(`/events/${id}`)
  }

  async createEvent(data: any) {
    return this.request('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateEvent(id: string, data: any) {
    return this.request(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteEvent(id: string) {
    return this.request(`/events/${id}`, {
      method: 'DELETE',
    })
  }

  // Notification endpoints
  async getNotifications(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/notifications${query}`)
  }

  async markNotificationRead(id: string) {
    return this.request(`/notifications/${id}/read`, {
      method: 'PUT',
    })
  }

  async createNotification(data: any) {
    return this.request('/notifications', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // File upload endpoints
  async uploadFile(file: File, type: string) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', type)

    return this.request('/upload', {
      method: 'POST',
      body: formData,
      headers: {}, // Remove Content-Type to let browser set it with boundary
    })
  }

  // Dashboard endpoints
  async getDashboardStats() {
    return this.request('/dashboard/stats')
  }

  // Payment endpoints
  async createPayment(data: any) {
    return this.request('/payments/v2/create', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getPaymentHistory(studentId?: string, params?: Record<string, any>) {
    const queryParams = new URLSearchParams(params || {})
    const endpoint = studentId
      ? `/payments/v2/student/${studentId}${queryParams.toString() ? `?${queryParams}` : ''}`
      : `/payments/v2${queryParams.toString() ? `?${queryParams}` : ''}`
    return this.request(endpoint)
  }

  async cancelPayment(paymentId: string) {
    return this.request(`/payments/v2/${paymentId}/cancel`, {
      method: 'PUT',
    })
  }

  async downloadReceipt(receiptNumber: string) {
    const { token } = useAuthStore.getState()
    const response = await fetch(`${this.baseURL}/payments/v2/receipt/${receiptNumber}/download`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })
    if (!response.ok) {
      throw new ApiError(response.status, 'Failed to download receipt')
    }
    return response.blob()
  }

  async bulkImportPayments(file: File) {
    const formData = new FormData()
    formData.append('file', file)

    return this.request('/payments/v2/bulk-import', {
      method: 'POST',
      body: formData,
      headers: {}, // Remove Content-Type to let browser set it with boundary
    })
  }

  async getDailyCollectionReport(params?: Record<string, any>) {
    const query = params ? `?${new URLSearchParams(params)}` : ''
    return this.request(`/payments/v2/reports/daily-collection${query}`)
  }

  async getPaymentDashboardStats() {
    return this.request('/payments/v2/dashboard/stats')
  }

  async getPaymentReports(params: Record<string, any>) {
    const query = `?${new URLSearchParams(params)}`
    return this.request(`/payments/v2/reports${query}`)
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: any
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const apiClient = new ApiClient(API_BASE_URL)