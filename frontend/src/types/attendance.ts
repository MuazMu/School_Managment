export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused' | 'Sick'

export interface AttendanceRecord {
  id: string
  studentId: string
  classId: string
  subjectId?: string
  date: string
  status: AttendanceStatus
  period?: number
  timeIn?: string
  timeOut?: string
  notes?: string
  markedBy: string
  markedAt: string
  modifiedBy?: string
  modifiedAt?: string
  isLocked: boolean
}

export interface AttendanceStudent {
  id: string
  studentId: string
  firstName: string
  lastName: string
  profileImage?: string
  rollNumber?: string
  status: AttendanceStatus
  notes?: string
  timeIn?: string
  timeOut?: string
}

export interface AttendanceClass {
  id: string
  name: string
  gradeLevel: string
  section: string
  totalStudents: number
  teacher: {
    id: string
    name: string
  }
  subjects?: AttendanceSubject[]
}

export interface AttendanceSubject {
  id: string
  name: string
  code: string
  teacher: {
    id: string
    name: string
  }
  periods: number[]
}

export interface AttendanceMarkingSession {
  classId: string
  date: string
  subjectId?: string
  period?: number
  students: AttendanceStudent[]
  summary: AttendanceSummary
  isLocked: boolean
  lockedBy?: string
  lockedAt?: string
}

export interface AttendanceSummary {
  totalStudents: number
  present: number
  absent: number
  late: number
  excused: number
  sick: number
  attendanceRate: number
}

export interface AttendanceFilters {
  classId?: string
  studentId?: string
  subjectId?: string
  status?: AttendanceStatus
  dateFrom?: string
  dateTo?: string
  period?: number
  markedBy?: string
  page?: number
  limit?: number
  sortBy?: 'date' | 'student' | 'status' | 'markedAt'
  sortOrder?: 'asc' | 'desc'
}

export interface AttendanceStats {
  totalRecords: number
  overallAttendanceRate: number
  periodStats: {
    period: number
    attendanceRate: number
  }[]
  classStats: {
    classId: string
    className: string
    attendanceRate: number
    totalStudents: number
  }[]
  dailyStats: {
    date: string
    attendanceRate: number
    totalStudents: number
  }[]
  statusDistribution: {
    [K in AttendanceStatus]: number
  }
}

export interface StudentAttendanceReport {
  studentId: string
  studentName: string
  classId: string
  className: string
  totalDays: number
  presentDays: number
  absentDays: number
  lateDays: number
  excusedDays: number
  sickDays: number
  attendanceRate: number
  chronicAbsenteeism: boolean
  recentAbsences: AttendanceRecord[]
  monthlyBreakdown: {
    month: string
    attendanceRate: number
  }[]
}

export interface AttendanceAlert {
  id: string
  type: 'low_attendance' | 'chronic_absenteeism' | 'consecutive_absence' | 'late_arrival'
  studentId: string
  studentName: string
  classId: string
  className: string
  message: string
  threshold: number
  currentValue: number
  date: string
  isResolved: boolean
  resolvedBy?: string
  resolvedAt?: string
}

export interface AttendancePeriod {
  id: string
  name: string
  startTime: string
  endTime: string
  isBreak: boolean
  subjectId?: string
  gradeLevel?: string
}

export interface AttendancePolicy {
  id: string
  name: string
  description: string
  minimumAttendanceRate: number
  chronicAbsenteeismThreshold: number
  consecutiveAbsenceThreshold: number
  lateArrivalGracePeriod: number
  allowPastDateMarking: boolean
  pastDateMarkingDays: number
  autoLockAfterDays: number
  requireNotesForAbsence: boolean
  enableParentNotifications: boolean
  enableBiometricTracking: boolean
  gradeLevel?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface BulkAttendanceOperation {
  classId: string
  date: string
  subjectId?: string
  period?: number
  operation: 'mark_all_present' | 'mark_all_absent' | 'copy_previous_day' | 'reset_all'
  studentIds?: string[]
  status?: AttendanceStatus
  notes?: string
}

export interface AttendanceExportOptions {
  format: 'csv' | 'excel' | 'pdf'
  type: 'daily' | 'weekly' | 'monthly' | 'custom' | 'student_report'
  classId?: string
  studentId?: string
  subjectId?: string
  dateFrom: string
  dateTo: string
  includeNotes: boolean
  includeImages: boolean
  groupBy?: 'student' | 'class' | 'subject' | 'date'
}

export interface AttendanceImportData {
  studentId: string
  date: string
  status: AttendanceStatus
  subjectCode?: string
  period?: number
  timeIn?: string
  timeOut?: string
  notes?: string
}

export interface AttendanceValidationError {
  row: number
  field: string
  value: string
  error: string
}

export interface AttendanceImportResult {
  totalRecords: number
  successCount: number
  errorCount: number
  warnings: string[]
  errors: AttendanceValidationError[]
  duplicates: number
}

export interface AttendanceDashboardData {
  todayStats: AttendanceSummary
  weeklyTrend: {
    date: string
    attendanceRate: number
  }[]
  topPerformingClasses: {
    classId: string
    className: string
    attendanceRate: number
  }[]
  recentAlerts: AttendanceAlert[]
  upcomingEvents: {
    date: string
    event: string
    classesAffected: number
  }[]
}

export interface AttendanceCalendarData {
  date: string
  attendanceRate: number
  totalStudents: number
  hasEvents: boolean
  isHoliday: boolean
  holidayName?: string
}

// Form schemas
export interface MarkAttendanceForm {
  classId: string
  date: string
  subjectId?: string
  period?: number
  students: {
    studentId: string
    status: AttendanceStatus
    notes?: string
    timeIn?: string
    timeOut?: string
  }[]
}

export interface AttendanceSearchForm {
  classId?: string
  studentId?: string
  dateFrom?: string
  dateTo?: string
  status?: AttendanceStatus
  subjectId?: string
  period?: number
}

export interface AttendanceReportForm {
  type: 'daily' | 'weekly' | 'monthly' | 'custom' | 'student'
  classId?: string
  studentId?: string
  subjectId?: string
  dateFrom: string
  dateTo: string
  format: 'view' | 'export'
}

// Real-time updates
export interface AttendanceUpdate {
  type: 'attendance_marked' | 'attendance_updated' | 'session_locked' | 'alert_created'
  data: AttendanceRecord | AttendanceAlert | AttendanceMarkingSession
  timestamp: string
}

// Biometric integration
export interface BiometricAttendanceData {
  studentId: string
  deviceId: string
  timestamp: string
  biometricType: 'fingerprint' | 'face' | 'card'
  confidence: number
  location: string
}

// Mobile app support
export interface OfflineAttendanceData {
  sessionId: string
  classId: string
  date: string
  subjectId?: string
  period?: number
  records: Omit<AttendanceRecord, 'id' | 'markedAt'>[]
  syncStatus: 'pending' | 'syncing' | 'synced' | 'error'
  lastSyncAttempt?: string
}

export type AttendanceSortField =
  | 'date'
  | 'studentName'
  | 'studentId'
  | 'status'
  | 'markedAt'
  | 'attendanceRate'

export type SortOrder = 'asc' | 'desc'