import React, { useState } from 'react'
import {
  Download,
  Upload,
  Trash2,
  UserCheck,
  Users,
  FileText,
  FileSpreadsheet,
  Settings,
  AlertTriangle,
  CheckCircle,
  X
} from 'lucide-react'
import { Teacher, BulkTeacherOperation, TeacherExportOptions, TeacherOperationResult } from '@/types/teacher'
import { Button } from '@/components/ui/Button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface BulkOperationsProps {
  selectedTeachers: string[]
  teachers: Teacher[]
  onBulkOperation: (operation: BulkTeacherOperation) => Promise<TeacherOperationResult | null>
  onImport: (file: File) => Promise<TeacherOperationResult | null>
  onExport: (options: TeacherExportOptions) => Promise<string | null>
  onClearSelection: () => void
  isLoading?: boolean
}

export const BulkOperations: React.FC<BulkOperationsProps> = ({
  selectedTeachers,
  teachers,
  onBulkOperation,
  onImport,
  onExport,
  onClearSelection,
  isLoading = false
}) => {
  const [showExportModal, setShowExportModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showStatusUpdate, setShowStatusUpdate] = useState(false)
  const [showDepartmentUpdate, setShowDepartmentUpdate] = useState(false)
  const [selectedStatus, setSelectedStatus] = useState<Teacher['status']>('Active')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [exportFormat, setExportFormat] = useState<'csv' | 'excel' | 'pdf'>('excel')
  const [exportFields, setExportFields] = useState<(keyof Teacher)[]>([
    'employeeId',
    'firstName',
    'lastName',
    'email',
    'phone',
    'department',
    'position',
    'status',
    'yearsOfExperience'
  ])
  const [includeAssignments, setIncludeAssignments] = useState(false)
  const [includePhotos, setIncludePhotos] = useState(false)

  const selectedTeacherObjects = teachers.filter(teacher => selectedTeachers.includes(teacher.id))

  const handleBulkDelete = async () => {
    try {
      await onBulkOperation({
        teacherIds: selectedTeachers,
        operation: 'delete'
      })
      setShowDeleteConfirm(false)
    } catch (error) {
      console.error('Bulk delete error:', error)
    }
  }

  const handleStatusUpdate = async () => {
    try {
      await onBulkOperation({
        teacherIds: selectedTeachers,
        operation: 'updateStatus',
        data: { status: selectedStatus }
      })
      setShowStatusUpdate(false)
    } catch (error) {
      console.error('Status update error:', error)
    }
  }

  const handleDepartmentUpdate = async () => {
    try {
      await onBulkOperation({
        teacherIds: selectedTeachers,
        operation: 'updateDepartment',
        data: { department: selectedDepartment }
      })
      setShowDepartmentUpdate(false)
    } catch (error) {
      console.error('Department update error:', error)
    }
  }

  const handleExport = async () => {
    try {
      const options: TeacherExportOptions = {
        format: exportFormat,
        fields: exportFields,
        includeAssignments,
        includePhotos,
        filters: selectedTeachers.length > 0 ? { search: selectedTeachers.join(',') } : undefined
      }
      await onExport(options)
      setShowExportModal(false)
    } catch (error) {
      console.error('Export error:', error)
    }
  }

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      onImport(file)
      event.target.value = '' // Reset file input
    }
  }

  const toggleExportField = (field: keyof Teacher) => {
    setExportFields(prev =>
      prev.includes(field)
        ? prev.filter(f => f !== field)
        : [...prev, field]
    )
  }

  const availableFields: { key: keyof Teacher; label: string }[] = [
    { key: 'employeeId', label: 'Employee ID' },
    { key: 'firstName', label: 'First Name' },
    { key: 'lastName', label: 'Last Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'address', label: 'Address' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'zipCode', label: 'ZIP Code' },
    { key: 'department', label: 'Department' },
    { key: 'position', label: 'Position' },
    { key: 'specialization', label: 'Specializations' },
    { key: 'yearsOfExperience', label: 'Years of Experience' },
    { key: 'qualification', label: 'Qualification' },
    { key: 'status', label: 'Employment Status' },
    { key: 'employmentType', label: 'Employment Type' },
    { key: 'hireDate', label: 'Hire Date' },
    { key: 'workloadHours', label: 'Current Workload' },
    { key: 'maxWorkloadHours', label: 'Maximum Workload' },
    { key: 'totalStudents', label: 'Total Students' }
  ]

  const uniqueDepartments = [...new Set(teachers.map(t => t.department))].sort()

  if (selectedTeachers.length === 0) {
    return (
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-gray-500">
                <Settings className="h-5 w-5" />
                <span className="font-medium">Bulk Operations</span>
              </div>
              <Badge variant="secondary" className="bg-gray-100 text-gray-600">
                No teachers selected
              </Badge>
            </div>

            <div className="flex items-center space-x-3">
              <input
                type="file"
                id="teacher-import"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileImport}
                className="hidden"
                disabled={isLoading}
              />
              <Button
                variant="outline"
                onClick={() => document.getElementById('teacher-import')?.click()}
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <Upload className="h-4 w-4" />
                <span>Import Teachers</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowExportModal(true)}
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Export All</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-50/80 to-purple-50/80 rounded-2xl"></div>
        <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-blue-200 shadow-premium p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
                  <Settings className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Bulk Operations</h3>
                  <p className="text-sm text-gray-600">
                    {selectedTeachers.length} teacher{selectedTeachers.length !== 1 ? 's' : ''} selected
                  </p>
                </div>
              </div>

              <Badge className="bg-blue-100 text-blue-800">
                {selectedTeachers.length} Selected
              </Badge>
            </div>

            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={onClearSelection}
                size="sm"
                className="flex items-center space-x-2"
              >
                <X className="h-4 w-4" />
                <span>Clear Selection</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowStatusUpdate(true)}
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <UserCheck className="h-4 w-4" />
                <span>Update Status</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowDepartmentUpdate(true)}
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <Users className="h-4 w-4" />
                <span>Update Department</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowExportModal(true)}
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Export Selected</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isLoading}
                className="flex items-center space-x-2 text-red-600 hover:bg-red-50 border-red-200"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </Button>
            </div>
          </div>

          {/* Selected Teachers Preview */}
          {selectedTeacherObjects.length > 0 && (
            <div className="mt-4 pt-4 border-t border-blue-200">
              <div className="flex flex-wrap gap-2 max-h-20 overflow-y-auto">
                {selectedTeacherObjects.slice(0, 10).map((teacher) => (
                  <Badge key={teacher.id} variant="secondary" className="bg-blue-50 text-blue-700">
                    {teacher.firstName} {teacher.lastName}
                  </Badge>
                ))}
                {selectedTeacherObjects.length > 10 && (
                  <Badge variant="secondary" className="bg-gray-100 text-gray-600">
                    +{selectedTeacherObjects.length - 10} more
                  </Badge>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Export Modal */}
      <Modal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        title="Export Teachers"
        size="large"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Export Format</Label>
              <Select value={exportFormat} onValueChange={(value: any) => setExportFormat(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="excel">
                    <div className="flex items-center space-x-2">
                      <FileSpreadsheet className="h-4 w-4 text-green-600" />
                      <span>Excel (.xlsx)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="csv">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span>CSV (.csv)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="pdf">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-red-600" />
                      <span>PDF (.pdf)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeAssignments"
                checked={includeAssignments}
                onCheckedChange={setIncludeAssignments}
              />
              <Label htmlFor="includeAssignments">Include Assignments</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includePhotos"
                checked={includePhotos}
                onCheckedChange={setIncludePhotos}
              />
              <Label htmlFor="includePhotos">Include Photos</Label>
            </div>
          </div>

          <div>
            <Label>Select Fields to Export</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 max-h-64 overflow-y-auto">
              {availableFields.map(({ key, label }) => (
                <div key={key} className="flex items-center space-x-2">
                  <Checkbox
                    id={key}
                    checked={exportFields.includes(key)}
                    onCheckedChange={() => toggleExportField(key)}
                  />
                  <Label htmlFor={key} className="text-sm">
                    {label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setShowExportModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleExport} disabled={isLoading}>
              <Download className="h-4 w-4 mr-2" />
              Export {selectedTeachers.length > 0 ? 'Selected' : 'All'} Teachers
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Confirm Bulk Delete"
        size="medium"
      >
        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="h-6 w-6 text-red-500 mt-1" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Delete {selectedTeachers.length} Teacher{selectedTeachers.length !== 1 ? 's' : ''}?
              </h3>
              <p className="text-gray-600 mt-1">
                This action cannot be undone. All selected teachers and their assignments will be permanently deleted.
              </p>
            </div>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-800 font-medium">Teachers to be deleted:</p>
            <div className="mt-2 space-y-1">
              {selectedTeacherObjects.slice(0, 5).map((teacher) => (
                <p key={teacher.id} className="text-sm text-red-700">
                  • {teacher.firstName} {teacher.lastName} ({teacher.employeeId})
                </p>
              ))}
              {selectedTeacherObjects.length > 5 && (
                <p className="text-sm text-red-700">
                  ... and {selectedTeacherObjects.length - 5} more
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleBulkDelete}
              disabled={isLoading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete {selectedTeachers.length} Teacher{selectedTeachers.length !== 1 ? 's' : ''}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Status Update Modal */}
      <Modal
        isOpen={showStatusUpdate}
        onClose={() => setShowStatusUpdate(false)}
        title="Update Employment Status"
        size="medium"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Update the employment status for {selectedTeachers.length} selected teacher{selectedTeachers.length !== 1 ? 's' : ''}.
          </p>

          <div>
            <Label>New Status</Label>
            <Select value={selectedStatus} onValueChange={(value: any) => setSelectedStatus(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="On Leave">On Leave</SelectItem>
                <SelectItem value="Resigned">Resigned</SelectItem>
                <SelectItem value="Retired">Retired</SelectItem>
                <SelectItem value="Suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setShowStatusUpdate(false)}>
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate} disabled={isLoading}>
              <UserCheck className="h-4 w-4 mr-2" />
              Update Status
            </Button>
          </div>
        </div>
      </Modal>

      {/* Department Update Modal */}
      <Modal
        isOpen={showDepartmentUpdate}
        onClose={() => setShowDepartmentUpdate(false)}
        title="Update Department"
        size="medium"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Update the department for {selectedTeachers.length} selected teacher{selectedTeachers.length !== 1 ? 's' : ''}.
          </p>

          <div>
            <Label>New Department</Label>
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {uniqueDepartments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setShowDepartmentUpdate(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleDepartmentUpdate}
              disabled={isLoading || !selectedDepartment}
            >
              <Users className="h-4 w-4 mr-2" />
              Update Department
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}