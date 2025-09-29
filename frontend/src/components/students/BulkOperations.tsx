import React, { useState } from 'react'
import {
  Download,
  Upload,
  Trash2,
  Edit3,
  FileText,
  FileSpreadsheet,
  Users,
  Check,
  X,
  AlertTriangle,
  Loader2,
  ChevronDown,
  Settings
} from 'lucide-react'
import { Student, BulkStudentOperation, StudentExportOptions } from '@/types/student'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface BulkOperationsProps {
  selectedStudents: string[]
  students: Student[]
  onBulkOperation: (operation: BulkStudentOperation) => Promise<void>
  onImport: (file: File) => Promise<void>
  onExport: (options: StudentExportOptions) => Promise<void>
  onClearSelection: () => void
  isLoading?: boolean
  className?: string
}

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  type: 'danger' | 'warning' | 'info'
  isLoading?: boolean
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  type,
  isLoading = false
}) => {
  const getIcon = () => {
    switch (type) {
      case 'danger':
        return <AlertTriangle className="h-6 w-6 text-red-600" />
      case 'warning':
        return <AlertTriangle className="h-6 w-6 text-yellow-600" />
      default:
        return <AlertTriangle className="h-6 w-6 text-blue-600" />
    }
  }

  const getButtonColor = () => {
    switch (type) {
      case 'danger':
        return 'bg-red-600 hover:bg-red-700'
      case 'warning':
        return 'bg-yellow-600 hover:bg-yellow-700'
      default:
        return 'bg-blue-600 hover:bg-blue-700'
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-white/95 backdrop-blur-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            {getIcon()}
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isLoading}
            className={cn('text-white', getButtonColor())}
          >
            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export const BulkOperations: React.FC<BulkOperationsProps> = ({
  selectedStudents,
  students,
  onBulkOperation,
  onImport,
  onExport,
  onClearSelection,
  isLoading = false,
  className
}) => {
  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmAction, setConfirmAction] = useState<() => void>(() => {})
  const [confirmDetails, setConfirmDetails] = useState({
    title: '',
    description: '',
    type: 'info' as 'danger' | 'warning' | 'info'
  })
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [exportOptions, setExportOptions] = useState<StudentExportOptions>({
    format: 'csv',
    fields: ['firstName', 'lastName', 'studentId', 'email', 'gradeLevel', 'section', 'status'],
    includePhotos: false
  })
  const [bulkStatus, setBulkStatus] = useState('')
  const [bulkClass, setBulkClass] = useState('')

  const selectedStudentCount = selectedStudents.length

  const handleBulkDelete = () => {
    setConfirmDetails({
      title: 'Delete Students',
      description: `Are you sure you want to delete ${selectedStudentCount} selected student(s)? This action cannot be undone.`,
      type: 'danger'
    })
    setConfirmAction(() => async () => {
      await onBulkOperation({
        studentIds: selectedStudents,
        operation: 'delete'
      })
      setShowConfirm(false)
    })
    setShowConfirm(true)
  }

  const handleBulkStatusUpdate = () => {
    if (!bulkStatus) {
      alert('Please select a status')
      return
    }

    setConfirmDetails({
      title: 'Update Student Status',
      description: `Are you sure you want to update the status of ${selectedStudentCount} selected student(s) to "${bulkStatus}"?`,
      type: 'warning'
    })
    setConfirmAction(() => async () => {
      await onBulkOperation({
        studentIds: selectedStudents,
        operation: 'updateStatus',
        data: { status: bulkStatus as Student['status'] }
      })
      setShowConfirm(false)
      setBulkStatus('')
    })
    setShowConfirm(true)
  }

  const handleBulkClassUpdate = () => {
    if (!bulkClass) {
      alert('Please select a class')
      return
    }

    setConfirmDetails({
      title: 'Update Student Class',
      description: `Are you sure you want to move ${selectedStudentCount} selected student(s) to the selected class?`,
      type: 'warning'
    })
    setConfirmAction(() => async () => {
      await onBulkOperation({
        studentIds: selectedStudents,
        operation: 'updateClass',
        data: { classId: bulkClass }
      })
      setShowConfirm(false)
      setBulkClass('')
    })
    setShowConfirm(true)
  }

  const handleExport = async () => {
    const finalOptions = {
      ...exportOptions,
      filters: selectedStudentCount > 0 ? {
        studentIds: selectedStudents
      } : undefined
    }
    await onExport(finalOptions)
    setShowExportDialog(false)
  }

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      const allowedTypes = [
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ]

      if (!allowedTypes.includes(file.type)) {
        alert('Please select a CSV or Excel file')
        return
      }

      onImport(file)
    }
    // Reset the input
    event.target.value = ''
  }

  const availableFields = [
    { key: 'firstName', label: 'First Name' },
    { key: 'lastName', label: 'Last Name' },
    { key: 'studentId', label: 'Student ID' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'gradeLevel', label: 'Grade Level' },
    { key: 'section', label: 'Section' },
    { key: 'status', label: 'Status' },
    { key: 'enrollmentDate', label: 'Enrollment Date' },
    { key: 'guardianFirstName', label: 'Guardian First Name' },
    { key: 'guardianLastName', label: 'Guardian Last Name' },
    { key: 'guardianPhone', label: 'Guardian Phone' },
    { key: 'emergencyContactName', label: 'Emergency Contact' },
    { key: 'address', label: 'Address' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' }
  ]

  if (selectedStudentCount === 0) {
    return (
      <div className={cn('flex items-center justify-between', className)}>
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={() => document.getElementById('import-file')?.click()}
            disabled={isLoading}
            className="flex items-center space-x-2"
          >
            <Upload className="h-4 w-4" />
            <span>Import Students</span>
          </Button>
          <input
            id="import-file"
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleImportFile}
            className="hidden"
          />

          <Button
            variant="outline"
            onClick={() => setShowExportDialog(true)}
            disabled={isLoading}
            className="flex items-center space-x-2"
          >
            <Download className="h-4 w-4" />
            <span>Export All</span>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={cn('relative', className)}>
        <div className="absolute inset-0 bg-gradient-to-r from-blue-50/80 to-purple-50/80 rounded-xl"></div>
        <div className="relative bg-white/90 backdrop-blur-glass rounded-xl border border-blue-200 shadow-premium p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-blue-600" />
                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                  {selectedStudentCount} selected
                </Badge>
              </div>

              <div className="flex items-center space-x-2">
                {/* Bulk Status Update */}
                <Select value={bulkStatus} onValueChange={setBulkStatus}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Change status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Graduated">Graduated</SelectItem>
                    <SelectItem value="Transferred">Transferred</SelectItem>
                    <SelectItem value="Dropped Out">Dropped Out</SelectItem>
                    <SelectItem value="On Leave">On Leave</SelectItem>
                  </SelectContent>
                </Select>

                {bulkStatus && (
                  <Button
                    size="sm"
                    onClick={handleBulkStatusUpdate}
                    disabled={isLoading}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Edit3 className="h-4 w-4 mr-1" />
                    Update Status
                  </Button>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {/* Export Selected */}
              <Button
                variant="outline"
                onClick={() => setShowExportDialog(true)}
                disabled={isLoading}
                size="sm"
                className="flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
              </Button>

              {/* More Actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" disabled={isLoading}>
                    <Settings className="h-4 w-4 mr-1" />
                    <span>More</span>
                    <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-white/95 backdrop-blur-sm">
                  <DropdownMenuItem
                    onClick={handleBulkDelete}
                    className="text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Selected
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Clear Selection */}
              <Button
                variant="ghost"
                onClick={onClearSelection}
                disabled={isLoading}
                size="sm"
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-4 w-4 mr-1" />
                Clear
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Export Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="bg-white/95 backdrop-blur-sm max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Download className="h-5 w-5 text-blue-600" />
              <span>Export Students</span>
            </DialogTitle>
            <DialogDescription>
              {selectedStudentCount > 0
                ? `Export ${selectedStudentCount} selected students`
                : 'Export all students'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Export Format */}
            <div className="space-y-2">
              <Label>Export Format</Label>
              <Select
                value={exportOptions.format}
                onValueChange={(value) => setExportOptions(prev => ({ ...prev, format: value as 'csv' | 'excel' | 'pdf' }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4" />
                      <span>CSV File</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="excel">
                    <div className="flex items-center space-x-2">
                      <FileSpreadsheet className="h-4 w-4" />
                      <span>Excel File</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Fields Selection */}
            <div className="space-y-2">
              <Label>Fields to Export</Label>
              <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto p-4 border rounded-lg bg-gray-50">
                {availableFields.map((field) => (
                  <div key={field.key} className="flex items-center space-x-2">
                    <Checkbox
                      id={field.key}
                      checked={exportOptions.fields.includes(field.key as keyof Student)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setExportOptions(prev => ({
                            ...prev,
                            fields: [...prev.fields, field.key as keyof Student]
                          }))
                        } else {
                          setExportOptions(prev => ({
                            ...prev,
                            fields: prev.fields.filter(f => f !== field.key)
                          }))
                        }
                      }}
                    />
                    <Label htmlFor={field.key} className="text-sm font-normal cursor-pointer">
                      {field.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Additional Options */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includePhotos"
                  checked={exportOptions.includePhotos}
                  onCheckedChange={(checked) => setExportOptions(prev => ({ ...prev, includePhotos: !!checked }))}
                />
                <Label htmlFor="includePhotos" className="text-sm font-normal cursor-pointer">
                  Include student photos (Excel only)
                </Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExportDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleExport}
              disabled={exportOptions.fields.length === 0 || isLoading}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Export {exportOptions.format.toUpperCase()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={confirmAction}
        title={confirmDetails.title}
        description={confirmDetails.description}
        type={confirmDetails.type}
        isLoading={isLoading}
      />
    </>
  )
}

export default BulkOperations