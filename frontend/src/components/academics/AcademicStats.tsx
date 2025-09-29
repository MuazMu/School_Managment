import React from 'react'
import {
  BookOpen,
  GraduationCap,
  FileText,
  Award,
  Users,
  Calendar,
  TrendingUp,
  AlertCircle
} from 'lucide-react'
import { AcademicStats as AcademicStatsType } from '@/types/academic'
import { cn } from '@/lib/utils'

interface AcademicStatsProps {
  stats: AcademicStatsType
  isLoading?: boolean
}

const AcademicStats: React.FC<AcademicStatsProps> = ({ stats, isLoading = false }) => {
  const statsCards = [
    {
      title: 'Total Classes',
      value: stats.totalClasses,
      subValue: `${stats.activeClasses} Active`,
      icon: Users,
      color: 'academic',
      gradient: 'from-academic-500 to-academic-600',
      bgGradient: 'from-academic-500/20 to-academic-600/20',
      hoverBg: 'group-hover:from-academic-500/30 group-hover:to-academic-600/30',
      shadowColor: 'shadow-glow-academic'
    },
    {
      title: 'Total Subjects',
      value: stats.totalSubjects,
      subValue: 'Across all classes',
      icon: BookOpen,
      color: 'blue',
      gradient: 'from-blue-500 to-blue-600',
      bgGradient: 'from-blue-500/20 to-blue-600/20',
      hoverBg: 'group-hover:from-blue-500/30 group-hover:to-blue-600/30',
      shadowColor: 'shadow-glow-blue'
    },
    {
      title: 'Total Exams',
      value: stats.totalExams,
      subValue: `${stats.upcomingExams} Upcoming`,
      icon: FileText,
      color: 'purple',
      gradient: 'from-purple-500 to-purple-600',
      bgGradient: 'from-purple-500/20 to-purple-600/20',
      hoverBg: 'group-hover:from-purple-500/30 group-hover:to-purple-600/30',
      shadowColor: 'shadow-glow-purple'
    },
    {
      title: 'Completed Exams',
      value: stats.completedExams,
      subValue: `${stats.pendingResults} Pending Results`,
      icon: Award,
      color: 'green',
      gradient: 'from-green-500 to-green-600',
      bgGradient: 'from-green-500/20 to-green-600/20',
      hoverBg: 'group-hover:from-green-500/30 group-hover:to-green-600/30',
      shadowColor: 'shadow-glow-green'
    },
    {
      title: 'Total Students',
      value: stats.totalStudents,
      subValue: 'Enrolled',
      icon: GraduationCap,
      color: 'indigo',
      gradient: 'from-indigo-500 to-indigo-600',
      bgGradient: 'from-indigo-500/20 to-indigo-600/20',
      hoverBg: 'group-hover:from-indigo-500/30 group-hover:to-indigo-600/30',
      shadowColor: 'shadow-glow-indigo'
    },
    {
      title: 'Average Attendance',
      value: `${stats.averageAttendance}%`,
      subValue: 'This month',
      icon: Calendar,
      color: 'orange',
      gradient: 'from-orange-500 to-orange-600',
      bgGradient: 'from-orange-500/20 to-orange-600/20',
      hoverBg: 'group-hover:from-orange-500/30 group-hover:to-orange-600/30',
      shadowColor: 'shadow-glow-orange'
    },
    {
      title: 'Average Grade',
      value: `${stats.averageGrade}%`,
      subValue: 'Overall performance',
      icon: TrendingUp,
      color: 'emerald',
      gradient: 'from-emerald-500 to-emerald-600',
      bgGradient: 'from-emerald-500/20 to-emerald-600/20',
      hoverBg: 'group-hover:from-emerald-500/30 group-hover:to-emerald-600/30',
      shadowColor: 'shadow-glow-emerald'
    },
    {
      title: 'Pending Results',
      value: stats.pendingResults,
      subValue: 'Awaiting grading',
      icon: AlertCircle,
      color: 'yellow',
      gradient: 'from-yellow-500 to-yellow-600',
      bgGradient: 'from-yellow-500/20 to-yellow-600/20',
      hoverBg: 'group-hover:from-yellow-500/30 group-hover:to-yellow-600/30',
      shadowColor: 'shadow-glow-yellow'
    }
  ]

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-200/50 to-gray-300/50 rounded-2xl animate-pulse"></div>
            <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-3 bg-gray-200 rounded animate-pulse w-2/3"></div>
                </div>
                <div className="w-12 h-12 bg-gray-200 rounded-xl animate-pulse"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Academic Overview</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((card, index) => {
          const IconComponent = card.icon
          return (
            <div key={index} className="relative group">
              <div className={cn(
                'absolute inset-0 bg-gradient-to-r rounded-2xl transition-all duration-300',
                card.bgGradient,
                card.hoverBg
              )}></div>
              <div className={cn(
                'relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6 transition-all duration-300',
                `group-hover:${card.shadowColor}`
              )}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{card.title}</p>
                    <p className={cn(
                      'text-3xl font-bold mt-1',
                      `text-${card.color}-600`
                    )}>
                      {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">{card.subValue}</p>
                  </div>
                  <div className={cn(
                    'w-12 h-12 rounded-xl flex items-center justify-center',
                    `bg-${card.color}-100`
                  )}>
                    <IconComponent className={cn('h-6 w-6', `text-${card.color}-600`)} />
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Performance Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Metrics */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-academic-50/80 to-blue-50/80 rounded-2xl"></div>
          <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Metrics</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Class Utilization</span>
                <span className="font-semibold text-academic-600">
                  {stats.activeClasses}/{stats.totalClasses} Active
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Exam Completion Rate</span>
                <span className="font-semibold text-green-600">
                  {stats.totalExams > 0 ? Math.round((stats.completedExams / stats.totalExams) * 100) : 0}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Results Processing</span>
                <span className="font-semibold text-orange-600">
                  {stats.pendingResults} Pending
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Student Engagement</span>
                <span className="font-semibold text-blue-600">
                  {stats.averageAttendance}% Attendance
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Academic Health Score */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-50/80 to-green-50/80 rounded-2xl"></div>
          <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Academic Health Score</h3>
            <div className="space-y-4">
              {/* Overall Score */}
              <div className="text-center">
                <div className="w-20 h-20 mx-auto bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center mb-2">
                  <span className="text-2xl font-bold text-white">
                    {Math.round((stats.averageGrade + stats.averageAttendance) / 2)}
                  </span>
                </div>
                <p className="text-sm text-gray-600">Overall Health Score</p>
              </div>

              {/* Score Breakdown */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Academic Performance</span>
                  <span className="font-medium">{stats.averageGrade}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-green-500 to-emerald-600 h-2 rounded-full"
                    style={{ width: `${Math.min(stats.averageGrade, 100)}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Attendance Rate</span>
                  <span className="font-medium">{stats.averageAttendance}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full"
                    style={{ width: `${Math.min(stats.averageAttendance, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AcademicStats