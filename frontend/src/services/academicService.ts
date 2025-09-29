import { apiClient as api } from '@/lib/api'
import {
  Class,
  Subject,
  Exam,
  Grade,
  AcademicStats,
  GradeScale,
  ClassFilters,
  SubjectFilters,
  ExamFilters,
  GradeFilters,
  CreateClassData,
  UpdateClassData,
  CreateSubjectData,
  UpdateSubjectData,
  CreateExamData,
  UpdateExamData,
  CreateGradeData,
  UpdateGradeData,
  BulkGradeData,
  PaginatedClassesResponse,
  PaginatedSubjectsResponse,
  PaginatedExamsResponse,
  PaginatedGradesResponse,
  BulkOperationResult,
  ExportOptions
} from '@/types/academic'

class AcademicService {
  // Classes
  async fetchClasses(filters: ClassFilters): Promise<PaginatedClassesResponse> {
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await api.get(`/academic/classes?${params.toString()}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch classes')
    }
  }

  async fetchClassById(id: string): Promise<Class> {
    try {
      const response = await api.get(`/academic/classes/${id}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch class')
    }
  }

  async createClass(data: CreateClassData): Promise<Class> {
    try {
      const response = await api.post('/academic/classes', data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to create class')
    }
  }

  async updateClass(data: UpdateClassData): Promise<Class> {
    try {
      const response = await api.put(`/academic/classes/${data.id}`, data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to update class')
    }
  }

  async deleteClass(id: string): Promise<void> {
    try {
      await api.delete(`/academic/classes/${id}`)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to delete class')
    }
  }

  // Subjects
  async fetchSubjects(filters: SubjectFilters): Promise<PaginatedSubjectsResponse> {
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await api.get(`/academic/subjects?${params.toString()}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch subjects')
    }
  }

  async fetchSubjectById(id: string): Promise<Subject> {
    try {
      const response = await api.get(`/academic/subjects/${id}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch subject')
    }
  }

  async createSubject(data: CreateSubjectData): Promise<Subject> {
    try {
      const response = await api.post('/academic/subjects', data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to create subject')
    }
  }

  async updateSubject(data: UpdateSubjectData): Promise<Subject> {
    try {
      const response = await api.put(`/academic/subjects/${data.id}`, data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to update subject')
    }
  }

  async deleteSubject(id: string): Promise<void> {
    try {
      await api.delete(`/academic/subjects/${id}`)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to delete subject')
    }
  }

  // Exams
  async fetchExams(filters: ExamFilters): Promise<PaginatedExamsResponse> {
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await api.get(`/academic/exams?${params.toString()}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch exams')
    }
  }

  async fetchExamById(id: string): Promise<Exam> {
    try {
      const response = await api.get(`/academic/exams/${id}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch exam')
    }
  }

  async createExam(data: CreateExamData): Promise<Exam> {
    try {
      const response = await api.post('/academic/exams', data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to create exam')
    }
  }

  async updateExam(data: UpdateExamData): Promise<Exam> {
    try {
      const response = await api.put(`/academic/exams/${data.id}`, data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to update exam')
    }
  }

  async deleteExam(id: string): Promise<void> {
    try {
      await api.delete(`/academic/exams/${id}`)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to delete exam')
    }
  }

  // Grades
  async fetchGrades(filters: GradeFilters): Promise<PaginatedGradesResponse> {
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await api.get(`/academic/grades?${params.toString()}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch grades')
    }
  }

  async fetchGradeById(id: string): Promise<Grade> {
    try {
      const response = await api.get(`/academic/grades/${id}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch grade')
    }
  }

  async createGrade(data: CreateGradeData): Promise<Grade> {
    try {
      const response = await api.post('/academic/grades', data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to create grade')
    }
  }

  async updateGrade(data: UpdateGradeData): Promise<Grade> {
    try {
      const response = await api.put(`/academic/grades/${data.id}`, data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to update grade')
    }
  }

  async deleteGrade(id: string): Promise<void> {
    try {
      await api.delete(`/academic/grades/${id}`)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to delete grade')
    }
  }

  async bulkCreateGrades(data: BulkGradeData): Promise<BulkOperationResult> {
    try {
      const response = await api.post('/academic/grades/bulk', data)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to create grades in bulk')
    }
  }

  // Statistics and Analytics
  async fetchAcademicStats(): Promise<AcademicStats> {
    try {
      const response = await api.get('/academic/stats')
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch academic statistics')
    }
  }

  async fetchGradeScales(): Promise<GradeScale[]> {
    try {
      const response = await api.get('/academic/grade-scales')
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch grade scales')
    }
  }

  // Export functionality
  async exportClasses(options: ExportOptions): Promise<string> {
    try {
      const response = await api.post('/academic/classes/export', options, {
        responseType: 'blob'
      })
      return URL.createObjectURL(response.data)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to export classes')
    }
  }

  async exportSubjects(options: ExportOptions): Promise<string> {
    try {
      const response = await api.post('/academic/subjects/export', options, {
        responseType: 'blob'
      })
      return URL.createObjectURL(response.data)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to export subjects')
    }
  }

  async exportExams(options: ExportOptions): Promise<string> {
    try {
      const response = await api.post('/academic/exams/export', options, {
        responseType: 'blob'
      })
      return URL.createObjectURL(response.data)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to export exams')
    }
  }

  async exportGrades(options: ExportOptions): Promise<string> {
    try {
      const response = await api.post('/academic/grades/export', options, {
        responseType: 'blob'
      })
      return URL.createObjectURL(response.data)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to export grades')
    }
  }

  // Import functionality
  async importClasses(file: File): Promise<BulkOperationResult> {
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await api.post('/academic/classes/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to import classes')
    }
  }

  async importSubjects(file: File): Promise<BulkOperationResult> {
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await api.post('/academic/subjects/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to import subjects')
    }
  }

  async importGrades(file: File): Promise<BulkOperationResult> {
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await api.post('/academic/grades/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to import grades')
    }
  }

  // Analytics and Reports
  async fetchClassPerformanceReport(classId: string): Promise<any> {
    try {
      const response = await api.get(`/academic/reports/class-performance/${classId}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch class performance report')
    }
  }

  async fetchSubjectPerformanceReport(subjectId: string): Promise<any> {
    try {
      const response = await api.get(`/academic/reports/subject-performance/${subjectId}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch subject performance report')
    }
  }

  async fetchStudentProgressReport(studentId: string): Promise<any> {
    try {
      const response = await api.get(`/academic/reports/student-progress/${studentId}`)
      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch student progress report')
    }
  }
}

export const academicService = new AcademicService()
export type { PaginatedClassesResponse, PaginatedSubjectsResponse, PaginatedExamsResponse, PaginatedGradesResponse }