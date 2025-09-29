import React, { useState } from 'react'
import { BulkGradeData } from '@/types/academic'
import { Button } from '@/components/ui/Button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { Checkbox } from '@/components/ui/checkbox'
import { Plus, Trash2, Download, Upload } from 'lucide-react'

interface BulkGradeEntryProps {
  onSubmit: (data: BulkGradeData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

interface GradeEntry {
  studentId: string
  studentName: string
  marksObtained: number
  status: 'pass' | 'fail' | 'absent' | 'pending'
  remarks?: string
}

// Mock data
const mockExams = [
  { id: '1', name: 'Mid-Term Mathematics', subject: 'Mathematics', totalMarks: 100, classId: '1' },
  { id: '2', name: 'Unit Test Physics', subject: 'Physics', totalMarks: 50, classId: '1' },
  { id: '3', name: 'Final Chemistry', subject: 'Chemistry', totalMarks: 100, classId: '2' }
]

const mockStudents = [
  { id: '1', name: 'John Smith', rollNumber: 'S001', classId: '1' },
  { id: '2', name: 'Sarah Johnson', rollNumber: 'S002', classId: '1' },
  { id: '3', name: 'Michael Brown', rollNumber: 'S003', classId: '1' },
  { id: '4', name: 'Emily Davis', rollNumber: 'S004', classId: '2' },
  { id: '5', name: 'David Wilson', rollNumber: 'S005', classId: '2' }
]

const BulkGradeEntry: React.FC<BulkGradeEntryProps> = ({
  onSubmit,
  onCancel,
  isLoading = false
}) => {
  const [selectedExamId, setSelectedExamId] = useState('')
  const [gradeEntries, setGradeEntries] = useState<GradeEntry[]>([])

  const selectedExam = mockExams.find(exam => exam.id === selectedExamId)
  const examStudents = mockStudents.filter(student =>
    selectedExam ? student.classId === selectedExam.classId : false
  )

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

  const handleExamChange = (examId: string) => {
    setSelectedExamId(examId)
    setGradeEntries([])
  }

  const initializeStudents = () => {
    if (!selectedExam) return

    const entries: GradeEntry[] = examStudents.map(student => ({
      studentId: student.id,
      studentName: student.name,
      marksObtained: 0,
      status: 'pending' as const,
      remarks: ''
    }))

    setGradeEntries(entries)
  }

  const updateGradeEntry = (index: number, field: keyof GradeEntry, value: any) => {
    setGradeEntries(prev => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }

      // Auto-update status based on marks
      if (field === 'marksObtained' && selectedExam) {
        const percentage = (value / selectedExam.totalMarks) * 100
        const passingPercentage = 40
        updated[index].status = percentage >= passingPercentage ? 'pass' : 'fail'
      }

      return updated
    })
  }

  const handleSubmit = async () => {
    if (!selectedExam || gradeEntries.length === 0) {
      alert('Please select an exam and initialize student entries')
      return
    }

    const validEntries = gradeEntries.filter(entry =>
      entry.marksObtained >= 0 && entry.marksObtained <= selectedExam.totalMarks
    )

    if (validEntries.length === 0) {
      alert('Please enter valid marks for at least one student')
      return
    }

    const bulkData: BulkGradeData = {
      examId: selectedExamId,
      grades: validEntries.map(entry => ({
        studentId: entry.studentId,
        marksObtained: entry.marksObtained,
        status: entry.status,
        remarks: entry.remarks
      }))
    }

    await onSubmit(bulkData)
  }

  const exportTemplate = () => {
    if (!selectedExam) return

    const csvContent = [
      ['Student ID', 'Student Name', 'Marks Obtained', 'Status', 'Remarks'],
      ...examStudents.map(student => [
        student.id,
        student.name,
        '0',
        'pending',
        ''
      ])
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${selectedExam.name}_grade_template.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Exam Selection */}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="examId">Select Exam *</Label>
          <Select value={selectedExamId} onValueChange={handleExamChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select an exam for bulk grade entry" />
            </SelectTrigger>
            <SelectContent>
              {mockExams.map((exam) => (
                <SelectItem key={exam.id} value={exam.id}>
                  {exam.name} - {exam.subject} (Max: {exam.totalMarks})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedExam && (
          <div className="flex items-center space-x-4">
            <Button
              type="button"
              onClick={initializeStudents}
              className="bg-gradient-to-r from-blue-500 to-blue-600 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Initialize Students ({examStudents.length})
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={exportTemplate}
            >
              <Download className="h-4 w-4 mr-2" />
              Download Template
            </Button>
          </div>
        )}
      </div>

      {/* Exam Details */}
      {selectedExam && (
        <div className="p-4 bg-blue-50 rounded-xl">
          <h4 className="font-semibold text-blue-900 mb-2">Exam Details</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Name:</span>
              <p className="font-medium">{selectedExam.name}</p>
            </div>
            <div>
              <span className="text-gray-600">Subject:</span>
              <p className="font-medium">{selectedExam.subject}</p>
            </div>
            <div>
              <span className="text-gray-600">Total Marks:</span>
              <p className="font-medium">{selectedExam.totalMarks}</p>
            </div>
            <div>
              <span className="text-gray-600">Students:</span>
              <p className="font-medium">{examStudents.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* Grade Entries */}
      {gradeEntries.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-semibold text-gray-900">Grade Entries</h4>
            <div className="text-sm text-gray-600">
              {gradeEntries.filter(entry => entry.marksObtained > 0).length} / {gradeEntries.length} entries completed
            </div>
          </div>

          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Marks
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Percentage
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Grade
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Remarks
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {gradeEntries.map((entry, index) => {
                  const percentage = selectedExam
                    ? (entry.marksObtained / selectedExam.totalMarks) * 100
                    : 0
                  const grade = getGrade(percentage)

                  return (
                    <tr key={entry.studentId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {entry.studentName}
                        </div>
                        <div className="text-sm text-gray-500">
                          ID: {entry.studentId}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Input
                          type="number"
                          value={entry.marksObtained}
                          onChange={(e) => updateGradeEntry(index, 'marksObtained', Number(e.target.value))}
                          placeholder="0"
                          min="0"
                          max={selectedExam?.totalMarks}
                          className="w-20"
                        />
                        <div className="text-xs text-gray-500 mt-1">
                          / {selectedExam?.totalMarks}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {percentage.toFixed(1)}%
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-lg font-bold text-green-600">
                          {grade}
                        </div>
                        <div className="text-xs text-gray-500">
                          GPA: {getGradePoint(grade)}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Select
                          value={entry.status}
                          onValueChange={(value: any) => updateGradeEntry(index, 'status', value)}
                        >
                          <SelectTrigger className="w-24">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pass">Pass</SelectItem>
                            <SelectItem value="fail">Fail</SelectItem>
                            <SelectItem value="absent">Absent</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Input
                          value={entry.remarks || ''}
                          onChange={(e) => updateGradeEntry(index, 'remarks', e.target.value)}
                          placeholder="Optional remarks"
                          className="w-32"
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 bg-gray-50 rounded-xl">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {gradeEntries.filter(e => e.status === 'pass').length}
              </div>
              <div className="text-sm text-gray-600">Pass</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {gradeEntries.filter(e => e.status === 'fail').length}
              </div>
              <div className="text-sm text-gray-600">Fail</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">
                {gradeEntries.filter(e => e.status === 'absent').length}
              </div>
              <div className="text-sm text-gray-600">Absent</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {gradeEntries.filter(e => e.status === 'pending').length}
              </div>
              <div className="text-sm text-gray-600">Pending</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {gradeEntries.length > 0
                  ? (gradeEntries.filter(e => e.status === 'pass').length / gradeEntries.length * 100).toFixed(1)
                  : 0}%
              </div>
              <div className="text-sm text-gray-600">Pass Rate</div>
            </div>
          </div>
        </div>
      )}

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
          type="button"
          onClick={handleSubmit}
          disabled={isLoading || gradeEntries.length === 0}
          className="bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-glow-green"
        >
          {isLoading ? 'Saving...' : `Submit ${gradeEntries.filter(e => e.marksObtained > 0).length} Grades`}
        </Button>
      </div>
    </div>
  )
}

export default BulkGradeEntry