import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Users,
  Plus,
  RefreshCw,
  Download,
  Upload,
  Settings,
  AlertCircle,
  BookOpen,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  GraduationCap,
  CheckSquare,
  ChevronDown,
  UserCheck,
  X,
  FileSpreadsheet,
  FileText
} from 'lucide-react'
import {
  Student,
  StudentFilters,
  StudentStats,
  CreateStudentData,
  UpdateStudentData,
  BulkStudentOperation,
  StudentExportOptions,
  StudentSortField,
  SortOrder
} from '@/types/student'
import { studentService, PaginatedStudentsResponse } from '@/services/studentService'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import StudentSearch from '@/components/students/StudentSearch'
import StudentTable from '@/components/students/StudentTable'
import StudentForm from '@/components/students/StudentForm'
import StudentStatsComponent from '@/components/students/StudentStats'
import BulkOperations from '@/components/students/BulkOperations'
import PhotoUpload from '@/components/students/PhotoUpload'
import { cn } from '@/lib/utils'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

const DEFAULT_FILTERS: StudentFilters = {
  page: 1,
  limit: 30,
  search: '',
  sortBy: 'firstName',
  sortOrder: 'asc'
}

const STUDENTS_PER_PAGE = 30

const StudentsPage: React.FC = () => {
  const queryClient = useQueryClient()

  // State management
  const [filters, setFilters] = useState<StudentFilters>(DEFAULT_FILTERS)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set())
  const [selectAll, setSelectAll] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showPhotoModal, setShowPhotoModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [photoStudent, setPhotoStudent] = useState<Student | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [classFilter, setClassFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'name' | 'id' | 'grade' | 'date'>('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [currentPage, setCurrentPage] = useState(1)
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)

  // Fetch students with filters
  const {
    data: studentsResponse,
    isLoading: isLoadingStudents,
    error: studentsError,
    refetch: refetchStudents
  } = useQuery<PaginatedStudentsResponse>({
    queryKey: ['students', filters],
    queryFn: () => studentService.fetchStudents(filters),
    keepPreviousData: true,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  // Fetch student statistics
  const {
    data: stats,
    isLoading: isLoadingStats,
    error: statsError
  } = useQuery<StudentStats>({
    queryKey: ['studentStats'],
    queryFn: () => studentService.fetchStudentStats(),
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
    staleTime: 2 * 60 * 1000, // 2 minutes
  })

  // Create student mutation
  const createStudentMutation = useMutation({
    mutationFn: (data: CreateStudentData) => studentService.createStudent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['studentStats'] })
      setShowAddModal(false)
      toast.success('Student created successfully!')
    },
    onError: (error: any) => {
      console.error('Create student error:', error)
      toast.error(error.message || 'Failed to create student')
    }
  })

  // Update student mutation
  const updateStudentMutation = useMutation({
    mutationFn: (data: UpdateStudentData) => studentService.updateStudent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['studentStats'] })
      setShowEditModal(false)
      setEditingStudent(null)
      toast.success('Student updated successfully!')
    },
    onError: (error: any) => {
      console.error('Update student error:', error)
      toast.error(error.message || 'Failed to update student')
    }
  })

  // Delete student mutation
  const deleteStudentMutation = useMutation({
    mutationFn: (studentId: string) => studentService.deleteStudent(studentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['studentStats'] })
      setSelectedStudents(prev => prev.filter(id => id !== editingStudent?.id))
      toast.success('Student deleted successfully!')
    },
    onError: (error: any) => {
      console.error('Delete student error:', error)
      toast.error(error.message || 'Failed to delete student')
    }
  })

  // Bulk operations mutation
  const bulkOperationMutation = useMutation({
    mutationFn: (operation: BulkStudentOperation) => studentService.bulkOperation(operation),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['studentStats'] })
      setSelectedStudents([])
      if (result) {
        toast.success(`Operation completed! ${result.success} student(s) processed successfully.`)
        if (result.failed > 0) {
          toast.warning(`${result.failed} student(s) failed to process.`)
        }
      }
    },
    onError: (error: any) => {
      console.error('Bulk operation error:', error)
      toast.error(error.message || 'Failed to perform bulk operation')
    }
  })

  // Photo upload mutation
  const photoUploadMutation = useMutation({
    mutationFn: ({ studentId, file }: { studentId: string; file: File }) =>
      studentService.uploadStudentPhoto(studentId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      setShowPhotoModal(false)
      setPhotoStudent(null)
      toast.success('Photo uploaded successfully!')
    },
    onError: (error: any) => {
      console.error('Photo upload error:', error)
      toast.error(error.message || 'Failed to upload photo')
    }
  })

  // Import students mutation
  const importStudentsMutation = useMutation({
    mutationFn: (file: File) => studentService.importStudents(file),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['studentStats'] })
      if (result) {
        toast.success(`Import completed! ${result.success} student(s) imported successfully.`)
        if (result.failed > 0) {
          toast.warning(`${result.failed} student(s) failed to import.`)
        }
      }
    },
    onError: (error: any) => {
      console.error('Import error:', error)
      toast.error(error.message || 'Failed to import students')
    }
  })

  // Export students mutation
  const exportStudentsMutation = useMutation({
    mutationFn: (options: StudentExportOptions) => studentService.exportStudents(options),
    onSuccess: (downloadUrl) => {
      if (downloadUrl) {
        // Create temporary link and download
        const link = document.createElement('a')
        link.href = downloadUrl
        link.download = 'students_export'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        toast.success('Export completed successfully!')
      }
    },
    onError: (error: any) => {
      console.error('Export error:', error)
      toast.error(error.message || 'Failed to export students')
    }
  })

  // Event handlers
  const handleFiltersChange = useCallback((newFilters: StudentFilters) => {
    setFilters(newFilters)
    setSelectedStudents([]) // Clear selection when filters change
  }, [])

  const handleSearch = useCallback((query: string) => {
    setFilters(prev => ({ ...prev, search: query, page: 1 }))
    setSelectedStudents([])
  }, [])

  const handleSort = useCallback((field: StudentSortField, order: SortOrder) => {
    setFilters(prev => ({ ...prev, sortBy: field, sortOrder: order, page: 1 }))
  }, [])

  const handlePageChange = useCallback((page: number) => {
    setFilters(prev => ({ ...prev, page }))
  }, [])

  const handleItemsPerPageChange = useCallback((limit: number) => {
    setFilters(prev => ({ ...prev, limit, page: 1 }))
  }, [])

  const handleStudentSelect = useCallback((studentId: string) => {
    setSelectedStudents(prev =>
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    )
  }, [])

  const handleSelectAll = useCallback((selectAll: boolean) => {
    if (selectAll && studentsResponse?.data) {
      setSelectedStudents(studentsResponse.data.map(student => student.id))
    } else {
      setSelectedStudents([])
    }
  }, [studentsResponse?.data])

  const handleEdit = useCallback((student: Student) => {
    setEditingStudent(student)
    setShowEditModal(true)
  }, [])

  const handleDelete = useCallback(async (student: Student) => {
    if (window.confirm(`Are you sure you want to delete ${student.firstName} ${student.lastName}?`)) {
      deleteStudentMutation.mutate(student.id)
    }
  }, [deleteStudentMutation])

  const handleView = useCallback((student: Student) => {
    // For now, just edit. In the future, could open a detailed view modal
    handleEdit(student)
  }, [handleEdit])

  const handlePhotoUpload = useCallback((student: Student) => {
    setPhotoStudent(student)
    setShowPhotoModal(true)
  }, [])

  const handleCreateStudent = useCallback(async (data: CreateStudentData) => {
    await createStudentMutation.mutateAsync(data)
  }, [createStudentMutation])

  const handleUpdateStudent = useCallback(async (data: UpdateStudentData) => {
    await updateStudentMutation.mutateAsync(data)
  }, [updateStudentMutation])

  const handleBulkOperation = useCallback(async (operation: BulkStudentOperation) => {
    await bulkOperationMutation.mutateAsync(operation)
  }, [bulkOperationMutation])

  const handleImport = useCallback(async (file: File) => {
    await importStudentsMutation.mutateAsync(file)
  }, [importStudentsMutation])

  const handleExport = useCallback(async (options: StudentExportOptions) => {
    await exportStudentsMutation.mutateAsync(options)
  }, [exportStudentsMutation])

  const handlePhotoUploadComplete = useCallback(async (studentId: string, file: File) => {
    return await photoUploadMutation.mutateAsync({ studentId, file })
  }, [photoUploadMutation])

  const handleFileImport = useCallback(async () => {
    if (!importFile) {
      toast.error('Please select a file to import')
      return
    }

    try {
      await importStudentsMutation.mutateAsync(importFile)
      setIsImportDialogOpen(false)
      setImportFile(null)
    } catch (error) {
      console.error('Import failed:', error)
    }
  }, [importFile, importStudentsMutation])

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      const validTypes = ['.xlsx', '.xls', '.csv']
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))

      if (!validTypes.includes(fileExtension)) {
        toast.error('Please select a valid Excel (.xlsx, .xls) or CSV (.csv) file')
        return
      }

      setImportFile(file)
      setIsImportDialogOpen(true)
    }
  }, [])

  const students = studentsResponse?.data || []
  const pagination = studentsResponse?.pagination

  const isLoading = isLoadingStudents || isLoadingStats
  const hasError = studentsError || statsError

  // Enhanced search function with highlighting
  const highlightSearchTerm = (text: string, searchTerm: string) => {
    if (!searchTerm || !text) return text

    const searchWords = searchTerm.trim().split(/\s+/)
    let highlightedText = text

    searchWords.forEach(word => {
      if (word.length > 0) {
        const regex = new RegExp(`(${word})`, 'gi')
        highlightedText = highlightedText.replace(regex, (match) =>
          `<mark class="bg-yellow-200 px-1 rounded">${match}</mark>`
        )
      }
    })

    return <span dangerouslySetInnerHTML={{ __html: highlightedText }} />
  }

  // Format grade level
  const formatGradeLevel = (grade: string) => {
    return grade.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  // Get student initials
  const getInitials = (firstName?: string, lastName?: string) => {
    const firstInitial = firstName?.charAt(0) ?? ''
    const lastInitial = lastName?.charAt(0) ?? ''
    return `${firstInitial}${lastInitial}`.toUpperCase() || 'ST'
  }

  // Get status variant
  const getStatusVariant = (status: string) => {
    const statusMap = {
      'Active': 'success' as const,
      'Graduated': 'info' as const,
      'Transferred Out': 'warning' as const,
      'Dropped Out': 'error' as const,
      'On Leave': 'neutral' as const
    }
    return statusMap[status as keyof typeof statusMap] || 'neutral' as const
  }

  // Selection handlers
  const handleSelectStudent = (studentId: string, checked: boolean) => {
    const newSelected = new Set(selectedStudents)
    if (checked) {
      newSelected.add(studentId)
    } else {
      newSelected.delete(studentId)
    }
    setSelectedStudents(newSelected)
    setSelectAll(newSelected.size === students?.length)
  }

  // Export functions
  const getStudentsToExport = () => {
    if (selectedStudents.size > 0) {
      return students?.filter(student => selectedStudents.has(student.id)) || []
    }
    return students || []
  }

  const exportToExcel = () => {
    const studentsToExport = getStudentsToExport()

    if (!studentsToExport || studentsToExport.length === 0) {
      toast.error('No students selected for export')
      return
    }

    const worksheetData = studentsToExport.map(student => ({
      'Student ID': student.studentId,
      'First Name': student.firstName,
      'Last Name': student.lastName,
      'Grade Level': student.gradeLevel,
      'Section': student.section,
      'Gender': student.gender || '',
      'Date of Birth': student.dateOfBirth || '',
      'Email': student.email || '',
      'Phone': student.phone || '',
      'Guardian Phone': student.guardianPhone || '',
      'Status': student.status,
      'Enrollment Date': student.enrollmentDate || '',
    }))

    const worksheet = XLSX.utils.json_to_sheet(worksheetData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Students')

    const fileName = selectedStudents.size > 0
      ? `students_selected_${new Date().toISOString().split('T')[0]}.xlsx`
      : `students_all_${new Date().toISOString().split('T')[0]}.xlsx`

    XLSX.writeFile(workbook, fileName)
    toast.success(`${studentsToExport.length} students exported to Excel successfully`)
    setIsExportDialogOpen(false)
  }

  const exportToCSV = () => {
    const studentsToExport = getStudentsToExport()

    if (!studentsToExport || studentsToExport.length === 0) {
      toast.error('No students selected for export')
      return
    }

    const csvHeaders = [
      'Student ID', 'First Name', 'Last Name', 'Grade Level', 'Section',
      'Email', 'Phone', 'Guardian Phone', 'Status', 'Enrollment Date'
    ]

    const csvData = studentsToExport.map(student => [
      student.studentId,
      student.firstName,
      student.lastName,
      student.gradeLevel,
      student.section || '',
      student.email || '',
      student.phone || '',
      student.guardianPhone || '',
      student.status,
      student.enrollmentDate || ''
    ])

    const csvContent = [csvHeaders, ...csvData]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `students_export_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)

    toast.success(`${studentsToExport.length} students exported to CSV successfully`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Premium Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 pb-20 pt-16">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/90 via-blue-700/90 to-indigo-800/90" />
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }} />
        </div>

        {/* Enhanced Floating Shapes with Animation */}
        <div className="absolute top-10 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse" />
        <div className="absolute top-20 right-20 w-16 h-16 bg-white/10 rounded-full animate-pulse delay-1000" />
        <div className="absolute bottom-20 left-1/3 w-12 h-12 bg-white/10 rounded-full animate-pulse delay-500" />
        <div className="absolute top-1/2 left-20 w-8 h-8 bg-white/8 rounded-full animate-pulse delay-300" />
        <div className="absolute top-1/3 right-1/4 w-14 h-14 bg-white/8 rounded-full animate-pulse delay-700" />
        <div className="absolute bottom-1/3 right-10 w-10 h-10 bg-white/8 rounded-full animate-pulse delay-900" />
        <div className="absolute top-1/4 left-1/2 w-6 h-6 bg-white/6 rounded-full animate-pulse delay-400" />
        <div className="absolute bottom-10 left-1/4 w-18 h-18 bg-white/8 rounded-full animate-pulse delay-800" />

        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-8 inline-flex items-center rounded-full bg-white/10 backdrop-blur-sm px-6 py-2 text-sm font-medium text-white/90 ring-1 ring-white/20">
              <Users className="mr-2 h-4 w-4" />
              Student Information System
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
              Student <span className="bg-gradient-to-r from-blue-200 to-cyan-200 bg-clip-text text-transparent">Management</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-blue-100">
              Comprehensive student data management with advanced search, analytics, and bulk operations.
              Streamline your educational administration with premium tools.
            </p>
          </div>
        </div>

        {/* Bottom Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg className="w-full h-20 fill-current text-slate-50" viewBox="0 0 1440 120" preserveAspectRatio="none">
            <path d="M0,60 C240,120 480,0 720,60 C960,120 1200,0 1440,60 L1440,120 L0,120 Z" />
          </svg>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 -mt-10 space-y-8 px-6 pb-16">
        {/* Action Bar */}
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 p-6 shadow-xl">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Quick Actions</h2>
              <p className="text-sm text-gray-600">Manage students efficiently with powerful tools</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-0 hover:from-emerald-600 hover:to-teal-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Export ({selectedStudents.size > 0 ? selectedStudents.size : students?.length || 0})
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-background border shadow-md">
                  <DropdownMenuItem onClick={() => handleExport('excel')} className="cursor-pointer">
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Export as Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('csv')} className="cursor-pointer">
                    <FileText className="h-4 w-4 mr-2" />
                    Export as CSV
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="bg-gradient-to-r from-orange-500 to-red-600 text-white border-0 hover:from-orange-600 hover:to-red-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Bulk Import
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-background border shadow-md">
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <label>
                      <FileSpreadsheet className="h-4 w-4 mr-2" />
                      Import Excel/CSV
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </label>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => window.open('/templates/student-import-template.xlsx', '_blank')}
                    className="cursor-pointer"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Download Template
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Sheet open={showAddModal} onOpenChange={setShowAddModal}>
                <SheetTrigger asChild>
                  <Button
                    className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-0 px-6 py-2.5"
                    onClick={() => setEditingStudent(null)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Student
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-full sm:max-w-2xl overflow-y-auto bg-white/95 backdrop-blur-glass border-l border-white/20 shadow-2xl">
                  {/* Premium Header */}
                  <SheetHeader className="relative overflow-hidden bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-6 -mx-6 -mt-6 mb-6">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/90 via-purple-600/90 to-pink-600/90" />
                    <div className="absolute inset-0 opacity-20"
                         style={{
                           backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                         }} />

                    <div className="relative">
                      <div className="flex items-center gap-3 text-2xl font-bold text-white mb-3">
                        <div className="p-3 bg-white/20 backdrop-blur-sm rounded-full">
                          {editingStudent ? <Edit className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
                        </div>
                        <SheetTitle className="text-2xl font-bold text-white">
                          {editingStudent ? 'Edit Student Record' : 'Add New Student'}
                        </SheetTitle>
                      </div>
                      <p className="text-indigo-100 text-lg">
                        {editingStudent
                          ? 'Update student information and documents with comprehensive details'
                          : 'Create a comprehensive student profile with all required information and documents'
                        }
                      </p>
                    </div>
                  </SheetHeader>

                  {/* Premium Form Container */}
                  <div className="bg-white/80 backdrop-blur-sm border border-white/30 shadow-xl rounded-2xl p-6 mt-6">
                    <StudentForm
                      student={editingStudent}
                      onSubmit={editingStudent ? handleUpdateStudent : handleCreateStudent}
                      onCancel={() => {
                        setShowAddModal(false)
                        setEditingStudent(null)
                      }}
                      isLoading={editingStudent ? updateStudentMutation.isPending : createStudentMutation.isPending}
                    />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>

        {/* Premium Stats Cards */}
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Total Students Card */}
            <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-transparent" />
              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-medium">Total Students</p>
                  <p className="text-3xl font-bold mt-1">
                    {!stats ? (
                      <div className="h-8 w-20 bg-white/20 rounded animate-pulse" />
                    ) : (
                      stats?.totalStudents || 0
                    )}
                  </p>
                </div>
                <div className="p-3 bg-white/10 rounded-full">
                  <Users className="h-8 w-8" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-300 to-blue-400" />
            </div>

            {/* Active Students Card */}
            <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/20 to-transparent" />
              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-emerald-100 text-sm font-medium">Active Students</p>
                  <p className="text-3xl font-bold mt-1">
                    {!stats ? (
                      <div className="h-8 w-20 bg-white/20 rounded animate-pulse" />
                    ) : (
                      stats?.activeStudents || 0
                    )}
                  </p>
                </div>
                <div className="p-3 bg-white/10 rounded-full">
                  <GraduationCap className="h-8 w-8" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-300 to-emerald-400" />
            </div>

            {/* Selected Students Card */}
            <div className={`group relative overflow-hidden rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 ${
              selectedStudents.size > 0
                ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                : 'bg-gradient-to-br from-slate-500 to-slate-600'
            }`}>
              <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-white/90 text-sm font-medium">Selected</p>
                  <p className="text-3xl font-bold mt-1">{selectedStudents.size}</p>
                </div>
                <div className="p-3 bg-white/10 rounded-full">
                  <CheckSquare className="h-8 w-8" />
                </div>
              </div>
              <div className={`absolute bottom-0 left-0 right-0 h-1 ${
                selectedStudents.size > 0
                  ? 'bg-gradient-to-r from-amber-300 to-orange-400'
                  : 'bg-gradient-to-r from-slate-300 to-slate-400'
              }`} />
            </div>
          </div>
        </div>

        {/* Premium Search and Filters */}
        <div className="mx-auto max-w-7xl">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-slate-50 to-blue-50/50 px-6 py-5 border-b border-white/20">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Filter className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Advanced Search & Filters</h3>
                  <p className="text-sm text-gray-600">Search by Student ID, Name, Email, or Phone Numbers</p>
                </div>
              </div>
              {selectedStudents.size > 0 && (
                <div className="mt-4 p-4 bg-blue-50/50 rounded-xl border border-blue-200/50">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center px-3 py-1.5 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                      <CheckSquare className="h-4 w-4 mr-1.5" />
                      {selectedStudents.size} student{selectedStudents.size !== 1 ? 's' : ''} selected
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedStudents(new Set())}
                        className="bg-white hover:bg-gray-50 border-gray-200"
                      >
                        Clear Selection
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2">
                  <div className="relative group">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <Input
                      placeholder="Search by Student ID, Name, Email, or Phone..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-12 pr-4 py-3 bg-white/50 border-2 border-gray-200 focus:border-blue-500 focus:bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 placeholder:text-gray-400"
                    />
                    {searchTerm && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <button
                          onClick={() => setSearchTerm('')}
                          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                        >
                          <X className="h-4 w-4 text-gray-400" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="bg-white/50 border-2 border-gray-200 focus:border-blue-500 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Graduated">Graduated</SelectItem>
                    <SelectItem value="Transferred">Transferred</SelectItem>
                    <SelectItem value="Dropped Out">Dropped Out</SelectItem>
                    <SelectItem value="On Leave">On Leave</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={gradeFilter} onValueChange={setGradeFilter}>
                  <SelectTrigger className="bg-white/50 border-2 border-gray-200 focus:border-blue-500 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                    <SelectValue placeholder="Filter by grade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Grades</SelectItem>
                    <SelectItem value="pre_k">Pre-K</SelectItem>
                    <SelectItem value="kg">KG</SelectItem>
                    <SelectItem value="prep">PREP</SelectItem>
                    <SelectItem value="kindergarten">Kindergarten</SelectItem>
                    {Array.from({length: 12}, (_, i) => (
                      <SelectItem key={i} value={`grade_${i + 1}`}>Grade {i + 1}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select value={sortBy} onValueChange={(value) => setSortBy(value as typeof sortBy)}>
                  <SelectTrigger className="bg-white/50 border-2 border-gray-200 focus:border-blue-500 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Sort by Name</SelectItem>
                    <SelectItem value="id">Sort by Student ID</SelectItem>
                    <SelectItem value="grade">Sort by Grade</SelectItem>
                    <SelectItem value="date">Sort by Enrollment Date</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as typeof sortOrder)}>
                  <SelectTrigger className="bg-white/50 border-2 border-gray-200 focus:border-blue-500 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                    <SelectValue placeholder="Sort order" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="asc">Ascending (A-Z, 1-9)</SelectItem>
                    <SelectItem value="desc">Descending (Z-A, 9-1)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>


      {/* Error Display */}
      {hasError && (
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-red-50/80 to-orange-50/80 rounded-2xl"></div>
          <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-red-200 shadow-premium p-6">
            <div className="flex items-center space-x-3">
              <AlertCircle className="h-6 w-6 text-red-600" />
              <div>
                <h3 className="text-lg font-semibold text-red-900">Error Loading Data</h3>
                <p className="text-red-700 mt-1">
                  {studentsError?.message || statsError?.message || 'Failed to load student data'}
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    refetchStudents()
                    queryClient.refetchQueries({ queryKey: ['studentStats'] })
                  }}
                  className="mt-3 border-red-300 text-red-700 hover:bg-red-50"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

        {/* Enhanced Students Table */}
        <StudentTable
          students={students}
          selectedStudents={Array.from(selectedStudents)}
          onStudentSelect={(studentId) => handleSelectStudent(studentId, !selectedStudents.has(studentId))}
          onSelectAll={handleSelectAll}
          onSort={handleSort}
          sortField={filters.sortBy as StudentSortField}
          sortOrder={filters.sortOrder}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onView={handleView}
          onPhotoUpload={handlePhotoUpload}
          isLoading={isLoadingStudents}
          searchTerm={searchTerm}
        />

        {/* Premium Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="mx-auto max-w-7xl">
            <div className="mt-8 flex justify-center">
              <div className="bg-white/50 backdrop-blur-sm rounded-xl border border-white/20 shadow-lg p-2">
                <Pagination>
                  <PaginationContent className="gap-1">
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => pagination.page > 1 && handlePageChange(pagination.page - 1)}
                        className={`transition-all duration-200 rounded-lg ${
                          pagination.page === 1
                            ? 'pointer-events-none opacity-50'
                            : 'cursor-pointer hover:bg-blue-100 hover:text-blue-600'
                        }`}
                      />
                    </PaginationItem>

                    {/* Show pagination pages */}
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                      const pageNumber = Math.max(1, Math.min(pagination.totalPages - 4, pagination.page - 2)) + i
                      if (pageNumber > 0 && pageNumber <= pagination.totalPages) {
                        return (
                          <PaginationItem key={pageNumber}>
                            <PaginationLink
                              onClick={() => handlePageChange(pageNumber)}
                              className={`transition-all duration-200 rounded-lg ${
                                pageNumber === pagination.page
                                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg'
                                  : 'cursor-pointer hover:bg-blue-100 hover:text-blue-600'
                              }`}
                            >
                              {pageNumber}
                            </PaginationLink>
                          </PaginationItem>
                        )
                      }
                      return null
                    })}

                    <PaginationItem>
                      <PaginationNext
                        onClick={() => pagination.page < pagination.totalPages && handlePageChange(pagination.page + 1)}
                        className={`transition-all duration-200 rounded-lg ${
                          pagination.page === pagination.totalPages
                            ? 'pointer-events-none opacity-50'
                            : 'cursor-pointer hover:bg-blue-100 hover:text-blue-600'
                        }`}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </div>
          </div>
        )}

        {/* Export Confirmation Dialog */}
        <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
          <DialogContent className="max-w-lg bg-white/95 backdrop-blur-glass border border-white/20 shadow-2xl rounded-2xl overflow-hidden">
            {/* Premium Header */}
            <DialogHeader className="relative overflow-hidden bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 p-6 -mx-6 -mt-6 mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/90 via-teal-600/90 to-cyan-600/90" />
              <div className="absolute inset-0 opacity-20"
                   style={{
                     backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                   }} />

              <div className="relative">
                <DialogTitle className="flex items-center gap-3 text-2xl font-bold text-white mb-3">
                  <div className="p-2 bg-white/20 backdrop-blur-sm rounded-full">
                    <Download className="h-6 w-6" />
                  </div>
                  Export All Students?
                </DialogTitle>
                <div className="space-y-3 text-lg leading-relaxed text-emerald-100">
                  <p>No students are currently selected.</p>
                  <p>This will export all <strong className="text-white font-bold">{students?.length || 0}</strong> student records from the current filtered list.</p>
                  <p>Choose your preferred export format or cancel to select specific students first.</p>
                </div>
              </div>
            </DialogHeader>

            {/* Premium Content */}
            <div className="px-6 pb-6">
              <div className="space-y-4">
                {/* Export Format Info */}
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/50 rounded-xl p-4">
                  <p className="text-emerald-800 text-sm font-medium mb-2">Available Export Formats:</p>
                  <div className="space-y-2 text-sm text-emerald-700">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                      <span><strong>Excel (.xlsx)</strong> - Full formatting with data validation</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span><strong>CSV (.csv)</strong> - Simple comma-separated format</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button
                      onClick={() => {
                        exportToExcel()
                        setIsExportDialogOpen(false)
                      }}
                      className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-0"
                    >
                      <FileSpreadsheet className="h-4 w-4 mr-2" />
                      Excel
                    </Button>
                    <Button
                      onClick={() => {
                        exportToCSV()
                        setIsExportDialogOpen(false)
                      }}
                      className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-0"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      CSV
                    </Button>
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => setIsExportDialogOpen(false)}
                    className="w-full border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all duration-300 text-gray-700 hover:text-gray-900 rounded-xl py-3"
                  >
                    Cancel Export
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Import Confirmation Dialog */}
        <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
          <DialogContent className="max-w-lg bg-white/95 backdrop-blur-glass border border-white/20 shadow-2xl rounded-2xl overflow-hidden">
            {/* Premium Header */}
            <DialogHeader className="relative overflow-hidden bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 p-6 -mx-6 -mt-6 mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-orange-600/90 via-red-600/90 to-pink-600/90" />
              <div className="absolute inset-0 opacity-20"
                   style={{
                     backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                   }} />

              <div className="relative">
                <DialogTitle className="flex items-center gap-3 text-2xl font-bold text-white mb-3">
                  <div className="p-2 bg-white/20 backdrop-blur-sm rounded-full">
                    <Upload className="h-6 w-6" />
                  </div>
                  Import Students
                </DialogTitle>
                <div className="space-y-3 text-lg leading-relaxed text-orange-100">
                  <p>Ready to import students from:</p>
                  <p className="text-white font-bold">{importFile?.name}</p>
                  <p>This will process and validate all records in the file.</p>
                </div>
              </div>
            </DialogHeader>

            {/* Premium Content */}
            <div className="px-6 pb-6">
              <div className="space-y-4">
                {/* Import Info */}
                <div className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200/50 rounded-xl p-4">
                  <p className="text-orange-800 text-sm font-medium mb-2">Import Process:</p>
                  <div className="space-y-2 text-sm text-orange-700">
                    <div className="flex items-center gap-2">
                      <CheckSquare className="h-4 w-4 text-orange-600" />
                      <span>File validation and data checking</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-red-600" />
                      <span>Duplicate detection and handling</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-pink-600" />
                      <span>Error reporting for invalid records</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <Button
                    onClick={handleFileImport}
                    disabled={importStudentsMutation.isPending}
                    className="w-full bg-gradient-to-r from-orange-600 to-red-700 hover:from-orange-700 hover:to-red-800 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-0 py-3"
                  >
                    {importStudentsMutation.isPending ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                        Processing Import...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Start Import
                      </>
                    )}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsImportDialogOpen(false)
                      setImportFile(null)
                    }}
                    disabled={importStudentsMutation.isPending}
                    className="w-full border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all duration-300 text-gray-700 hover:text-gray-900 rounded-xl py-3"
                  >
                    Cancel Import
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

export default StudentsPage