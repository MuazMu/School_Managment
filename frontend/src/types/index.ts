// User and Authentication Types
export interface User {
  id: string
  email: string
  name: string
  firstName?: string
  lastName?: string
  role: UserRole
  avatar?: string
  phone?: string
  address?: string
  dateOfBirth?: string
  isActive: boolean
  lastLogin?: string
  createdAt?: string
  updatedAt?: string
  organizationId: string
  branchId?: string
  organization?: Organization
  branchIds?: string[]
}

export type UserRole = 'super_admin' | 'admin' | 'principal' | 'teacher' | 'student' | 'parent' | 'staff'

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface LoginCredentials {
  email: string
  password: string
  rememberMe?: boolean
}

export interface RegisterData {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  role: UserRole
  phone?: string
  organizationName?: string
}

export interface InviteData {
  email: string
  role: UserRole
  branchId?: string
  organizationId: string
}

// Organization and Branch Types
export interface Organization {
  id: string
  name: string
  slug: string
  logo?: string
  address: string
  phone: string
  email: string
  website?: string
  description?: string
  isActive: boolean
  settings: OrganizationSettings
  createdAt: string
  updatedAt: string
}

export interface Branch {
  id: string
  name: string
  code: string
  address: string
  phone: string
  email: string
  principalId?: string
  organizationId: string
  isActive: boolean
  settings: BranchSettings
  createdAt: string
  updatedAt: string
}

export interface OrganizationSettings {
  theme: string
  timeZone: string
  currency: string
  language: string
  academicYear: string
  features: string[]
}

export interface BranchSettings {
  maxStudents: number
  gradeSystem: 'percentage' | 'gpa' | 'letter'
  attendanceRequired: boolean
  feeStructure: FeeStructure[]
}

// Student Types
export interface Student {
  id: string
  studentId: string
  firstName: string
  lastName: string
  email?: string
  phone?: string
  dateOfBirth: string
  gender: 'male' | 'female' | 'other'
  address: string
  guardianName: string
  guardianPhone: string
  guardianEmail: string
  classId: string
  sectionId: string
  rollNumber: string
  admissionDate: string
  bloodGroup?: string
  photo?: string
  documents: StudentDocument[]
  isActive: boolean
  fees: StudentFee[]
  attendance: AttendanceRecord[]
  grades: Grade[]
  branchId: string
  organizationId: string
  createdAt: string
  updatedAt: string
}

export interface StudentDocument {
  id: string
  name: string
  type: string
  url: string
  uploadedAt: string
}

// Teacher Types
export interface Teacher {
  id: string
  employeeId: string
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth: string
  gender: 'male' | 'female' | 'other'
  address: string
  qualification: string
  experience: number
  subjects: string[]
  classes: string[]
  salary: number
  joinDate: string
  photo?: string
  documents: TeacherDocument[]
  isActive: boolean
  branchId: string
  organizationId: string
  createdAt: string
  updatedAt: string
}

export interface TeacherDocument {
  id: string
  name: string
  type: string
  url: string
  uploadedAt: string
}

// Academic Types
export interface Class {
  id: string
  name: string
  grade: number
  capacity: number
  classTeacherId?: string
  subjects: Subject[]
  sections: Section[]
  branchId: string
  organizationId: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Section {
  id: string
  name: string
  capacity: number
  classId: string
  teacherId?: string
  students: Student[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Subject {
  id: string
  name: string
  code: string
  description?: string
  teacherId?: string
  classId: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

// Fee Management Types
export interface FeeStructure {
  id: string
  name: string
  amount: number
  type: 'tuition' | 'transport' | 'library' | 'lab' | 'sports' | 'other'
  frequency: 'monthly' | 'quarterly' | 'half-yearly' | 'yearly' | 'one-time'
  isActive: boolean
}

export interface StudentFee {
  id: string
  studentId: string
  feeStructureId: string
  amount: number
  dueDate: string
  paidDate?: string
  status: 'pending' | 'paid' | 'overdue' | 'cancelled'
  paymentMethod?: string
  transactionId?: string
  discount?: number
  penalty?: number
  remarks?: string
  createdAt: string
  updatedAt: string
}

export interface Payment {
  id: string
  studentId: string
  amount: number
  method: 'cash' | 'card' | 'bank_transfer' | 'online' | 'cheque' | 'demand_draft'
  status: 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled'
  transactionId: string
  receiptNumber: string
  feeIds: string[]
  paidDate: string
  remarks?: string
  createdAt: string
  updatedAt: string
}

// Enhanced Payment Types for v2 API
export interface PaymentFormData {
  studentId: string
  feeCategories: PaymentFeeCategory[]
  paymentMethod: PaymentMethod
  amount: number
  discount?: number
  penalty?: number
  remarks?: string
  transactionDetails?: PaymentTransactionDetails
}

export interface PaymentFeeCategory {
  id: string
  name: string
  amount: number
  selected: boolean
}

export type PaymentMethod = 'cash' | 'cheque' | 'bank_transfer' | 'online' | 'card' | 'demand_draft'

export interface PaymentTransactionDetails {
  chequeNumber?: string
  chequeDate?: string
  bankName?: string
  transactionId?: string
  referenceNumber?: string
}

export interface PaymentReceipt {
  id: string
  receiptNumber: string
  studentName: string
  className: string
  amount: number
  method: PaymentMethod
  paidDate: string
  feeCategories: string[]
  organizationName: string
  branchName: string
}

export interface PaymentHistoryItem extends Payment {
  studentName: string
  className: string
  feeCategories: string[]
  canCancel: boolean
}

export interface PaymentDashboardStats {
  todayCollection: number
  monthlyCollection: number
  pendingFees: number
  totalStudents: number
  paidStudents: number
  overduePayments: number
  collectionTrend: CollectionTrendItem[]
  recentPayments: PaymentHistoryItem[]
}

export interface CollectionTrendItem {
  date: string
  amount: number
}

export interface PaymentReportFilters {
  startDate: string
  endDate: string
  classId?: string
  paymentMethod?: PaymentMethod
  status?: Payment['status']
}

export interface PaymentReportData {
  summary: {
    totalAmount: number
    totalPayments: number
    averageAmount: number
    collectionByMethod: Record<PaymentMethod, number>
    collectionByStatus: Record<Payment['status'], number>
  }
  payments: PaymentHistoryItem[]
  chartData: {
    dailyCollection: CollectionTrendItem[]
    methodDistribution: { method: PaymentMethod; amount: number }[]
    statusDistribution: { status: Payment['status']; count: number }[]
  }
}

export interface BulkImportPaymentResult extends BulkImportResult {
  validPayments: PaymentFormData[]
  duplicates: number
  invalidStudents: Array<{
    row: number
    studentId: string
    error: string
  }>
}

// Attendance Types
export interface AttendanceRecord {
  id: string
  studentId: string
  date: string
  status: 'present' | 'absent' | 'late' | 'excused'
  checkInTime?: string
  checkOutTime?: string
  remarks?: string
  markedBy: string
  createdAt: string
  updatedAt: string
}

export interface AttendanceSummary {
  studentId: string
  totalDays: number
  presentDays: number
  absentDays: number
  lateDays: number
  excusedDays: number
  attendancePercentage: number
}

// Exam and Grade Types
export interface Exam {
  id: string
  name: string
  type: 'unit' | 'midterm' | 'final' | 'quiz' | 'assignment'
  classId: string
  subjectId: string
  totalMarks: number
  passingMarks: number
  date: string
  duration: number
  syllabus?: string
  instructions?: string
  isActive: boolean
  branchId: string
  organizationId: string
  createdAt: string
  updatedAt: string
}

export interface Grade {
  id: string
  studentId: string
  examId: string
  marksObtained: number
  grade?: string
  remarks?: string
  teacherId: string
  gradedAt: string
  createdAt: string
  updatedAt: string
}

// Event and Calendar Types
export interface Event {
  id: string
  title: string
  description?: string
  type: 'holiday' | 'exam' | 'meeting' | 'sports' | 'cultural' | 'academic' | 'other'
  startDate: string
  endDate: string
  startTime?: string
  endTime?: string
  location?: string
  organizerId: string
  attendees: string[]
  isRecurring: boolean
  recurrencePattern?: RecurrencePattern
  branchId?: string
  organizationId: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface RecurrencePattern {
  type: 'daily' | 'weekly' | 'monthly' | 'yearly'
  interval: number
  endDate?: string
  occurrences?: number
}

// Notification Types
export interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  category: 'system' | 'academic' | 'fee' | 'attendance' | 'exam' | 'event'
  recipientType: 'all' | 'role' | 'class' | 'individual'
  recipients: string[]
  senderId: string
  isRead: boolean
  isActive: boolean
  scheduledAt?: string
  sentAt?: string
  createdAt: string
  updatedAt: string
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
  errors?: Record<string, string[]>
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

// Form Types
export interface FormField {
  name: string
  label: string
  type: 'text' | 'email' | 'password' | 'number' | 'date' | 'select' | 'textarea' | 'file' | 'checkbox'
  placeholder?: string
  required?: boolean
  options?: { value: string; label: string }[]
  validation?: Record<string, any>
}

// UI Component Types
export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

export interface TableColumn<T> {
  key: keyof T
  label: string
  sortable?: boolean
  render?: (value: any, row: T) => React.ReactNode
}

export interface TableProps<T> {
  data: T[]
  columns: TableColumn<T>[]
  loading?: boolean
  onSort?: (key: keyof T, direction: 'asc' | 'desc') => void
  onRowClick?: (row: T) => void
  pagination?: {
    page: number
    limit: number
    total: number
    onPageChange: (page: number) => void
  }
}

// Dashboard Types
export interface DashboardStats {
  totalStudents: number
  totalTeachers: number
  totalClasses: number
  attendanceToday: number
  pendingFees: number
  upcomingExams: number
  recentEvents: Event[]
  notifications: Notification[]
}

// File Upload Types
export interface FileUpload {
  file: File
  progress: number
  status: 'pending' | 'uploading' | 'completed' | 'error'
  error?: string
  url?: string
}

export interface BulkImportResult {
  total: number
  successful: number
  failed: number
  errors: Array<{
    row: number
    errors: string[]
  }>
}

// Extended Calendar and Timeline Types
export interface CalendarEvent extends Event {
  allDay?: boolean
  color?: string
  resource?: any
}

export interface TimetableSlot {
  id: string
  classId: string
  sectionId: string
  subjectId: string
  teacherId: string
  dayOfWeek: number // 0-6 (Sunday-Saturday)
  startTime: string
  endTime: string
  room?: string
  isActive: boolean
  branchId: string
  organizationId: string
  createdAt: string
  updatedAt: string
}

export interface Holiday {
  id: string
  name: string
  date: string
  type: 'national' | 'regional' | 'school' | 'academic'
  description?: string
  isRecurring: boolean
  recurrencePattern?: RecurrencePattern
  branchId?: string
  organizationId: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AcademicMilestone {
  id: string
  title: string
  description?: string
  date: string
  type: 'term_start' | 'term_end' | 'exam_period' | 'registration' | 'results' | 'break' | 'other'
  branchId?: string
  organizationId: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CalendarView {
  view: 'month' | 'week' | 'day' | 'agenda'
  date: Date
  filters: {
    eventTypes: string[]
    classes: string[]
    teachers: string[]
  }
}

export interface EventFormData {
  title: string
  description?: string
  type: Event['type']
  startDate: string
  endDate: string
  startTime?: string
  endTime?: string
  allDay?: boolean
  location?: string
  attendees: string[]
  isRecurring: boolean
  recurrencePattern?: RecurrencePattern
  branchId?: string
}

export interface TimetableFormData {
  classId: string
  sectionId: string
  subjectId: string
  teacherId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  room?: string
}

export interface HolidayFormData {
  name: string
  date: string
  type: Holiday['type']
  description?: string
  isRecurring: boolean
  recurrencePattern?: RecurrencePattern
  branchId?: string
}

export interface TimeSlot {
  start: Date
  end: Date
  isAvailable: boolean
  conflicts?: string[]
}

// Re-export attendance types
export * from './attendance'