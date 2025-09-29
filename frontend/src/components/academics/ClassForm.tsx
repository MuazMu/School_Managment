import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Class, CreateClassData, UpdateClassData } from '@/types/academic'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'

const classSchema = z.object({
  name: z.string().min(1, 'Class name is required').max(100, 'Class name must be less than 100 characters'),
  code: z.string().min(1, 'Class code is required').max(20, 'Class code must be less than 20 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  grade: z.string().min(1, 'Grade is required'),
  section: z.string().min(1, 'Section is required').max(10, 'Section must be less than 10 characters'),
  academicYear: z.string().min(1, 'Academic year is required'),
  capacity: z.number().min(1, 'Capacity must be at least 1').max(100, 'Capacity cannot exceed 100'),
  classTeacherId: z.string().min(1, 'Class teacher is required'),
  room: z.string().max(50, 'Room must be less than 50 characters').optional(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required')
})

type ClassFormData = z.infer<typeof classSchema>

interface ClassFormProps {
  classData?: Class
  onSubmit: (data: CreateClassData | UpdateClassData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

// Mock teachers data - In real app, this would come from an API
const mockTeachers = [
  { id: '1', name: 'Dr. Sarah Johnson' },
  { id: '2', name: 'Prof. Michael Chen' },
  { id: '3', name: 'Ms. Emily Davis' },
  { id: '4', name: 'Mr. David Wilson' },
  { id: '5', name: 'Dr. Lisa Anderson' }
]

const ClassForm: React.FC<ClassFormProps> = ({
  classData,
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
  } = useForm<ClassFormData>({
    resolver: zodResolver(classSchema),
    defaultValues: classData ? {
      name: classData.name,
      code: classData.code,
      description: classData.description || '',
      grade: classData.grade,
      section: classData.section,
      academicYear: classData.academicYear,
      capacity: classData.capacity,
      classTeacherId: classData.classTeacherId,
      room: classData.room || '',
      startDate: classData.startDate.split('T')[0],
      endDate: classData.endDate.split('T')[0]
    } : {
      name: '',
      code: '',
      description: '',
      grade: '',
      section: '',
      academicYear: '2024-25',
      capacity: 30,
      classTeacherId: '',
      room: '',
      startDate: '',
      endDate: ''
    }
  })

  const selectedGrade = watch('grade')
  const selectedTeacherId = watch('classTeacherId')

  const handleFormSubmit = async (data: ClassFormData) => {
    try {
      if (classData) {
        await onSubmit({
          ...data,
          id: classData.id
        } as UpdateClassData)
      } else {
        await onSubmit(data as CreateClassData)
      }
    } catch (error) {
      console.error('Form submission error:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Class Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Class Name *</Label>
          <Input
            id="name"
            {...register('name')}
            placeholder="e.g., Mathematics Advanced"
            className={errors.name ? 'border-red-500' : ''}
          />
          {errors.name && (
            <p className="text-sm text-red-600">{errors.name.message}</p>
          )}
        </div>

        {/* Class Code */}
        <div className="space-y-2">
          <Label htmlFor="code">Class Code *</Label>
          <Input
            id="code"
            {...register('code')}
            placeholder="e.g., MATH-10A"
            className={errors.code ? 'border-red-500' : ''}
          />
          {errors.code && (
            <p className="text-sm text-red-600">{errors.code.message}</p>
          )}
        </div>

        {/* Grade */}
        <div className="space-y-2">
          <Label htmlFor="grade">Grade *</Label>
          <Select
            value={selectedGrade}
            onValueChange={(value) => setValue('grade', value)}
          >
            <SelectTrigger className={errors.grade ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Grade" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((grade) => (
                <SelectItem key={grade} value={grade.toString()}>
                  Grade {grade}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.grade && (
            <p className="text-sm text-red-600">{errors.grade.message}</p>
          )}
        </div>

        {/* Section */}
        <div className="space-y-2">
          <Label htmlFor="section">Section *</Label>
          <Input
            id="section"
            {...register('section')}
            placeholder="e.g., A, B, C"
            className={errors.section ? 'border-red-500' : ''}
          />
          {errors.section && (
            <p className="text-sm text-red-600">{errors.section.message}</p>
          )}
        </div>

        {/* Academic Year */}
        <div className="space-y-2">
          <Label htmlFor="academicYear">Academic Year *</Label>
          <Select
            value={watch('academicYear')}
            onValueChange={(value) => setValue('academicYear', value)}
          >
            <SelectTrigger className={errors.academicYear ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Academic Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024-25">2024-25</SelectItem>
              <SelectItem value="2023-24">2023-24</SelectItem>
              <SelectItem value="2022-23">2022-23</SelectItem>
            </SelectContent>
          </Select>
          {errors.academicYear && (
            <p className="text-sm text-red-600">{errors.academicYear.message}</p>
          )}
        </div>

        {/* Capacity */}
        <div className="space-y-2">
          <Label htmlFor="capacity">Class Capacity *</Label>
          <Input
            id="capacity"
            type="number"
            {...register('capacity', { valueAsNumber: true })}
            placeholder="30"
            className={errors.capacity ? 'border-red-500' : ''}
          />
          {errors.capacity && (
            <p className="text-sm text-red-600">{errors.capacity.message}</p>
          )}
        </div>

        {/* Class Teacher */}
        <div className="space-y-2">
          <Label htmlFor="classTeacherId">Class Teacher *</Label>
          <Select
            value={selectedTeacherId}
            onValueChange={(value) => setValue('classTeacherId', value)}
          >
            <SelectTrigger className={errors.classTeacherId ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Class Teacher" />
            </SelectTrigger>
            <SelectContent>
              {mockTeachers.map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.classTeacherId && (
            <p className="text-sm text-red-600">{errors.classTeacherId.message}</p>
          )}
        </div>

        {/* Room */}
        <div className="space-y-2">
          <Label htmlFor="room">Room</Label>
          <Input
            id="room"
            {...register('room')}
            placeholder="e.g., Room 101, Lab A"
            className={errors.room ? 'border-red-500' : ''}
          />
          {errors.room && (
            <p className="text-sm text-red-600">{errors.room.message}</p>
          )}
        </div>

        {/* Start Date */}
        <div className="space-y-2">
          <Label htmlFor="startDate">Start Date *</Label>
          <Input
            id="startDate"
            type="date"
            {...register('startDate')}
            className={errors.startDate ? 'border-red-500' : ''}
          />
          {errors.startDate && (
            <p className="text-sm text-red-600">{errors.startDate.message}</p>
          )}
        </div>

        {/* End Date */}
        <div className="space-y-2">
          <Label htmlFor="endDate">End Date *</Label>
          <Input
            id="endDate"
            type="date"
            {...register('endDate')}
            className={errors.endDate ? 'border-red-500' : ''}
          />
          {errors.endDate && (
            <p className="text-sm text-red-600">{errors.endDate.message}</p>
          )}
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          {...register('description')}
          placeholder="Brief description of the class..."
          rows={3}
          className={errors.description ? 'border-red-500' : ''}
        />
        {errors.description && (
          <p className="text-sm text-red-600">{errors.description.message}</p>
        )}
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
          className="bg-gradient-to-r from-academic-500 to-academic-600 text-white hover:shadow-glow-academic"
        >
          {isLoading ? 'Saving...' : classData ? 'Update Class' : 'Create Class'}
        </Button>
      </div>
    </form>
  )
}

export default ClassForm