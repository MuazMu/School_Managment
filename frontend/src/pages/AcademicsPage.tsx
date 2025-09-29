import React, { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookOpen,
  GraduationCap,
  FileText,
  TrendingUp,
  Plus,
  RefreshCw,
  Download,
  Upload,
  AlertCircle,
  Calendar,
  Users,
  Award
} from 'lucide-react'
import {
  Class,
  Subject,
  Exam,
  Grade,
  AcademicStats,
  ClassFilters,
  SubjectFilters,
  ExamFilters,
  GradeFilters,
  CreateClassData,
  CreateSubjectData,
  CreateExamData,
  CreateGradeData,
  BulkGradeData,
  ExportOptions
} from '@/types/academic'
import { academicService } from '@/services/academicService'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import AcademicStats from '@/components/academics/AcademicStats'
import { ClassManagement } from '@/components/academics/ClassManagement'
import { SubjectManagement } from '@/components/academics/SubjectManagement'
import { ExamManagement } from '@/components/academics/ExamManagement'
import { GradeManagement } from '@/components/academics/GradeManagement'
import { cn } from '@/lib/utils'

const AcademicsPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('overview')

  // Fetch academic statistics
  const {
    data: stats,
    isLoading: isLoadingStats,
    error: statsError,
    refetch: refetchStats
  } = useQuery<AcademicStats>({
    queryKey: ['academicStats'],
    queryFn: () => academicService.fetchAcademicStats(),
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
    staleTime: 2 * 60 * 1000, // 2 minutes
  })

  const handleRefreshAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['academicStats'] })
    queryClient.invalidateQueries({ queryKey: ['classes'] })
    queryClient.invalidateQueries({ queryKey: ['subjects'] })
    queryClient.invalidateQueries({ queryKey: ['exams'] })
    queryClient.invalidateQueries({ queryKey: ['grades'] })
    toast.success('Data refreshed successfully!')
  }, [queryClient])

  const isLoading = isLoadingStats
  const hasError = statsError

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-academic-500/10 to-purple-500/10 rounded-3xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-r from-academic-500 to-purple-600 rounded-2xl shadow-glow-academic">
                <GraduationCap className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Academic Management</h1>
                <p className="text-lg text-gray-600 mt-1">
                  Comprehensive academic records and performance tracking
                </p>
                {stats && (
                  <div className="flex items-center space-x-4 mt-2">
                    <span className="text-sm text-academic-600 font-medium">
                      {stats.totalClasses.toLocaleString()} Classes
                    </span>
                    <span className="text-sm text-blue-600 font-medium">
                      {stats.totalSubjects.toLocaleString()} Subjects
                    </span>
                    <span className="text-sm text-purple-600 font-medium">
                      {stats.totalExams.toLocaleString()} Exams
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={handleRefreshAll}
                disabled={isLoading}
                className="flex items-center space-x-2 hover:bg-gray-50"
              >
                <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
                <span>Refresh All</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {hasError && (
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-red-50/80 to-orange-50/80 rounded-2xl"></div>
          <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-red-200 shadow-premium p-6">
            <div className="flex items-center space-x-3">
              <AlertCircle className="h-6 w-6 text-red-600" />
              <div>
                <h3 className="text-lg font-semibold text-red-900">Error Loading Data</h3>
                <p className="text-red-700 mt-1">
                  {statsError?.message || 'Failed to load academic data'}
                </p>
                <Button
                  variant="outline"
                  onClick={handleRefreshAll}
                  className="mt-3 border-red-300 text-red-700 hover:bg-red-50"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Academic Statistics Dashboard */}
      {stats && (
        <AcademicStats
          stats={stats}
          isLoading={isLoadingStats}
        />
      )}

      {/* Main Content Tabs */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-3xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-5 mb-6">
              <TabsTrigger value="overview" className="flex items-center space-x-2">
                <TrendingUp className="h-4 w-4" />
                <span>Overview</span>
              </TabsTrigger>
              <TabsTrigger value="classes" className="flex items-center space-x-2">
                <Users className="h-4 w-4" />
                <span>Classes</span>
              </TabsTrigger>
              <TabsTrigger value="subjects" className="flex items-center space-x-2">
                <BookOpen className="h-4 w-4" />
                <span>Subjects</span>
              </TabsTrigger>
              <TabsTrigger value="exams" className="flex items-center space-x-2">
                <FileText className="h-4 w-4" />
                <span>Exams</span>
              </TabsTrigger>
              <TabsTrigger value="grades" className="flex items-center space-x-2">
                <Award className="h-4 w-4" />
                <span>Grades</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Quick Stats Cards */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-academic-500/20 to-academic-600/20 rounded-2xl group-hover:from-academic-500/30 group-hover:to-academic-600/30 transition-all duration-300"></div>
                  <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6 group-hover:shadow-glow-academic transition-all duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Classes</p>
                        <p className="text-3xl font-bold text-academic-600">{stats?.totalClasses || 0}</p>
                        <p className="text-sm text-green-600">
                          {stats?.activeClasses || 0} Active
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-academic-100 rounded-xl flex items-center justify-center">
                        <Users className="h-6 w-6 text-academic-600" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-blue-600/20 rounded-2xl group-hover:from-blue-500/30 group-hover:to-blue-600/30 transition-all duration-300"></div>
                  <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6 group-hover:shadow-glow-blue transition-all duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Subjects</p>
                        <p className="text-3xl font-bold text-blue-600">{stats?.totalSubjects || 0}</p>
                        <p className="text-sm text-gray-500">Across all classes</p>
                      </div>
                      <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                        <BookOpen className="h-6 w-6 text-blue-600" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-purple-600/20 rounded-2xl group-hover:from-purple-500/30 group-hover:to-purple-600/30 transition-all duration-300"></div>
                  <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6 group-hover:shadow-glow-purple transition-all duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Exams</p>
                        <p className="text-3xl font-bold text-purple-600">{stats?.totalExams || 0}</p>
                        <p className="text-sm text-orange-600">
                          {stats?.upcomingExams || 0} Upcoming
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                        <FileText className="h-6 w-6 text-purple-600" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-green-600/20 rounded-2xl group-hover:from-green-500/30 group-hover:to-green-600/30 transition-all duration-300"></div>
                  <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6 group-hover:shadow-glow-green transition-all duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Average Grade</p>
                        <p className="text-3xl font-bold text-green-600">{stats?.averageGrade || 0}%</p>
                        <p className="text-sm text-gray-500">Overall performance</p>
                      </div>
                      <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                        <Award className="h-6 w-6 text-green-600" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity and Top Performers */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Activity */}
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-gray-50/80 to-white/80 rounded-2xl"></div>
                  <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
                    <div className="space-y-3">
                      {stats?.recentActivity?.slice(0, 5).map((activity, index) => (
                        <div key={activity.id} className="flex items-center space-x-3 p-3 bg-gray-50/80 rounded-xl">
                          <div className="w-2 h-2 bg-academic-500 rounded-full"></div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                            <p className="text-xs text-gray-500">{new Date(activity.timestamp).toLocaleString()}</p>
                          </div>
                        </div>
                      )) || (
                        <p className="text-gray-500 text-center py-4">No recent activity</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Top Performers */}
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-green-50/80 to-emerald-50/80 rounded-2xl"></div>
                  <div className="relative bg-white/90 backdrop-blur-glass rounded-2xl border border-white/30 shadow-premium p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performers</h3>
                    <div className="space-y-3">
                      {stats?.topPerformers?.slice(0, 5).map((performer, index) => (
                        <div key={performer.studentId} className="flex items-center justify-between p-3 bg-green-50/80 rounded-xl">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                              <span className="text-sm font-bold text-green-600">#{index + 1}</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{performer.studentName}</p>
                              <p className="text-xs text-gray-500">{performer.className}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-green-600">{performer.averageGrade}%</p>
                            <p className="text-xs text-gray-500">{performer.totalSubjects} subjects</p>
                          </div>
                        </div>
                      )) || (
                        <p className="text-gray-500 text-center py-4">No performance data available</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="classes">
              <ClassManagement />
            </TabsContent>

            <TabsContent value="subjects">
              <SubjectManagement />
            </TabsContent>

            <TabsContent value="exams">
              <ExamManagement />
            </TabsContent>

            <TabsContent value="grades">
              <GradeManagement />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}

export default AcademicsPage