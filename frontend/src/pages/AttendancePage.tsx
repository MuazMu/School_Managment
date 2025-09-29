import React, { useState, useEffect } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import {
  UserCheck,
  ClipboardList,
  BarChart3,
  Settings,
  Calendar,
  TrendingUp,
  Users,
  AlertCircle,
  CheckCircle2,
  Timer,
  Bell,
  RefreshCw
} from 'lucide-react'
import { MarkAttendance } from '@/components/attendance/MarkAttendance'
import { ViewRecords } from '@/components/attendance/ViewRecords'
import { Reports } from '@/components/attendance/Reports'
import { Settings as AttendanceSettings } from '@/components/attendance/Settings'
import AttendanceCalendarView from '@/components/attendance/AttendanceCalendarView'
import { attendanceService } from '@/services/attendanceService'

// Create a query client for this page
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
    },
  },
})

type TabType = 'mark' | 'calendar' | 'records' | 'reports' | 'settings'

const tabs = [
  {
    id: 'mark' as TabType,
    name: 'Mark Attendance',
    icon: UserCheck,
    description: 'Mark attendance for classes and students'
  },
  {
    id: 'calendar' as TabType,
    name: 'Calendar View',
    icon: Calendar,
    description: 'Interactive calendar with daily attendance insights'
  },
  {
    id: 'records' as TabType,
    name: 'View Records',
    icon: ClipboardList,
    description: 'Search and view historical attendance records'
  },
  {
    id: 'reports' as TabType,
    name: 'Reports & Analytics',
    icon: BarChart3,
    description: 'Attendance reports, trends, and analytics'
  },
  {
    id: 'settings' as TabType,
    name: 'Settings',
    icon: Settings,
    description: 'Configure attendance policies and settings'
  }
]

const AttendancePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('mark')
  const [isConnected, setIsConnected] = useState(true)
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  // Fetch attendance analytics for the header
  const { data: analytics, refetch: refetchAnalytics } = useQuery({
    queryKey: ['attendance-analytics'],
    queryFn: () => attendanceService.getAttendanceAnalytics(),
    refetchInterval: 30000, // Refresh every 30 seconds
  })

  const renderTabContent = () => {
    switch (activeTab) {
      case 'mark':
        return <MarkAttendance />
      case 'calendar':
        return (
          <AttendanceCalendarView
            onDateSelect={(date) => {
              // Switch to mark tab when a date is selected from calendar
              setActiveTab('mark')
            }}
          />
        )
      case 'records':
        return <ViewRecords />
      case 'reports':
        return <Reports />
      case 'settings':
        return <AttendanceSettings />
      default:
        return <MarkAttendance />
    }
  }

  const activeTabData = tabs.find(tab => tab.id === activeTab)

  return (
    <QueryClientProvider client={queryClient}>
      {/* Premium Animation Styles */}
      <style jsx="true" global="true">{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes pulseGlow {
          0%, 100% {
            box-shadow: 0 0 20px rgba(37, 99, 235, 0.3);
          }
          50% {
            box-shadow: 0 0 30px rgba(37, 99, 235, 0.5);
          }
        }

        .animate-fade-in-up {
          animation: fadeInUp 0.6s ease-out forwards;
        }

        .animate-slide-in-right {
          animation: slideInRight 0.4s ease-out forwards;
        }

        .animate-pulse-glow:hover {
          animation: pulseGlow 2s ease-in-out infinite;
        }

        .backdrop-blur-glass {
          backdrop-filter: blur(20px);
        }

        .backdrop-blur-premium {
          backdrop-filter: blur(40px);
        }

        .shadow-premium {
          box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
        }

        .shadow-premium-lg {
          box-shadow: 0 12px 40px 0 rgba(31, 38, 135, 0.4);
        }

        .shadow-premium-xl {
          box-shadow: 0 16px 48px 0 rgba(31, 38, 135, 0.45);
        }
      `}</style>

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        {/* Premium Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 pb-20 pt-16">
          {/* Background Pattern */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/90 via-blue-700/90 to-indigo-800/90" />
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }} />
          </div>

          {/* Enhanced Floating Shapes with Animation */}
          <div className="absolute top-10 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse" />
          <div className="absolute top-20 right-20 w-16 h-16 bg-white/10 rounded-full animate-pulse delay-1000" />
          <div className="absolute bottom-20 left-1/3 w-12 h-12 bg-white/10 rounded-full animate-pulse delay-500" />
          <div className="absolute top-1/2 left-20 w-8 h-8 bg-white/8 rounded-full animate-pulse delay-300" />
          <div className="absolute top-1/3 right-1/4 w-14 h-14 bg-white/8 rounded-full animate-pulse delay-700" />
          <div className="absolute bottom-1/3 right-10 w-10 h-10 bg-white/8 rounded-full animate-pulse delay-900" />
          <div className="absolute top-1/4 left-1/2 w-6 h-6 bg-white/6 rounded-full animate-pulse delay-400" />
          <div className="absolute bottom-10 left-1/4 w-18 h-18 bg-white/8 rounded-full animate-pulse delay-800" />

          <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-8 inline-flex items-center rounded-full bg-white/10 backdrop-blur-sm px-6 py-2 text-sm font-medium text-white/90 ring-1 ring-white/20">
                <Users className="mr-2 h-4 w-4" />
                Student Attendance System
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
                Attendance <span className="bg-gradient-to-r from-blue-200 to-cyan-200 bg-clip-text text-transparent">Management</span>
              </h1>
              <p className="mt-6 text-lg leading-8 text-blue-100">
                Comprehensive attendance tracking and analytics with real-time insights.
                Streamline your attendance operations with premium tools.
              </p>
            </div>
          </div>

          {/* Bottom Wave */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg className="w-full h-20 fill-current text-slate-50" viewBox="0 0 1440 120" preserveAspectRatio="none">
              <path d="M0,60 C240,120 480,0 720,60 C960,120 1200,0 1440,60 L1440,120 L0,120 Z" />
            </svg>
          </div>
        </div>

        {/* Main Content */}
        <div className="relative z-10 -mt-10 space-y-8 px-6 pb-16">
          {/* Action Bar */}
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 p-6 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200/50">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${
                      isConnected
                        ? 'bg-gradient-to-r from-green-500 to-emerald-500 shadow-sm shadow-green-300'
                        : 'bg-gradient-to-r from-red-500 to-rose-500 shadow-sm shadow-red-300'
                    }`}></div>
                    <span className={`text-xs font-medium ${
                      isConnected ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {isConnected ? 'Live' : 'Offline'}
                    </span>
                  </div>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Quick Actions</h2>
                  <p className="text-sm text-gray-600">Manage attendance efficiently with powerful tools</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  className="relative group overflow-hidden bg-white/90 hover:bg-blue-50 border-blue-200/50 hover:border-blue-300 shadow-sm hover:shadow-md transition-all duration-300 transform hover:scale-105 px-3 py-2 rounded-lg border"
                  onClick={() => setUnreadCount(prev => prev + 1)}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <Bell className="h-4 w-4 text-blue-600" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center text-xs bg-gradient-to-r from-red-500 to-rose-500 text-white border-2 border-white shadow-lg rounded-full">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => refetchAnalytics()}
                  className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white border-0 hover:from-indigo-600 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 px-4 py-2 rounded-lg flex items-center gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh Data
                </button>
              </div>
            </div>
          </div>

          {/* Premium Analytics Cards */}
          {analytics && (
            <div className="mx-auto max-w-7xl">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Average Attendance Card */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-green-100/90 to-emerald-100/90 backdrop-blur-glass border border-green-200/50 rounded-3xl shadow-premium-lg group-hover:shadow-premium-xl transition-all duration-300"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-emerald-500/5 rounded-3xl pointer-events-none"></div>

                  <div className="relative bg-transparent border-0 shadow-none hover:scale-105 transition-transform duration-300 p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-green-700/80">Average Attendance</p>
                        <p className="text-3xl font-bold bg-gradient-to-r from-green-700 to-emerald-600 bg-clip-text text-transparent">
                          {analytics.average_attendance_rate?.toFixed(1) || 0}%
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-gradient-to-br from-green-100 to-emerald-100 border border-green-200/50">
                        <TrendingUp className="h-6 w-6 text-green-600" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Total Students Card */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-100/90 to-indigo-100/90 backdrop-blur-glass border border-blue-200/50 rounded-3xl shadow-premium-lg group-hover:shadow-premium-xl transition-all duration-300"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-indigo-500/5 rounded-3xl pointer-events-none"></div>

                  <div className="relative bg-transparent border-0 shadow-none hover:scale-105 transition-transform duration-300 p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-blue-700/80">Total Students</p>
                        <p className="text-3xl font-bold bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent">
                          {analytics.total_students || 0}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200/50">
                        <Users className="h-6 w-6 text-blue-600" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Days Tracked Card */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-100/90 to-violet-100/90 backdrop-blur-glass border border-purple-200/50 rounded-3xl shadow-premium-lg group-hover:shadow-premium-xl transition-all duration-300"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-violet-500/5 rounded-3xl pointer-events-none"></div>

                  <div className="relative bg-transparent border-0 shadow-none hover:scale-105 transition-transform duration-300 p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-purple-700/80">Days Tracked</p>
                        <p className="text-3xl font-bold bg-gradient-to-r from-purple-700 to-violet-600 bg-clip-text text-transparent">
                          {analytics.total_days || 0}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-gradient-to-br from-purple-100 to-violet-100 border border-purple-200/50">
                        <Calendar className="h-6 w-6 text-purple-600" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Alerts Card */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-orange-100/90 to-amber-100/90 backdrop-blur-glass border border-orange-200/50 rounded-3xl shadow-premium-lg group-hover:shadow-premium-xl transition-all duration-300"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-transparent to-amber-500/5 rounded-3xl pointer-events-none"></div>

                  <div className="relative bg-transparent border-0 shadow-none hover:scale-105 transition-transform duration-300 p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-orange-700/80">Active Alerts</p>
                        <p className="text-3xl font-bold bg-gradient-to-r from-orange-700 to-amber-600 bg-clip-text text-transparent">
                          {analytics.unresolved_alerts || 0}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-gradient-to-br from-orange-100 to-amber-100 border border-orange-200/50">
                        <AlertCircle className="h-6 w-6 text-orange-600" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Premium Tabs */}
          <div className="mx-auto max-w-7xl">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-white/20 p-2 shadow-xl">

              <div className="grid w-full grid-cols-5 gap-1 bg-transparent p-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon
                  const isActive = activeTab === tab.id

                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center justify-center space-x-2 ${
                        isActive
                          ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg'
                          : 'hover:bg-gray-100'
                      } rounded-xl py-3 px-4 transition-all duration-300 font-medium`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="hidden sm:inline">{tab.name}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="mx-auto max-w-7xl">
            <div className="bg-transparent">
              {renderTabContent()}
            </div>
          </div>
        </div>

        {/* Toast Notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              duration: 5000,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </div>
    </QueryClientProvider>
  )
}

export default AttendancePage