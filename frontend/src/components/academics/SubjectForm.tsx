import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Subject, CreateSubjectData, UpdateSubjectData } from '@/types/academic'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'

const assessmentPatternSchema = z.object({
  internal: z.number().min(0).max(100),
  external: z.number().min(0).max(100),
  practical: z.number().min(0).max(100).optional(),
  assignments: z.number().min(0).max(100),
  projects: z.number().min(0).max(100).optional()
})

const subjectSchema = z.object({
  name: z.string().min(1, 'Subject name is required').max(100, 'Subject name must be less than 100 characters'),
  code: z.string().min(1, 'Subject code is required').max(20, 'Subject code must be less than 20 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  credits: z.number().min(1, 'Credits must be at least 1').max(10, 'Credits cannot exceed 10'),
  type: z.enum(['core', 'elective', 'practical', 'theory'], {
    required_error: 'Subject type is required'
  }),
  department: z.string().min(1, 'Department is required'),
  teacherId: z.string().min(1, 'Teacher is required'),
  classId: z.string().min(1, 'Class is required'),
  syllabus: z.string().max(1000, 'Syllabus must be less than 1000 characters').optional(),
  textbooks: z.array(z.string()).optional(),
  assessmentPattern: assessmentPatternSchema
})

type SubjectFormData = z.infer<typeof subjectSchema>

interface SubjectFormProps {
  subjectData?: Subject
  onSubmit: (data: CreateSubjectData | UpdateSubjectData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

// Mock data - In real app, this would come from APIs
const mockTeachers = [
  { id: '1', name: 'Dr. Sarah Johnson' },
  { id: '2', name: 'Prof. Michael Chen' },
  { id: '3', name: 'Ms. Emily Davis' },
  { id: '4', name: 'Mr. David Wilson' },
  { id: '5', name: 'Dr. Lisa Anderson' }
]

const mockClasses = [
  { id: '1', name: 'Grade 10-A', code: 'G10A' },
  { id: '2', name: 'Grade 10-B', code: 'G10B' },
  { id: '3', name: 'Grade 11-A', code: 'G11A' },
  { id: '4', name: 'Grade 11-B', code: 'G11B' },
  { id: '5', name: 'Grade 12-A', code: 'G12A' }
]

const SubjectForm: React.FC<SubjectFormProps> = ({
  subjectData,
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
  } = useForm<SubjectFormData>({
    resolver: zodResolver(subjectSchema),
    defaultValues: subjectData ? {
      name: subjectData.name,
      code: subjectData.code,
      description: subjectData.description || '',
      credits: subjectData.credits,
      type: subjectData.type,
      department: subjectData.department,
      teacherId: subjectData.teacherId,
      classId: subjectData.classId,
      syllabus: subjectData.syllabus || '',
      textbooks: subjectData.textbooks || [],
      assessmentPattern: subjectData.assessmentPattern
    } : {
      name: '',
      code: '',
      description: '',
      credits: 3,
      type: 'core' as const,
      department: '',
      teacherId: '',
      classId: '',
      syllabus: '',
      textbooks: [],
      assessmentPattern: {
        internal: 40,
        external: 60,
        assignments: 20,
        practical: 0,
        projects: 0
      }
    }
  })

  const selectedType = watch('type')
  const selectedTeacherId = watch('teacherId')
  const selectedClassId = watch('classId')
  const assessmentPattern = watch('assessmentPattern')

  const handleFormSubmit = async (data: SubjectFormData) => {
    try {
      // Ensure assessment pattern adds up to 100%
      const total = data.assessmentPattern.internal + data.assessmentPattern.external
      if (total !== 100) {
        alert('Internal and External assessment percentages must add up to 100%')
        return
      }

      if (subjectData) {
        await onSubmit({
          ...data,
          id: subjectData.id
        } as UpdateSubjectData)
      } else {
        await onSubmit(data as CreateSubjectData)
      }
    } catch (error) {
      console.error('Form submission error:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Subject Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Subject Name *</Label>
          <Input
            id="name"
            {...register('name')}
            placeholder="e.g., Advanced Mathematics"
            className={errors.name ? 'border-red-500' : ''}
          />
          {errors.name && (
            <p className="text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>

        {/* Subject Code */}
        <div className="space-y-2">
          <Label htmlFor="code">Subject Code *</Label>
          <Input
            id="code"
            {...register('code')}
            placeholder="e.g., MATH401"
            className={errors.code ? 'border-red-500' : ''}
          />
          {errors.code && (
            <p className="text-sm text-red-600">{errors.code.message}</p>
          )}
        </div>

        {/* Subject Type */}
        <div className="space-y-2">
          <Label htmlFor="type">Subject Type *</Label>
          <Select
            value={selectedType}
            onValueChange={(value: any) => setValue('type', value)}
          >
            <SelectTrigger className={errors.type ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="core">Core</SelectItem>
              <SelectItem value="elective">Elective</SelectItem>
              <SelectItem value="practical">Practical</SelectItem>
              <SelectItem value="theory">Theory</SelectItem>
            </SelectContent>
          </Select>
          {errors.type && (
            <p className="text-sm text-red-600">{errors.type.message}</p>
          )}
        </div>

        {/* Credits */}
        <div className="space-y-2">
          <Label htmlFor="credits">Credits *</Label>
          <Input
            id="credits"
            type="number"
            {...register('credits', { valueAsNumber: true })}
            placeholder="3"
            className={errors.credits ? 'border-red-500' : ''}
          />
          {errors.credits && (
            <p className="text-sm text-red-600">{errors.credits.message}</p>
          )}
        </div>

        {/* Department */}
        <div className="space-y-2">
          <Label htmlFor="department">Department *</Label>
          <Select
            value={watch('department')}
            onValueChange={(value) => setValue('department', value)}
          >
            <SelectTrigger className={errors.department ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Mathematics">Mathematics</SelectItem>
              <SelectItem value="Science">Science</SelectItem>
              <SelectItem value="English">English</SelectItem>
              <SelectItem value="Social Studies">Social Studies</SelectItem>
              <SelectItem value="Physical Education">Physical Education</SelectItem>
              <SelectItem value="Arts">Arts</SelectItem>
              <SelectItem value="Computer Science">Computer Science</SelectItem>
              <SelectItem value="Languages">Languages</SelectItem>
            </SelectContent>
          </Select>
          {errors.department && (
            <p className="text-sm text-red-600">{errors.department.message}</p>
          )}
        </div>

        {/* Teacher */}
        <div className="space-y-2">
          <Label htmlFor="teacherId">Teacher *</Label>
          <Select
            value={selectedTeacherId}
            onValueChange={(value) => setValue('teacherId', value)}
          >
            <SelectTrigger className={errors.teacherId ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Teacher" />
            </SelectTrigger>
            <SelectContent>
              {mockTeachers.map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.teacherId && (
            <p className="text-sm text-red-600">{errors.teacherId.message}</p>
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
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          {...register('description')}
          placeholder="Brief description of the subject..."
          rows={3}
          className={errors.description ? 'border-red-500' : ''}
        />
        {errors.description && (
          <p className="text-sm text-red-600">{errors.description.message}</p>
        )}
      </div>

      {/* Syllabus */}
      <div className="space-y-2">
        <Label htmlFor="syllabus">Syllabus</Label>
        <Textarea
          id="syllabus"
          {...register('syllabus')}
          placeholder="Subject syllabus and curriculum details..."
          rows={4}
          className={errors.syllabus ? 'border-red-500' : ''}
        />
        {errors.syllabus && (
          <p className="text-sm text-red-600">{errors.syllabus.message}</p>
        )}
      </div>

      {/* Assessment Pattern */}
      <div className="space-y-4">
        <h4 className="text-lg font-semibold text-gray-900">Assessment Pattern</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="internal">Internal Assessment (%)</Label>
            <Input
              id="internal"
              type="number"
              {...register('assessmentPattern.internal', { valueAsNumber: true })}
              placeholder="40"
              min="0"
              max="100"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="external">External Assessment (%)</Label>
            <Input
              id="external"
              type="number"
              {...register('assessmentPattern.external', { valueAsNumber: true })}
              placeholder="60"
              min="0"
              max="100"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="assignments">Assignments (%)</Label>
            <Input
              id="assignments"
              type="number"
              {...register('assessmentPattern.assignments', { valueAsNumber: true })}
              placeholder="20"
              min="0"
              max="100"
            />
          </div>
          {selectedType === 'practical' && (
            <div className="space-y-2">
              <Label htmlFor="practical">Practical (%)</Label>
              <Input
                id="practical"
                type="number"
                {...register('assessmentPattern.practical', { valueAsNumber: true })}
                placeholder="30"
                min="0"
                max="100"
              />
            </div>
          )}
        </div>
        <div className="text-sm text-gray-600">
          Total: {assessmentPattern.internal + assessmentPattern.external}%
          {assessmentPattern.internal + assessmentPattern.external !== 100 && (
            <span className="text-red-600 ml-2">
              (Internal + External must equal 100%)
            </span>
          )}
        </div>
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
          className="bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:shadow-glow-blue"
        >
          {isLoading ? 'Saving...' : subjectData ? 'Update Subject' : 'Create Subject'}
        </Button>
      </div>
    </form>
  )
}

export default SubjectForm