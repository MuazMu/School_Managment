import React from 'react'
import {
  GraduationCap,
  BookOpen,
  Award,
  TrendingUp,
  BarChart3,
  Download,
  Target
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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts'

interface AcademicReportsProps {
  selectedPeriod: string
  selectedClass: string
  selectedSubject: string
}

export const AcademicReports: React.FC<AcademicReportsProps> = ({
  selectedPeriod,
  selectedClass,
  selectedSubject
}) => {
  // Mock data for academic reports
  const examResults = [
    { exam: 'Mid-Term Math', average: 87, passRate: 94, topScore: 98 },
    { exam: 'English Essay', average: 85, passRate: 89, topScore: 96 },
    { exam: 'Science Lab', average: 89, passRate: 96, topScore: 99 },
    { exam: 'History Quiz', average: 82, passRate: 87, topScore: 95 },
    { exam: 'Art Project', average: 91, passRate: 98, topScore: 100 }
  ]

  const subjectComparison = [
    { subject: 'Mathematics', current: 87, previous: 84, target: 90 },
    { subject: 'English', current: 85, previous: 83, target: 88 },
    { subject: 'Science', current: 89, previous: 86, target: 92 },
    { subject: 'Social Studies', current: 82, previous: 80, target: 85 },
    { subject: 'Arts', current: 91, previous: 89, target: 93 }
  ]

  const gradeDistribution = [
    { grade: 'A (90-100)', count: 145, percentage: 32 },
    { grade: 'B (80-89)', count: 178, percentage: 39 },
    { grade: 'C (70-79)', count: 98, percentage: 21 },
    { grade: 'D (60-69)', count: 26, percentage: 6 },
    { grade: 'F (0-59)', count: 8, percentage: 2 }
  ]

  const skillsAssessment = [
    { skill: 'Critical Thinking', score: 85, fullMark: 100 },
    { skill: 'Problem Solving', score: 78, fullMark: 100 },
    { skill: 'Communication', score: 92, fullMark: 100 },
    { skill: 'Collaboration', score: 88, fullMark: 100 },
    { skill: 'Creativity', score: 82, fullMark: 100 },
    { skill: 'Leadership', score: 75, fullMark: 100 }
  ]

  const monthlyTrends = [
    { month: 'Jan', math: 82, english: 78, science: 85 },
    { month: 'Feb', math: 84, english: 80, science: 87 },
    { month: 'Mar', math: 86, english: 82, science: 89 },
    { month: 'Apr', math: 87, english: 85, science: 89 },
    { month: 'May', math: 87, english: 85, science: 89 },
    { month: 'Jun', math: 87, english: 85, science: 89 }
  ]

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

  return (
    <div className="space-y-6">
      {/* Academic Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Average</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">87.2%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+2.1%</span> from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pass Rate</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">94.8%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+1.5%</span> from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Honor Roll</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">112</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+8.7%</span> students
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Improvement Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">76%</div>
            <p className="text-xs text-muted-foreground">
              Students showing improvement
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Academic Performance Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="h-5 w-5 mr-2" />
            Academic Performance Trends
          </CardTitle>
          <CardDescription>
            Monthly performance trends by major subjects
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
              <Line type="monotone" dataKey="math" stroke="#3b82f6" strokeWidth={2} name="Mathematics" />
              <Line type="monotone" dataKey="english" stroke="#10b981" strokeWidth={2} name="English" />
              <Line type="monotone" dataKey="science" stroke="#f59e0b" strokeWidth={2} name="Science" />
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
              Distribution of final grades across all subjects
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={gradeDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ grade, percentage }) => `${grade}: ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {gradeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Skills Assessment */}
        <Card>
          <CardHeader>
            <CardTitle>21st Century Skills Assessment</CardTitle>
            <CardDescription>
              Average scores across key skill areas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={skillsAssessment}>
                <PolarGrid />
                <PolarAngleAxis dataKey="skill" />
                <PolarRadiusAxis angle={60} domain={[0, 100]} />
                <Radar
                  name="Skills Score"
                  dataKey="score"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.3}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Subject Performance Comparison */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BookOpen className="h-5 w-5 mr-2" />
            Subject Performance vs. Targets
          </CardTitle>
          <CardDescription>
            Current performance compared to previous period and targets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {subjectComparison.map((subject) => (
              <div key={subject.subject} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">{subject.subject}</h4>
                  <div className="flex items-center space-x-4 text-sm">
                    <span className="text-muted-foreground">
                      Previous: {subject.previous}%
                    </span>
                    <span className="font-medium">
                      Current: {subject.current}%
                    </span>
                    <span className="text-blue-600">
                      Target: {subject.target}%
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress to Target</span>
                    <span>{Math.round((subject.current / subject.target) * 100)}%</span>
                  </div>
                  <Progress value={(subject.current / subject.target) * 100} className="h-2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Exam Results */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Award className="h-5 w-5 mr-2" />
            Recent Exam Results
          </CardTitle>
          <CardDescription>
            Performance summary for recent examinations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {examResults.map((exam) => (
              <div key={exam.exam} className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <h4 className="font-medium">{exam.exam}</h4>
                  <p className="text-sm text-muted-foreground">
                    Pass Rate: {exam.passRate}% | Top Score: {exam.topScore}%
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">{exam.average}%</div>
                  <p className="text-sm text-muted-foreground">Average</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Academic Reports</CardTitle>
          <CardDescription>
            Generate detailed academic performance reports
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Grade Distribution Report
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Subject Performance Analysis
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Skills Assessment Report
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Exam Results Summary
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}