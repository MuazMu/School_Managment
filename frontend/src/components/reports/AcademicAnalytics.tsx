import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/Badge';
import {
  TrendingUp,
  TrendingDown,
  Users,
  BookOpen,
  Target,
  Award,
  AlertTriangle,
  BarChart3,
  PieChart,
  Calendar,
  Download
} from 'lucide-react';

interface PerformanceAnalytics {
  overall_school_average: number;
  grade_level_averages: Record<string, number>;
  subject_performance: Record<string, number>;
  improvement_trends: {
    improving_students: number;
    stable_students: number;
    declining_students: number;
  };
  attendance_correlation: {
    high_attendance_high_performance: number;
    high_attendance_low_performance: number;
    low_attendance_high_performance: number;
    low_attendance_low_performance: number;
  };
  total_exam_results: number;
  total_students_analyzed: number;
  academic_year: string;
}

export const AcademicAnalytics: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());

  const { data: analytics, isLoading } = useQuery<PerformanceAnalytics>({
    queryKey: ['academic-performance', selectedYear],
    queryFn: async () => {
      // This would be replaced with actual API call
      // const response = await fetch(`/api/reports/analytics/performance?academic_year=${selectedYear}`)
      // return response.json()

      // Mock data for now
      return {
        overall_school_average: 82.4,
        grade_level_averages: {
          'Grade 1': 88.2,
          'Grade 2': 85.7,
          'Grade 3': 83.1,
          'Grade 4': 81.5,
          'Grade 5': 79.8,
          'Grade 6': 78.9
        },
        subject_performance: {
          Mathematics: 85.3,
          English: 83.7,
          Science: 81.2,
          'Social Studies': 79.8,
          'Physical Education': 92.1,
          Arts: 88.5
        },
        improvement_trends: {
          improving_students: 342,
          stable_students: 567,
          declining_students: 89
        },
        attendance_correlation: {
          high_attendance_high_performance: 456,
          high_attendance_low_performance: 123,
          low_attendance_high_performance: 67,
          low_attendance_low_performance: 89
        },
        total_exam_results: 2847,
        total_students_analyzed: 998,
        academic_year: selectedYear
      };
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading academic analytics...</div>;
  }

  const getTrendIcon = (improving: number, declining: number) => {
    if (improving > declining) return <TrendingUp className="h-5 w-5 text-green-600" />;
    if (declining > improving) return <TrendingDown className="h-5 w-5 text-red-600" />;
    return <Target className="h-5 w-5 text-blue-600" />;
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 80) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 70) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getProgressBarColor = (score: number) => {
    if (score >= 90) return 'bg-green-500';
    if (score >= 80) return 'bg-blue-500';
    if (score >= 70) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Academic Performance Analytics</h2>
          <p className="text-muted-foreground">Comprehensive analysis of student and school performance</p>
        </div>

        <div className="flex items-center gap-4">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select academic year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2023">2023</SelectItem>
              <SelectItem value="2022">2022</SelectItem>
            </SelectContent>
          </Select>

          <Button>
            <Download className="h-4 w-4 mr-2" />
            Export Analytics
          </Button>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">School Average</CardTitle>
            <Award className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.overall_school_average.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Overall performance</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Students Analyzed</CardTitle>
            <Users className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.total_students_analyzed || 0}</div>
            <p className="text-xs text-muted-foreground">With performance data</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Exam Results</CardTitle>
            <BookOpen className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.total_exam_results || 0}</div>
            <p className="text-xs text-muted-foreground">Total assessments</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Academic Year</CardTitle>
            <Calendar className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.academic_year}</div>
            <p className="text-xs text-muted-foreground">Current analysis period</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Grade Level Performance */}
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="h-5 w-5 mr-2" />
              Grade Level Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics?.grade_level_averages && Object.keys(analytics.grade_level_averages).length > 0 ? (
              <div className="space-y-4">
                {Object.entries(analytics.grade_level_averages).map(([grade, average]) => (
                  <div key={grade} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{grade}</span>
                      <Badge variant="outline" className={getPerformanceColor(average)}>
                        {average.toFixed(1)}%
                      </Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${getProgressBarColor(average)} transition-all duration-500`}
                        style={{ width: `${Math.min(average, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No grade level data available for the selected year
              </p>
            )}
          </CardContent>
        </Card>

        {/* Subject Performance */}
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center">
              <PieChart className="h-5 w-5 mr-2" />
              Subject Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics?.subject_performance && Object.keys(analytics.subject_performance).length > 0 ? (
              <div className="space-y-4">
                {Object.entries(analytics.subject_performance).map(([subject, average]) => (
                  <div key={subject} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium capitalize">{subject}</span>
                      <Badge variant="outline" className={getPerformanceColor(average)}>
                        {average.toFixed(1)}%
                      </Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${getProgressBarColor(average)} transition-all duration-500`}
                        style={{ width: `${Math.min(average, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No subject performance data available
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Improvement Trends */}
      <Card className="hover:shadow-lg transition-all duration-300">
        <CardHeader>
          <CardTitle className="flex items-center">
            {getTrendIcon(
              analytics?.improvement_trends.improving_students || 0,
              analytics?.improvement_trends.declining_students || 0
            )}
            <span className="ml-2">Student Performance Trends</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="p-6 bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-green-800">Improving</span>
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <div className="text-3xl font-bold text-green-700 mb-1">
                {analytics?.improvement_trends.improving_students || 0}
              </div>
              <p className="text-sm text-green-600">Students showing improvement</p>
            </div>

            <div className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-blue-800">Stable</span>
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <div className="text-3xl font-bold text-blue-700 mb-1">
                {analytics?.improvement_trends.stable_students || 0}
              </div>
              <p className="text-sm text-blue-600">Students with stable performance</p>
            </div>

            <div className="p-6 bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-red-800">Declining</span>
                <TrendingDown className="h-6 w-6 text-red-600" />
              </div>
              <div className="text-3xl font-bold text-red-700 mb-1">
                {analytics?.improvement_trends.declining_students || 0}
              </div>
              <p className="text-sm text-red-600">Students needing support</p>
            </div>
          </div>

          <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                </div>
              </div>
              <div>
                <h4 className="font-medium text-blue-900 mb-1">Performance Trend Analysis</h4>
                <p className="text-sm text-blue-700">
                  <strong>{((analytics?.improvement_trends.improving_students || 0) /
                    ((analytics?.improvement_trends.improving_students || 0) +
                     (analytics?.improvement_trends.stable_students || 0) +
                     (analytics?.improvement_trends.declining_students || 0)) * 100).toFixed(1)}%</strong> of students
                  are showing improvement this academic year. Focus support on the{' '}
                  <strong>{analytics?.improvement_trends.declining_students || 0}</strong> students who need additional attention.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendance vs Performance Correlation */}
      <Card className="hover:shadow-lg transition-all duration-300">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Attendance vs Academic Performance Correlation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl text-center">
              <div className="text-2xl font-bold text-green-700 mb-2">
                {analytics?.attendance_correlation.high_attendance_high_performance || 0}
              </div>
              <p className="text-xs text-green-600 font-medium">High Attendance + High Performance</p>
              <div className="mt-2 text-xs text-green-500">Ideal students</div>
            </div>

            <div className="p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-xl text-center">
              <div className="text-2xl font-bold text-yellow-700 mb-2">
                {analytics?.attendance_correlation.high_attendance_low_performance || 0}
              </div>
              <p className="text-xs text-yellow-600 font-medium">High Attendance + Low Performance</p>
              <div className="mt-2 text-xs text-yellow-500">Learning support needed</div>
            </div>

            <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl text-center">
              <div className="text-2xl font-bold text-blue-700 mb-2">
                {analytics?.attendance_correlation.low_attendance_high_performance || 0}
              </div>
              <p className="text-xs text-blue-600 font-medium">Low Attendance + High Performance</p>
              <div className="mt-2 text-xs text-blue-500">Engagement needed</div>
            </div>

            <div className="p-4 bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-xl text-center">
              <div className="text-2xl font-bold text-red-700 mb-2">
                {analytics?.attendance_correlation.low_attendance_low_performance || 0}
              </div>
              <p className="text-xs text-red-600 font-medium">Low Attendance + Low Performance</p>
              <div className="mt-2 text-xs text-red-500">Priority intervention</div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-gradient-to-r from-slate-50 to-gray-50 rounded-xl border border-gray-200">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-1">Correlation Insights</h4>
                <p className="text-sm text-gray-600">
                  This correlation analysis helps identify students who may benefit from different types of interventions.
                  <strong> High attendance with low performance</strong> may indicate learning difficulties, while{' '}
                  <strong>low attendance with high performance</strong> might suggest engagement issues that need addressing.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Recommendations */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 hover:shadow-lg transition-all duration-300">
        <CardHeader>
          <CardTitle className="flex items-center text-blue-900">
            <Target className="h-5 w-5 mr-2" />
            Academic Performance Summary & Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <h4 className="font-semibold text-blue-900">Key Achievements</h4>
              <ul className="space-y-2 text-sm text-blue-800">
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Overall school average of {analytics?.overall_school_average.toFixed(1)}% indicates strong academic performance</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>{analytics?.improvement_trends.improving_students} students showing improvement trends</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Strong correlation between attendance and performance</span>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-blue-900">Action Items</h4>
              <ul className="space-y-2 text-sm text-blue-800">
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Provide additional support for {analytics?.improvement_trends.declining_students} declining students</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Implement engagement strategies for high-performers with low attendance</span>
                </li>
                <li className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Review curriculum for subjects with performance below 80%</span>
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};