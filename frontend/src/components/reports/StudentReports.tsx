import React from 'react'
import {
  Users,
  TrendingUp,
  Trophy,
  Clock,
  BookOpen,
  Target,
  BarChart3,
  Download
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/progress'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from 'recharts'

interface StudentReportsProps {
  selectedPeriod: string
  selectedClass: string
  selectedSubject: string
}

export const StudentReports: React.FC<StudentReportsProps> = ({
  selectedPeriod,
  selectedClass,
  selectedSubject
}) => {
  // Mock data for student reports
  const studentPerformanceData = [
    { month: 'Jan', performance: 82, attendance: 95, behavior: 88 },
    { month: 'Feb', performance: 85, attendance: 92, behavior: 90 },
    { month: 'Mar', performance: 87, attendance: 94, behavior: 85 },
    { month: 'Apr', performance: 89, attendance: 96, behavior: 92 },
    { month: 'May', performance: 91, attendance: 93, behavior: 94 },
    { month: 'Jun', performance: 88, attendance: 97, behavior: 91 }
  ]

  const gradeDistribution = [
    { grade: 'A+', count: 45, percentage: 18 },
    { grade: 'A', count: 67, percentage: 27 },
    { grade: 'B+', count: 54, percentage: 22 },
    { grade: 'B', count: 42, percentage: 17 },
    { grade: 'C+', count: 28, percentage: 11 },
    { grade: 'C', count: 11, percentage: 5 }
  ]

  const subjectPerformance = [
    { subject: 'Mathematics', average: 87, students: 247, improvement: 5.2 },
    { subject: 'English', average: 85, students: 247, improvement: 3.1 },
    { subject: 'Science', average: 89, students: 247, improvement: 4.8 },
    { subject: 'Social Studies', average: 82, students: 247, improvement: 2.9 },
    { subject: 'Physical Education', average: 91, students: 247, improvement: 1.5 }
  ]

  const topPerformers = [
    { name: 'Emily Chen', grade: 'Grade 5', average: 96.8, trend: 'up' },
    { name: 'Michael Rodriguez', grade: 'Grade 4', average: 95.2, trend: 'up' },
    { name: 'Sarah Johnson', grade: 'Grade 3', average: 94.7, trend: 'stable' },
    { name: 'David Kim', grade: 'Grade 5', average: 94.1, trend: 'up' },
    { name: 'Anna Williams', grade: 'Grade 2', average: 93.9, trend: 'down' }
  ]

  const attendanceData = [
    { name: 'Present', value: 94.2, color: '#22c55e' },
    { name: 'Absent', value: 4.1, color: '#ef4444' },
    { name: 'Late', value: 1.7, color: '#f59e0b' }
  ]

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,247</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+5.2%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Performance</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">87.5%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+3.1%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Honor Roll Students</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">112</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+8.7%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">At-Risk Students</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-red-600 font-medium">-12%</span> from last month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="h-5 w-5 mr-2" />
            Student Performance Trends
          </CardTitle>
          <CardDescription>
            Monthly performance, attendance, and behavior metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={studentPerformanceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="performance"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Academic Performance"
              />
              <Line
                type="monotone"
                dataKey="attendance"
                stroke="#10b981"
                strokeWidth={2}
                name="Attendance Rate"
              />
              <Line
                type="monotone"
                dataKey="behavior"
                stroke="#f59e0b"
                strokeWidth={2}
                name="Behavior Score"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Grade Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Grade Distribution</CardTitle>
            <CardDescription>
              Current grade distribution across all students
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={gradeDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="grade" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Attendance Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Attendance Overview</CardTitle>
            <CardDescription>
              Student attendance breakdown for {selectedPeriod}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={attendanceData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {attendanceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Subject Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BookOpen className="h-5 w-5 mr-2" />
            Subject Performance Analysis
          </CardTitle>
          <CardDescription>
            Performance breakdown by subject area
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {subjectPerformance.map((subject, index) => (
              <div key={subject.subject} className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{subject.subject}</h4>
                    <div className="text-sm text-muted-foreground">
                      {subject.students} students
                    </div>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-bold">{subject.average}%</span>
                    <span className="text-sm text-green-600 font-medium">
                      +{subject.improvement}% this month
                    </span>
                  </div>
                  <Progress
                    value={subject.average}
                    className="h-2"
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Performers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Trophy className="h-5 w-5 mr-2" />
            Top Performing Students
          </CardTitle>
          <CardDescription>
            Students with highest academic performance this {selectedPeriod}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topPerformers.map((student, index) => (
              <div key={student.name} className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-bold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <h4 className="font-medium">{student.name}</h4>
                    <p className="text-sm text-muted-foreground">{student.grade}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="text-lg font-bold">{student.average}%</span>
                  <div className={`flex items-center ${
                    student.trend === 'up' ? 'text-green-600' :
                    student.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    <TrendingUp className="h-4 w-4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Student Reports</CardTitle>
          <CardDescription>
            Generate detailed reports for further analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Student Performance Report
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Attendance Summary
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Grade Distribution
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Top Performers List
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}