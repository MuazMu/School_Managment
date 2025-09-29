import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Users,
  BookOpen,
  Clock,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Target,
  Home,
  Settings,
  Save,
  X
} from 'lucide-react'
import {
  Teacher,
  ClassAssignment,
  SubjectAssignment,
  TeacherAssignmentRequest,
  AssignmentConflict,
  ClassOption,
  SubjectOption
} from '@/types/teacher'
import { teacherService } from '@/services/teacherService'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface AssignmentManagementProps {
  teacher: Teacher
  isOpen: boolean
  onClose: () => void
  onUpdate: () => void
}

export const AssignmentManagement: React.FC<AssignmentManagementProps> = ({
  teacher,
  isOpen,
  onClose,
  onUpdate
}) => {
  const queryClient = useQueryClient()
  const [showAddForm, setShowAddForm] = useState(false)
  const [assignmentType, setAssignmentType] = useState<'class' | 'subject'>('class')
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('')
  const [weeklyHours, setWeeklyHours] = useState(1)
  const [isHomeroom, setIsHomeroom] = useState(false)
  const [conflicts, setConflicts] = useState<AssignmentConflict[]>([])

  // Fetch available classes
  const { data: availableClasses = [] } = useQuery<ClassOption[]>({
    queryKey: ['classes'],
    queryFn: () => teacherService.fetchClasses(),
    enabled: isOpen,
  })

  // Fetch available subjects
  const { data: availableSubjects = [] } = useQuery<SubjectOption[]>({
    queryKey: ['subjects'],
    queryFn: () => teacherService.fetchSubjects(),
    enabled: isOpen,
  })

  // Get teacher workload analysis
  const { data: workloadAnalysis } = useQuery({
    queryKey: ['teacherWorkload', teacher.id],
    queryFn: () => teacherService.getTeacherWorkloadAnalysis(teacher.id),
    enabled: isOpen,
  })

  // Assignment mutation
  const assignmentMutation = useMutation({
    mutationFn: (request: TeacherAssignmentRequest) => teacherService.assignTeacherToClass(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers'] })
      queryClient.invalidateQueries({ queryKey: ['teacherWorkload', teacher.id] })
      setShowAddForm(false)
      resetForm()
      onUpdate()
      toast.success('Assignment created successfully!')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create assignment')
    }
  })

  // Remove assignment mutation
  const removeAssignmentMutation = useMutation({
    mutationFn: ({ assignmentId }: { assignmentId: string }) =>
      teacherService.removeTeacherAssignment(teacher.id, assignmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teachers'] })
      queryClient.invalidateQueries({ queryKey: ['teacherWorkload', teacher.id] })
      onUpdate()
      toast.success('Assignment removed successfully!')
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to remove assignment')
    }
  })

  // Check conflicts before assignment
  const checkConflictsMutation = useMutation({
    mutationFn: (request: TeacherAssignmentRequest) => teacherService.checkAssignmentConflicts(request),
    onSuccess: (conflicts) => {
      setConflicts(conflicts)
    }
  })

  const resetForm = () => {
    setSelectedClass('')
    setSelectedSubject('')
    setWeeklyHours(1)
    setIsHomeroom(false)
    setConflicts([])
  }

  const handleAddAssignment = async () => {
    const assignmentData: TeacherAssignmentRequest = {
      teacherId: teacher.id,
      assignments: [{
        classId: assignmentType === 'class' ? selectedClass : undefined,
        subjectId: assignmentType === 'subject' ? selectedSubject : undefined,
        weeklyHours,
        isHomeroom: assignmentType === 'class' ? isHomeroom : false
      }]
    }

    // Check for conflicts first
    await checkConflictsMutation.mutateAsync(assignmentData)

    // If no high-severity conflicts, proceed with assignment
    const highSeverityConflicts = conflicts.filter(c => c.severity === 'high')
    if (highSeverityConflicts.length === 0) {
      await assignmentMutation.mutateAsync(assignmentData)
    }
  }

  const handleRemoveAssignment = (assignmentId: string) => {
    removeAssignmentMutation.mutate({ assignmentId })
  }

  const getConflictIcon = (severity: AssignmentConflict['severity']) => {
    switch (severity) {
      case 'high':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case 'medium':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case 'low':
        return <CheckCircle className="h-4 w-4 text-blue-500" />
      default:
        return <CheckCircle className="h-4 w-4 text-gray-500" />
    }
  }

  const getConflictColor = (severity: AssignmentConflict['severity']) => {
    switch (severity) {
      case 'high':
        return 'bg-red-50 border-red-200 text-red-800'
      case 'medium':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800'
      case 'low':
        return 'bg-blue-50 border-blue-200 text-blue-800'
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800'
    }
  }

  const currentWorkload = teacher.workloadHours || 0
  const maxWorkload = teacher.maxWorkloadHours || 40
  const workloadPercentage = (currentWorkload / maxWorkload) * 100

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Assignment Management - ${teacher.firstName} ${teacher.lastName}`}
      size="large"
    >
      <div className="space-y-6">
        {/* Teacher Overview */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-50/50 to-purple-50/50 rounded-lg"></div>
          <div className="relative p-4 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {teacher.firstName} {teacher.lastName}
                </h3>
                <p className="text-sm text-gray-600">
                  {teacher.department} • {teacher.position}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">Current Workload</p>
                <div className="flex items-center space-x-2 mt-1">
                  <div className="w-20">
                    <Progress value={workloadPercentage} className="h-2" />
                  </div>
                  <span className="text-sm text-gray-600">
                    {currentWorkload}h / {maxWorkload}h
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {teacher.totalStudents} students across {teacher.assignedClasses.length} classes
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Current Assignments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Class Assignments */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                <Users className="h-5 w-5" />
                <span>Class Assignments</span>
              </h4>
              <Badge variant="secondary">
                {teacher.assignedClasses.length} classes
              </Badge>
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto">
              {teacher.assignedClasses.map((assignment) => (
                <div key={assignment.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h5 className="text-sm font-semibold text-gray-900">
                          {assignment.className}
                        </h5>
                        {assignment.isHomeroom && (
                          <Badge className="bg-green-100 text-green-800 text-xs">
                            <Home className="h-3 w-3 mr-1" />
                            Homeroom
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        Grade {assignment.gradeLevel} - Section {assignment.section}
                      </p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center space-x-1">
                          <BookOpen className="h-3 w-3" />
                          <span>{assignment.subject}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{assignment.weeklyHours}h/week</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Users className="h-3 w-3" />
                          <span>{assignment.totalStudents} students</span>
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveAssignment(assignment.id)}
                      disabled={removeAssignmentMutation.isPending}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}

              {teacher.assignedClasses.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No class assignments yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Subject Assignments */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                <BookOpen className="h-5 w-5" />
                <span>Subject Assignments</span>
              </h4>
              <Badge variant="secondary">
                {teacher.subjectAssignments.length} subjects
              </Badge>
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto">
              {teacher.subjectAssignments.map((assignment) => (
                <div key={assignment.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h5 className="text-sm font-semibold text-gray-900">
                          {assignment.subjectName}
                        </h5>
                        {assignment.isMainSubject && (
                          <Badge className="bg-blue-100 text-blue-800 text-xs">
                            Main Subject
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        Grade {assignment.gradeLevel}
                      </p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center space-x-1">
                          <Users className="h-3 w-3" />
                          <span>{assignment.totalClasses} classes</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{assignment.weeklyHours}h/week</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Target className="h-3 w-3" />
                          <span>{assignment.totalStudents} students</span>
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveAssignment(assignment.id)}
                      disabled={removeAssignmentMutation.isPending}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}

              {teacher.subjectAssignments.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <BookOpen className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No subject assignments yet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Add New Assignment */}
        <div className="border-t pt-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-gray-900">Add New Assignment</h4>
            {!showAddForm && (
              <Button
                onClick={() => setShowAddForm(true)}
                className="flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>Add Assignment</span>
              </Button>
            )}
          </div>

          {showAddForm && (
            <div className="space-y-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
              {/* Assignment Type */}
              <div>
                <Label>Assignment Type</Label>
                <div className="flex space-x-4 mt-2">
                  <Button
                    type="button"
                    variant={assignmentType === 'class' ? 'default' : 'outline'}
                    onClick={() => setAssignmentType('class')}
                    className="flex items-center space-x-2"
                  >
                    <Users className="h-4 w-4" />
                    <span>Class Assignment</span>
                  </Button>
                  <Button
                    type="button"
                    variant={assignmentType === 'subject' ? 'default' : 'outline'}
                    onClick={() => setAssignmentType('subject')}
                    className="flex items-center space-x-2"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>Subject Assignment</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Class/Subject Selection */}
                {assignmentType === 'class' ? (
                  <div>
                    <Label htmlFor="class">Select Class</Label>
                    <Select value={selectedClass} onValueChange={setSelectedClass}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a class" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableClasses.map((cls) => (
                          <SelectItem key={cls.id} value={cls.id}>
                            {cls.name} - Grade {cls.gradeLevel} ({cls.currentStudents}/{cls.capacity} students)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="subject">Select Subject</Label>
                    <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSubjects.map((subject) => (
                          <SelectItem key={subject.id} value={subject.id}>
                            {subject.name} ({subject.code}) - {subject.department}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Weekly Hours */}
                <div>
                  <Label htmlFor="weeklyHours">Weekly Hours</Label>
                  <Input
                    id="weeklyHours"
                    type="number"
                    min="1"
                    max="20"
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>

              {/* Homeroom option for class assignments */}
              {assignmentType === 'class' && (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isHomeroom"
                    checked={isHomeroom}
                    onCheckedChange={setIsHomeroom}
                  />
                  <Label htmlFor="isHomeroom" className="flex items-center space-x-2">
                    <Home className="h-4 w-4" />
                    <span>Assign as homeroom teacher</span>
                  </Label>
                </div>
              )}

              {/* Conflicts Display */}
              {conflicts.length > 0 && (
                <div className="space-y-2">
                  <Label>Assignment Conflicts</Label>
                  {conflicts.map((conflict, index) => (
                    <div
                      key={index}
                      className={cn(
                        "p-3 rounded-lg border",
                        getConflictColor(conflict.severity)
                      )}
                    >
                      <div className="flex items-start space-x-2">
                        {getConflictIcon(conflict.severity)}
                        <div className="flex-1">
                          <p className="text-sm font-medium">{conflict.message}</p>
                          {conflict.suggestions.length > 0 && (
                            <ul className="text-xs mt-1 space-y-1">
                              {conflict.suggestions.map((suggestion, i) => (
                                <li key={i}>• {suggestion}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Form Actions */}
              <div className="flex justify-end space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAddForm(false)
                    resetForm()
                  }}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  onClick={handleAddAssignment}
                  disabled={
                    (!selectedClass && !selectedSubject) ||
                    assignmentMutation.isPending ||
                    checkConflictsMutation.isPending ||
                    conflicts.some(c => c.severity === 'high')
                  }
                >
                  <Save className="h-4 w-4 mr-2" />
                  {assignmentMutation.isPending ? 'Adding...' : 'Add Assignment'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}