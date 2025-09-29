import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Calendar as CalendarIcon, Users, AlertTriangle, Clock, TrendingUp, MapPin, Eye } from 'lucide-react'
import { format, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isBefore, startOfDay } from 'date-fns'
import { attendanceService } from '@/services/attendanceService'

interface AttendanceCalendarViewProps {
  selectedClass?: string
  onDateSelect?: (date: Date) => void
  className?: string
}

interface DayAttendanceData {
  date: string
  total_students: number
  present_count: number
  absent_count: number
  late_count: number
  attendance_rate: number
  has_alerts: boolean
}

interface AttendanceAlert {
  id: string
  student_id: string
  student_name: string
  alert_type: string
  severity: string
  message: string
  date: string
}

const AttendanceCalendarView: React.FC<AttendanceCalendarViewProps> = ({
  selectedClass,
  onDateSelect,
  className = ""
}) => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date())
  const [viewMode, setViewMode] = useState<'calendar' | 'summary'>('calendar')

  // Fetch attendance data for the current month
  const { data: monthlyAttendance = [], isLoading: attendanceLoading } = useQuery<DayAttendanceData[]>({
    queryKey: ['attendance-calendar', calendarMonth.getFullYear(), calendarMonth.getMonth(), selectedClass],
    queryFn: async () => {
      const startDate = startOfMonth(calendarMonth)
      const endDate = endOfMonth(calendarMonth)

      const response = await attendanceService.getAttendanceRecords({
        classId: selectedClass,
        dateFrom: format(startDate, 'yyyy-MM-dd'),
        dateTo: format(endDate, 'yyyy-MM-dd')
      })

      if (response.error) throw new Error(response.error)

      // Group by date and calculate daily statistics
      const dailyStats: { [key: string]: DayAttendanceData } = {}
      const days = eachDayOfInterval({ start: startDate, end: endDate })

      // Initialize all days with zero data
      days.forEach(day => {
        const dateKey = format(day, 'yyyy-MM-dd')
        dailyStats[dateKey] = {
          date: dateKey,
          total_students: 0,
          present_count: 0,
          absent_count: 0,
          late_count: 0,
          attendance_rate: 0,
          has_alerts: false
        }
      })

      // Process actual attendance data
      if (response.data) {
        response.data.forEach((record: any) => {
          const dateKey = format(new Date(record.date), 'yyyy-MM-dd')
          if (!dailyStats[dateKey]) return

          dailyStats[dateKey].total_students++

          switch (record.status) {
            case 'Present':
            case 'present':
              dailyStats[dateKey].present_count++
              break
            case 'Absent':
            case 'absent':
              dailyStats[dateKey].absent_count++
              break
            case 'Late':
            case 'late':
            case 'Tardy':
            case 'tardy':
              dailyStats[dateKey].late_count++
              break
          }
        })

        // Calculate attendance rates
        Object.keys(dailyStats).forEach(dateKey => {
          const day = dailyStats[dateKey]
          if (day.total_students > 0) {
            day.attendance_rate = (day.present_count / day.total_students) * 100
          }
        })
      }

      return Object.values(dailyStats)
    },
    enabled: true,
    refetchOnWindowFocus: false,
  })

  // Fetch alerts for selected date
  const { data: dailyAlerts = [], isLoading: alertsLoading } = useQuery<AttendanceAlert[]>({
    queryKey: ['attendance-alerts', format(selectedDate, 'yyyy-MM-dd'), selectedClass],
    queryFn: async () => {
      const response = await attendanceService.getAttendanceAlerts({
        date: format(selectedDate, 'yyyy-MM-dd'),
        classId: selectedClass
      })

      if (response.error) throw new Error(response.error)
      return response.data?.filter((alert: any) =>
        isSameDay(new Date(alert.triggered_date || alert.date), selectedDate)
      ) || []
    },
    enabled: !!selectedDate,
  })

  const getAttendanceForDate = (date: Date): DayAttendanceData | undefined => {
    return monthlyAttendance.find(day => isSameDay(new Date(day.date), date))
  }

  const getAttendanceColor = (attendanceRate: number): string => {
    if (attendanceRate >= 95) return 'bg-green-500'
    if (attendanceRate >= 90) return 'bg-green-400'
    if (attendanceRate >= 80) return 'bg-yellow-400'
    if (attendanceRate >= 70) return 'bg-orange-400'
    return 'bg-red-400'
  }

  const getDayContent = (date: Date) => {
    const dayData = getAttendanceForDate(date)
    const isSelectedDate = isSameDay(date, selectedDate)
    const isCurrentDay = isToday(date)
    const isPastDate = isBefore(date, startOfDay(new Date()))

    if (!dayData || dayData.total_students === 0) {
      return (
        <div className={`
          w-full h-full flex items-center justify-center text-sm p-2 rounded-xl transition-all duration-300 cursor-pointer
          ${isSelectedDate ? 'bg-blue-100 border-2 border-blue-500 shadow-lg' : 'hover:bg-blue-50'}
          ${isCurrentDay ? 'font-bold text-blue-600' : ''}
          ${isPastDate && !dayData ? 'text-gray-400' : ''}
        `}>
          {date.getDate()}
        </div>
      )
    }

    const attendanceColor = getAttendanceColor(dayData.attendance_rate)

    return (
      <div className={`
        w-full h-full flex flex-col items-center justify-center text-xs p-2 rounded-xl transition-all duration-300 cursor-pointer group
        ${isSelectedDate ? 'ring-2 ring-blue-500 ring-offset-1 shadow-lg' : 'hover:shadow-md'}
        ${isCurrentDay ? 'font-bold' : ''}
      `}>
        <div className={`
          w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-lg group-hover:scale-110 transition-transform duration-300
          ${attendanceColor}
        `}>
          {date.getDate()}
        </div>
        <div className="text-xs text-gray-600 mt-1 font-medium">
          {dayData.attendance_rate.toFixed(0)}%
        </div>
        {dayData.has_alerts && (
          <div className="w-2 h-2 bg-red-500 rounded-full mt-1 animate-pulse"></div>
        )}
      </div>
    )
  }

  const handleDateClick = (date: Date) => {
    setSelectedDate(date)
    onDateSelect?.(date)
  }

  const selectedDayData = getAttendanceForDate(selectedDate)

  return (
    <div className={`space-y-8 ${className}`}>
      {/* Premium Header */}
      <div className="relative">
        {/* Background card with glass morphism */}
        <div className="absolute inset-0 bg-white/90 backdrop-blur-premium border border-white/40 rounded-3xl shadow-premium-lg"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/8 via-indigo-500/8 to-blue-500/8 rounded-3xl pointer-events-none"></div>

        <div className="relative p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-purple-100 to-indigo-100 border border-purple-200/50">
                <CalendarIcon className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold bg-gradient-to-r from-slate-900 via-purple-800 to-indigo-900 bg-clip-text text-transparent">
                  Attendance Calendar
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm">
                  Interactive calendar view with daily attendance insights
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <select
                value={viewMode}
                onChange={(e) => setViewMode(e.target.value as 'calendar' | 'summary')}
                className="px-4 py-2 bg-white/80 border border-purple-200/50 hover:border-purple-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 shadow-sm hover:shadow-md transition-all duration-300 text-slate-900 font-medium"
              >
                <option value="calendar">Calendar View</option>
                <option value="summary">Summary View</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Calendar */}
          <div className="lg:col-span-2">
            <div className="relative">
              <div className="absolute inset-0 bg-white/90 backdrop-blur-premium border border-white/40 rounded-3xl shadow-premium-lg"></div>
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-indigo-500/5 rounded-3xl pointer-events-none"></div>

              <div className="relative bg-transparent border-0 shadow-none">
                <div className="p-6 border-b border-blue-200/30">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-bold bg-gradient-to-r from-slate-900 via-blue-800 to-indigo-900 bg-clip-text text-transparent">
                      {format(calendarMonth, 'MMMM yyyy')}
                    </h4>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setCalendarMonth(new Date())}
                        className="px-3 py-2 bg-white/80 hover:bg-blue-50 border border-blue-200/50 hover:border-blue-300 rounded-xl text-blue-600 text-sm font-medium shadow-sm hover:shadow-md transition-all duration-300"
                      >
                        Today
                      </button>
                    </div>
                  </div>
                  {/* Legend */}
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-green-500"></div>
                      <span>95%+</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-green-400"></div>
                      <span>90-94%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                      <span>80-89%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-orange-400"></div>
                      <span>70-79%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-red-400"></div>
                      <span>&lt;70%</span>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  {attendanceLoading ? (
                    <div className="h-64 flex items-center justify-center">
                      <div className="animate-spin h-6 w-6 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-7 gap-2">
                      {/* Days of week header */}
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center text-sm font-medium text-gray-500 p-2">
                          {day}
                        </div>
                      ))}

                      {/* Calendar days */}
                      {eachDayOfInterval({
                        start: startOfMonth(calendarMonth),
                        end: endOfMonth(calendarMonth)
                      }).map(date => (
                        <div
                          key={date.toISOString()}
                          onClick={() => handleDateClick(date)}
                          className="h-16"
                        >
                          {getDayContent(date)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Premium Daily Details */}
          <div>
            <div className="relative">
              <div className="absolute inset-0 bg-white/90 backdrop-blur-premium border border-white/40 rounded-3xl shadow-premium-lg"></div>
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-green-500/5 rounded-3xl pointer-events-none"></div>

              <div className="relative bg-transparent border-0 shadow-none">
                <div className="p-6 border-b border-green-200/30">
                  <h4 className="text-lg font-bold bg-gradient-to-r from-slate-900 via-emerald-800 to-green-900 bg-clip-text text-transparent">
                    {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                  </h4>
                  <p className="text-slate-600 text-sm">
                    Daily attendance overview and insights
                  </p>
                </div>
                <div className="p-6">
                  {selectedDayData ? (
                    <div className="space-y-4">
                      {/* Premium Statistics */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="relative group">
                          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/40 rounded-2xl shadow-premium group-hover:shadow-premium-lg transition-shadow duration-300"></div>
                          <div className="absolute inset-0 bg-gradient-to-br from-green-500/8 to-emerald-500/8 rounded-2xl pointer-events-none"></div>
                          <div className="relative text-center p-4">
                            <div className="text-2xl font-bold bg-gradient-to-br from-green-600 to-emerald-600 bg-clip-text text-transparent mb-1">
                              {selectedDayData.present_count}
                            </div>
                            <div className="text-xs font-medium text-slate-600">Present</div>
                          </div>
                        </div>

                        <div className="relative group">
                          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/40 rounded-2xl shadow-premium group-hover:shadow-premium-lg transition-shadow duration-300"></div>
                          <div className="absolute inset-0 bg-gradient-to-br from-red-500/8 to-rose-500/8 rounded-2xl pointer-events-none"></div>
                          <div className="relative text-center p-4">
                            <div className="text-2xl font-bold bg-gradient-to-br from-red-600 to-rose-600 bg-clip-text text-transparent mb-1">
                              {selectedDayData.absent_count}
                            </div>
                            <div className="text-xs font-medium text-slate-600">Absent</div>
                          </div>
                        </div>

                        <div className="relative group">
                          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/40 rounded-2xl shadow-premium group-hover:shadow-premium-lg transition-shadow duration-300"></div>
                          <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/8 to-orange-500/8 rounded-2xl pointer-events-none"></div>
                          <div className="relative text-center p-4">
                            <div className="text-2xl font-bold bg-gradient-to-br from-yellow-600 to-orange-600 bg-clip-text text-transparent mb-1">
                              {selectedDayData.late_count}
                            </div>
                            <div className="text-xs font-medium text-slate-600">Late</div>
                          </div>
                        </div>

                        <div className="relative group">
                          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/40 rounded-2xl shadow-premium group-hover:shadow-premium-lg transition-shadow duration-300"></div>
                          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/8 to-indigo-500/8 rounded-2xl pointer-events-none"></div>
                          <div className="relative text-center p-4">
                            <div className="text-2xl font-bold bg-gradient-to-br from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-1">
                              {selectedDayData.attendance_rate.toFixed(1)}%
                            </div>
                            <div className="text-xs font-medium text-slate-600">Rate</div>
                          </div>
                        </div>
                      </div>

                      {/* Alerts */}
                      {dailyAlerts.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm flex items-center text-red-600">
                            <AlertTriangle className="h-4 w-4 mr-1" />
                            Alerts ({dailyAlerts.length})
                          </h4>
                          <div className="space-y-1">
                            {dailyAlerts.slice(0, 3).map((alert) => (
                              <div key={alert.id} className="p-2 bg-red-50 rounded text-xs">
                                <div className="font-medium text-red-800">
                                  {alert.student_name}
                                </div>
                                <div className="text-red-600">
                                  {alert.alert_type.replace('_', ' ')}
                                </div>
                              </div>
                            ))}
                            {dailyAlerts.length > 3 && (
                              <div className="text-xs text-gray-500 text-center">
                                +{dailyAlerts.length - 3} more alerts
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Quick Actions */}
                      <div className="space-y-2">
                        <button
                          onClick={() => onDateSelect?.(selectedDate)}
                          className="w-full group relative overflow-hidden bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-0 px-4 py-3 rounded-xl font-medium"
                        >
                          <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                          <Clock className="h-4 w-4 mr-2 inline" />
                          Mark Attendance
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-6 text-gray-500">
                      <CalendarIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No attendance data for this date</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Summary View */
        <div className="relative">
          <div className="absolute inset-0 bg-white/90 backdrop-blur-premium border border-white/40 rounded-3xl shadow-premium-lg"></div>
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-blue-500/5 rounded-3xl pointer-events-none"></div>

          <div className="relative bg-transparent border-0 shadow-none">
            <div className="p-6 border-b border-indigo-200/30">
              <h4 className="text-xl font-bold bg-gradient-to-r from-slate-900 via-indigo-800 to-blue-900 bg-clip-text text-transparent">
                Monthly Summary - {format(calendarMonth, 'MMMM yyyy')}
              </h4>
            </div>
            <div className="p-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="relative group">
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/40 rounded-2xl shadow-premium group-hover:shadow-premium-lg transition-shadow duration-300"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/8 to-indigo-500/8 rounded-2xl pointer-events-none"></div>
                  <div className="relative text-center p-4">
                    <div className="text-3xl font-bold bg-gradient-to-br from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      {monthlyAttendance.reduce((sum, day) => sum + day.total_students, 0)}
                    </div>
                    <div className="text-sm font-medium text-slate-600">Total Records</div>
                  </div>
                </div>
                <div className="relative group">
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/40 rounded-2xl shadow-premium group-hover:shadow-premium-lg transition-shadow duration-300"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-green-500/8 to-emerald-500/8 rounded-2xl pointer-events-none"></div>
                  <div className="relative text-center p-4">
                    <div className="text-3xl font-bold bg-gradient-to-br from-green-600 to-emerald-600 bg-clip-text text-transparent">
                      {monthlyAttendance.reduce((sum, day) => sum + day.present_count, 0)}
                    </div>
                    <div className="text-sm font-medium text-slate-600">Present Days</div>
                  </div>
                </div>
                <div className="relative group">
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/40 rounded-2xl shadow-premium group-hover:shadow-premium-lg transition-shadow duration-300"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-red-500/8 to-rose-500/8 rounded-2xl pointer-events-none"></div>
                  <div className="relative text-center p-4">
                    <div className="text-3xl font-bold bg-gradient-to-br from-red-600 to-rose-600 bg-clip-text text-transparent">
                      {monthlyAttendance.reduce((sum, day) => sum + day.absent_count, 0)}
                    </div>
                    <div className="text-sm font-medium text-slate-600">Absent Days</div>
                  </div>
                </div>
                <div className="relative group">
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/40 rounded-2xl shadow-premium group-hover:shadow-premium-lg transition-shadow duration-300"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/8 to-orange-500/8 rounded-2xl pointer-events-none"></div>
                  <div className="relative text-center p-4">
                    <div className="text-3xl font-bold bg-gradient-to-br from-yellow-600 to-orange-600 bg-clip-text text-transparent">
                      {monthlyAttendance.reduce((sum, day) => sum + day.late_count, 0)}
                    </div>
                    <div className="text-sm font-medium text-slate-600">Late Arrivals</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AttendanceCalendarView