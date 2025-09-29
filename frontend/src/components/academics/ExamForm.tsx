import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Exam, CreateExamData, UpdateExamData } from '@/types/academic'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Checkbox } from '@/components/ui/checkbox'

const examSchema = z.object({
  name: z.string().min(1, 'Exam name is required').max(100, 'Exam name must be less than 100 characters'),
  type: z.enum(['unit_test', 'mid_term', 'final', 'practical', 'assignment', 'project'], {
    required_error: 'Exam type is required'
  }),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  classId: z.string().min(1, 'Class is required'),
  subjectId: z.string().min(1, 'Subject is required'),
  totalMarks: z.number().min(1, 'Total marks must be at least 1').max(1000, 'Total marks cannot exceed 1000'),
  passingMarks: z.number().min(1, 'Passing marks must be at least 1'),
  duration: z.number().min(15, 'Duration must be at least 15 minutes').max(480, 'Duration cannot exceed 8 hours'),
  examDate: z.string().min(1, 'Exam date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  venue: z.string().max(100, 'Venue must be less than 100 characters').optional(),
  instructions: z.string().max(1000, 'Instructions must be less than 1000 characters').optional(),
  syllabus: z.string().max(1000, 'Syllabus must be less than 1000 characters').optional(),
  invigilators: z.array(z.string()).default([])
})

type ExamFormData = z.infer<typeof examSchema>

interface ExamFormProps {
  examData?: Exam
  onSubmit: (data: CreateExamData | UpdateExamData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

// Mock data - In real app, this would come from APIs
const mockClasses = [
  { id: '1', name: 'Grade 10-A', code: 'G10A' },
  { id: '2', name: 'Grade 10-B', code: 'G10B' },
  { id: '3', name: 'Grade 11-A', code: 'G11A' },
  { id: '4', name: 'Grade 11-B', code: 'G11B' },
  { id: '5', name: 'Grade 12-A', code: 'G12A' }
]

const mockSubjects = [
  { id: '1', name: 'Mathematics', code: 'MATH' },
  { id: '2', name: 'Physics', code: 'PHY' },
  { id: '3', name: 'Chemistry', code: 'CHEM' },
  { id: '4', name: 'Biology', code: 'BIO' },
  { id: '5', name: 'English', code: 'ENG' },
  { id: '6', name: 'History', code: 'HIST' }
]

const mockTeachers = [
  { id: '1', name: 'Dr. Sarah Johnson' },
  { id: '2', name: 'Prof. Michael Chen' },
  { id: '3', name: 'Ms. Emily Davis' },
  { id: '4', name: 'Mr. David Wilson' },
  { id: '5', name: 'Dr. Lisa Anderson' }
]

const ExamForm: React.FC<ExamFormProps> = ({
  examData,
  onSubmit,
  onCancel,
  isLoading = false
}) => {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<ExamFormData>({
    resolver: zodResolver(examSchema),
    defaultValues: examData ? {
      name: examData.name,
      type: examData.type,
      description: examData.description || '',
      classId: examData.classId,
      subjectId: examData.subjectId,
      totalMarks: examData.totalMarks,
      passingMarks: examData.passingMarks,
      duration: examData.duration,
      examDate: examData.examDate.split('T')[0],
      startTime: examData.startTime,
      endTime: examData.endTime,
      venue: examData.venue || '',
      instructions: examData.instructions || '',
      syllabus: examData.syllabus || '',
      invigilators: examData.invigilators
    } : {
      name: '',
      type: 'unit_test' as const,
      description: '',
      classId: '',
      subjectId: '',
      totalMarks: 100,
      passingMarks: 40,
      duration: 120,
      examDate: '',
      startTime: '09:00',
      endTime: '11:00',
      venue: '',
      instructions: '',
      syllabus: '',
      invigilators: []
    }
  })

  const selectedType = watch('type')
  const selectedClassId = watch('classId')
  const selectedSubjectId = watch('subjectId')
  const totalMarks = watch('totalMarks')
  const duration = watch('duration')
  const startTime = watch('startTime')
  const selectedInvigilators = watch('invigilators')

  const handleFormSubmit = async (data: ExamFormData) => {
    try {
      // Validate passing marks
      if (data.passingMarks >= data.totalMarks) {
        alert('Passing marks must be less than total marks')
        return
      }

      // Calculate end time based on start time and duration
      const [hours, minutes] = data.startTime.split(':').map(Number)
      const startTimeMinutes = hours * 60 + minutes
      const endTimeMinutes = startTimeMinutes + data.duration
      const endHours = Math.floor(endTimeMinutes / 60)
      const endMins = endTimeMinutes % 60
      const calculatedEndTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`

      const formData = {
        ...data,
        endTime: calculatedEndTime
      }

      if (examData) {
        await onSubmit({
          ...formData,
          id: examData.id
        } as UpdateExamData)
      } else {
        await onSubmit(formData as CreateExamData)
      }
    } catch (error) {
      console.error('Form submission error:', error)
    }
  }

  const handleInvigilatorChange = (teacherId: string, checked: boolean) => {
    const current = selectedInvigilators || []
    if (checked) {
      setValue('invigilators', [...current, teacherId])
    } else {
      setValue('invigilators', current.filter(id => id !== teacherId))
    }
  }

  // Calculate end time automatically
  React.useEffect(() => {
    if (startTime && duration) {
      const [hours, minutes] = startTime.split(':').map(Number)
      const startTimeMinutes = hours * 60 + minutes
      const endTimeMinutes = startTimeMinutes + duration
      const endHours = Math.floor(endTimeMinutes / 60)
      const endMins = endTimeMinutes % 60
      const calculatedEndTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`
      setValue('endTime', calculatedEndTime)
    }
  }, [startTime, duration, setValue])

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Exam Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Exam Name *</Label>
          <Input
            id="name"
            {...register('name')}
            placeholder="e.g., Mid-Term Mathematics"
            className={errors.name ? 'border-red-500' : ''}
          />
          {errors.name && (
            <p className="text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>

        {/* Exam Type */}
        <div className="space-y-2">
          <Label htmlFor="type">Exam Type *</Label>
          <Select
            value={selectedType}
            onValueChange={(value: any) => setValue('type', value)}
          >
            <SelectTrigger className={errors.type ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unit_test">Unit Test</SelectItem>
              <SelectItem value="mid_term">Mid Term</SelectItem>
              <SelectItem value="final">Final Exam</SelectItem>
              <SelectItem value="practical">Practical</SelectItem>
              <SelectItem value="assignment">Assignment</SelectItem>
              <SelectItem value="project">Project</SelectItem>
            </SelectContent>
          </Select>
          {errors.type && (
            <p className="text-sm text-red-600">{errors.type.message}</p>
          )}
        </div>

        {/* Class */}
        <div className="space-y-2">
          <Label htmlFor="classId">Class *</Label>
          <Select
            value={selectedClassId}
            onValueChange={(value) => setValue('classId', value)}
          >
            <SelectTrigger className={errors.classId ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Class" />
            </SelectTrigger>
            <SelectContent>
              {mockClasses.map((classItem) => (
                <SelectItem key={classItem.id} value={classItem.id}>
                  {classItem.name} ({classItem.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.classId && (
            <p className="text-sm text-red-600">{errors.classId.message}</p>
          )}
        </div>

        {/* Subject */}
        <div className="space-y-2">
          <Label htmlFor="subjectId">Subject *</Label>
          <Select
            value={selectedSubjectId}
            onValueChange={(value) => setValue('subjectId', value)}
          >
            <SelectTrigger className={errors.subjectId ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Subject" />
            </SelectTrigger>
            <SelectContent>
              {mockSubjects.map((subject) => (
                <SelectItem key={subject.id} value={subject.id}>
                  {subject.name} ({subject.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.subjectId && (
            <p className="text-sm text-red-600">{errors.subjectId.message}</p>
          )}
        </div>

        {/* Total Marks */}
        <div className="space-y-2">
          <Label htmlFor="totalMarks">Total Marks *</Label>
          <Input
            id="totalMarks"
            type="number"
            {...register('totalMarks', { valueAsNumber: true })}
            placeholder="100"
            className={errors.totalMarks ? 'border-red-500' : ''}
          />
          {errors.totalMarks && (
            <p className="text-sm text-red-600">{errors.totalMarks.message}</p>
          )}
        </div>

        {/* Passing Marks */}
        <div className="space-y-2">
          <Label htmlFor="passingMarks">Passing Marks *</Label>
          <Input
            id="passingMarks"
            type="number"
            {...register('passingMarks', { valueAsNumber: true })}
            placeholder="40"
            max={totalMarks - 1}
            className={errors.passingMarks ? 'border-red-500' : ''}
          />
          {errors.passingMarks && (
            <p className="text-sm text-red-600">{errors.passingMarks.message}</p>
          )}
          <p className="text-xs text-gray-500">
            Must be less than total marks ({totalMarks})
          </p>
        </div>

        {/* Duration */}
        <div className="space-y-2">
          <Label htmlFor="duration">Duration (minutes) *</Label>
          <Input
            id="duration"
            type="number"
            {...register('duration', { valueAsNumber: true })}
            placeholder="120"
            className={errors.duration ? 'border-red-500' : ''}
          />
          {errors.duration && (
            <p className="text-sm text-red-600">{errors.duration.message}</p>
          )}
          <p className="text-xs text-gray-500">
            {duration} minutes = {Math.floor(duration / 60)}h {duration % 60}m
          </p>
        </div>

        {/* Exam Date */}
        <div className="space-y-2">
          <Label htmlFor="examDate">Exam Date *</Label>
          <Input
            id="examDate"
            type="date"
            {...register('examDate')}
            className={errors.examDate ? 'border-red-500' : ''}
          />
          {errors.examDate && (
            <p className="text-sm text-red-600">{errors.examDate.message}</p>
          )}
        </div>

        {/* Start Time */}
        <div className="space-y-2">
          <Label htmlFor="startTime">Start Time *</Label>
          <Input
            id="startTime"
            type="time"
            {...register('startTime')}
            className={errors.startTime ? 'border-red-500' : ''}
          />
          {errors.startTime && (
            <p className="text-sm text-red-600">{errors.startTime.message}</p>
          )}
        </div>

        {/* End Time (Auto-calculated) */}
        <div className="space-y-2">
          <Label htmlFor="endTime">End Time (Auto-calculated)</Label>
          <Input
            id="endTime"
            type="time"
            {...register('endTime')}
            readOnly
            className="bg-gray-50"
          />
          <p className="text-xs text-gray-500">
            Automatically calculated based on start time and duration
          </p>
        </div>

        {/* Venue */}
        <div className="space-y-2">
          <Label htmlFor="venue">Venue</Label>
          <Input
            id="venue"
            {...register('venue')}
            placeholder="e.g., Exam Hall A, Room 101"
            className={errors.venue ? 'border-red-500' : ''}
          />
          {errors.venue && (
            <p className="text-sm text-red-600">{errors.venue.message}</p>
          )}
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          {...register('description')}
          placeholder="Brief description of the exam..."
          rows={3}
          className={errors.description ? 'border-red-500' : ''}
        />
        {errors.description && (
          <p className="text-sm text-red-600">{errors.description.message}</p>
        )}
      </div>

      {/* Instructions */}
      <div className="space-y-2">
        <Label htmlFor="instructions">Instructions</Label>
        <Textarea
          id="instructions"
          {...register('instructions')}
          placeholder="Exam instructions for students..."
          rows={4}
          className={errors.instructions ? 'border-red-500' : ''}
        />
        {errors.instructions && (
          <p className="text-sm text-red-600">{errors.instructions.message}</p>
        )}
      </div>

      {/* Syllabus */}
      <div className="space-y-2">
        <Label htmlFor="syllabus">Syllabus</Label>
        <Textarea
          id="syllabus"
          {...register('syllabus')}
          placeholder="Exam syllabus and topics covered..."
          rows={4}
          className={errors.syllabus ? 'border-red-500' : ''}
        />
        {errors.syllabus && (
          <p className="text-sm text-red-600">{errors.syllabus.message}</p>
        )}
      </div>

      {/* Invigilators */}
      <div className="space-y-4">
        <Label>Invigilators</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {mockTeachers.map((teacher) => (
            <div key={teacher.id} className="flex items-center space-x-2">
              <Checkbox
                id={`invigilator-${teacher.id}`}
                checked={selectedInvigilators?.includes(teacher.id) || false}
                onCheckedChange={(checked) => handleInvigilatorChange(teacher.id, checked as boolean)}
              />
              <Label
                htmlFor={`invigilator-${teacher.id}`}
                className="text-sm font-normal cursor-pointer"
              >
                {teacher.name}
              </Label>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-500">
          Select teachers who will invigilate this exam
        </p>
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
          className="bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:shadow-glow-purple"
        >
          {isLoading ? 'Saving...' : examData ? 'Update Exam' : 'Schedule Exam'}
        </Button>
      </div>
    </form>
  )
}

export default ExamForm