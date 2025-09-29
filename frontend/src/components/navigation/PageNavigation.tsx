'use client'

import { useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Users,
  UserPlus,
  UserCheck,
  BookOpen,
  FileText,
  GraduationCap,
  DollarSign,
  CreditCard,
  Receipt,
  Calendar,
  ClipboardList,
  BarChart3,
  FileBarChart,
  Settings,
  User,
  Shield,
  Database,
  ChevronRight,
  Home
} from 'lucide-react'

interface NavigationItem {
  id: string
  title: string
  description: string
  href: string
  icon: any
  badge?: string | number
}

interface PageNavigationProps {
  title: string
  subtitle?: string
  items: NavigationItem[]
  showBreadcrumbs?: boolean
  className?: string
}

const PAGE_NAVIGATION_CONFIGS = {
  students: [
    {
      id: 'overview',
      title: 'Student Overview',
      description: 'View all students and their status',
      href: '/students',
      icon: Users
    },
    {
      id: 'add-student',
      title: 'Add New Student',
      description: 'Register a new student',
      href: '/students/add',
      icon: UserPlus
    },
    {
      id: 'enrollment',
      title: 'Enrollment Management',
      description: 'Manage student enrollments and admissions',
      href: '/students/enrollment',
      icon: UserCheck
    },
    {
      id: 'bulk-import',
      title: 'Bulk Import',
      description: 'Import multiple students from CSV',
      href: '/students/import',
      icon: FileText
    }
  ],
  academics: [
    {
      id: 'overview',
      title: 'Academic Overview',
      description: 'View academic performance and reports',
      href: '/academics',
      icon: BookOpen
    },
    {
      id: 'classes',
      title: 'Class Management',
      description: 'Manage classes and sections',
      href: '/academics/classes',
      icon: GraduationCap
    },
    {
      id: 'exams',
      title: 'Exams & Tests',
      description: 'Create and manage examinations',
      href: '/academics/exams',
      icon: FileText
    },
    {
      id: 'grades',
      title: 'Grade Books',
      description: 'Manage student grades and assessments',
      href: '/academics/grades',
      icon: ClipboardList
    }
  ],
  payments: [
    {
      id: 'overview',
      title: 'Payment Overview',
      description: 'View payment statistics and recent transactions',
      href: '/payments',
      icon: DollarSign
    },
    {
      id: 'collect',
      title: 'Collect Payment',
      description: 'Record new fee payments',
      href: '/payments/collect',
      icon: CreditCard
    },
    {
      id: 'invoices',
      title: 'Invoices & Bills',
      description: 'Generate and manage invoices',
      href: '/payments/invoices',
      icon: Receipt
    },
    {
      id: 'reports',
      title: 'Payment Reports',
      description: 'View detailed payment reports',
      href: '/payments/reports',
      icon: FileBarChart
    }
  ],
  attendance: [
    {
      id: 'overview',
      title: 'Attendance Overview',
      description: 'View attendance statistics and trends',
      href: '/attendance',
      icon: Calendar
    },
    {
      id: 'mark',
      title: 'Mark Attendance',
      description: 'Record daily attendance',
      href: '/attendance/mark',
      icon: ClipboardList
    },
    {
      id: 'reports',
      title: 'Attendance Reports',
      description: 'Generate attendance reports',
      href: '/attendance/reports',
      icon: BarChart3
    }
  ],
  reports: [
    {
      id: 'overview',
      title: 'Reports Overview',
      description: 'View all available reports',
      href: '/reports',
      icon: FileBarChart
    },
    {
      id: 'academic',
      title: 'Academic Reports',
      description: 'Student performance and academic reports',
      href: '/reports/academic',
      icon: BookOpen
    },
    {
      id: 'financial',
      title: 'Financial Reports',
      description: 'Payment and revenue reports',
      href: '/reports/financial',
      icon: DollarSign
    },
    {
      id: 'attendance',
      title: 'Attendance Reports',
      description: 'Detailed attendance analytics',
      href: '/reports/attendance',
      icon: Calendar
    }
  ],
  settings: [
    {
      id: 'overview',
      title: 'Settings Overview',
      description: 'Manage system settings',
      href: '/settings',
      icon: Settings
    },
    {
      id: 'profile',
      title: 'Profile Settings',
      description: 'Update your profile information',
      href: '/settings/profile',
      icon: User
    },
    {
      id: 'security',
      title: 'Security Settings',
      description: 'Manage password and security',
      href: '/settings/security',
      icon: Shield
    },
    {
      id: 'system',
      title: 'System Settings',
      description: 'Configure system preferences',
      href: '/settings/system',
      icon: Database
    }
  ]
}

export function PageNavigation({
  title,
  subtitle,
  items,
  showBreadcrumbs = true,
  className = ""
}: PageNavigationProps) {
  const location = useLocation()
  const pathname = location.pathname
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)

  const getBreadcrumbs = () => {
    const segments = pathname.split('/').filter(Boolean)
    const breadcrumbs = [
      { name: 'Dashboard', href: '/dashboard' }
    ]

    let currentPath = ''
    segments.forEach((segment) => {
      currentPath += `/${segment}`
      const title = segment.charAt(0).toUpperCase() + segment.slice(1)
      breadcrumbs.push({ name: title, href: currentPath })
    })

    return breadcrumbs
  }

  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-gray-200 ${className}`}>
      {/* Header Section */}
      <div className="px-8 py-6 border-b border-gray-100">
        {showBreadcrumbs && (
          <nav className="flex mb-4" aria-label="Breadcrumb">
            <ol className="flex items-center space-x-2">
              {getBreadcrumbs().map((breadcrumb, index) => (
                <li key={breadcrumb.href} className="flex items-center">
                  {index > 0 && (
                    <ChevronRight className="h-4 w-4 text-gray-400 mx-2" />
                  )}
                  {index === 0 && <Home className="h-4 w-4 mr-2 text-gray-500" />}
                  <Link
                    to={breadcrumb.href}
                    className={`text-sm font-medium transition-colors ${
                      index === getBreadcrumbs().length - 1
                        ? 'text-gray-900'
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    {breadcrumb.name}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{title}</h1>
          {subtitle && (
            <p className="text-gray-600">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Navigation Items */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((item) => {
            const IconComponent = item.icon
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: items.indexOf(item) * 0.1 }}
                onMouseEnter={() => setHoveredItem(item.id)}
                onMouseLeave={() => setHoveredItem(null)}
              >
                <Link
                  to={item.href}
                  className={`group relative block p-6 rounded-xl border-2 transition-all duration-200 ${
                    isActive
                      ? 'border-blue-500 bg-blue-50 shadow-lg'
                      : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
                  }`}
                >
                  {/* Icon */}
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg mb-4 transition-colors ${
                    isActive
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-600 group-hover:bg-blue-100 group-hover:text-blue-600'
                  }`}>
                    <IconComponent className="h-6 w-6" />
                  </div>

                  {/* Content */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className={`font-semibold transition-colors ${
                        isActive ? 'text-blue-900' : 'text-gray-900 group-hover:text-blue-900'
                      }`}>
                        {item.title}
                      </h3>
                      {item.badge && (
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          isActive
                            ? 'bg-blue-200 text-blue-800'
                            : 'bg-gray-200 text-gray-800'
                        }`}>
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className={`text-sm ${
                      isActive ? 'text-blue-700' : 'text-gray-600'
                    }`}>
                      {item.description}
                    </p>
                  </div>

                  {/* Hover indicator */}
                  {hoveredItem === item.id && !isActive && (
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute top-3 right-3"
                    >
                      <ChevronRight className="h-5 w-5 text-blue-500" />
                    </motion.div>
                  )}

                  {/* Active indicator */}
                  {isActive && (
                    <div className="absolute top-3 right-3">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    </div>
                  )}
                </Link>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// Helper function to get navigation config for a section
export function getNavigationConfig(section: string): NavigationItem[] {
  return PAGE_NAVIGATION_CONFIGS[section as keyof typeof PAGE_NAVIGATION_CONFIGS] || []
}

export default PageNavigation