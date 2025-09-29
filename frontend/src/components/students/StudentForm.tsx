import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Users,
  Heart,
  FileText,
  Save,
  X,
  Upload,
  Loader2,
  Camera,
  Check
} from 'lucide-react'
import { Student, CreateStudentData, UpdateStudentData, ClassOption } from '@/types/student'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/Badge'
import { studentService } from '@/services/studentService'
import { cn } from '@/lib/utils'

const studentSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required').max(20, 'Student ID too long'),
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other'], { required_error: 'Gender is required' }),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  address: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  zipCode: z.string().min(1, 'ZIP code is required'),
  gradeLevel: z.string().min(1, 'Grade level is required'),
  section: z.string().min(1, 'Section is required'),
  classId: z.string().optional(),
  enrollmentDate: z.string().min(1, 'Enrollment date is required'),
  guardianFirstName: z.string().min(1, 'Guardian first name is required'),
  guardianLastName: z.string().min(1, 'Guardian last name is required'),
  guardianRelationship: z.string().min(1, 'Guardian relationship is required'),
  guardianPhone: z.string().min(1, 'Guardian phone is required'),
  guardianEmail: z.string().email('Invalid guardian email').optional().or(z.literal('')),
  emergencyContactName: z.string().min(1, 'Emergency contact name is required'),
  emergencyContactPhone: z.string().min(1, 'Emergency contact phone is required'),
  emergencyContactRelationship: z.string().min(1, 'Emergency contact relationship is required'),
  bloodGroup: z.string().optional(),
  allergies: z.string().optional(),
  medicalConditions: z.string().optional(),
  medications: z.string().optional(),
  notes: z.string().optional(),
})

type StudentFormData = z.infer<typeof studentSchema>

interface StudentFormProps {
  student?: Student
  onSubmit: (data: CreateStudentData | UpdateStudentData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
  className?: string
}

const GRADE_LEVELS = [
  'Kindergarten',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12'
]

const SECTIONS = ['A', 'B', 'C', 'D', 'E']

const RELATIONSHIPS = [
  'Father',
  'Mother',
  'Guardian',
  'Grandfather',
  'Grandmother',
  'Uncle',
  'Aunt',
  'Other'
]

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export const StudentForm: React.FC<StudentFormProps> = ({
  student,
  onSubmit,
  onCancel,
  isLoading = false,
  className
}) => {
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [profileImage, setProfileImage] = useState<string | null>(student?.profileImage || null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [duplicateCheck, setDuplicateCheck] = useState<{ studentId: boolean; email: boolean }>({
    studentId: false,
    email: false
  })
  const [generatingId, setGeneratingId] = useState(false)

  const isEditMode = !!student

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
    trigger,
    reset
  } = useForm<StudentFormData>({
    resolver: zodResolver(studentSchema),
    defaultValues: student ? {
      studentId: student.studentId,
      firstName: student.firstName,
      lastName: student.lastName,
      dateOfBirth: student.dateOfBirth,
      gender: student.gender,
      email: student.email,
      phone: student.phone || '',
      address: student.address,
      city: student.city,
      state: student.state,
      zipCode: student.zipCode,
      gradeLevel: student.gradeLevel,
      section: student.section,
      classId: student.classId || '',
      enrollmentDate: student.enrollmentDate,
      guardianFirstName: student.guardianFirstName,
      guardianLastName: student.guardianLastName,
      guardianRelationship: student.guardianRelationship,
      guardianPhone: student.guardianPhone,
      guardianEmail: student.guardianEmail || '',
      emergencyContactName: student.emergencyContactName,
      emergencyContactPhone: student.emergencyContactPhone,
      emergencyContactRelationship: student.emergencyContactRelationship,
      bloodGroup: student.bloodGroup || '',
      allergies: student.allergies || '',
      medicalConditions: student.medicalConditions || '',
      medications: student.medications || '',
      notes: student.notes || '',
    } : {
      enrollmentDate: new Date().toISOString().split('T')[0],
      gender: 'Male' as const,
      gradeLevel: '',
      section: 'A',
      guardianRelationship: 'Father',
      emergencyContactRelationship: 'Mother',
      studentId: '',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      classId: '',
      guardianFirstName: '',
      guardianLastName: '',
      guardianPhone: '',
      guardianEmail: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      bloodGroup: '',
      allergies: '',
      medicalConditions: '',
      medications: '',
      notes: '',
    }
  })

  const watchedStudentId = watch('studentId')
  const watchedEmail = watch('email')
  const watchedGradeLevel = watch('gradeLevel')

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const classesData = await studentService.fetchClasses()
        setClasses(classesData)
      } catch (error) {
        console.error('Error fetching classes:', error)
      }
    }
    fetchClasses()
  }, [])

  useEffect(() => {
    if (watchedStudentId && watchedStudentId.length >= 3) {
      const checkDuplicate = async () => {
        try {
          const isDuplicate = await studentService.checkDuplicateStudentId(
            watchedStudentId,
            student?.id
          )
          setDuplicateCheck(prev => ({ ...prev, studentId: isDuplicate }))
        } catch (error) {
          console.error('Error checking duplicate student ID:', error)
        }
      }

      const timeoutId = setTimeout(checkDuplicate, 500)
      return () => clearTimeout(timeoutId)
    }
  }, [watchedStudentId, student?.id])

  useEffect(() => {
    if (watchedEmail && watchedEmail.includes('@')) {
      const checkEmailUniqueness = async () => {
        try {
          const isUnique = await studentService.validateEmailUniqueness(
            watchedEmail,
            student?.id
          )
          setDuplicateCheck(prev => ({ ...prev, email: !isUnique }))
        } catch (error) {
          console.error('Error checking email uniqueness:', error)
        }
      }

      const timeoutId = setTimeout(checkEmailUniqueness, 500)
      return () => clearTimeout(timeoutId)
    }
  }, [watchedEmail, student?.id])

  const handleGenerateStudentId = async () => {
    const gradeLevel = watchedGradeLevel
    if (!gradeLevel) {
      alert('Please select a grade level first')
      return
    }

    setGeneratingId(true)
    try {
      const generatedId = await studentService.generateStudentId(gradeLevel)
      if (generatedId) {
        setValue('studentId', generatedId)
        await trigger('studentId')
      }
    } catch (error) {
      console.error('Error generating student ID:', error)
    } finally {
      setGeneratingId(false)
    }
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file')
        return
      }

      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB')
        return
      }

      setImageFile(file)

      // Create preview URL
      const reader = new FileReader()
      reader.onload = (e) => {
        setProfileImage(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const onFormSubmit = async (data: StudentFormData) => {
    try {
      // Check for duplicates before submission
      if (duplicateCheck.studentId) {
        alert('Student ID already exists. Please use a different ID.')
        return
      }

      if (duplicateCheck.email) {
        alert('Email address already exists. Please use a different email.')
        return
      }

      const formData = isEditMode
        ? { ...data, id: student.id } as UpdateStudentData
        : data as CreateStudentData

      await onSubmit(formData)
    } catch (error) {
      console.error('Error submitting form:', error)
    }
  }

  const getStudentInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
  }

  const filteredClasses = classes.filter(cls =>
    cls.gradeLevel === watchedGradeLevel
  )

  const getInitials = (firstName: string, lastName: string = '') => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className={cn('space-y-6 max-h-[70vh] overflow-y-auto', className)}>
      {/* Premium Student ID Section */}
      {!isEditMode && (
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/50 rounded-xl p-4">
          <div className="space-y-2">
            <Label className="text-indigo-800 font-semibold">Generated Student ID</Label>
            <Input
              value={watch('studentId')}
              readOnly
              className="bg-white/70 border-indigo-200 text-indigo-900 font-mono text-lg text-center font-bold"
            />
            <p className="text-xs text-indigo-600 mt-1">
              This unique ID is automatically generated and cannot be changed
            </p>
          </div>
        </div>
      )}

      {/* Premium Photo Upload Section */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200/50 rounded-2xl p-6">
        <div className="text-center">
          <h3 className="text-lg font-bold text-blue-900 mb-4 flex items-center justify-center gap-2">
            <Camera className="h-5 w-5" />
            Student Photo {!isEditMode && <span className="text-red-600">*</span>}
          </h3>

          <div className="flex flex-col items-center space-y-4">
            <div className="relative">
              <Avatar className="h-32 w-32 border-4 border-white shadow-xl">
                <AvatarImage src={profileImage || undefined} alt="Student photo" className="object-cover" />
                <AvatarFallback className="bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 text-2xl font-bold">
                  {watch('firstName')
                    ? getInitials(watch('firstName'), watch('lastName'))
                    : <Camera className="h-12 w-12" />
                  }
                </AvatarFallback>
              </Avatar>
              {profileImage && (
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </div>
              )}
            </div>

            <div className="flex items-center space-x-3">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="photo-upload"
                required={!isEditMode}
              />
              <label htmlFor="photo-upload">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  asChild
                  className="bg-white hover:bg-blue-50 border-blue-200 text-blue-700 hover:text-blue-800 shadow-md hover:shadow-lg transition-all duration-300"
                >
                  <span className="cursor-pointer">
                    <Upload className="h-4 w-4 mr-2" />
                    {profileImage ? 'Change Photo' : (isEditMode ? 'Upload Photo' : 'Upload Photo *')}
                  </span>
                </Button>
              </label>
            </div>

            {!isEditMode && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-700 font-medium">
                  📸 Student photo is required for registration
                </p>
                <p className="text-xs text-red-600 mt-1">
                  Please upload a clear, recent photo of the student
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Personal Information */}
      <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <User className="h-5 w-5 text-blue-600" />
            <span>Personal Information</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input
                id="firstName"
                {...register('firstName')}
                className={cn(errors.firstName && 'border-red-500')}
                placeholder="Enter first name"
              />
              {errors.firstName && (
                <p className="text-sm text-red-600">{errors.firstName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
              <Input
                id="lastName"
                {...register('lastName')}
                className={cn(errors.lastName && 'border-red-500')}
                placeholder="Enter last name"
              />
              {errors.lastName && (
                <p className="text-sm text-red-600">{errors.lastName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Date of Birth *</Label>
              <Input
                id="dateOfBirth"
                type="date"
                {...register('dateOfBirth')}
                className={cn(errors.dateOfBirth && 'border-red-500')}
              />
              {errors.dateOfBirth && (
                <p className="text-sm text-red-600">{errors.dateOfBirth.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="gender">Gender *</Label>
              <Select
                value={watch('gender')}
                onValueChange={(value) => setValue('gender', value as 'Male' | 'Female' | 'Other')}
              >
                <SelectTrigger className={cn(errors.gender && 'border-red-500')}>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.gender && (
                <p className="text-sm text-red-600">{errors.gender.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                {...register('email')}
                className={cn((errors.email || duplicateCheck.email) && 'border-red-500')}
                placeholder="Enter email address"
              />
              {errors.email && (
                <p className="text-sm text-red-600">{errors.email.message}</p>
              )}
              {duplicateCheck.email && (
                <p className="text-sm text-red-600">Email address already exists</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                {...register('phone')}
                placeholder="Enter phone number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bloodGroup">Blood Group</Label>
              <Select value={watch('bloodGroup')} onValueChange={(value) => setValue('bloodGroup', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select blood group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_specified">Not specified</SelectItem>
                  {BLOOD_GROUPS.map((group) => (
                    <SelectItem key={group} value={group}>
                      {group}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Address Information */}
      <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <MapPin className="h-5 w-5 text-blue-600" />
            <span>Address Information</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="address">Street Address *</Label>
            <Input
              id="address"
              {...register('address')}
              className={cn(errors.address && 'border-red-500')}
              placeholder="Enter street address"
            />
            {errors.address && (
              <p className="text-sm text-red-600">{errors.address.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                {...register('city')}
                className={cn(errors.city && 'border-red-500')}
                placeholder="Enter city"
              />
              {errors.city && (
                <p className="text-sm text-red-600">{errors.city.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="state">State *</Label>
              <Input
                id="state"
                {...register('state')}
                className={cn(errors.state && 'border-red-500')}
                placeholder="Enter state"
              />
              {errors.state && (
                <p className="text-sm text-red-600">{errors.state.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="zipCode">ZIP Code *</Label>
              <Input
                id="zipCode"
                {...register('zipCode')}
                className={cn(errors.zipCode && 'border-red-500')}
                placeholder="Enter ZIP code"
              />
              {errors.zipCode && (
                <p className="text-sm text-red-600">{errors.zipCode.message}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Academic Information */}
      <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            <span>Academic Information</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="studentId">Student ID *</Label>
              <div className="flex space-x-2">
                <Input
                  id="studentId"
                  {...register('studentId')}
                  className={cn((errors.studentId || duplicateCheck.studentId) && 'border-red-500')}
                  placeholder="Enter student ID"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGenerateStudentId}
                  disabled={generatingId || !watchedGradeLevel}
                  size="sm"
                >
                  {generatingId ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Generate'
                  )}
                </Button>
              </div>
              {errors.studentId && (
                <p className="text-sm text-red-600">{errors.studentId.message}</p>
              )}
              {duplicateCheck.studentId && (
                <p className="text-sm text-red-600">Student ID already exists</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="gradeLevel">Grade Level *</Label>
              <Select
                value={watch('gradeLevel')}
                onValueChange={(value) => setValue('gradeLevel', value)}
              >
                <SelectTrigger className={cn(errors.gradeLevel && 'border-red-500')}>
                  <SelectValue placeholder="Select grade level" />
                </SelectTrigger>
                <SelectContent>
                  {GRADE_LEVELS.map((grade) => (
                    <SelectItem key={grade} value={grade}>
                      {grade}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.gradeLevel && (
                <p className="text-sm text-red-600">{errors.gradeLevel.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="section">Section *</Label>
              <Select
                value={watch('section')}
                onValueChange={(value) => setValue('section', value)}
              >
                <SelectTrigger className={cn(errors.section && 'border-red-500')}>
                  <SelectValue placeholder="Select section" />
                </SelectTrigger>
                <SelectContent>
                  {SECTIONS.map((section) => (
                    <SelectItem key={section} value={section}>
                      Section {section}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.section && (
                <p className="text-sm text-red-600">{errors.section.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="classId">Class (Optional)</Label>
              <Select
                value={watch('classId')}
                onValueChange={(value) => setValue('classId', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific class</SelectItem>
                  {filteredClasses.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name} ({cls.currentStudents}/{cls.capacity})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="enrollmentDate">Enrollment Date *</Label>
              <Input
                id="enrollmentDate"
                type="date"
                {...register('enrollmentDate')}
                className={cn(errors.enrollmentDate && 'border-red-500')}
              />
              {errors.enrollmentDate && (
                <p className="text-sm text-red-600">{errors.enrollmentDate.message}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Guardian Information */}
      <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5 text-blue-600" />
            <span>Guardian Information</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="guardianFirstName">Guardian First Name *</Label>
              <Input
                id="guardianFirstName"
                {...register('guardianFirstName')}
                className={cn(errors.guardianFirstName && 'border-red-500')}
                placeholder="Enter guardian first name"
              />
              {errors.guardianFirstName && (
                <p className="text-sm text-red-600">{errors.guardianFirstName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="guardianLastName">Guardian Last Name *</Label>
              <Input
                id="guardianLastName"
                {...register('guardianLastName')}
                className={cn(errors.guardianLastName && 'border-red-500')}
                placeholder="Enter guardian last name"
              />
              {errors.guardianLastName && (
                <p className="text-sm text-red-600">{errors.guardianLastName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="guardianRelationship">Relationship *</Label>
              <Select
                value={watch('guardianRelationship')}
                onValueChange={(value) => setValue('guardianRelationship', value)}
              >
                <SelectTrigger className={cn(errors.guardianRelationship && 'border-red-500')}>
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  {RELATIONSHIPS.map((rel) => (
                    <SelectItem key={rel} value={rel}>
                      {rel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.guardianRelationship && (
                <p className="text-sm text-red-600">{errors.guardianRelationship.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="guardianPhone">Guardian Phone *</Label>
              <Input
                id="guardianPhone"
                {...register('guardianPhone')}
                className={cn(errors.guardianPhone && 'border-red-500')}
                placeholder="Enter guardian phone"
              />
              {errors.guardianPhone && (
                <p className="text-sm text-red-600">{errors.guardianPhone.message}</p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="guardianEmail">Guardian Email</Label>
              <Input
                id="guardianEmail"
                type="email"
                {...register('guardianEmail')}
                placeholder="Enter guardian email (optional)"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Emergency Contact */}
      <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <Phone className="h-5 w-5 text-red-600" />
            <span>Emergency Contact</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="emergencyContactName">Emergency Contact Name *</Label>
              <Input
                id="emergencyContactName"
                {...register('emergencyContactName')}
                className={cn(errors.emergencyContactName && 'border-red-500')}
                placeholder="Enter emergency contact name"
              />
              {errors.emergencyContactName && (
                <p className="text-sm text-red-600">{errors.emergencyContactName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="emergencyContactPhone">Emergency Contact Phone *</Label>
              <Input
                id="emergencyContactPhone"
                {...register('emergencyContactPhone')}
                className={cn(errors.emergencyContactPhone && 'border-red-500')}
                placeholder="Enter emergency contact phone"
              />
              {errors.emergencyContactPhone && (
                <p className="text-sm text-red-600">{errors.emergencyContactPhone.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="emergencyContactRelationship">Relationship *</Label>
              <Select
                value={watch('emergencyContactRelationship')}
                onValueChange={(value) => setValue('emergencyContactRelationship', value)}
              >
                <SelectTrigger className={cn(errors.emergencyContactRelationship && 'border-red-500')}>
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  {RELATIONSHIPS.map((rel) => (
                    <SelectItem key={rel} value={rel}>
                      {rel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.emergencyContactRelationship && (
                <p className="text-sm text-red-600">{errors.emergencyContactRelationship.message}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Medical Information */}
      <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <Heart className="h-5 w-5 text-red-600" />
            <span>Medical Information</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="allergies">Allergies</Label>
              <Textarea
                id="allergies"
                {...register('allergies')}
                placeholder="List any known allergies"
                className="min-h-[80px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="medicalConditions">Medical Conditions</Label>
              <Textarea
                id="medicalConditions"
                {...register('medicalConditions')}
                placeholder="List any medical conditions"
                className="min-h-[80px]"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="medications">Current Medications</Label>
              <Textarea
                id="medications"
                {...register('medications')}
                placeholder="List current medications and dosages"
                className="min-h-[80px]"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Additional Notes */}
      <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <FileText className="h-5 w-5 text-blue-600" />
            <span>Additional Notes</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Any additional information about the student"
              className="min-h-[100px]"
            />
          </div>
        </CardContent>
      </Card>

      {/* Premium Submit Section */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200/50 rounded-2xl p-6 mt-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <h4 className="text-lg font-bold text-gray-900">
              {isEditMode ? 'Update Student Record' : 'Complete Registration'}
            </h4>
            <p className="text-sm text-gray-600 mt-1">
              {isEditMode
                ? 'Save all changes to the student information'
                : 'Review all information and submit to create the student profile'
              }
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting || isLoading}
              className="px-6 py-3 border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all duration-300 text-gray-700 hover:text-gray-900 rounded-xl"
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoading || duplicateCheck.studentId || duplicateCheck.email}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-0 px-8 py-3 text-lg font-semibold min-w-[200px]"
            >
              {isSubmitting || isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                  Saving...
                </>
              ) : (
                <>
                  {isEditMode ? (
                    <>
                      <Save className="h-5 w-5 mr-2" />
                      Update Student
                    </>
                  ) : (
                    <>
                      <Check className="h-5 w-5 mr-2" />
                      Add Student
                    </>
                  )}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}

export default StudentForm