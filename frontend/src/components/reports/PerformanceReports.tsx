import React from 'react'
import {
  BarChart3,
  Users,
  Target,
  TrendingUp,
  Award,
  Download,
  Star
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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ScatterChart,
  Scatter
} from 'recharts'

interface PerformanceReportsProps {
  selectedPeriod: string
  selectedClass: string
  selectedSubject: string
}

export const PerformanceReports: React.FC<PerformanceReportsProps> = ({
  selectedPeriod,
  selectedClass,
  selectedSubject
}) => {
  // Mock data for performance reports
  const teacherPerformance = [
    { name: 'Dr. Sarah Johnson', subject: 'Mathematics', students: 89, satisfaction: 4.8, improvement: 8.5 },
    { name: 'Prof. Michael Chen', subject: 'Physics', students: 76, satisfaction: 4.6, improvement: 6.2 },
    { name: 'Ms. Emily Davis', subject: 'English', students: 92, satisfaction: 4.9, improvement: 7.8 },
    { name: 'Mr. David Wilson', subject: 'Chemistry', students: 68, satisfaction: 4.5, improvement: 5.9 },
    { name: 'Dr. Lisa Anderson', subject: 'Biology', students: 84, satisfaction: 4.7, improvement: 7.1 }
  ]

  const classPerformance = [
    { class: 'Grade 1A', average: 89, trend: 'up', students: 25, teacher: 'Ms. Johnson' },
    { class: 'Grade 1B', average: 87, trend: 'stable', students: 26, teacher: 'Mr. Smith' },
    { class: 'Grade 2A', average: 85, trend: 'up', students: 28, teacher: 'Dr. Brown' },
    { class: 'Grade 2B', average: 82, trend: 'down', students: 27, teacher: 'Ms. Wilson' },
    { class: 'Grade 3A', average: 91, trend: 'up', students: 29, teacher: 'Prof. Davis' }
  ]

  const performanceMetrics = [
    { metric: 'Academic Excellence', score: 87, target: 90, fullMark: 100 },
    { metric: 'Student Engagement', score: 92, target: 88, fullMark: 100 },
    { metric: 'Innovation in Teaching', score: 78, target: 85, fullMark: 100 },
    { metric: 'Professional Development', score: 85, target: 80, fullMark: 100 },
    { metric: 'Parent Satisfaction', score: 89, target: 85, fullMark: 100 },
    { metric: 'Technology Integration', score: 82, target: 90, fullMark: 100 }
  ]

  const departmentComparison = [
    { department: 'Mathematics', performance: 87, satisfaction: 4.6, retention: 96 },
    { department: 'Science', performance: 89, satisfaction: 4.7, retention: 94 },
    { department: 'English', performance: 85, satisfaction: 4.8, retention: 98 },
    { department: 'Social Studies', performance: 82, satisfaction: 4.5, retention: 92 },
    { department: 'Arts', performance: 91, satisfaction: 4.9, retention: 99 }
  ]

  const monthlyTrends = [
    { month: 'Jan', performance: 82, engagement: 78, satisfaction: 4.2 },
    { month: 'Feb', performance: 84, engagement: 81, satisfaction: 4.3 },
    { month: 'Mar', performance: 86, engagement: 84, satisfaction: 4.5 },
    { month: 'Apr', performance: 87, engagement: 87, satisfaction: 4.6 },
    { month: 'May', performance: 89, engagement: 89, satisfaction: 4.7 },
    { month: 'Jun', performance: 87, engagement: 88, satisfaction: 4.8 }
  ]

  const improvementAreas = [
    { area: 'Technology Integration', current: 72, target: 85, priority: 'High' },
    { area: 'Differentiated Instruction', current: 78, target: 88, priority: 'Medium' },
    { area: 'Assessment Strategies', current: 81, target: 90, priority: 'High' },
    { area: 'Student Collaboration', current: 85, target: 92, priority: 'Low' },
    { area: 'Project-Based Learning', current: 73, target: 82, priority: 'Medium' }
  ]

  return (
    <div className="space-y-6">
      {/* Performance Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Performance</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">87.2%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+3.5%</span> from last quarter
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Teacher Satisfaction</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4.7/5</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+0.2</span> improvement
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Top Performers</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">
              Teachers exceeding targets
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Retention Rate</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">96%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+2%</span> from last year
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="h-5 w-5 mr-2" />
            Performance Trends Over Time
          </CardTitle>
          <CardDescription>
            Key performance indicators across the academic year
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyTrends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="performance" stroke="#3b82f6" strokeWidth={2} name="Academic Performance" />
              <Line type="monotone" dataKey="engagement" stroke="#10b981" strokeWidth={2} name="Student Engagement" />
              <Line type="monotone" dataKey="satisfaction" stroke="#f59e0b" strokeWidth={2} name="Satisfaction (×20)" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Metrics Radar */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics Assessment</CardTitle>
            <CardDescription>
              Multi-dimensional performance evaluation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={performanceMetrics}>
                <PolarGrid />
                <PolarAngleAxis dataKey="metric" />
                <PolarRadiusAxis angle={60} domain={[0, 100]} />
                <Radar
                  name="Current Score"
                  dataKey="score"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.3}
                />
                <Radar
                  name="Target"
                  dataKey="target"
                  stroke="#10b981"
                  fill="transparent"
                  strokeDasharray="5 5"
                />
                <Tooltip />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Department Comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Department Performance Comparison</CardTitle>
            <CardDescription>
              Performance vs satisfaction by department
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart data={departmentComparison}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" dataKey="performance" name="Performance" unit="%" />
                <YAxis type="number" dataKey="satisfaction" name="Satisfaction" domain={[4, 5]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload
                      return (
                        <div className="bg-white p-2 border rounded shadow">
                          <p className="font-medium">{data.department}</p>
                          <p>Performance: {data.performance}%</p>
                          <p>Satisfaction: {data.satisfaction}/5</p>
                          <p>Retention: {data.retention}%</p>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Scatter dataKey="satisfaction" fill="#3b82f6" />
              </ScatterChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Teacher Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Individual Teacher Performance
          </CardTitle>
          <CardDescription>
            Detailed performance metrics for teaching staff
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teacherPerformance.map((teacher) => (
              <div key={teacher.name} className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{teacher.name}</h4>
                    <div className="text-sm text-muted-foreground">
                      {teacher.subject} • {teacher.students} students
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Satisfaction:</span>
                      <span className="ml-2 font-medium">{teacher.satisfaction}/5</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Improvement:</span>
                      <span className="ml-2 font-medium text-green-600">+{teacher.improvement}%</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Rating:</span>
                      <span className="ml-2 font-medium">
                        {teacher.satisfaction >= 4.8 ? 'Excellent' :
                         teacher.satisfaction >= 4.5 ? 'Very Good' :
                         teacher.satisfaction >= 4.0 ? 'Good' : 'Needs Improvement'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Class Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Target className="h-5 w-5 mr-2" />
            Class Performance Overview
          </CardTitle>
          <CardDescription>
            Academic performance by class section
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {classPerformance.map((classData) => (
              <div key={classData.class} className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{classData.class}</h4>
                    <div className="text-sm text-muted-foreground">
                      {classData.students} students • {classData.teacher}
                    </div>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-bold">{classData.average}%</span>
                    <div className={`flex items-center ${
                      classData.trend === 'up' ? 'text-green-600' :
                      classData.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                    }`}>
                      <TrendingUp className="h-4 w-4 mr-1" />
                      <span className="text-sm">
                        {classData.trend === 'up' ? 'Improving' :
                         classData.trend === 'down' ? 'Declining' : 'Stable'}
                      </span>
                    </div>
                  </div>
                  <Progress value={classData.average} className="h-2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Improvement Areas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Target className="h-5 w-5 mr-2" />
            Areas for Improvement
          </CardTitle>
          <CardDescription>
            Key areas requiring attention and development
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {improvementAreas.map((area) => (
              <div key={area.area} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <h4 className="font-medium">{area.area}</h4>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      area.priority === 'High' ? 'bg-red-100 text-red-600' :
                      area.priority === 'Medium' ? 'bg-yellow-100 text-yellow-600' :
                      'bg-green-100 text-green-600'
                    }`}>
                      {area.priority} Priority
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {area.current}% / {area.target}% target
                  </div>
                </div>
                <Progress value={(area.current / area.target) * 100} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Performance Reports</CardTitle>
          <CardDescription>
            Generate comprehensive performance analysis reports
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Teacher Performance Report
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Class Analysis Summary
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Department Comparison
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Improvement Action Plan
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}