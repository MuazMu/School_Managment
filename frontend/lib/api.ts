import { z } from 'zod';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: any[];
}

export interface LoginData {
  email: string;
  password: string;
  organizationId?: string;
}

export interface RegisterData {
  organizationName: string;
  organizationType: string;
  adminFirstName: string;
  adminLastName: string;
  adminEmail: string;
  adminPassword: string;
  branchName: string;
  branchAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  branchPhone: string;
  branchEmail: string;
  acceptTerms: boolean;
}

export interface User {
  _id: string;
  userId: string;
  organizationId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'super_admin' | 'admin' | 'teacher' | 'student' | 'parent' | 'staff';
  isActive: boolean;
  profile?: {
    phone?: string;
    address?: any;
  };
}

export interface Student {
  _id: string;
  studentId: string;
  userId: string;
  organizationId: string;
  currentGrade: string;
  currentSection: string;
  rollNumber: string;
  status: string;
  guardianInfo?: any;
}

class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  private getAuthHeaders(): HeadersInit {
    const token = this.getAccessToken();
    const organizationId = this.getOrganizationId();

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (organizationId) {
      headers['X-Organization-ID'] = organizationId;
    }

    return headers;
  }

  private getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('accessToken');
  }

  private getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('refreshToken');
  }

  private getOrganizationId(): string | null {
    if (typeof window === 'undefined') return null;
    const org = localStorage.getItem('organization');
    return org ? JSON.parse(org).organizationId : null;
  }

  private async handleResponse<T>(response: Response, originalConfig?: RequestInit): Promise<ApiResponse<T>> {
    const contentType = response.headers.get('content-type');
    let data: any;

    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = { message: await response.text() };
    }

    if (!response.ok) {
      // Handle token expiration
      if (response.status === 401 && this.getRefreshToken()) {
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          // Retry the original request if we have the original config
          if (originalConfig) {
            const retryResponse = await fetch(response.url, {
              ...originalConfig,
              headers: {
                ...this.getAuthHeaders(),
                ...originalConfig.headers,
              },
            });
            return this.handleResponse(retryResponse);
          }
        } else {
          // Refresh failed, redirect to login
          this.logout();
          throw new Error('Session expired. Please login again.');
        }
      }

      throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    return data;
  }

  private async refreshAccessToken(): Promise<boolean> {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) return false;

      const response = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('accessToken', data.data.accessToken);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }

  async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;

    const config: RequestInit = {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      return await this.handleResponse<T>(response, config);
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // HTTP method helpers
  async get<T>(endpoint: string, params?: URLSearchParams): Promise<ApiResponse<T>> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`${endpoint}${query}`, { method: 'GET' });
  }

  async post<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request(endpoint, { method: 'DELETE' });
  }

  // Authentication methods
  async login(data: LoginData): Promise<ApiResponse> {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async register(data: RegisterData): Promise<ApiResponse> {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Logout API call failed:', error);
    } finally {
      // Clear local storage regardless of API response
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        localStorage.removeItem('organization');
      }
    }
  }

  async forgotPassword(email: string): Promise<ApiResponse> {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token: string, password: string): Promise<ApiResponse> {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  }

  // User methods
  async getUsers(params?: URLSearchParams): Promise<ApiResponse<{ users: User[]; pagination: any }>> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/users${query}`);
  }

  async createUser(data: any): Promise<ApiResponse<User>> {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getUserById(id: string): Promise<ApiResponse<User>> {
    return this.request(`/users/${id}`);
  }

  async updateUser(id: string, data: any): Promise<ApiResponse<User>> {
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteUser(id: string): Promise<ApiResponse> {
    return this.request(`/users/${id}`, {
      method: 'DELETE',
    });
  }

  async bulkImportUsers(file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.request('/users/bulk-import', {
      method: 'POST',
      body: formData,
      headers: {
        // Don't set Content-Type, let browser set it with boundary for FormData
        'Authorization': `Bearer ${this.getAccessToken()}`,
        'X-Organization-ID': this.getOrganizationId() || '',
      },
    });
  }

  // Student methods
  async getStudents(params?: URLSearchParams): Promise<ApiResponse<{ students: Student[]; pagination: any }>> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/students${query}`);
  }

  async createStudent(data: any): Promise<ApiResponse<Student>> {
    return this.request('/students', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getStudentById(id: string): Promise<ApiResponse<Student>> {
    return this.request(`/students/${id}`);
  }

  async updateStudent(id: string, data: any): Promise<ApiResponse<Student>> {
    return this.request(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteStudent(id: string): Promise<ApiResponse> {
    return this.request(`/students/${id}`, {
      method: 'DELETE',
    });
  }

  async bulkImportStudents(file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.request('/students/bulk-import', {
      method: 'POST',
      body: formData,
      headers: {
        'Authorization': `Bearer ${this.getAccessToken()}`,
        'X-Organization-ID': this.getOrganizationId() || '',
      },
    });
  }

  async exportStudents(params?: URLSearchParams): Promise<Blob> {
    const query = params ? `?${params.toString()}` : '';
    const response = await fetch(`${this.baseUrl}/students/export${query}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Export failed');
    }

    return response.blob();
  }

  async markAttendance(studentId: string, data: any): Promise<ApiResponse> {
    return this.request(`/students/${studentId}/attendance`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Payment methods
  async getPaymentDashboard(): Promise<ApiResponse> {
    return this.request('/payments/dashboard');
  }

  async recordPayment(data: any): Promise<ApiResponse> {
    return this.request('/payments/record', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPaymentHistory(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/payments/history${query}`);
  }

  async bulkImportPayments(file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.request('/payments/bulk-import', {
      method: 'POST',
      body: formData,
      headers: {
        'Authorization': `Bearer ${this.getAccessToken()}`,
        'X-Organization-ID': this.getOrganizationId() || '',
      },
    });
  }

  async sendPaymentReminders(data: any): Promise<ApiResponse> {
    return this.request('/payments/send-reminders', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Organization methods
  async getOrganizations(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/organizations${query}`);
  }

  async createOrganization(data: any): Promise<ApiResponse> {
    return this.request('/organizations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getOrganizationById(id: string): Promise<ApiResponse> {
    return this.request(`/organizations/${id}`);
  }

  async updateOrganization(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/organizations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteOrganization(id: string): Promise<ApiResponse> {
    return this.request(`/organizations/${id}`, {
      method: 'DELETE',
    });
  }

  // Dashboard methods
  async getAdminDashboard(): Promise<ApiResponse> {
    return this.request('/dashboard/admin');
  }

  async getTeacherDashboard(): Promise<ApiResponse> {
    return this.request('/dashboard/teacher');
  }

  async getStudentDashboard(): Promise<ApiResponse> {
    return this.request('/dashboard/student');
  }

  async getParentDashboard(): Promise<ApiResponse> {
    return this.request('/dashboard/parent');
  }

  async getDashboardStats(role: string): Promise<ApiResponse> {
    return this.request(`/dashboard/${role}/stats`);
  }

  async getRecentActivities(role: string, limit?: number): Promise<ApiResponse> {
    const query = limit ? `?limit=${limit}` : '';
    return this.request(`/dashboard/${role}/activities${query}`);
  }

  async getUpcomingEvents(role: string, limit?: number): Promise<ApiResponse> {
    const query = limit ? `?limit=${limit}` : '';
    return this.request(`/dashboard/${role}/events${query}`);
  }

  // Class/Schedule methods
  async getClassSchedule(teacherId?: string): Promise<ApiResponse> {
    const query = teacherId ? `?teacherId=${teacherId}` : '';
    return this.request(`/classes/schedule${query}`);
  }

  async getStudentSchedule(studentId?: string): Promise<ApiResponse> {
    const query = studentId ? `?studentId=${studentId}` : '';
    return this.request(`/students/schedule${query}`);
  }

  // Assignment methods
  async getAssignments(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/assignments${query}`);
  }

  async createAssignment(data: any): Promise<ApiResponse> {
    return this.request('/assignments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAssignment(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/assignments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteAssignment(id: string): Promise<ApiResponse> {
    return this.request(`/assignments/${id}`, {
      method: 'DELETE',
    });
  }

  async submitAssignment(assignmentId: string, data: any): Promise<ApiResponse> {
    return this.request(`/assignments/${assignmentId}/submit`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async gradeAssignment(assignmentId: string, studentId: string, data: any): Promise<ApiResponse> {
    return this.request(`/assignments/${assignmentId}/grade/${studentId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Grade methods
  async getGrades(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/grades${query}`);
  }

  async recordGrade(data: any): Promise<ApiResponse> {
    return this.request('/grades', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateGrade(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/grades/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Attendance methods
  async getAttendance(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/attendance${query}`);
  }

  async bulkMarkAttendance(data: any): Promise<ApiResponse> {
    return this.request('/attendance/bulk', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getAttendanceReport(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/attendance/report${query}`);
  }

  // Announcement methods
  async getAnnouncements(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/announcements${query}`);
  }

  async createAnnouncement(data: any): Promise<ApiResponse> {
    return this.request('/announcements', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAnnouncement(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/announcements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteAnnouncement(id: string): Promise<ApiResponse> {
    return this.request(`/announcements/${id}`, {
      method: 'DELETE',
    });
  }

  // Communication methods
  async getMessages(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/messages${query}`);
  }

  async sendMessage(data: any): Promise<ApiResponse> {
    return this.request('/messages', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async markMessageAsRead(messageId: string): Promise<ApiResponse> {
    return this.request(`/messages/${messageId}/read`, {
      method: 'PUT',
    });
  }

  // Exam methods
  async getExams(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/exams${query}`);
  }

  async getExamById(id: string): Promise<ApiResponse> {
    return this.request(`/exams/${id}`);
  }

  async createExam(data: any): Promise<ApiResponse> {
    return this.request('/exams', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateExam(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/exams/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteExam(id: string): Promise<ApiResponse> {
    return this.request(`/exams/${id}`, {
      method: 'DELETE',
    });
  }

  async duplicateExam(id: string, data?: any): Promise<ApiResponse> {
    return this.request(`/exams/${id}/duplicate`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
  }

  // Exam Results
  async getExamResults(examId: string, params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/exams/${examId}/results${query}`);
  }

  async submitExamResult(examId: string, studentId: string, data: any): Promise<ApiResponse> {
    return this.request(`/exams/${examId}/results/${studentId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateExamResult(examId: string, resultId: string, data: any): Promise<ApiResponse> {
    return this.request(`/exams/${examId}/results/${resultId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async bulkImportResults(examId: string, file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.request(`/exams/${examId}/results/bulk-import`, {
      method: 'POST',
      body: formData,
      headers: {
        'Authorization': `Bearer ${this.getAccessToken()}`,
        'X-Organization-ID': this.getOrganizationId() || '',
      },
    });
  }

  async exportExamResults(examId: string, format: 'excel' | 'pdf' = 'excel'): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/exams/${examId}/results/export?format=${format}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Export failed');
    }

    return response.blob();
  }

  // Exam Statistics
  async getExamStatistics(examId: string): Promise<ApiResponse> {
    return this.request(`/exams/${examId}/statistics`);
  }

  async getExamAnalytics(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/exams/analytics${query}`);
  }

  // Exam Scheduling
  async getExamSchedule(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/exams/schedule${query}`);
  }

  async createExamSchedule(data: any): Promise<ApiResponse> {
    return this.request('/exams/schedule', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateExamSchedule(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/exams/schedule/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteExamSchedule(id: string): Promise<ApiResponse> {
    return this.request(`/exams/schedule/${id}`, {
      method: 'DELETE',
    });
  }

  // Question Bank
  async getQuestionBanks(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/question-banks${query}`);
  }

  async createQuestionBank(data: any): Promise<ApiResponse> {
    return this.request('/question-banks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateQuestionBank(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/question-banks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteQuestionBank(id: string): Promise<ApiResponse> {
    return this.request(`/question-banks/${id}`, {
      method: 'DELETE',
    });
  }

  async importQuestionsFromBank(examId: string, questionBankId: string, questionIds: string[]): Promise<ApiResponse> {
    return this.request(`/exams/${examId}/questions/import`, {
      method: 'POST',
      body: JSON.stringify({ questionBankId, questionIds }),
    });
  }

  // Exam Templates
  async getExamTemplates(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/exam-templates${query}`);
  }

  async createExamTemplate(data: any): Promise<ApiResponse> {
    return this.request('/exam-templates', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createExamFromTemplate(templateId: string, data: any): Promise<ApiResponse> {
    return this.request(`/exam-templates/${templateId}/create-exam`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Exam Dashboard
  async getExamDashboard(): Promise<ApiResponse> {
    return this.request('/exams/dashboard');
  }

  async getExamCalendar(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/exams/calendar${query}`);
  }

  // Exam Notifications
  async sendExamNotification(data: any): Promise<ApiResponse> {
    return this.request('/exams/notifications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getExamNotifications(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/exams/notifications${query}`);
  }

  // Calendar and Events
  async getEvents(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/calendar/events${query}`);
  }

  async createEvent(data: any): Promise<ApiResponse> {
    return this.request('/calendar/events', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEvent(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/calendar/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteEvent(id: string): Promise<ApiResponse> {
    return this.request(`/calendar/events/${id}`, {
      method: 'DELETE',
    });
  }

  async getEvent(id: string): Promise<ApiResponse> {
    return this.request(`/calendar/events/${id}`);
  }

  // Timetable Management
  async getTimetable(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/calendar/timetable${query}`);
  }

  async createTimetableSlot(data: any): Promise<ApiResponse> {
    return this.request('/calendar/timetable', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTimetableSlot(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/calendar/timetable/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTimetableSlot(id: string): Promise<ApiResponse> {
    return this.request(`/calendar/timetable/${id}`, {
      method: 'DELETE',
    });
  }

  async checkTimetableConflicts(data: any): Promise<ApiResponse> {
    return this.request('/calendar/timetable/conflicts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Holiday Management
  async getHolidays(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/calendar/holidays${query}`);
  }

  async createHoliday(data: any): Promise<ApiResponse> {
    return this.request('/calendar/holidays', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateHoliday(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/calendar/holidays/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteHoliday(id: string): Promise<ApiResponse> {
    return this.request(`/calendar/holidays/${id}`, {
      method: 'DELETE',
    });
  }

  // Academic Timeline
  async getAcademicMilestones(params?: URLSearchParams): Promise<ApiResponse> {
    const query = params ? `?${params.toString()}` : '';
    return this.request(`/calendar/milestones${query}`);
  }

  async createAcademicMilestone(data: any): Promise<ApiResponse> {
    return this.request('/calendar/milestones', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAcademicMilestone(id: string, data: any): Promise<ApiResponse> {
    return this.request(`/calendar/milestones/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteAcademicMilestone(id: string): Promise<ApiResponse> {
    return this.request(`/calendar/milestones/${id}`, {
      method: 'DELETE',
    });
  }

  // Calendar Export/Import
  async exportCalendar(format: 'ics' | 'pdf' = 'ics', params?: URLSearchParams): Promise<Blob> {
    const query = params ? `&${params.toString()}` : '';
    const response = await fetch(`${this.baseUrl}/calendar/export?format=${format}${query}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Calendar export failed');
    }

    return response.blob();
  }

  async importCalendar(file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.request('/calendar/import', {
      method: 'POST',
      body: formData,
      headers: {
        'Authorization': `Bearer ${this.getAccessToken()}`,
        'X-Organization-ID': this.getOrganizationId() || '',
      },
    });
  }

  // Health check
  async healthCheck(): Promise<any> {
    const response = await fetch(`${this.baseUrl.replace('/api', '')}/health`);
    return response.json();
  }
}

// Export singleton instance
export const apiClient = new ApiClient();

// Helper functions for authentication state
export const isAuthenticated = (): boolean => {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('accessToken');
};

export const getCurrentUser = (): User | null => {
  if (typeof window === 'undefined') return null;
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

export const getCurrentOrganization = (): any | null => {
  if (typeof window === 'undefined') return null;
  const org = localStorage.getItem('organization');
  return org ? JSON.parse(org) : null;
};

export const hasRole = (requiredRole: string): boolean => {
  const user = getCurrentUser();
  if (!user) return false;

  const roleHierarchy = {
    'super_admin': 6,
    'admin': 5,
    'teacher': 4,
    'staff': 3,
    'parent': 2,
    'student': 1
  };

  const userLevel = roleHierarchy[user.role as keyof typeof roleHierarchy] || 0;
  const requiredLevel = roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0;

  return userLevel >= requiredLevel;
};

export const canAccess = (resource: string, action: string): boolean => {
  const user = getCurrentUser();
  if (!user) return false;

  // Super admin can access everything
  if (user.role === 'super_admin') return true;

  // Define permissions based on role
  const permissions: Record<string, Record<string, string[]>> = {
    admin: {
      users: ['create', 'read', 'update', 'delete'],
      students: ['create', 'read', 'update', 'delete'],
      teachers: ['create', 'read', 'update', 'delete'],
      parents: ['create', 'read', 'update', 'delete'],
      payments: ['create', 'read', 'update', 'delete'],
      exams: ['create', 'read', 'update', 'delete'],
      results: ['create', 'read', 'update', 'delete'],
      reports: ['create', 'read', 'update', 'delete'],
      settings: ['read', 'update']
    },
    teacher: {
      students: ['read', 'update'],
      attendance: ['create', 'read', 'update'],
      grades: ['create', 'read', 'update'],
      assignments: ['create', 'read', 'update', 'delete'],
      exams: ['create', 'read', 'update', 'delete'],
      results: ['create', 'read', 'update'],
      reports: ['read']
    },
    student: {
      profile: ['read', 'update'],
      grades: ['read'],
      assignments: ['read'],
      exams: ['read'],
      results: ['read'],
      attendance: ['read']
    },
    parent: {
      children: ['read'],
      payments: ['read'],
      exams: ['read'],
      results: ['read'],
      reports: ['read'],
      communication: ['create', 'read']
    },
    staff: {
      students: ['read'],
      payments: ['create', 'read', 'update'],
      exams: ['read'],
      results: ['read'],
      reports: ['read']
    }
  };

  const rolePermissions = permissions[user.role];
  if (!rolePermissions) return false;

  const resourcePermissions = rolePermissions[resource];
  if (!resourcePermissions) return false;

  return resourcePermissions.includes(action);
};

export default apiClient;