import React from 'react'
import {
  CalendarDays,
  Users,
  Clock,
  TrendingUp,
  AlertTriangle,
  Download
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/progress'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts'

interface AttendanceReportsProps {
  selectedPeriod: string
  selectedClass: string
}

export const AttendanceReports: React.FC<AttendanceReportsProps> = ({
  selectedPeriod,
  selectedClass
}) => {
  // Mock data for attendance reports
  const dailyAttendance = [
    { date: 'Mon', present: 1180, absent: 67, late: 15 },
    { date: 'Tue', present: 1195, absent: 52, late: 8 },
    { date: 'Wed', present: 1205, absent: 42, late: 12 },
    { date: 'Thu', present: 1189, absent: 58, late: 18 },
    { date: 'Fri', present: 1167, absent: 80, late: 22 }
  ]

  const monthlyTrends = [
    { month: 'Jan', rate: 94.2 },
    { month: 'Feb', rate: 93.8 },
    { month: 'Mar', rate: 95.1 },
    { month: 'Apr', rate: 94.7 },
    { month: 'May', rate: 95.3 },
    { month: 'Jun', rate: 94.9 }
  ]

  const classAttendance = [
    { class: 'Grade 1A', students: 25, present: 24, rate: 96 },
    { class: 'Grade 1B', students: 26, present: 25, rate: 96.2 },
    { class: 'Grade 2A', students: 28, present: 26, rate: 92.9 },
    { class: 'Grade 2B', students: 27, present: 26, rate: 96.3 },
    { class: 'Grade 3A', students: 29, present: 28, rate: 96.6 }
  ]

  const absenteeismReasons = [
    { reason: 'Illness', count: 145, percentage: 45 },
    { reason: 'Family Emergency', count: 67, percentage: 21 },
    { reason: 'Medical Appointment', count: 54, percentage: 17 },
    { reason: 'Weather', count: 32, percentage: 10 },
    { reason: 'Other', count: 22, percentage: 7 }
  ]

  const chronicAbsentees = [
    { name: 'Sarah Wilson', grade: 'Grade 4', absences: 12, rate: 76 },
    { name: 'Michael Brown', grade: 'Grade 3', absences: 15, rate: 72 },
    { name: 'Emma Davis', grade: 'Grade 5', absences: 10, rate: 79 },
    { name: 'James Johnson', grade: 'Grade 2', absences: 14, rate: 74 },
    { name: 'Olivia Martinez', grade: 'Grade 4', absences: 11, rate: 78 }
  ]

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

  return (
    <div className="space-y-6">
      {/* Attendance Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Attendance</CardTitle>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">94.8%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+1.2%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Students Present</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,182</div>
            <p className="text-xs text-muted-foreground">
              Out of 1,247 total students
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Late Arrivals</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">15</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-red-600 font-medium">-20%</span> from yesterday
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Chronic Absentees</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23</div>
            <p className="text-xs text-muted-foreground">
              Students with &lt;80% attendance
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Attendance Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="h-5 w-5 mr-2" />
            Daily Attendance Breakdown
          </CardTitle>
          <CardDescription>
            Attendance patterns for the current week
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={dailyAttendance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="present"
                stackId="1"
                stroke="#10b981"
                fill="#10b981"
                name="Present"
              />
              <Area
                type="monotone"
                dataKey="late"
                stackId="1"
                stroke="#f59e0b"
                fill="#f59e0b"
                name="Late"
              />
              <Area
                type="monotone"
                dataKey="absent"
                stackId="1"
                stroke="#ef4444"
                fill="#ef4444"
                name="Absent"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Attendance Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Attendance Trends</CardTitle>
            <CardDescription>
              Attendance rate trends over the academic year
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis domain={[90, 100]} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="rate"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Absenteeism Reasons */}
        <Card>
          <CardHeader>
            <CardTitle>Reasons for Absence</CardTitle>
            <CardDescription>
              Breakdown of absence reasons this {selectedPeriod}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={absenteeismReasons}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ reason, percentage }) => `${reason}: ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {absenteeismReasons.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Class-wise Attendance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Class-wise Attendance Rates
          </CardTitle>
          <CardDescription>
            Attendance comparison across different classes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {classAttendance.map((classData) => (
              <div key={classData.class} className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{classData.class}</h4>
                    <div className="text-sm text-muted-foreground">
                      {classData.present}/{classData.students} students
                    </div>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-bold">{classData.rate}%</span>
                    <span className={`text-sm font-medium ${
                      classData.rate >= 95 ? 'text-green-600' :
                      classData.rate >= 90 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {classData.rate >= 95 ? 'Excellent' :
                       classData.rate >= 90 ? 'Good' : 'Needs Attention'}
                    </span>
                  </div>
                  <Progress value={classData.rate} className="h-2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Chronic Absentees */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2" />
            Students Requiring Attention
          </CardTitle>
          <CardDescription>
            Students with attendance rates below 80%
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {chronicAbsentees.map((student) => (
              <div key={student.name} className="flex items-center justify-between p-4 rounded-lg border border-red-200 bg-red-50">
                <div>
                  <h4 className="font-medium">{student.name}</h4>
                  <p className="text-sm text-muted-foreground">{student.grade}</p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-red-600">{student.rate}%</div>
                  <p className="text-sm text-muted-foreground">{student.absences} absences</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Attendance Reports</CardTitle>
          <CardDescription>
            Generate detailed attendance reports and analytics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Daily Attendance Report
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Monthly Summary
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Chronic Absentees List
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Class Comparison Report
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}