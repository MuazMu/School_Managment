export interface Teacher {
  id: string
  employeeId: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: 'Male' | 'Female' | 'Other'
  email: string
  phone: string
  address: string
  city: string
  state: string
  zipCode: string

  // Professional Information
  department: string
  position: string
  specialization: string[]
  yearsOfExperience: number
  qualification: string
  certifications: string[]
  hireDate: string
  status: 'Active' | 'On Leave' | 'Resigned' | 'Retired' | 'Suspended'
  employmentType: 'Full-time' | 'Part-time' | 'Contract' | 'Substitute'

  // Contact Information
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string

  // Assignment Information
  assignedClasses: ClassAssignment[]
  subjectAssignments: SubjectAssignment[]
  workloadHours: number
  maxWorkloadHours: number

  // Performance & Analytics
  totalStudents: number
  performanceRating?: number
  lastPerformanceReview?: string

  // Personal Information
  profileImage?: string
  bio?: string
  skills?: string[]
  languages?: string[]
  notes?: string

  // System Information
  createdAt: string
  updatedAt: string
  createdBy: string
  updatedBy?: string
}

export interface ClassAssignment {
  id: string
  classId: string
  className: string
  gradeLevel: string
  section: string
  subject: string
  isHomeroom: boolean
  totalStudents: number
  weeklyHours: number
  assignedAt: string
}

export interface SubjectAssignment {
  id: string
  subjectId: string
  subjectName: string
  gradeLevel: string
  totalClasses: number
  totalStudents: number
  weeklyHours: number
  isMainSubject: boolean
  assignedAt: string
}

export interface TeacherQualification {
  id: string
  degree: string
  institution: string
  yearCompleted: string
  grade?: string
  specialization?: string
  isVerified: boolean
}

export interface TeacherCertification {
  id: string
  name: string
  issuingBody: string
  issueDate: string
  expiryDate?: string
  certificateNumber?: string
  isActive: boolean
}

export interface TeacherFilters {
  page?: number
  limit?: number
  search?: string
  department?: string
  specialization?: string
  status?: string
  employmentType?: string
  experienceRange?: string // e.g., "0-2", "3-5", "6-10", "10+"
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  hireYear?: string
  position?: string
}

export interface TeacherStats {
  totalTeachers: number
  activeTeachers: number
  statusBreakdown: {
    Active: number
    'On Leave': number
    Resigned: number
    Retired: number
    Suspended: number
  }
  departmentDistribution: {
    [department: string]: number
  }
  employmentTypeDistribution: {
    'Full-time': number
    'Part-time': number
    Contract: number
    Substitute: number
  }
  experienceDistribution: {
    '0-2 years': number
    '3-5 years': number
    '6-10 years': number
    '10+ years': number
  }
  subjectCoverage: {
    [subject: string]: {
      totalTeachers: number
      totalClasses: number
      averageWorkload: number
    }
  }
  workloadStats: {
    averageWorkload: number
    overloadedTeachers: number
    underutilizedTeachers: number
  }
  recentHires: number
}

export interface CreateTeacherData {
  employeeId: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: 'Male' | 'Female' | 'Other'
  email: string
  phone: string
  address: string
  city: string
  state: string
  zipCode: string
  department: string
  position: string
  specialization: string[]
  yearsOfExperience: number
  qualification: string
  certifications?: string[]
  hireDate: string
  employmentType: 'Full-time' | 'Part-time' | 'Contract' | 'Substitute'
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string
  maxWorkloadHours: number
  bio?: string
  skills?: string[]
  languages?: string[]
  notes?: string
}

export interface UpdateTeacherData extends Partial<CreateTeacherData> {
  id: string
}

export interface BulkTeacherOperation {
  teacherIds: string[]
  operation: 'delete' | 'updateStatus' | 'updateDepartment' | 'assignSubject' | 'export'
  data?: {
    status?: Teacher['status']
    department?: string
    subjectId?: string
    workloadHours?: number
  }
}

export interface TeacherImportData {
  employeeId: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  zipCode: string
  department: string
  position: string
  specialization: string
  yearsOfExperience: string
  qualification: string
  certifications?: string
  hireDate: string
  employmentType: string
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string
  maxWorkloadHours: string
  bio?: string
  skills?: string
  languages?: string
}

export interface TeacherExportOptions {
  format: 'csv' | 'excel' | 'pdf'
  fields: (keyof Teacher)[]
  filters?: TeacherFilters
  includeAssignments?: boolean
  includePhotos?: boolean
}

export interface DepartmentOption {
  id: string
  name: string
  description?: string
  headOfDepartment?: string
  totalTeachers: number
  subjects: string[]
}

export interface SubjectOption {
  id: string
  name: string
  code: string
  department: string
  gradeLevel: string[]
  weeklyHours: number
  isCore: boolean
  prerequisites?: string[]
}

export interface ClassOption {
  id: string
  name: string
  gradeLevel: string
  section: string
  capacity: number
  currentStudents: number
  subjects: string[]
  homeroomTeacher?: string
}

export interface TeacherAssignmentRequest {
  teacherId: string
  assignments: {
    classId?: string
    subjectId?: string
    weeklyHours: number
    isHomeroom?: boolean
  }[]
}

export interface TeacherWorkloadAnalysis {
  teacherId: string
  currentHours: number
  maxHours: number
  utilizationPercentage: number
  canTakeMore: boolean
  availableHours: number
  assignments: {
    type: 'class' | 'subject'
    name: string
    hours: number
    students: number
  }[]
}

export interface TeacherPerformanceMetrics {
  teacherId: string
  academicYear: string
  studentSatisfactionRating?: number
  classPerformanceAverage?: number
  attendanceRate: number
  professionalDevelopmentHours: number
  extracurricularInvolvement: number
  lastReviewDate?: string
  nextReviewDate?: string
  goals: string[]
  achievements: string[]
}

export interface AssignmentConflict {
  type: 'schedule' | 'workload' | 'qualification'
  message: string
  affectedAssignments: string[]
  severity: 'low' | 'medium' | 'high'
  suggestions: string[]
}

export type TeacherSortField =
  | 'firstName'
  | 'lastName'
  | 'employeeId'
  | 'department'
  | 'specialization'
  | 'yearsOfExperience'
  | 'status'
  | 'hireDate'
  | 'workloadHours'
  | 'totalStudents'
  | 'createdAt'

export type SortOrder = 'asc' | 'desc'

export type TeacherStatus = 'Active' | 'On Leave' | 'Resigned' | 'Retired' | 'Suspended'
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Substitute'

// Form validation types
export interface TeacherFormErrors {
  [key: string]: string
}

export interface TeacherFormData extends CreateTeacherData {
  id?: string
}

// API Response types
export interface PaginatedTeachersResponse {
  data: Teacher[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface TeacherOperationResult {
  success: number
  failed: number
  errors?: string[]
}

// Advanced search and filtering
export interface AdvancedTeacherFilters extends TeacherFilters {
  qualificationLevel?: string
  certificationRequired?: string
  availableForAssignment?: boolean
  workloadRange?: {
    min: number
    max: number
  }
  performanceRating?: {
    min: number
    max: number
  }
  dateRange?: {
    start: string
    end: string
  }
}

// Schedule and availability
export interface TeacherSchedule {
  teacherId: string
  weeklySchedule: {
    [day: string]: {
      periods: SchedulePeriod[]
      totalHours: number
    }
  }
  totalWeeklyHours: number
  availableSlots: AvailableSlot[]
}

export interface SchedulePeriod {
  periodNumber: number
  startTime: string
  endTime: string
  classId: string
  className: string
  subject: string
  gradeLevel: string
  isBreak?: boolean
}

export interface AvailableSlot {
  day: string
  periodNumber: number
  startTime: string
  endTime: string
  duration: number
}