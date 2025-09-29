import React, { useState } from 'react'
import {
  ChevronUp,
  ChevronDown,
  MoreHorizontal,
  Edit3,
  Trash2,
  Eye,
  Phone,
  Mail,
  Calendar,
  MapPin,
  User,
  Users,
  Camera
} from 'lucide-react'
import { Student, StudentSortField, SortOrder } from '@/types/student'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface StudentTableProps {
  students: Student[]
  selectedStudents: string[]
  onStudentSelect: (studentId: string) => void
  onSelectAll: (selectAll: boolean) => void
  onSort: (field: StudentSortField, order: SortOrder) => void
  sortField?: StudentSortField
  sortOrder?: SortOrder
  onEdit: (student: Student) => void
  onDelete: (student: Student) => void
  onView: (student: Student) => void
  onPhotoUpload: (student: Student) => void
  isLoading?: boolean
  searchTerm?: string
  className?: string
}

const STATUS_COLORS = {
  Active: 'bg-green-100 text-green-800 border-green-200',
  Graduated: 'bg-blue-100 text-blue-800 border-blue-200',
  Transferred: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Dropped Out': 'bg-red-100 text-red-800 border-red-200',
  'On Leave': 'bg-gray-100 text-gray-800 border-gray-200',
}

export const StudentTable: React.FC<StudentTableProps> = ({
  students,
  selectedStudents,
  onStudentSelect,
  onSelectAll,
  onSort,
  sortField,
  sortOrder,
  onEdit,
  onDelete,
  onView,
  onPhotoUpload,
  isLoading = false,
  searchTerm = '',
  className
}) => {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null)

  const handleSort = (field: StudentSortField) => {
    if (sortField === field) {
      // Toggle sort order
      const newOrder = sortOrder === 'asc' ? 'desc' : 'asc'
      onSort(field, newOrder)
    } else {
      // New field, default to ascending
      onSort(field, 'asc')
    }
  }

  const getSortIcon = (field: StudentSortField) => {
    if (sortField !== field) {
      return <ChevronUp className="h-4 w-4 opacity-0" />
    }
    return sortOrder === 'asc' ?
      <ChevronUp className="h-4 w-4 text-blue-500" /> :
      <ChevronDown className="h-4 w-4 text-blue-500" />
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getStudentFullName = (student: Student) => {
    return `${student.firstName} ${student.lastName}`
  }

  const getStudentInitials = (student: Student) => {
    return `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase()
  }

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

  const formatGradeLevel = (grade: string) => {
    return grade.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  const allSelected = students.length > 0 && selectedStudents.length === students.length
  const someSelected = selectedStudents.length > 0 && selectedStudents.length < students.length

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-gray-50 to-slate-50 px-6 py-5 border-b border-gray-200/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Users className="h-5 w-5 text-gray-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Students Directory</h3>
                <p className="text-sm text-gray-600">Loading student data...</p>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {/* Premium Loading Skeleton */}
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-4 bg-gray-50/50 rounded-xl animate-pulse">
                  <div className="w-12 h-12 bg-gray-200 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                  </div>
                  <div className="h-8 bg-gray-200 rounded w-20" />
                  <div className="h-8 bg-gray-200 rounded w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (students.length === 0) {
    return (
      <div className="mx-auto max-w-7xl">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-gray-50 to-slate-50 px-6 py-5 border-b border-gray-200/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Users className="h-5 w-5 text-gray-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Students Directory (0)</h3>
                <p className="text-sm text-gray-600">No students found</p>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="text-center py-20">
              <div className="mx-auto w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6">
                <Users className="h-12 w-12 text-gray-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Students Found</h3>
              <p className="text-gray-600 max-w-md mx-auto">
                No students match your current search criteria. Try adjusting your filters or search terms.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider>
      <div className="mx-auto max-w-7xl">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-gray-50 to-slate-50 px-6 py-5 border-b border-gray-200/50">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <Users className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Students Directory ({students.length})
                  </h3>
                  <p className="text-sm text-gray-600">
                    Showing {students.length} students
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gradient-to-r from-gray-50 to-slate-50 border-b border-gray-200">
                      <TableHead className="w-12 py-4">
                        <Checkbox
                          checked={allSelected}
                          indeterminate={someSelected ? true : undefined}
                          onCheckedChange={(checked) => onSelectAll(!!checked)}
                          className="border-2 border-gray-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                        />
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Student</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Student ID</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Grade</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Section</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Status</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Contact</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Enrolled</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array.isArray(students) && students.length > 0 ? (
                      students.map((student, index) => (
                        <TableRow
                          key={student.id}
                          className="group hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-indigo-50/30 transition-all duration-200 border-b border-gray-100 animate-fade-in"
                          style={{ animationDelay: `${index * 50}ms` }}
                          onMouseEnter={() => setHoveredRow(student.id)}
                          onMouseLeave={() => setHoveredRow(null)}
                        >
                          <TableCell className="py-4">
                            <Checkbox
                              checked={selectedStudents.includes(student.id)}
                              onCheckedChange={() => onStudentSelect(student.id)}
                              className="border-2 border-gray-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                            />
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-4">
                              <div className="relative">
                                <Avatar className="h-12 w-12 ring-2 ring-white shadow-md group-hover:ring-blue-200 transition-all duration-200">
                                  <AvatarImage
                                    src={student.profileImage}
                                    alt={getStudentFullName(student)}
                                    className="object-cover"
                                  />
                                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold text-sm">
                                    {getStudentInitials(student)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-semibold text-gray-900 group-hover:text-blue-700 transition-colors">
                                  {highlightSearchTerm(getStudentFullName(student), searchTerm)}
                                </div>
                                <div className="text-sm text-gray-500 truncate">
                                  {highlightSearchTerm(student.email || '', searchTerm)}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="inline-flex items-center px-2.5 py-1.5 bg-gradient-to-r from-slate-100 to-gray-100 text-slate-700 text-sm font-mono rounded-lg border border-slate-200 shadow-sm">
                              {highlightSearchTerm(student.studentId, searchTerm)}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-medium rounded-full shadow-sm">
                              {formatGradeLevel(student.gradeLevel)}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="text-gray-700 font-medium">
                              {student.section || 'Not assigned'}
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className={`inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-full shadow-sm ${
                              student.status === 'Active'
                                ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white'
                                : student.status === 'Graduated'
                                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                                : student.status === 'Transferred'
                                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white'
                                : student.status === 'Dropped Out'
                                ? 'bg-gradient-to-r from-red-500 to-red-600 text-white'
                                : 'bg-gradient-to-r from-gray-500 to-gray-600 text-white'
                            }`}>
                              <div className="w-2 h-2 bg-white rounded-full mr-2" />
                              {student.status}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex flex-col space-y-1">
                              {student.phone && (
                                <div className="flex items-center space-x-2 text-sm text-gray-600">
                                  <Phone className="h-3 w-3" />
                                  {highlightSearchTerm(student.phone, searchTerm)}
                                </div>
                              )}
                              {student.guardianPhone && (
                                <div className="flex items-center space-x-2 text-sm text-gray-500">
                                  <Phone className="h-3 w-3" />
                                  {highlightSearchTerm(student.guardianPhone, searchTerm)}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-2 text-sm text-gray-600">
                              <Calendar className="h-3 w-3" />
                              <span>{formatDate(student.enrollmentDate)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onView(student)}
                                className="h-8 w-8 p-0 hover:bg-blue-100 hover:text-blue-600 transition-all duration-200 rounded-lg"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onEdit(student)}
                                className="h-8 w-8 p-0 hover:bg-emerald-100 hover:text-emerald-600 transition-all duration-200 rounded-lg"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onDelete(student)}
                                className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-600 transition-all duration-200 rounded-lg"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8">
                          <div className="text-gray-500">
                            No students data available
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}

export default StudentTable