export interface Student {
  id: string
  studentId: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: 'Male' | 'Female' | 'Other'
  email: string
  phone?: string
  address: string
  city: string
  state: string
  zipCode: string

  // Academic Information
  gradeLevel: string
  section: string
  classId?: string
  enrollmentDate: string
  status: 'Active' | 'Graduated' | 'Transferred' | 'Dropped Out' | 'On Leave'

  // Guardian Information
  guardianFirstName: string
  guardianLastName: string
  guardianRelationship: string
  guardianPhone: string
  guardianEmail?: string

  // Emergency Contact
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string

  // Medical Information
  bloodGroup?: string
  allergies?: string
  medicalConditions?: string
  medications?: string

  // Additional Information
  profileImage?: string
  notes?: string
  createdAt: string
  updatedAt: string
  createdBy: string
  updatedBy?: string
}

export interface StudentFilters {
  page?: number
  limit?: number
  search?: string
  gradeLevel?: string
  section?: string
  status?: string
  gender?: string
  bloodGroup?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  classId?: string
  enrollmentYear?: string
}

export interface StudentStats {
  totalStudents: number
  activeStudents: number
  statusBreakdown: {
    Active: number
    Graduated: number
    Transferred: number
    'Dropped Out': number
    'On Leave': number
  }
  gradeDistribution: {
    [gradeLevel: string]: number
  }
  genderDistribution: {
    Male: number
    Female: number
    Other: number
  }
  recentEnrollments: number
}

export interface CreateStudentData {
  studentId: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: 'Male' | 'Female' | 'Other'
  email: string
  phone?: string
  address: string
  city: string
  state: string
  zipCode: string
  gradeLevel: string
  section: string
  classId?: string
  enrollmentDate: string
  guardianFirstName: string
  guardianLastName: string
  guardianRelationship: string
  guardianPhone: string
  guardianEmail?: string
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string
  bloodGroup?: string
  allergies?: string
  medicalConditions?: string
  medications?: string
  notes?: string
}

export interface UpdateStudentData extends Partial<CreateStudentData> {
  id: string
}

export interface BulkStudentOperation {
  studentIds: string[]
  operation: 'delete' | 'updateStatus' | 'updateClass' | 'export'
  data?: {
    status?: Student['status']
    classId?: string
    gradeLevel?: string
    section?: string
  }
}

export interface StudentImportData {
  firstName: string
  lastName: string
  studentId: string
  dateOfBirth: string
  gender: string
  email: string
  phone?: string
  address: string
  city: string
  state: string
  zipCode: string
  gradeLevel: string
  section: string
  guardianFirstName: string
  guardianLastName: string
  guardianRelationship: string
  guardianPhone: string
  guardianEmail?: string
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string
  bloodGroup?: string
  allergies?: string
  medicalConditions?: string
  medications?: string
}

export interface StudentExportOptions {
  format: 'csv' | 'excel' | 'pdf'
  fields: (keyof Student)[]
  filters?: StudentFilters
  includePhotos?: boolean
}

export interface ClassOption {
  id: string
  name: string
  gradeLevel: string
  section: string
  capacity: number
  currentStudents: number
}

export type StudentSortField =
  | 'firstName'
  | 'lastName'
  | 'studentId'
  | 'gradeLevel'
  | 'section'
  | 'status'
  | 'enrollmentDate'
  | 'createdAt'

export type SortOrder = 'asc' | 'desc'