import React from 'react'
import {
  Users,
  UserCheck,
  GraduationCap,
  UserX,
  Clock,
  TrendingUp,
  BarChart3,
  PieChart,
  Calendar
} from 'lucide-react'
import { StudentStats as StudentStatsType } from '@/types/student'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'

interface StudentStatsProps {
  stats: StudentStatsType
  selectedCount?: number
  isLoading?: boolean
  className?: string
}

interface StatCardProps {
  title: string
  value: number | string
  subtitle?: string
  icon: React.ReactNode
  trend?: number
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'gray'
  isLoading?: boolean
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  color,
  isLoading = false
}) => {
  const colorClasses = {
    blue: {
      bg: 'from-blue-500 to-blue-600',
      shadow: 'shadow-glow-blue',
      text: 'text-blue-600',
      bgLight: 'bg-blue-50',
      border: 'border-blue-200'
    },
    green: {
      bg: 'from-green-500 to-green-600',
      shadow: 'shadow-glow-green',
      text: 'text-green-600',
      bgLight: 'bg-green-50',
      border: 'border-green-200'
    },
    yellow: {
      bg: 'from-yellow-500 to-yellow-600',
      shadow: 'shadow-glow-yellow',
      text: 'text-yellow-600',
      bgLight: 'bg-yellow-50',
      border: 'border-yellow-200'
    },
    red: {
      bg: 'from-red-500 to-red-600',
      shadow: 'shadow-glow-red',
      text: 'text-red-600',
      bgLight: 'bg-red-50',
      border: 'border-red-200'
    },
    purple: {
      bg: 'from-purple-500 to-purple-600',
      shadow: 'shadow-glow-purple',
      text: 'text-purple-600',
      bgLight: 'bg-purple-50',
      border: 'border-purple-200'
    },
    gray: {
      bg: 'from-gray-500 to-gray-600',
      shadow: 'shadow-glow-gray',
      text: 'text-gray-600',
      bgLight: 'bg-gray-50',
      border: 'border-gray-200'
    }
  }

  const colorClass = colorClasses[color]

  if (isLoading) {
    return (
      <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium">
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
              <div className="w-16 h-8 bg-gray-200 rounded"></div>
            </div>
            <div className="space-y-2">
              <div className="w-24 h-8 bg-gray-200 rounded"></div>
              <div className="w-32 h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-white/80 backdrop-blur-glass border border-white/20 shadow-premium hover:shadow-xl transition-all duration-300 group hover:scale-105">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={cn(
            'flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-r text-white',
            colorClass.bg,
            colorClass.shadow
          )}>
            {icon}
          </div>
          {trend !== undefined && (
            <div className="flex items-center space-x-1">
              <TrendingUp className={cn('h-4 w-4', trend > 0 ? 'text-green-500' : 'text-red-500')} />
              <span className={cn('text-sm font-medium', trend > 0 ? 'text-green-600' : 'text-red-600')}>
                {trend > 0 ? '+' : ''}{trend}%
              </span>
            </div>
          )}
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </h3>
          <p className="text-sm font-medium text-gray-900">{title}</p>
          {subtitle && (
            <p className="text-xs text-gray-500">{subtitle}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export const StudentStatsComponent: React.FC<StudentStatsProps> = ({
  stats,
  selectedCount = 0,
  isLoading = false,
  className
}) => {
  // Calculate percentages for status breakdown
  const getStatusPercentage = (count: number) => {
    return stats.totalStudents > 0 ? ((count / stats.totalStudents) * 100).toFixed(1) : '0'
  }

  // Get the most populated grade
  const getMostPopularGrade = () => {
    if (!stats.gradeDistribution || Object.keys(stats.gradeDistribution).length === 0) {
      return 'N/A'
    }

    const [grade] = Object.entries(stats.gradeDistribution).reduce((a, b) =>
      a[1] > b[1] ? a : b
    )
    return grade
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Premium Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Students Card */}
        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-transparent" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Students</p>
              <p className="text-3xl font-bold mt-1">
                {!stats ? (
                  <div className="h-8 w-20 bg-white/20 rounded animate-pulse" />
                ) : (
                  stats.totalStudents?.toLocaleString() || 0
                )}
              </p>
            </div>
            <div className="p-3 bg-white/10 rounded-full">
              <Users className="h-8 w-8" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-300 to-blue-400" />
        </div>

        {/* Active Students Card */}
        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/20 to-transparent" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-emerald-100 text-sm font-medium">Active Students</p>
              <p className="text-3xl font-bold mt-1">
                {!stats ? (
                  <div className="h-8 w-20 bg-white/20 rounded animate-pulse" />
                ) : (
                  stats.activeStudents?.toLocaleString() || 0
                )}
              </p>
            </div>
            <div className="p-3 bg-white/10 rounded-full">
              <GraduationCap className="h-8 w-8" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-300 to-emerald-400" />
        </div>

        {/* Selected Students Card */}
        <div className={`group relative overflow-hidden rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 ${
          selectedCount > 0
            ? 'bg-gradient-to-br from-amber-500 to-orange-600'
            : 'bg-gradient-to-br from-slate-500 to-slate-600'
        }`}>
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-white/90 text-sm font-medium">Selected</p>
              <p className="text-3xl font-bold mt-1">{selectedCount}</p>
            </div>
            <div className="p-3 bg-white/10 rounded-full">
              <UserCheck className="h-8 w-8" />
            </div>
          </div>
          <div className={`absolute bottom-0 left-0 right-0 h-1 ${
            selectedCount > 0
              ? 'bg-gradient-to-r from-amber-300 to-orange-400'
              : 'bg-gradient-to-r from-slate-300 to-slate-400'
          }`} />
        </div>
      </div>

      {/* Enhanced Detailed Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Breakdown */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-slate-50 to-blue-50/50 px-6 py-5 border-b border-white/20">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <PieChart className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Student Status Distribution</h3>
                <p className="text-sm text-gray-600">Current enrollment status breakdown</p>
              </div>
            </div>
          </div>
          <div className="p-6">
            {isLoading ? (
              <div className="space-y-4 animate-pulse">
                {[...Array(5)].map((_, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="w-20 h-4 bg-gray-200 rounded"></div>
                    <div className="w-16 h-6 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(stats.statusBreakdown).map(([status, count]) => {
                  const percentage = getStatusPercentage(count)
                  const statusColors: Record<string, string> = {
                    'Active': 'bg-green-500',
                    'Graduated': 'bg-blue-500',
                    'Transferred': 'bg-yellow-500',
                    'Dropped Out': 'bg-red-500',
                    'On Leave': 'bg-gray-500'
                  }

                  return (
                    <div key={status} className="flex items-center justify-between group hover:bg-gray-50 p-2 rounded-lg transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className={cn('w-3 h-3 rounded-full', statusColors[status] || 'bg-gray-400')}></div>
                        <span className="text-sm font-medium text-gray-700">{status}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary" className="text-xs">
                          {count}
                        </Badge>
                        <span className="text-xs text-gray-500 min-w-[3rem] text-right">
                          {percentage}%
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Grade Distribution */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-slate-50 to-purple-50/50 px-6 py-5 border-b border-white/20">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BarChart3 className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Grade Level Distribution</h3>
                <p className="text-sm text-gray-600">Students per grade level</p>
              </div>
            </div>
          </div>
          <div className="p-6">
            {isLoading ? (
              <div className="space-y-4 animate-pulse">
                {[...Array(6)].map((_, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="w-24 h-4 bg-gray-200 rounded"></div>
                    <div className="w-16 h-6 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(stats.gradeDistribution)
                  .sort(([a], [b]) => {
                    // Custom sort for grade levels
                    const gradeOrder = [
                      'Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5',
                      'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'
                    ]
                    return gradeOrder.indexOf(a) - gradeOrder.indexOf(b)
                  })
                  .map(([grade, count]) => {
                    const maxCount = Math.max(...Object.values(stats.gradeDistribution))
                    const percentage = (count / stats.totalStudents) * 100
                    const barWidth = maxCount > 0 ? (count / maxCount) * 100 : 0

                    return (
                      <div key={grade} className="group">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-gray-700 truncate">
                            {grade}
                          </span>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline" className="text-xs">
                              {count}
                            </Badge>
                            <span className="text-xs text-gray-500 min-w-[3rem] text-right">
                              {percentage.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full transition-all duration-500 ease-out group-hover:from-blue-600 group-hover:to-purple-700"
                            style={{ width: `${barWidth}%` }}
                          ></div>
                        </div>
                      </div>
                    )
                  })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Enhanced Additional Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 border border-blue-200/50 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Most Popular Grade</h3>
            <p className="text-3xl font-bold text-blue-600 mb-1">{getMostPopularGrade()}</p>
            <p className="text-sm text-gray-600">
              {stats.gradeDistribution?.[getMostPopularGrade()] || 0} students
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200/50 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <UserCheck className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Rate</h3>
            <p className="text-3xl font-bold text-green-600 mb-1">
              {getStatusPercentage(stats.activeStudents)}%
            </p>
            <p className="text-sm text-gray-600">
              Students currently enrolled
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200/50 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Gender Distribution</h3>
            <div className="flex justify-center space-x-6 mt-3">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{stats.genderDistribution?.Male || 0}</p>
                <p className="text-xs text-gray-600 font-medium">Male</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-pink-600">{stats.genderDistribution?.Female || 0}</p>
                <p className="text-xs text-gray-600 font-medium">Female</p>
              </div>
              {(stats.genderDistribution?.Other || 0) > 0 && (
                <div className="text-center">
                  <p className="text-2xl font-bold text-purple-600">{stats.genderDistribution.Other}</p>
                  <p className="text-xs text-gray-600 font-medium">Other</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudentStatsComponent