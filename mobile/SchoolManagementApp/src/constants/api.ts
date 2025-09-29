// API Configuration
export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api/v1',
  TIMEOUT: 10000,
};

// API Endpoints
export const API_ENDPOINTS = {
  // Authentication
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  REFRESH_TOKEN: '/auth/refresh',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  CHANGE_PASSWORD: '/auth/change-password',

  // User Management
  PROFILE: '/users/profile',
  UPDATE_PROFILE: '/users/profile',
  UPLOAD_AVATAR: '/users/avatar',

  // Student endpoints
  STUDENT_DASHBOARD: '/students/dashboard',
  STUDENT_GRADES: '/students/grades',
  STUDENT_ATTENDANCE: '/students/attendance',
  STUDENT_ASSIGNMENTS: '/students/assignments',
  STUDENT_FEES: '/students/fees',
  STUDENT_NOTIFICATIONS: '/students/notifications',
  SUBMIT_ASSIGNMENT: '/students/assignments/submit',

  // Teacher endpoints
  TEACHER_DASHBOARD: '/teachers/dashboard',
  TEACHER_CLASSES: '/teachers/classes',
  TEACHER_STUDENTS: '/teachers/students',
  MARK_ATTENDANCE: '/teachers/attendance',
  ENTER_GRADES: '/teachers/grades',
  TEACHER_SCHEDULE: '/teachers/schedule',
  SEND_MESSAGE: '/teachers/messages',

  // Parent endpoints
  PARENT_DASHBOARD: '/parents/dashboard',
  PARENT_CHILDREN: '/parents/children',
  CHILD_PROGRESS: '/parents/children/{childId}/progress',
  CHILD_ATTENDANCE: '/parents/children/{childId}/attendance',
  CHILD_FEES: '/parents/children/{childId}/fees',
  PAY_FEES: '/parents/payments',
  PARENT_MESSAGES: '/parents/messages',

  // Admin endpoints
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_USERS: '/admin/users',
  ADMIN_STUDENTS: '/admin/students',
  ADMIN_TEACHERS: '/admin/teachers',
  ADMIN_PARENTS: '/admin/parents',
  ADMIN_CLASSES: '/admin/classes',
  ADMIN_SUBJECTS: '/admin/subjects',
  ADMIN_ANNOUNCEMENTS: '/admin/announcements',

  // Common endpoints
  NOTIFICATIONS: '/notifications',
  MARK_NOTIFICATION_READ: '/notifications/{notificationId}/read',
  UPLOAD_FILE: '/files/upload',
  DOWNLOAD_FILE: '/files/{fileId}/download',
  CALENDAR_EVENTS: '/calendar/events',
  ANNOUNCEMENTS: '/announcements',
};

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

// Request/Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  per_page: number;
}

// Error Types
export interface ApiError {
  message: string;
  status: number;
  errors?: Record<string, string[]>;
}