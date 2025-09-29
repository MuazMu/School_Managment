import React from 'react'
import {
  Users,
  UserCheck,
  GraduationCap,
  Clock,
  BookOpen,
  Award,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Target
} from 'lucide-react'
import { TeacherStats as TeacherStatsType } from '@/types/teacher'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

interface TeacherStatsProps {
  stats: TeacherStatsType
  selectedCount?: number
  isLoading?: boolean
}

export const TeacherStats: React.FC<TeacherStatsProps> = ({
  stats,
  selectedCount = 0,
  isLoading = false
}) => {
  const activePercentage = stats.totalTeachers > 0 ? (stats.activeTeachers / stats.totalTeachers) * 100 : 0
  const fullTimePercentage = stats.totalTeachers > 0
    ? (stats.employmentTypeDistribution['Full-time'] / stats.totalTeachers) * 100
    : 0

  // Calculate workload insights
  const workloadUtilization = stats.workloadStats.averageWorkload > 0
    ? (stats.workloadStats.averageWorkload / 40) * 100 // Assuming 40 hours as standard
    : 0

  const mostPopularDepartment = Object.entries(stats.departmentDistribution)
    .sort(([,a], [,b]) => b - a)[0]

  const mostCoveredSubject = Object.entries(stats.subjectCoverage)
    .sort(([,a], [,b]) => b.totalTeachers - a.totalTeachers)[0]

  const mainStats = [
    {
      title: 'Total Teachers',
      value: stats.totalTeachers.toLocaleString(),
      icon: Users,
      color: 'blue',
      trend: selectedCount > 0 ? `${selectedCount} selected` : undefined,
      description: 'All registered teachers'
    },
    {
      title: 'Active Teachers',
      value: stats.activeTeachers.toLocaleString(),
      icon: UserCheck,
      color: 'green',
      trend: `${activePercentage.toFixed(1)}% of total`,
      description: 'Currently active'
    },
    {
      title: 'Recent Hires',
      value: stats.recentHires.toLocaleString(),
      icon: Calendar,
      color: 'purple',
      trend: 'Last 30 days',
      description: 'New teachers joined'
    },
    {
      title: 'Avg. Workload',
      value: `${stats.workloadStats.averageWorkload.toFixed(1)}h`,
      icon: Clock,
      color: 'orange',
      trend: `${workloadUtilization.toFixed(1)}% utilization`,
      description: 'Hours per week'
    }
  ]

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, index) => (
          <div key={index} className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl animate-pulse"></div>
            <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Main Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {mainStats.map((stat, index) => (
          <div key={stat.title} className="relative group">
            <div className={cn(
              "absolute inset-0 rounded-2xl transition-all duration-300",
              stat.color === 'blue' && "bg-gradient-to-r from-blue-500/10 to-blue-600/10 group-hover:from-blue-500/20 group-hover:to-blue-600/20",
              stat.color === 'green' && "bg-gradient-to-r from-green-500/10 to-green-600/10 group-hover:from-green-500/20 group-hover:to-green-600/20",
              stat.color === 'purple' && "bg-gradient-to-r from-purple-500/10 to-purple-600/10 group-hover:from-purple-500/20 group-hover:to-purple-600/20",
              stat.color === 'orange' && "bg-gradient-to-r from-orange-500/10 to-orange-600/10 group-hover:from-orange-500/20 group-hover:to-orange-600/20"
            )}></div>
            <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6 transition-all duration-300 group-hover:shadow-glow-blue">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                  {stat.trend && (
                    <p className={cn(
                      "text-sm font-medium mt-1",
                      stat.color === 'blue' && "text-blue-600",
                      stat.color === 'green' && "text-green-600",
                      stat.color === 'purple' && "text-purple-600",
                      stat.color === 'orange' && "text-orange-600"
                    )}>
                      {stat.trend}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">{stat.description}</p>
                </div>
                <div className={cn(
                  "flex items-center justify-center w-14 h-14 rounded-xl shadow-glow-blue",
                  stat.color === 'blue' && "bg-gradient-to-r from-blue-500 to-blue-600",
                  stat.color === 'green' && "bg-gradient-to-r from-green-500 to-green-600",
                  stat.color === 'purple' && "bg-gradient-to-r from-purple-500 to-purple-600",
                  stat.color === 'orange' && "bg-gradient-to-r from-orange-500 to-orange-600"
                )}>
                  <stat.icon className="h-7 w-7 text-white" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Status & Employment Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Breakdown */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
          <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-green-500 to-green-600 rounded-lg">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Employment Status</h3>
            </div>

            <div className="space-y-4">
              {Object.entries(stats.statusBreakdown).map(([status, count]) => {
                const percentage = stats.totalTeachers > 0 ? (count / stats.totalTeachers) * 100 : 0
                const statusColor = {
                  'Active': 'green',
                  'On Leave': 'yellow',
                  'Resigned': 'red',
                  'Retired': 'gray',
                  'Suspended': 'red'
                }[status] || 'gray'

                return (
                  <div key={status} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Badge
                        variant={statusColor === 'green' ? 'default' : 'secondary'}
                        className={cn(
                          statusColor === 'green' && "bg-green-100 text-green-800",
                          statusColor === 'yellow' && "bg-yellow-100 text-yellow-800",
                          statusColor === 'red' && "bg-red-100 text-red-800",
                          statusColor === 'gray' && "bg-gray-100 text-gray-800"
                        )}
                      >
                        {status}
                      </Badge>
                      <span className="text-sm text-gray-600">{count} teachers</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-20">
                        <Progress value={percentage} className="h-2" />
                      </div>
                      <span className="text-sm font-medium text-gray-900 w-12">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Employment Type Distribution */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
          <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg">
                <Briefcase className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Employment Type</h3>
            </div>

            <div className="space-y-4">
              {Object.entries(stats.employmentTypeDistribution).map(([type, count]) => {
                const percentage = stats.totalTeachers > 0 ? (count / stats.totalTeachers) * 100 : 0
                const typeColor = {
                  'Full-time': 'blue',
                  'Part-time': 'purple',
                  'Contract': 'orange',
                  'Substitute': 'gray'
                }[type] || 'gray'

                return (
                  <div key={type} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Badge
                        variant="secondary"
                        className={cn(
                          typeColor === 'blue' && "bg-blue-100 text-blue-800",
                          typeColor === 'purple' && "bg-purple-100 text-purple-800",
                          typeColor === 'orange' && "bg-orange-100 text-orange-800",
                          typeColor === 'gray' && "bg-gray-100 text-gray-800"
                        )}
                      >
                        {type}
                      </Badge>
                      <span className="text-sm text-gray-600">{count} teachers</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-20">
                        <Progress value={percentage} className="h-2" />
                      </div>
                      <span className="text-sm font-medium text-gray-900 w-12">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Department & Subject Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Distribution */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
          <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg">
                  <GraduationCap className="h-5 w-5 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Department Distribution</h3>
              </div>
              {mostPopularDepartment && (
                <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                  Largest: {mostPopularDepartment[0]}
                </Badge>
              )}
            </div>

            <div className="space-y-3 max-h-48 overflow-y-auto">
              {Object.entries(stats.departmentDistribution)
                .sort(([,a], [,b]) => b - a)
                .slice(0, 8)
                .map(([department, count]) => {
                  const percentage = stats.totalTeachers > 0 ? (count / stats.totalTeachers) * 100 : 0
                  return (
                    <div key={department} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900 truncate flex-1 mr-2">
                        {department}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600 w-8">{count}</span>
                        <div className="w-16">
                          <Progress value={percentage} className="h-2" />
                        </div>
                        <span className="text-xs text-gray-500 w-10">
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        </div>

        {/* Workload Analytics */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
          <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg">
                <Target className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Workload Analytics</h3>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Average Workload</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats.workloadStats.averageWorkload.toFixed(1)} hrs/week
                  </p>
                </div>
                <div className="w-20">
                  <Progress value={workloadUtilization} className="h-3" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="flex items-center justify-center w-8 h-8 bg-red-100 rounded-lg mx-auto mb-2">
                    <TrendingUp className="h-4 w-4 text-red-600" />
                  </div>
                  <p className="text-sm font-medium text-red-600">Overloaded</p>
                  <p className="text-lg font-bold text-red-900">
                    {stats.workloadStats.overloadedTeachers}
                  </p>
                </div>

                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-lg mx-auto mb-2">
                    <TrendingDown className="h-4 w-4 text-blue-600" />
                  </div>
                  <p className="text-sm font-medium text-blue-600">Available</p>
                  <p className="text-lg font-bold text-blue-900">
                    {stats.workloadStats.underutilizedTeachers}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Experience Distribution */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
          <div className="flex items-center space-x-3 mb-6">
            <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-green-500 to-green-600 rounded-lg">
              <Award className="h-5 w-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Experience Level Distribution</h3>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(stats.experienceDistribution).map(([level, count]) => {
              const percentage = stats.totalTeachers > 0 ? (count / stats.totalTeachers) * 100 : 0
              const levelColor = {
                '0-2 years': 'blue',
                '3-5 years': 'purple',
                '6-10 years': 'orange',
                '10+ years': 'green'
              }[level] || 'gray'

              return (
                <div key={level} className="text-center p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-600 mb-2">{level}</p>
                  <p className="text-2xl font-bold text-gray-900 mb-2">{count}</p>
                  <div className="w-full">
                    <Progress value={percentage} className="h-2" />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{percentage.toFixed(1)}%</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}