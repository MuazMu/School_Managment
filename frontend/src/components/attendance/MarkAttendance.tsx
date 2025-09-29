import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, XCircle, Clock, AlertCircle, Users, Calendar, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import toast from 'react-hot-toast'

// Types
interface AttendanceSession {
  id: string
  classId: string
  className: string
  date: string
  isLocked: boolean
  students: AttendanceStudent[]
}

interface AttendanceStudent {
  id: string
  name: string
  rollNumber: string
  status?: AttendanceStatus
  notes?: string
}

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'

interface Class {
  id: string
  name: string
  studentCount: number
}

export function MarkAttendance() {
  const [selectedClass, setSelectedClass] = useState<string>('')
  const [session, setSession] = useState<AttendanceSession | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const queryClient = useQueryClient()

  // Mock data - replace with actual API calls
  const { data: classes = [] } = useQuery<Class[]>({
    queryKey: ['classes'],
    queryFn: async () => [
      { id: '1', name: 'Grade 10 A', studentCount: 30 },
      { id: '2', name: 'Grade 10 B', studentCount: 28 },
      { id: '3', name: 'Grade 11 Science', studentCount: 25 },
    ]
  })

  const { data: canMarkData } = useQuery({
    queryKey: ['can-mark-attendance', selectedClass],
    queryFn: async () => ({ canMark: true, reason: null }),
    enabled: !!selectedClass
  })

  const startSessionMutation = useMutation({
    mutationFn: async (classId: string) => {
      // Mock API call
      const mockSession: AttendanceSession = {
        id: 'session-1',
        classId,
        className: classes.find(c => c.id === classId)?.name || '',
        date: new Date().toISOString(),
        isLocked: false,
        students: Array.from({ length: 10 }, (_, i) => ({
          id: `student-${i + 1}`,
          name: `Student ${i + 1}`,
          rollNumber: `S${(i + 1).toString().padStart(3, '0')}`,
          status: undefined
        }))
      }
      return mockSession
    },
    onSuccess: (data) => {
      setSession(data)
      toast.success('Attendance session started successfully!')
    }
  })

  const saveAttendanceMutation = useMutation({
    mutationFn: async () => {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 1000))
    },
    onSuccess: () => {
      toast.success('Attendance saved successfully!')
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
    }
  })

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    if (!session) return

    const updatedStudents = session.students.map(student =>
      student.id === studentId ? { ...student, status } : student
    )

    setSession({ ...session, students: updatedStudents })
  }

  const handleNotesChange = (studentId: string, note: string) => {
    setNotes(prev => ({ ...prev, [studentId]: note }))
  }

  const handleSaveAttendance = () => {
    if (!session) return
    saveAttendanceMutation.mutate()
  }

  const statusConfig = {
    present: { icon: CheckCircle, color: 'bg-green-500 hover:bg-green-600', label: 'Present' },
    absent: { icon: XCircle, color: 'bg-red-500 hover:bg-red-600', label: 'Absent' },
    late: { icon: Clock, color: 'bg-yellow-500 hover:bg-yellow-600', label: 'Late' },
    excused: { icon: AlertCircle, color: 'bg-blue-500 hover:bg-blue-600', label: 'Excused' }
  }

  const selectedClassData = classes.find(c => c.id === selectedClass)
  const canMark = canMarkData?.canMark ?? false

  return (
    <div className="space-y-6">
      {/* Premium Filters Section */}
      <Card className="border-0 shadow-xl bg-gradient-to-br from-white/90 to-slate-50/90 backdrop-blur-xl">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-semibold text-slate-800 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100">
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>
            Start Attendance Session
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Select Class
              </label>
              <Select value={selectedClass} onValueChange={setSelectedClass}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map(cls => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name} ({cls.studentCount} students)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedClassData && (
              <div className="flex items-end">
                <Button
                  onClick={() => startSessionMutation.mutate(selectedClass)}
                  disabled={!canMark || startSessionMutation.isPending}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                >
                  <Users className="w-4 h-4 mr-2" />
                  {startSessionMutation.isPending ? 'Starting...' : 'Start Session'}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Attendance Session */}
      {session && (
        <div className="space-y-6">
          {/* Session Info */}
          <Card className="border-0 shadow-xl bg-gradient-to-br from-green-50/80 to-emerald-50/80 backdrop-blur-xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg text-slate-800">
                    {session.className}
                  </CardTitle>
                  <p className="text-sm text-slate-600 mt-1">
                    {new Date(session.date).toLocaleDateString()} • {session.students.length} Students
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-600">Attendance Rate</div>
                  <div className="text-2xl font-bold text-green-600">
                    {Math.round((session.students.filter(s => s.status === 'present').length / session.students.length) * 100) || 0}%
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Students List */}
          <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-lg text-slate-800">Mark Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {session.students.map(student => (
                  <div key={student.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-medium text-slate-800">{student.name}</h3>
                        <p className="text-sm text-slate-600">Roll: {student.rollNumber}</p>
                      </div>

                      {!session.isLocked && (
                        <div className="flex gap-2">
                          {(Object.keys(statusConfig) as AttendanceStatus[]).map(status => {
                            const config = statusConfig[status]
                            const Icon = config.icon
                            const isSelected = student.status === status

                            return (
                              <button
                                key={status}
                                onClick={() => handleStatusChange(student.id, status)}
                                className={`p-3 rounded-xl text-white transition-all duration-300 transform hover:scale-110 shadow-lg hover:shadow-xl ${config.color} ${
                                  isSelected ? 'ring-2 ring-offset-2 ring-white/50 scale-110' : ''
                                }`}
                                title={config.label}
                              >
                                <Icon className="w-4 h-4" />
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    {/* Notes */}
                    {!session.isLocked && (
                      <div className="mt-4">
                        <input
                          type="text"
                          placeholder="Add notes (optional)"
                          value={notes[student.id] || ''}
                          onChange={(e) => handleNotesChange(student.id, e.target.value)}
                          className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    )}

                    {student.notes && (
                      <div className="mt-3 text-sm text-slate-600 bg-blue-50 p-3 rounded-xl">
                        {student.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          {!session.isLocked && (
            <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-xl">
              <CardContent className="p-6">
                <div className="flex gap-4 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setSession(null)}
                    className="px-6"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveAttendance}
                    disabled={saveAttendanceMutation.isPending}
                    className="px-6 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                  >
                    {saveAttendanceMutation.isPending ? 'Saving...' : 'Save Attendance'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}