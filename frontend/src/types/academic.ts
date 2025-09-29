export interface Class {
  id: string
  name: string
  code: string
  description?: string
  grade: string
  section: string
  academicYear: string
  capacity: number
  currentStrength: number
  classTeacherId: string
  classTeacherName: string
  subjects: Subject[]
  room?: string
  status: 'active' | 'inactive' | 'completed'
  startDate: string
  endDate: string
  createdAt: string
  updatedAt: string
}

export interface Subject {
  id: string
  name: string
  code: string
  description?: string
  credits: number
  type: 'core' | 'elective' | 'practical' | 'theory'
  department: string
  teacherId: string
  teacherName: string
  classId: string
  syllabus?: string
  textbooks?: string[]
  assessmentPattern: AssessmentPattern
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

export interface AssessmentPattern {
  internal: number // percentage
  external: number // percentage
  practical?: number // percentage
  assignments: number // percentage
  projects?: number // percentage
}

export interface Grade {
  id: string
  studentId: string
  studentName: string
  subjectId: string
  subjectName: string
  classId: string
  examId: string
  examName: string
  marksObtained: number
  totalMarks: number
  percentage: number
  grade: string
  gradePoint: number
  status: 'pass' | 'fail' | 'absent' | 'pending'
  remarks?: string
  enteredBy: string
  enteredAt: string
  updatedAt: string
}

export interface Exam {
  id: string
  name: string
  type: 'unit_test' | 'mid_term' | 'final' | 'practical' | 'assignment' | 'project'
  description?: string
  classId: string
  className: string
  subjectId: string
  subjectName: string
  totalMarks: number
  passingMarks: number
  duration: number // in minutes
  examDate: string
  startTime: string
  endTime: string
  venue?: string
  instructions?: string
  syllabus?: string
  status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled'
  createdBy: string
  invigilators: string[]
  results?: ExamResult[]
  createdAt: string
  updatedAt: string
}

export interface ExamResult {
  studentId: string
  studentName: string
  marksObtained: number
  status: 'present' | 'absent' | 'malpractice'
  remarks?: string
}

export interface GradeScale {
  id: string
  name: string
  minPercentage: number
  maxPercentage: number
  grade: string
  gradePoint: number
  description: string
  status: 'active' | 'inactive'
}

export interface AcademicStats {
  totalClasses: number
  activeClasses: number
  totalStudents: number
  totalSubjects: number
  totalExams: number
  upcomingExams: number
  completedExams: number
  pendingResults: number
  averageAttendance: number
  averageGrade: number
  topPerformers: TopPerformer[]
  recentActivity: AcademicActivity[]
}

export interface TopPerformer {
  studentId: string
  studentName: string
  className: string
  averageGrade: number
  totalSubjects: number
}

export interface AcademicActivity {
  id: string
  type: 'exam_scheduled' | 'result_published' | 'class_created' | 'grade_updated'
  description: string
  timestamp: string
  userId: string
  userName: string
}

// Filter and Search Types
export interface ClassFilters {
  page: number
  limit: number
  search: string
  grade?: string
  section?: string
  status?: string
  academicYear?: string
  sortBy: 'name' | 'code' | 'grade' | 'capacity' | 'currentStrength' | 'createdAt'
  sortOrder: 'asc' | 'desc'
}

export interface SubjectFilters {
  page: number
  limit: number
  search: string
  type?: string
  department?: string
  classId?: string
  teacherId?: string
  status?: string
  sortBy: 'name' | 'code' | 'credits' | 'type' | 'createdAt'
  sortOrder: 'asc' | 'desc'
}

export interface ExamFilters {
  page: number
  limit: number
  search: string
  type?: string
  classId?: string
  subjectId?: string
  status?: string
  dateFrom?: string
  dateTo?: string
  sortBy: 'name' | 'examDate' | 'type' | 'totalMarks' | 'createdAt'
  sortOrder: 'asc' | 'desc'
}

export interface GradeFilters {
  page: number
  limit: number
  search: string
  classId?: string
  subjectId?: string
  examId?: string
  studentId?: string
  grade?: string
  status?: string
  sortBy: 'studentName' | 'subjectName' | 'marksObtained' | 'percentage' | 'enteredAt'
  sortOrder: 'asc' | 'desc'
}

// Form Data Types
export interface CreateClassData {
  name: string
  code: string
  description?: string
  grade: string
  section: string
  academicYear: string
  capacity: number
  classTeacherId: string
  room?: string
  startDate: string
  endDate: string
}

export interface UpdateClassData extends CreateClassData {
  id: string
  currentStrength?: number
  status?: 'active' | 'inactive' | 'completed'
}

export interface CreateSubjectData {
  name: string
  code: string
  description?: string
  credits: number
  type: 'core' | 'elective' | 'practical' | 'theory'
  department: string
  teacherId: string
  classId: string
  syllabus?: string
  textbooks?: string[]
  assessmentPattern: AssessmentPattern
}

export interface UpdateSubjectData extends CreateSubjectData {
  id: string
  status?: 'active' | 'inactive'
}

export interface CreateExamData {
  name: string
  type: 'unit_test' | 'mid_term' | 'final' | 'practical' | 'assignment' | 'project'
  description?: string
  classId: string
  subjectId: string
  totalMarks: number
  passingMarks: number
  duration: number
  examDate: string
  startTime: string
  endTime: string
  venue?: string
  instructions?: string
  syllabus?: string
  invigilators: string[]
}

export interface UpdateExamData extends CreateExamData {
  id: string
  status?: 'scheduled' | 'ongoing' | 'completed' | 'cancelled'
}

export interface CreateGradeData {
  studentId: string
  subjectId: string
  classId: string
  examId: string
  marksObtained: number
  totalMarks: number
  status: 'pass' | 'fail' | 'absent' | 'pending'
  remarks?: string
}

export interface UpdateGradeData extends CreateGradeData {
  id: string
}

export interface BulkGradeData {
  examId: string
  grades: {
    studentId: string
    marksObtained: number
    status: 'pass' | 'fail' | 'absent' | 'pending'
    remarks?: string
  }[]
}

// API Response Types
export interface PaginatedClassesResponse {
  data: Class[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface PaginatedSubjectsResponse {
  data: Subject[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface PaginatedExamsResponse {
  data: Exam[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface PaginatedGradesResponse {
  data: Grade[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface BulkOperationResult {
  success: number
  failed: number
  errors?: string[]
}

export interface ExportOptions {
  format: 'csv' | 'excel' | 'pdf'
  includeStats: boolean
  dateRange?: {
    from: string
    to: string
  }
  filters?: any
}