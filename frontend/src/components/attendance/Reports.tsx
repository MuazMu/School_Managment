import React, { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  ResponsiveContainer
} from 'recharts'
import {
  Calendar,
  TrendingUp,
  TrendingDown,
  Users,
  AlertTriangle,
  Download,
  Filter,
  BarChart3,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon,
  FileText
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { attendanceService } from '@/services/attendanceService'
import {
  AttendanceStats,
  AttendanceClass,
  AttendanceAlert,
  StudentAttendanceReport,
  AttendanceFilters
} from '@/types/attendance'

const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6']

const statusColors = {
  Present: '#10b981',
  Absent: '#ef4444',
  Late: '#f59e0b',
  Excused: '#3b82f6',
  Sick: '#8b5cf6'
}

export const Reports: React.FC = () => {
  const [selectedClass, setSelectedClass] = useState('')
  const [dateRange, setDateRange] = useState({
    from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  })
  const [selectedStudent, setSelectedStudent] = useState('')
  const [reportType, setReportType] = useState<'overview' | 'class' | 'student' | 'trends'>('overview')
  const [chartType, setChartType] = useState<'bar' | 'pie' | 'line'>('bar')

  // Fetch classes
  const { data: classes = [] } = useQuery({
    queryKey: ['attendance-classes'],
    queryFn: () => attendanceService.fetchAttendanceClasses(),
  })

  // Fetch attendance statistics
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['attendance-stats', selectedClass, dateRange],
    queryFn: () => attendanceService.fetchAttendanceStats({
      classId: selectedClass || undefined,
      dateFrom: dateRange.from,
      dateTo: dateRange.to
    }),
  })

  // Fetch attendance alerts
  const { data: alerts = [] } = useQuery({
    queryKey: ['attendance-alerts'],
    queryFn: () => attendanceService.fetchAttendanceAlerts(false),
  })

  // Fetch student report if student is selected
  const { data: studentReport } = useQuery({
    queryKey: ['student-attendance-report', selectedStudent, dateRange],
    queryFn: () => attendanceService.fetchStudentAttendanceReport(selectedStudent, dateRange.from, dateRange.to),
    enabled: !!selectedStudent && reportType === 'student',
  })

  const handleExportReport = async () => {
    try {
      const exportOptions = {
        format: 'excel' as const,
        type: reportType === 'student' ? 'student_report' as const : 'custom' as const,
        dateFrom: dateRange.from,
        dateTo: dateRange.to,
        classId: selectedClass || undefined,
        studentId: selectedStudent || undefined,
        includeNotes: true,
        includeImages: false,
        groupBy: reportType === 'class' ? 'class' as const : 'student' as const
      }

      const downloadUrl = await attendanceService.exportAttendance(exportOptions)
      if (downloadUrl) {
        window.open(downloadUrl, '_blank')
        toast.success('Report exported successfully')
      }
    } catch (error) {
      toast.error('Failed to export report')
    }
  }

  // Prepare chart data
  const prepareOverviewData = () => {
    if (!stats) return []

    return Object.entries(stats.statusDistribution).map(([status, count]) => ({
      name: status,
      value: count,
      fill: statusColors[status as keyof typeof statusColors]
    }))
  }

  const prepareClassComparisonData = () => {
    if (!stats) return []

    return stats.classStats.map(cls => ({
      name: cls.className,
      attendanceRate: cls.attendanceRate,
      totalStudents: cls.totalStudents
    }))
  }

  const prepareTrendData = () => {
    if (!stats) return []

    return stats.dailyStats.map(day => ({
      date: new Date(day.date).toLocaleDateString(),
      attendanceRate: day.attendanceRate,
      totalStudents: day.totalStudents
    }))
  }

  const renderOverviewCards = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Users className="w-6 h-6 text-blue-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Records</p>
            <p className="text-2xl font-bold text-gray-900">{stats?.totalRecords.toLocaleString() || 0}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center">
          <div className="p-2 bg-green-100 rounded-lg">
            <TrendingUp className="w-6 h-6 text-green-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Overall Attendance</p>
            <p className="text-2xl font-bold text-gray-900">{stats?.overallAttendanceRate || 0}%</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center">
          <div className="p-2 bg-yellow-100 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-yellow-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Active Alerts</p>
            <p className="text-2xl font-bold text-gray-900">{alerts.length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center">
          <div className="p-2 bg-purple-100 rounded-lg">
            <BarChart3 className="w-6 h-6 text-purple-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Classes Tracked</p>
            <p className="text-2xl font-bold text-gray-900">{stats?.classStats.length || 0}</p>
          </div>
        </div>
      </div>
    </div>
  )

  const renderChart = () => {
    if (!stats) return null

    const overviewData = prepareOverviewData()
    const classData = prepareClassComparisonData()
    const trendData = prepareTrendData()

    switch (reportType) {
      case 'overview':
        return chartType === 'pie' ? (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={overviewData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {overviewData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={overviewData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        )

      case 'class':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={classData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="attendanceRate" fill="#10b981" name="Attendance Rate %" />
            </BarChart>
          </ResponsiveContainer>
        )

      case 'trends':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="attendanceRate"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Attendance Rate %"
              />
            </LineChart>
          </ResponsiveContainer>
        )

      default:
        return null
    }
  }

  const renderStudentReport = () => {
    if (!studentReport) return null

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Student Attendance Summary</h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{studentReport.totalDays}</div>
              <div className="text-sm text-gray-600">Total Days</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{studentReport.presentDays}</div>
              <div className="text-sm text-gray-600">Present</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{studentReport.absentDays}</div>
              <div className="text-sm text-gray-600">Absent</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{studentReport.attendanceRate}%</div>
              <div className="text-sm text-gray-600">Attendance Rate</div>
            </div>
          </div>

          {studentReport.chronicAbsenteeism && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
              <div className="flex">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Chronic Absenteeism Alert</h3>
                  <p className="text-sm text-red-700 mt-1">
                    This student has been flagged for chronic absenteeism. Consider intervention.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div>
            <h4 className="text-md font-medium text-gray-900 mb-3">Monthly Breakdown</h4>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={studentReport.monthlyBreakdown}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="attendanceRate" fill="#3b82f6" name="Attendance Rate %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {studentReport.recentAbsences.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Absences</h3>
            <div className="space-y-3">
              {studentReport.recentAbsences.map((absence) => (
                <div key={absence.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-md">
                  <div>
                    <div className="font-medium text-gray-900">
                      {new Date(absence.date).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-gray-600">{absence.status}</div>
                  </div>
                  {absence.notes && (
                    <div className="text-sm text-gray-600 max-w-xs truncate">
                      {absence.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderAlerts = () => {
    if (alerts.length === 0) {
      return (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="text-center py-8">
            <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No active alerts</p>
          </div>
        </div>
      )
    }

    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Active Alerts</h3>
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div key={alert.id} className="border border-red-200 rounded-md p-4 bg-red-50">
              <div className="flex items-start">
                <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
                <div className="ml-3 flex-1">
                  <h4 className="text-sm font-medium text-red-800">{alert.type.replace('_', ' ').toUpperCase()}</h4>
                  <p className="text-sm text-red-700 mt-1">{alert.message}</p>
                  <div className="text-xs text-red-600 mt-2">
                    {alert.studentName} • {alert.className} • {new Date(alert.date).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900">Attendance Reports & Analytics</h2>
        <button
          onClick={handleExportReport}
          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center space-x-2"
        >
          <Download className="w-4 h-4" />
          <span>Export Report</span>
        </button>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
          {/* Report Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="overview">Overview</option>
              <option value="class">Class Comparison</option>
              <option value="student">Student Report</option>
              <option value="trends">Trends</option>
            </select>
          </div>

          {/* Chart Type */}
          {reportType === 'overview' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chart Type</label>
              <select
                value={chartType}
                onChange={(e) => setChartType(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="bar">Bar Chart</option>
                <option value="pie">Pie Chart</option>
              </select>
            </div>
          )}

          {/* Class Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Class (Optional)</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} - {cls.gradeLevel} {cls.section}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
            <input
              type="date"
              value={dateRange.from}
              onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
            <input
              type="date"
              value={dateRange.to}
              onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Student Selection for Student Report */}
        {reportType === 'student' && (
          <div className="max-w-sm">
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Student</label>
            <input
              type="text"
              placeholder="Enter student ID or name"
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        )}
      </div>

      {statsLoading ? (
        <div className="bg-white rounded-lg border border-gray-200 p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading reports...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Overview Cards */}
          {reportType === 'overview' && renderOverviewCards()}

          {/* Main Chart/Report */}
          {reportType === 'student' ? (
            selectedStudent ? (
              renderStudentReport()
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-8">
                <div className="text-center">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Please enter a student ID or name to view the student report</p>
                </div>
              </div>
            )
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {reportType === 'overview' && 'Attendance Overview'}
                  {reportType === 'class' && 'Class Comparison'}
                  {reportType === 'trends' && 'Attendance Trends'}
                </h3>

                {reportType === 'overview' && (
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setChartType('bar')}
                      className={`p-2 rounded-md ${chartType === 'bar' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <BarChart3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setChartType('pie')}
                      className={`p-2 rounded-md ${chartType === 'pie' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                      <PieChartIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {renderChart()}
            </div>
          )}

          {/* Alerts Section */}
          {reportType === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>{renderAlerts()}</div>

              {/* Period Statistics */}
              {stats && stats.periodStats.length > 0 && (
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Period-wise Attendance</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={stats.periodStats}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="period" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="attendanceRate" fill="#3b82f6" name="Attendance Rate %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}