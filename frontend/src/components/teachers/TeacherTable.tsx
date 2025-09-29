import React from 'react'
import {
  ChevronUp,
  ChevronDown,
  Edit,
  Trash2,
  Eye,
  Camera,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  GraduationCap,
  Calendar,
  Clock,
  Users,
  MoreHorizontal,
  UserCheck,
  UserMinus,
  Award
} from 'lucide-react'
import { Teacher, TeacherSortField, SortOrder } from '@/types/teacher'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/avatar'
import { Table } from '@/components/ui/Table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface TeacherTableProps {
  teachers: Teacher[]
  selectedTeachers: string[]
  onTeacherSelect: (teacherId: string) => void
  onSelectAll: (selectAll: boolean) => void
  onSort: (field: TeacherSortField, order: SortOrder) => void
  sortField?: TeacherSortField
  sortOrder?: SortOrder
  onEdit: (teacher: Teacher) => void
  onDelete: (teacher: Teacher) => void
  onView: (teacher: Teacher) => void
  onPhotoUpload: (teacher: Teacher) => void
  onAssignments: (teacher: Teacher) => void
  isLoading?: boolean
}

const TeacherTable: React.FC<TeacherTableProps> = ({
  teachers,
  selectedTeachers,
  onTeacherSelect,
  onSelectAll,
  onSort,
  sortField = 'firstName',
  sortOrder = 'asc',
  onEdit,
  onDelete,
  onView,
  onPhotoUpload,
  onAssignments,
  isLoading = false
}) => {
  const allSelected = teachers.length > 0 && selectedTeachers.length === teachers.length
  const someSelected = selectedTeachers.length > 0 && selectedTeachers.length < teachers.length

  const handleSort = (field: TeacherSortField) => {
    if (sortField === field) {
      onSort(field, sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      onSort(field, 'asc')
    }
  }

  const SortIcon = ({ field }: { field: TeacherSortField }) => {
    if (sortField !== field) {
      return <ChevronUp className="h-4 w-4 text-gray-400" />
    }
    return sortOrder === 'asc'
      ? <ChevronUp className="h-4 w-4 text-blue-600" />
      : <ChevronDown className="h-4 w-4 text-blue-600" />
  }

  const getStatusBadge = (status: Teacher['status']) => {
    const statusConfig = {
      'Active': { color: 'bg-green-100 text-green-800', icon: UserCheck },
      'On Leave': { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
      'Resigned': { color: 'bg-red-100 text-red-800', icon: UserMinus },
      'Retired': { color: 'bg-gray-100 text-gray-800', icon: Calendar },
      'Suspended': { color: 'bg-red-100 text-red-800', icon: UserMinus }
    }

    const config = statusConfig[status] || statusConfig['Active']
    const Icon = config.icon

    return (
      <Badge className={cn("flex items-center space-x-1", config.color)}>
        <Icon className="h-3 w-3" />
        <span>{status}</span>
      </Badge>
    )
  }

  const getEmploymentTypeBadge = (type: Teacher['employmentType']) => {
    const typeConfig = {
      'Full-time': 'bg-blue-100 text-blue-800',
      'Part-time': 'bg-purple-100 text-purple-800',
      'Contract': 'bg-orange-100 text-orange-800',
      'Substitute': 'bg-gray-100 text-gray-800'
    }

    return (
      <Badge className={cn("text-xs", typeConfig[type] || typeConfig['Full-time'])}>
        {type}
      </Badge>
    )
  }

  const getWorkloadIndicator = (current: number, max: number) => {
    const percentage = (current / max) * 100
    let color = 'bg-green-500'
    if (percentage > 90) color = 'bg-red-500'
    else if (percentage > 75) color = 'bg-yellow-500'
    else if (percentage > 50) color = 'bg-blue-500'

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <div className="flex items-center space-x-2">
              <div className="w-12 bg-gray-200 rounded-full h-2">
                <div
                  className={cn("h-2 rounded-full", color)}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                ></div>
              </div>
              <span className="text-xs text-gray-600">
                {current}h
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>{current}h / {max}h ({percentage.toFixed(1)}%)</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  if (isLoading) {
    return (
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              {[...Array(5)].map((_, index) => (
                <div key={index} className="h-12 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (teachers.length === 0) {
    return (
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-12">
          <div className="text-center">
            <GraduationCap className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Teachers Found</h3>
            <p className="text-gray-600">
              No teachers match your current filters. Try adjusting your search criteria.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
      <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <thead className="bg-gray-50/80 backdrop-blur-sm">
              <tr>
                <th className="w-12 px-6 py-4">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    onCheckedChange={(checked) => onSelectAll(!!checked)}
                  />
                </th>

                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('firstName')}
                    className="flex items-center space-x-1 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                  >
                    <span>Teacher</span>
                    <SortIcon field="firstName" />
                  </button>
                </th>

                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('employeeId')}
                    className="flex items-center space-x-1 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                  >
                    <span>Employee ID</span>
                    <SortIcon field="employeeId" />
                  </button>
                </th>

                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('department')}
                    className="flex items-center space-x-1 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                  >
                    <span>Department</span>
                    <SortIcon field="department" />
                  </button>
                </th>

                <th className="px-6 py-4 text-left">
                  <span className="text-sm font-semibold text-gray-900">Specializations</span>
                </th>

                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('yearsOfExperience')}
                    className="flex items-center space-x-1 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                  >
                    <span>Experience</span>
                    <SortIcon field="yearsOfExperience" />
                  </button>
                </th>

                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('status')}
                    className="flex items-center space-x-1 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                  >
                    <span>Status</span>
                    <SortIcon field="status" />
                  </button>
                </th>

                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('workloadHours')}
                    className="flex items-center space-x-1 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                  >
                    <span>Workload</span>
                    <SortIcon field="workloadHours" />
                  </button>
                </th>

                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('totalStudents')}
                    className="flex items-center space-x-1 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                  >
                    <span>Students</span>
                    <SortIcon field="totalStudents" />
                  </button>
                </th>

                <th className="px-6 py-4 text-left">
                  <span className="text-sm font-semibold text-gray-900">Contact</span>
                </th>

                <th className="w-20 px-6 py-4 text-center">
                  <span className="text-sm font-semibold text-gray-900">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200/50">
              {teachers.map((teacher) => (
                <tr
                  key={teacher.id}
                  className={cn(
                    "hover:bg-blue-50/50 transition-colors",
                    selectedTeachers.includes(teacher.id) && "bg-blue-50/30"
                  )}
                >
                  <td className="px-6 py-4">
                    <Checkbox
                      checked={selectedTeachers.includes(teacher.id)}
                      onCheckedChange={() => onTeacherSelect(teacher.id)}
                    />
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="h-10 w-10">
                          {teacher.profileImage ? (
                            <img
                              src={teacher.profileImage}
                              alt={`${teacher.firstName} ${teacher.lastName}`}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                              {teacher.firstName.charAt(0)}{teacher.lastName.charAt(0)}
                            </div>
                          )}
                        </Avatar>
                        <button
                          onClick={() => onPhotoUpload(teacher)}
                          className="absolute -bottom-1 -right-1 h-5 w-5 bg-white rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:text-blue-600 transition-colors"
                          title="Upload photo"
                        >
                          <Camera className="h-3 w-3" />
                        </button>
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <p className="text-sm font-semibold text-gray-900">
                            {teacher.firstName} {teacher.lastName}
                          </p>
                          {teacher.position && (
                            <Badge variant="secondary" className="text-xs">
                              {teacher.position}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center space-x-1 mt-1">
                          {getEmploymentTypeBadge(teacher.employmentType)}
                          <span className="text-xs text-gray-500">
                            • Hired {new Date(teacher.hireDate).getFullYear()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Briefcase className="h-4 w-4 text-gray-400" />
                      <span className="text-sm font-mono text-gray-900">{teacher.employeeId}</span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <GraduationCap className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-900">{teacher.department}</span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1 max-w-48">
                      {teacher.specialization.slice(0, 3).map((spec, index) => (
                        <Badge key={index} variant="secondary" className="text-xs bg-blue-100 text-blue-800">
                          {spec}
                        </Badge>
                      ))}
                      {teacher.specialization.length > 3 && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-600">
                                +{teacher.specialization.length - 3}
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <div className="space-y-1">
                                {teacher.specialization.slice(3).map((spec, index) => (
                                  <p key={index} className="text-xs">{spec}</p>
                                ))}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Award className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-900">
                        {teacher.yearsOfExperience} years
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {teacher.qualification}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    {getStatusBadge(teacher.status)}
                  </td>

                  <td className="px-6 py-4">
                    {getWorkloadIndicator(teacher.workloadHours, teacher.maxWorkloadHours)}
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Users className="h-4 w-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-900">
                        {teacher.totalStudents}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {teacher.assignedClasses.length} classes
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-1">
                        <Mail className="h-3 w-3 text-gray-400" />
                        <span className="text-xs text-gray-600 truncate max-w-32">
                          {teacher.email}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Phone className="h-3 w-3 text-gray-400" />
                        <span className="text-xs text-gray-600">
                          {teacher.phone}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => onView(teacher)}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit(teacher)}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Teacher
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAssignments(teacher)}>
                          <GraduationCap className="h-4 w-4 mr-2" />
                          Manage Assignments
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onPhotoUpload(teacher)}>
                          <Camera className="h-4 w-4 mr-2" />
                          Upload Photo
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(teacher)}
                          className="text-red-600 focus:text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Teacher
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </div>
    </div>
  )
}

export default TeacherTable