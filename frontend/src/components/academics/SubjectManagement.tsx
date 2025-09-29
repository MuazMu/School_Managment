import React, { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookOpen,
  Plus,
  RefreshCw,
  Search,
  Edit,
  Trash2,
  MoreHorizontal,
  User,
  Award,
  Clock
} from 'lucide-react'
import {
  Subject,
  SubjectFilters,
  CreateSubjectData,
  UpdateSubjectData,
  PaginatedSubjectsResponse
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
import SubjectForm from './SubjectForm'
import { cn } from '@/lib/utils'

const DEFAULT_FILTERS: SubjectFilters = {
  page: 1,
  limit: 20,
  search: '',
  sortBy: 'name',
  sortOrder: 'asc'
}

const SubjectManagement: React.FC = () => {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState<SubjectFilters>(DEFAULT_FILTERS)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null)

  // Fetch subjects
  const {
    data: subjectsResponse,
    isLoading,
    error,
    refetch
  } = useQuery<PaginatedSubjectsResponse>({
    queryKey: ['subjects', filters],
    queryFn: () => academicService.fetchSubjects(filters),
    keepPreviousData: true,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000
  })

  // Create subject mutation
  const createSubjectMutation = useMutation({
    mutationFn: (data: CreateSubjectData) => academicService.createSubject(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['academicStats'] })
      setShowAddModal(false)
      toast.success('Subject created successfully!')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create subject')
    }
  })

  // Update subject mutation
  const updateSubjectMutation = useMutation({
    mutationFn: (data: UpdateSubjectData) => academicService.updateSubject(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['academicStats'] })
      setShowEditModal(false)
      setEditingSubject(null)
      toast.success('Subject updated successfully!')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update subject')
    }
  })

  // Delete subject mutation
  const deleteSubjectMutation = useMutation({
    mutationFn: (subjectId: string) => academicService.deleteSubject(subjectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['academicStats'] })
      toast.success('Subject deleted successfully!')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete subject')
    }
  })

  const handleSearch = useCallback((query: string) => {
    setFilters(prev => ({ ...prev, search: query, page: 1 }))
  }, [])

  const handleFilterChange = useCallback((key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
  }, [])

  const handleEdit = useCallback((subject: Subject) => {
    setEditingSubject(subject)
    setShowEditModal(true)
  }, [])

  const handleDelete = useCallback(async (subject: Subject) => {
    if (window.confirm(`Are you sure you want to delete subject "${subject.name}"?`)) {
      deleteSubjectMutation.mutate(subject.id)
    }
  }, [deleteSubjectMutation])

  const handleCreateSubject = useCallback(async (data: CreateSubjectData) => {
    await createSubjectMutation.mutateAsync(data)
  }, [createSubjectMutation])

  const handleUpdateSubject = useCallback(async (data: UpdateSubjectData) => {
    await updateSubjectMutation.mutateAsync(data)
  }, [updateSubjectMutation])

  const subjects = subjectsResponse?.data || []
  const pagination = subjectsResponse?.pagination

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'core': return 'bg-blue-100 text-blue-800'
      case 'elective': return 'bg-green-100 text-green-800'
      case 'practical': return 'bg-purple-100 text-purple-800'
      case 'theory': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Subject Management</h3>
          <p className="text-gray-600">Manage subjects, curricula, and assessment patterns</p>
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
            onClick={() => setShowAddModal(true)}
            className="flex items-center px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-glow-blue transition-all duration-200"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Subject
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/50 to-gray-50/50 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search subjects..."
                value={filters.search}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filters.type || ''} onValueChange={(value) => handleFilterChange('type', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Subject Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Types</SelectItem>
                <SelectItem value="core">Core</SelectItem>
                <SelectItem value="elective">Elective</SelectItem>
                <SelectItem value="practical">Practical</SelectItem>
                <SelectItem value="theory">Theory</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.department || ''} onValueChange={(value) => handleFilterChange('department', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Departments</SelectItem>
                <SelectItem value="Mathematics">Mathematics</SelectItem>
                <SelectItem value="Science">Science</SelectItem>
                <SelectItem value="English">English</SelectItem>
                <SelectItem value="Social Studies">Social Studies</SelectItem>
                <SelectItem value="Physical Education">Physical Education</SelectItem>
                <SelectItem value="Arts">Arts</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.status || ''} onValueChange={(value) => handleFilterChange('status', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Subjects Grid */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/50 to-gray-50/50 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="bg-gray-200 rounded-2xl h-48"></div>
                </div>
              ))}
            </div>
          ) : subjects.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Subjects Found</h3>
              <p className="text-gray-600 mb-4">
                {filters.search ? 'No subjects match your search criteria.' : 'Get started by creating your first subject.'}
              </p>
              <Button
                onClick={() => setShowAddModal(true)}
                className="bg-gradient-to-r from-blue-500 to-blue-600 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Subject
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {subjects.map((subject) => (
                <div key={subject.id} className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 rounded-2xl group-hover:from-blue-100/80 group-hover:to-indigo-100/80 transition-all duration-300"></div>
                  <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6 group-hover:shadow-glow-blue transition-all duration-300">
                    {/* Subject Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                          <BookOpen className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h4 className="text-lg font-semibold text-gray-900">{subject.name}</h4>
                          <p className="text-sm text-gray-500">{subject.code}</p>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(subject)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDelete(subject)}
                            className="text-red-600"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Subject Details */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Type</span>
                        <span className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          getTypeColor(subject.type)
                        )}>
                          {subject.type}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Credits</span>
                        <span className="text-sm font-medium text-gray-900">
                          <Award className="h-4 w-4 inline mr-1" />
                          {subject.credits}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Department</span>
                        <span className="text-sm font-medium text-gray-900">{subject.department}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Teacher</span>
                        <span className="text-sm font-medium text-gray-900">
                          <User className="h-4 w-4 inline mr-1" />
                          {subject.teacherName}
                        </span>
                      </div>

                      {/* Assessment Pattern */}
                      <div className="pt-3 border-t border-gray-200">
                        <h5 className="text-sm font-medium text-gray-900 mb-2">Assessment Pattern</h5>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Internal</span>
                            <span className="font-medium">{subject.assessmentPattern.internal}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">External</span>
                            <span className="font-medium">{subject.assessmentPattern.external}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Assignments</span>
                            <span className="font-medium">{subject.assessmentPattern.assignments}%</span>
                          </div>
                          {subject.assessmentPattern.practical && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Practical</span>
                              <span className="font-medium">{subject.assessmentPattern.practical}%</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status */}
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-sm text-gray-600">Status</span>
                        <span className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          subject.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        )}>
                          {subject.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200">
              <div className="text-sm text-gray-700">
                Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                {pagination.total} subjects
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
          )}
        </div>
      </div>

      {/* Add Subject Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Subject"
        size="large"
      >
        <SubjectForm
          onSubmit={handleCreateSubject}
          onCancel={() => setShowAddModal(false)}
          isLoading={createSubjectMutation.isPending}
        />
      </Modal>

      {/* Edit Subject Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setEditingSubject(null)
        }}
        title="Edit Subject"
        size="large"
      >
        {editingSubject && (
          <SubjectForm
            subjectData={editingSubject}
            onSubmit={handleUpdateSubject}
            onCancel={() => {
              setShowEditModal(false)
              setEditingSubject(null)
            }}
            isLoading={updateSubjectMutation.isPending}
          />
        )}
      </Modal>
    </div>
  )
}

export default SubjectManagement