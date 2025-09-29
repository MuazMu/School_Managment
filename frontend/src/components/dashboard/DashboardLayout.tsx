import React, { useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useBranch } from '@/contexts/BranchContext';
import { useLocation, Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  Users,
  GraduationCap,
  BookOpen,
  FileText,
  CreditCard,
  BarChart3,
  Settings,
  Menu,
  X,
  Home,
  UserCheck,
  Bell,
  Package,
  ChevronDown,
  LogOut,
  User,
  Building2,
} from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
  permissions?: string[];
  roles?: string[];
  requireSuperAdmin?: boolean;
  requireAdmin?: boolean;
}

const navigation: NavigationItem[] = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: Home,
    // Everyone can access dashboard
  },
  {
    name: 'Students',
    href: '/students',
    icon: Users,
    permissions: ['students.read', 'students.manage'],
    roles: ['super_admin', 'admin', 'teacher']
  },
  {
    name: 'Teachers',
    href: '/teachers',
    icon: GraduationCap,
    permissions: ['teachers.read', 'teachers.manage'],
    roles: ['super_admin', 'admin']
  },
  {
    name: 'Classes',
    href: '/classes',
    icon: BookOpen,
    permissions: ['classes.read', 'classes.manage'],
    roles: ['super_admin', 'admin', 'teacher']
  },
  {
    name: 'Attendance',
    href: '/attendance',
    icon: UserCheck,
    permissions: ['attendance.read', 'attendance.manage'],
    roles: ['super_admin', 'admin', 'teacher']
  },
  {
    name: 'Exams',
    href: '/exams',
    icon: FileText,
    permissions: ['exams.read', 'exams.manage'],
    roles: ['super_admin', 'admin', 'teacher']
  },
  {
    name: 'Payments',
    href: '/payments',
    icon: CreditCard,
    permissions: ['payments.read', 'payments.manage'],
    roles: ['super_admin', 'admin']
  },
  {
    name: 'Reports',
    href: '/reports',
    icon: BarChart3,
    permissions: ['reports.read'],
    roles: ['super_admin', 'admin', 'teacher']
  },
  {
    name: 'Discipline',
    href: '/discipline',
    icon: BarChart3,
    permissions: ['discipline.read', 'discipline.manage'],
    roles: ['super_admin', 'admin', 'teacher']
  },
  {
    name: 'Inventory',
    href: '/inventory',
    icon: Package,
    permissions: ['inventory.read', 'inventory.manage'],
    roles: ['super_admin', 'admin']
  },
  {
    name: 'Notifications',
    href: '/notifications',
    icon: Bell,
    permissions: ['notifications.read'],
    roles: ['super_admin', 'admin', 'teacher', 'student']
  },
  {
    name: 'Grade Levels',
    href: '/grade-levels',
    icon: GraduationCap,
    permissions: ['grade_levels.read', 'grade_levels.manage'],
    roles: ['super_admin', 'admin']
  },
  {
    name: 'Student ID Cards',
    href: '/student-id-cards',
    icon: User,
    permissions: ['student_cards.read', 'student_cards.manage'],
    roles: ['super_admin', 'admin']
  },
  {
    name: 'Parent Portal',
    href: '/parent-portal',
    icon: Users,
    permissions: ['parent_portal.read'],
    roles: ['super_admin', 'admin', 'teacher']
  },
  {
    name: 'Administration',
    href: '/admin',
    icon: Settings,
    requireSuperAdmin: true,
    roles: ['super_admin']
  },
];

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [branchDropdownOpen, setBranchDropdownOpen] = useState(false);
  const { user, organization, logout } = useAuth();
  const { currentBranch, branches, selectBranch } = useBranch();
  const location = useLocation();

  // Filter navigation items based on user permissions and role
  const filteredNavigation = useMemo(() => {
    if (!user) return [];

    return navigation.filter((item) => {
      // Dashboard is always accessible
      if (item.href === '/dashboard') return true;

      // Check super admin requirement
      if (item.requireSuperAdmin && user.role !== 'super_admin') {
        return false;
      }

      // Check admin requirement
      if (item.requireAdmin && !['super_admin', 'admin'].includes(user.role)) {
        return false;
      }

      // Check role-based access
      if (item.roles && item.roles.length > 0) {
        if (!item.roles.includes(user.role)) {
          return false;
        }
      }

      // Check permission-based access
      // For now, we'll use role-based filtering since permissions aren't fully implemented
      // In a full implementation, you would check user.permissions against item.permissions
      if (item.permissions && item.permissions.length > 0) {
        // Simple role-based permission mapping for now
        if (user.role === 'super_admin') {
          return true; // Super admin has all permissions
        }

        if (user.role === 'admin') {
          // Admin can access most things except super admin features
          const adminRestrictedPermissions = ['admin.manage', 'organization.manage'];
          return !item.permissions.some(permission => adminRestrictedPermissions.includes(permission));
        }

        if (user.role === 'teacher') {
          // Teachers have limited access
          const teacherAllowedPermissions = [
            'students.read', 'classes.read', 'classes.manage', 'attendance.read', 'attendance.manage',
            'exams.read', 'exams.manage', 'reports.read', 'discipline.read', 'discipline.manage',
            'notifications.read', 'parent_portal.read'
          ];
          return item.permissions.some(permission => teacherAllowedPermissions.includes(permission));
        }

        if (user.role === 'student') {
          // Students have very limited access
          const studentAllowedPermissions = ['notifications.read', 'exams.read'];
          return item.permissions.some(permission => studentAllowedPermissions.includes(permission));
        }

        return false;
      }

      // If no specific permissions or roles defined, allow access
      return true;
    });
  }, [user]);

  const isActive = (href: string) => location.pathname === href;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 transform transition-all duration-300 ease-premium lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Enhanced Sidebar background with premium glass morphism */}
        <div className="absolute inset-0 bg-white/85 backdrop-blur-glass border-r border-white/30 shadow-premium" />

        {/* Subtle gradient overlay for depth */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-50/30 via-transparent to-slate-100/20 pointer-events-none" />

        <div className="relative flex flex-col h-full">
          {/* Enhanced Logo and brand */}
          <div className="flex items-center justify-between p-6 border-b border-white/20">
            <div className="flex items-center">
              <div className="relative flex items-center justify-center w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl shadow-glow-blue">
                <span className="text-lg font-bold text-white">
                  {organization?.name ? organization.name.substring(0, 2).toUpperCase() : 'SK'}
                </span>
                <div className="absolute -top-1 -right-1 h-3 w-3 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full shadow-sm animate-pulse-glow" />
              </div>
              <div className="ml-3">
                <h1 className="text-lg font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                  {organization?.name || 'School Management'}
                </h1>
                <p className="text-xs text-slate-500 font-medium">Management Hub</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/30 transition-all duration-200 hover:scale-110"
            >
              <X className="h-5 w-5 text-slate-600" />
            </button>
          </div>


          {/* Enhanced Navigation */}
          <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
            {filteredNavigation.map((item, index) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    "group flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-300 relative overflow-hidden",
                    active
                      ? "bg-gradient-to-r from-blue-500/15 to-purple-500/15 text-blue-700 shadow-glow-blue/30 border border-blue-200/30 scale-[1.02]"
                      : "text-slate-700 hover:bg-white/60 hover:text-slate-900 hover:scale-[1.02] hover:shadow-sm"
                  )}
                  onClick={() => setSidebarOpen(false)}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className={cn(
                    "p-2 rounded-lg mr-3 transition-all duration-300",
                    active
                      ? "bg-white/20 shadow-sm"
                      : "bg-slate-100 group-hover:bg-white group-hover:shadow-sm"
                  )}>
                    <Icon className={cn("h-4 w-4", active ? "text-blue-600" : "text-slate-600")} />
                  </div>
                  <span className="flex-1">{item.name}</span>
                  {active && (
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                      <ChevronDown className="h-4 w-4 text-blue-500 transform rotate-[-90deg]" />
                    </div>
                  )}

                  {/* Shimmer effect on hover */}
                  {!active && (
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 transform translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Enhanced User menu */}
          <div className="p-4 border-t border-white/20">
            <div className="relative group">
              <div className="flex items-center p-4 rounded-xl bg-white/60 hover:bg-white/80 transition-all duration-300 border border-white/30 shadow-sm hover:shadow-md">
                <div className="relative flex items-center justify-center w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl text-white text-sm font-bold shadow-glow-blue">
                  {user?.name?.charAt(0) || 'U'}
                  <div className="absolute -top-1 -right-1 h-3 w-3 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{user?.name || 'User'}</p>
                  <p className="text-xs text-slate-600 capitalize font-medium">{user?.role || 'User'}</p>
                </div>
                <button
                  onClick={logout}
                  className="p-2 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600 transition-all duration-200 hover:scale-110 group"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>

              {/* Online status indicator */}
              <div className="absolute -top-1 left-4 flex items-center space-x-1 px-2 py-1 bg-green-100 border border-green-200 rounded-full">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-medium text-green-700">Online</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-72">
        {/* Enhanced Top bar */}
        <div className="sticky top-0 z-30 bg-white/85 backdrop-blur-glass border-b border-white/30 shadow-premium">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl hover:bg-white/60 transition-all duration-200 hover:scale-110 group"
              >
                <Menu className="h-5 w-5 text-slate-700 group-hover:text-blue-600 transition-colors" />
              </button>
              <div className="lg:hidden ml-3 flex-1">
                <h1 className="text-lg font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                  {filteredNavigation.find(item => isActive(item.href))?.name || 'Dashboard'}
                </h1>
                <p className="text-xs text-slate-600 font-medium">{organization?.name || 'School Management'}</p>
              </div>

              {/* Mobile Branch Selector */}
              <div className="lg:hidden relative">
                <button
                  onClick={() => setBranchDropdownOpen(!branchDropdownOpen)}
                  className="flex items-center space-x-2 px-3 py-2 bg-white/70 hover:bg-white/90 backdrop-blur-sm rounded-lg border border-white/30 shadow-sm transition-all duration-300"
                >
                  <Building2 className="h-4 w-4 text-blue-600" />
                  <span className="text-xs font-medium text-slate-700 max-w-20 truncate">
                    {currentBranch?.name || 'Branch'}
                  </span>
                  <ChevronDown className={cn("h-3 w-3 transition-all duration-300 text-slate-500", branchDropdownOpen && "rotate-180 text-blue-600")} />
                </button>

                {branchDropdownOpen && (
                  <div className="absolute top-full right-0 mt-2 w-56 py-2 bg-white/95 backdrop-blur-glass rounded-xl border border-white/30 shadow-premium z-50 animate-scale-in">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Available Branches</p>
                    </div>
                    {branches.map((branch) => (
                      <button
                        key={branch.id}
                        onClick={() => {
                          selectBranch(branch.id);
                          setBranchDropdownOpen(false);
                        }}
                        className={cn(
                          "w-full text-left px-4 py-3 text-sm hover:bg-white/60 transition-all duration-200 font-medium",
                          currentBranch?.id === branch.id ? "text-blue-600 bg-blue-50/50" : "text-slate-700"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span>{branch.name}</span>
                          {currentBranch?.id === branch.id && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="hidden lg:flex items-center space-x-4">
              {/* Enhanced Branch selector in header */}
              <div className="relative">
                <button
                  onClick={() => setBranchDropdownOpen(!branchDropdownOpen)}
                  className="flex items-center space-x-2 px-4 py-2 bg-white/70 hover:bg-white/90 backdrop-blur-sm rounded-xl border border-white/30 shadow-sm hover:shadow-md transition-all duration-300 group"
                >
                  <div className="p-1.5 rounded-lg bg-gradient-to-r from-blue-100 to-indigo-100 group-hover:shadow-sm transition-all duration-300">
                    <Building2 className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-slate-900">Branch</p>
                    <p className="text-xs text-slate-600">{currentBranch?.name || 'Select Branch'}</p>
                  </div>
                  <ChevronDown className={cn("h-4 w-4 transition-all duration-300 text-slate-500", branchDropdownOpen && "rotate-180 text-blue-600")} />
                </button>

                {branchDropdownOpen && (
                  <div className="absolute top-full right-0 mt-2 w-64 py-2 bg-white/95 backdrop-blur-glass rounded-xl border border-white/30 shadow-premium z-50 animate-scale-in">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Available Branches</p>
                    </div>
                    {branches.map((branch) => (
                      <button
                        key={branch.id}
                        onClick={() => {
                          selectBranch(branch.id);
                          setBranchDropdownOpen(false);
                        }}
                        className={cn(
                          "w-full text-left px-4 py-3 text-sm hover:bg-white/60 transition-all duration-200 hover:scale-[1.02] font-medium",
                          currentBranch?.id === branch.id ? "text-blue-600 bg-blue-50/50" : "text-slate-700"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span>{branch.name}</span>
                          {currentBranch?.id === branch.id && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Enhanced welcome message */}
              <div className="text-right bg-white/50 backdrop-blur-sm rounded-xl px-4 py-2 border border-white/20">
                <p className="text-sm font-semibold text-slate-900">Welcome back, {user?.name}</p>
                <p className="text-xs text-slate-600 font-medium capitalize">{user?.role?.replace('_', ' ')}</p>
              </div>

              {/* Status indicator */}
              <div className="flex items-center space-x-2 px-3 py-2 bg-green-50 border border-green-200 rounded-xl">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-medium text-green-700">System Online</span>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Page content */}
        <main className="p-6 min-h-screen">
          <div className="max-w-7xl mx-auto">
            <div className="animate-fade-in">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};