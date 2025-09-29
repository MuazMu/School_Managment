import React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Grade, CreateGradeData, UpdateGradeData } from '@/types/academic'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'

const gradeSchema = z.object({
  studentId: z.string().min(1, 'Student is required'),
  subjectId: z.string().min(1, 'Subject is required'),
  classId: z.string().min(1, 'Class is required'),
  examId: z.string().min(1, 'Exam is required'),
  marksObtained: z.number().min(0, 'Marks obtained must be at least 0'),
  totalMarks: z.number().min(1, 'Total marks must be at least 1'),
  status: z.enum(['pass', 'fail', 'absent', 'pending'], {
    required_error: 'Status is required'
  }),
  remarks: z.string().max(500, 'Remarks must be less than 500 characters').optional()
})

type GradeFormData = z.infer<typeof gradeSchema>

interface GradeFormProps {
  gradeData?: Grade
  onSubmit: (data: CreateGradeData | UpdateGradeData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

// Mock data - In real app, this would come from APIs
const mockStudents = [
  { id: '1', name: 'John Smith', rollNumber: 'S001' },
  { id: '2', name: 'Sarah Johnson', rollNumber: 'S002' },
  { id: '3', name: 'Michael Brown', rollNumber: 'S003' },
  { id: '4', name: 'Emily Davis', rollNumber: 'S004' },
  { id: '5', name: 'David Wilson', rollNumber: 'S005' }
]

const mockSubjects = [
  { id: '1', name: 'Mathematics', code: 'MATH' },
  { id: '2', name: 'Physics', code: 'PHY' },
  { id: '3', name: 'Chemistry', code: 'CHEM' },
  { id: '4', name: 'Biology', code: 'BIO' },
  { id: '5', name: 'English', code: 'ENG' }
]

const mockClasses = [
  { id: '1', name: 'Grade 10-A', code: 'G10A' },
  { id: '2', name: 'Grade 10-B', code: 'G10B' },
  { id: '3', name: 'Grade 11-A', code: 'G11A' },
  { id: '4', name: 'Grade 11-B', code: 'G11B' },
  { id: '5', name: 'Grade 12-A', code: 'G12A' }
]

const mockExams = [
  { id: '1', name: 'Mid-Term Mathematics', subject: 'Mathematics', totalMarks: 100 },
  { id: '2', name: 'Unit Test Physics', subject: 'Physics', totalMarks: 50 },
  { id: '3', name: 'Final Chemistry', subject: 'Chemistry', totalMarks: 100 },
  { id: '4', name: 'Practical Biology', subject: 'Biology', totalMarks: 30 },
  { id: '5', name: 'Essay English', subject: 'English', totalMarks: 75 }
]

const GradeForm: React.FC<GradeFormProps> = ({
  gradeData,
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
  } = useForm<GradeFormData>({
    resolver: zodResolver(gradeSchema),
    defaultValues: gradeData ? {
      studentId: gradeData.studentId,
      subjectId: gradeData.subjectId,
      classId: gradeData.classId,
      examId: gradeData.examId,
      marksObtained: gradeData.marksObtained,
      totalMarks: gradeData.totalMarks,
      status: gradeData.status,
      remarks: gradeData.remarks || ''
    } : {
      studentId: '',
      subjectId: '',
      classId: '',
      examId: '',
      marksObtained: 0,
      totalMarks: 100,
      status: 'pending' as const,
      remarks: ''
    }
  })

  const selectedStudentId = watch('studentId')
  const selectedSubjectId = watch('subjectId')
  const selectedClassId = watch('classId')
  const selectedExamId = watch('examId')
  const marksObtained = watch('marksObtained')
  const totalMarks = watch('totalMarks')

  // Calculate percentage and grade
  const percentage = totalMarks > 0 ? (marksObtained / totalMarks) * 100 : 0

  const getGrade = (percentage: number) => {
    if (percentage >= 90) return 'A+'
    if (percentage >= 80) return 'A'
    if (percentage >= 70) return 'B+'
    if (percentage >= 60) return 'B'
    if (percentage >= 50) return 'C+'
    if (percentage >= 40) return 'C'
    if (percentage >= 30) return 'D'
    return 'F'
  }

  const getGradePoint = (grade: string) => {
    switch (grade) {
      case 'A+': return 4.0
      case 'A': return 3.75
      case 'B+': return 3.5
      case 'B': return 3.0
      case 'C+': return 2.5
      case 'C': return 2.0
      case 'D': return 1.0
      case 'F': return 0.0
      default: return 0.0
    }
  }

  const currentGrade = getGrade(percentage)
  const currentGradePoint = getGradePoint(currentGrade)

  // Auto-update status based on marks
  React.useEffect(() => {
    if (marksObtained > 0 && totalMarks > 0) {
      const passingPercentage = 40 // Assuming 40% is passing
      if (percentage >= passingPercentage) {
        setValue('status', 'pass')
      } else {
        setValue('status', 'fail')
      }
    }
  }, [marksObtained, totalMarks, percentage, setValue])

  // Update total marks when exam changes
  React.useEffect(() => {
    if (selectedExamId) {
      const selectedExam = mockExams.find(exam => exam.id === selectedExamId)
      if (selectedExam) {
        setValue('totalMarks', selectedExam.totalMarks)
      }
    }
  }, [selectedExamId, setValue])

  const handleFormSubmit = async (data: GradeFormData) => {
    try {
      // Validate marks
      if (data.marksObtained > data.totalMarks) {
        alert('Marks obtained cannot be greater than total marks')
        return
      }

      const formData = {
        ...data,
        percentage,
        grade: currentGrade,
        gradePoint: currentGradePoint
      }

      if (gradeData) {
        await onSubmit({
          ...formData,
          id: gradeData.id
        } as UpdateGradeData)
      } else {
        await onSubmit(formData as CreateGradeData)
      }
    } catch (error) {
      console.error('Form submission error:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Student */}
        <div className="space-y-2">
          <Label htmlFor="studentId">Student *</Label>
          <Select
            value={selectedStudentId}
            onValueChange={(value) => setValue('studentId', value)}
          >
            <SelectTrigger className={errors.studentId ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Student" />
            </SelectTrigger>
            <SelectContent>
              {mockStudents.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.name} ({student.rollNumber})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.studentId && (
            <p className="text-sm text-red-600">{errors.studentId.message}</p>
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

        {/* Exam */}
        <div className="space-y-2">
          <Label htmlFor="examId">Exam *</Label>
          <Select
            value={selectedExamId}
            onValueChange={(value) => setValue('examId', value)}
          >
            <SelectTrigger className={errors.examId ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Exam" />
            </SelectTrigger>
            <SelectContent>
              {mockExams.map((exam) => (
                <SelectItem key={exam.id} value={exam.id}>
                  {exam.name} (Max: {exam.totalMarks})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.examId && (
            <p className="text-sm text-red-600">{errors.examId.message}</p>
          )}
        </div>

        {/* Marks Obtained */}
        <div className="space-y-2">
          <Label htmlFor="marksObtained">Marks Obtained *</Label>
          <Input
            id="marksObtained"
            type="number"
            {...register('marksObtained', { valueAsNumber: true })}
            placeholder="0"
            max={totalMarks}
            className={errors.marksObtained ? 'border-red-500' : ''}
          />
          {errors.marksObtained && (
            <p className="text-sm text-red-600">{errors.marksObtained.message}</p>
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

        {/* Status */}
        <div className="space-y-2">
          <Label htmlFor="status">Status *</Label>
          <Select
            value={watch('status')}
            onValueChange={(value: any) => setValue('status', value)}
          >
            <SelectTrigger className={errors.status ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pass">Pass</SelectItem>
              <SelectItem value="fail">Fail</SelectItem>
              <SelectItem value="absent">Absent</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
          {errors.status && (
            <p className="text-sm text-red-600">{errors.status.message}</p>
          )}
        </div>
      </div>

      {/* Calculated Values Display */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-gray-50 rounded-xl">
        <div className="text-center">
          <p className="text-sm text-gray-600">Percentage</p>
          <p className="text-2xl font-bold text-blue-600">{percentage.toFixed(1)}%</p>
        </div>
        <div className="text-center">
          <p className="text-sm text-gray-600">Grade</p>
          <p className="text-2xl font-bold text-green-600">{currentGrade}</p>
        </div>
        <div className="text-center">
          <p className="text-sm text-gray-600">Grade Point</p>
          <p className="text-2xl font-bold text-purple-600">{currentGradePoint}</p>
        </div>
      </div>

      {/* Remarks */}
      <div className="space-y-2">
        <Label htmlFor="remarks">Remarks</Label>
        <Textarea
          id="remarks"
          {...register('remarks')}
          placeholder="Additional remarks or comments..."
          rows={3}
          className={errors.remarks ? 'border-red-500' : ''}
        />
        {errors.remarks && (
          <p className="text-sm text-red-600">{errors.remarks.message}</p>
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
          className="bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-glow-green"
        >
          {isLoading ? 'Saving...' : gradeData ? 'Update Grade' : 'Create Grade'}
        </Button>
      </div>
    </form>
  )
}

export default GradeForm