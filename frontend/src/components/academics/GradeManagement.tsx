import React, { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Award,
  Plus,
  RefreshCw,
  Search,
  Edit,
  Trash2,
  MoreHorizontal,
  Upload,
  Download,
  Filter,
  TrendingUp,
  TrendingDown,
  User,
  BookOpen,
  Calendar
} from 'lucide-react'
import {
  Grade,
  GradeFilters,
  CreateGradeData,
  UpdateGradeData,
  BulkGradeData,
  PaginatedGradesResponse
} from '@/types/academic'
import { academicService } from '@/services/academicService'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import GradeForm from './GradeForm'
import BulkGradeEntry from './BulkGradeEntry'
import { cn } from '@/lib/utils'

const DEFAULT_FILTERS: GradeFilters = {
  page: 1,
  limit: 20,
  search: '',
  sortBy: 'enteredAt',
  sortOrder: 'desc'
}

const GradeManagement: React.FC = () => {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState<GradeFilters>(DEFAULT_FILTERS)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null)

  // Fetch grades
  const {
    data: gradesResponse,
    isLoading,
    error,
    refetch
  } = useQuery<PaginatedGradesResponse>({
    queryKey: ['grades', filters],
    queryFn: () => academicService.fetchGrades(filters),
    keepPreviousData: true,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000
  })

  // Create grade mutation
  const createGradeMutation = useMutation({
    mutationFn: (data: CreateGradeData) => academicService.createGrade(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] })
      queryClient.invalidateQueries({ queryKey: ['academicStats'] })
      setShowAddModal(false)
      toast.success('Grade created successfully!')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create grade')
    }
  })

  // Update grade mutation
  const updateGradeMutation = useMutation({
    mutationFn: (data: UpdateGradeData) => academicService.updateGrade(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] })
      queryClient.invalidateQueries({ queryKey: ['academicStats'] })
      setShowEditModal(false)
      setEditingGrade(null)
      toast.success('Grade updated successfully!')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update grade')
    }
  })

  // Delete grade mutation
  const deleteGradeMutation = useMutation({
    mutationFn: (gradeId: string) => academicService.deleteGrade(gradeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] })
      queryClient.invalidateQueries({ queryKey: ['academicStats'] })
      toast.success('Grade deleted successfully!')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete grade')
    }
  })

  // Bulk grade creation mutation
  const bulkCreateGradesMutation = useMutation({
    mutationFn: (data: BulkGradeData) => academicService.bulkCreateGrades(data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['grades'] })
      queryClient.invalidateQueries({ queryKey: ['academicStats'] })
      setShowBulkModal(false)
      toast.success(`Bulk entry completed! ${result.success} grade(s) created successfully.`)
      if (result.failed > 0) {
        toast.warning(`${result.failed} grade(s) failed to create.`)
      }
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create grades in bulk')
    }
  })

  const handleSearch = useCallback((query: string) => {
    setFilters(prev => ({ ...prev, search: query, page: 1 }))
  }, [])

  const handleFilterChange = useCallback((key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
  }, [])

  const handleEdit = useCallback((grade: Grade) => {
    setEditingGrade(grade)
    setShowEditModal(true)
  }, [])

  const handleDelete = useCallback(async (grade: Grade) => {
    if (window.confirm(`Are you sure you want to delete this grade entry?`)) {
      deleteGradeMutation.mutate(grade.id)
    }
  }, [deleteGradeMutation])

  const handleCreateGrade = useCallback(async (data: CreateGradeData) => {
    await createGradeMutation.mutateAsync(data)
  }, [createGradeMutation])

  const handleUpdateGrade = useCallback(async (data: UpdateGradeData) => {
    await updateGradeMutation.mutateAsync(data)
  }, [updateGradeMutation])

  const handleBulkGradeEntry = useCallback(async (data: BulkGradeData) => {
    await bulkCreateGradesMutation.mutateAsync(data)
  }, [bulkCreateGradesMutation])

  const grades = gradesResponse?.data || []
  const pagination = gradesResponse?.pagination

  const getGradeColor = (grade: string) => {
    switch (grade.toUpperCase()) {
      case 'A+':
      case 'A': return 'text-green-600'
      case 'B+':
      case 'B': return 'text-blue-600'
      case 'C+':
      case 'C': return 'text-yellow-600'
      case 'D+':
      case 'D': return 'text-orange-600'
      case 'F': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass': return 'bg-green-100 text-green-800'
      case 'fail': return 'bg-red-100 text-red-800'
      case 'absent': return 'bg-gray-100 text-gray-800'
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Grade Management</h3>
          <p className="text-gray-600">Manage student grades, assessments, and academic performance</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
            className="flex items-center space-x-2"
          >
            <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
            <span>Refresh</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowBulkModal(true)}
            className="flex items-center space-x-2"
          >
            <Upload className="h-4 w-4" />
            <span>Bulk Entry</span>
          </Button>
          <Button
            onClick={() => setShowAddModal(true)}
            className="flex items-center px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-glow-green transition-all duration-200"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Grade
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/50 to-gray-50/50 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search grades..."
                value={filters.search}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filters.classId || ''} onValueChange={(value) => handleFilterChange('classId', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Class" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Classes</SelectItem>
                <SelectItem value="1">Grade 10-A</SelectItem>
                <SelectItem value="2">Grade 10-B</SelectItem>
                <SelectItem value="3">Grade 11-A</SelectItem>
                <SelectItem value="4">Grade 11-B</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.subjectId || ''} onValueChange={(value) => handleFilterChange('subjectId', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Subjects</SelectItem>
                <SelectItem value="1">Mathematics</SelectItem>
                <SelectItem value="2">Physics</SelectItem>
                <SelectItem value="3">Chemistry</SelectItem>
                <SelectItem value="4">English</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.grade || ''} onValueChange={(value) => handleFilterChange('grade', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Grade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Grades</SelectItem>
                <SelectItem value="A+">A+</SelectItem>
                <SelectItem value="A">A</SelectItem>
                <SelectItem value="B+">B+</SelectItem>
                <SelectItem value="B">B</SelectItem>
                <SelectItem value="C+">C+</SelectItem>
                <SelectItem value="C">C</SelectItem>
                <SelectItem value="D">D</SelectItem>
                <SelectItem value="F">F</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.status || ''} onValueChange={(value) => handleFilterChange('status', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="pass">Pass</SelectItem>
                <SelectItem value="fail">Fail</SelectItem>
                <SelectItem value="absent">Absent</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Grades Table */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/50 to-gray-50/50 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="animate-pulse flex items-center space-x-4">
                  <div className="h-12 w-12 bg-gray-200 rounded-xl"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : grades.length === 0 ? (
            <div className="p-12 text-center">
              <Award className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Grades Found</h3>
              <p className="text-gray-600 mb-4">
                {filters.search ? 'No grades match your search criteria.' : 'Get started by adding your first grade entry.'}
              </p>
              <Button
                onClick={() => setShowAddModal(true)}
                className="bg-gradient-to-r from-green-500 to-green-600 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Grade
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50/80 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Subject
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Exam
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Marks
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Grade
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {grades.map((grade) => (
                    <tr key={grade.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                            <User className="h-5 w-5 text-white" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{grade.studentName}</div>
                            <div className="text-sm text-gray-500">Student ID: {grade.studentId}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <BookOpen className="h-4 w-4 text-gray-400 mr-2" />
                          <div className="text-sm text-gray-900">{grade.subjectName}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          <div className="text-sm text-gray-900">{grade.examName}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {grade.marksObtained}/{grade.totalMarks}
                        </div>
                        <div className="text-sm text-gray-500">
                          {grade.percentage.toFixed(1)}%
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <span className={cn(
                            'text-2xl font-bold mr-2',
                            getGradeColor(grade.grade)
                          )}>
                            {grade.grade}
                          </span>
                          <div className="text-sm text-gray-500">
                            GPA: {grade.gradePoint}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          getStatusColor(grade.status)
                        )}>
                          {grade.status === 'pass' && <TrendingUp className="h-3 w-3 mr-1" />}
                          {grade.status === 'fail' && <TrendingDown className="h-3 w-3 mr-1" />}
                          {grade.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(grade)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(grade)}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50/80">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                  {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                  {pagination.total} grades
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="text-sm"
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-700">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page === pagination.totalPages}
                    className="text-sm"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Grade Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Grade"
        size="large"
      >
        <GradeForm
          onSubmit={handleCreateGrade}
          onCancel={() => setShowAddModal(false)}
          isLoading={createGradeMutation.isPending}
        />
      </Modal>

      {/* Edit Grade Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setEditingGrade(null)
        }}
        title="Edit Grade"
        size="large"
      >
        {editingGrade && (
          <GradeForm
            gradeData={editingGrade}
            onSubmit={handleUpdateGrade}
            onCancel={() => {
              setShowEditModal(false)
              setEditingGrade(null)
            }}
            isLoading={updateGradeMutation.isPending}
          />
        )}
      </Modal>

      {/* Bulk Grade Entry Modal */}
      <Modal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        title="Bulk Grade Entry"
        size="extra-large"
      >
        <BulkGradeEntry
          onSubmit={handleBulkGradeEntry}
          onCancel={() => setShowBulkModal(false)}
          isLoading={bulkCreateGradesMutation.isPending}
        />
      </Modal>
    </div>
  )
}

export default GradeManagement