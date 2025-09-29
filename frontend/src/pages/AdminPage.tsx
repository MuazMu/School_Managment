import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Settings,
  Users,
  Shield,
  Database,
  HardDrive,
  Activity,
  Bell,
  FileText,
  Globe,
  Clock,
  BarChart3,
  Server,
  Wifi,
  Lock,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  XCircle
} from 'lucide-react';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { apiClient } from '@/lib/api';

const AdminPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState('overview');
  const { isSuperAdmin, isAdmin } = useRoleAccess();

  // Fetch system stats
  const { data: systemStats, isLoading: statsLoading } = useQuery({
    queryKey: ['system-stats'],
    queryFn: async () => {
      // Mock data for now - replace with actual API calls
      return {
        totalUsers: 156,
        totalStudents: 1247,
        totalTeachers: 89,
        totalClasses: 42,
        systemUptime: '99.9%',
        lastBackup: '2 hours ago',
        storageUsed: '2.4 GB',
        storageTotal: '10 GB',
        activeConnections: 23,
        systemHealth: 'excellent'
      };
    }
  });

  const adminSections = [
    {
      id: 'overview',
      title: 'System Overview',
      icon: BarChart3,
      description: 'System health and statistics'
    },
    {
      id: 'users',
      title: 'User Management',
      icon: Users,
      description: 'Manage users and roles'
    },
    {
      id: 'security',
      title: 'Security Settings',
      icon: Shield,
      description: 'Security policies and access control'
    },
    {
      id: 'database',
      title: 'Database Management',
      icon: Database,
      description: 'Database backup and maintenance'
    },
    {
      id: 'system',
      title: 'System Configuration',
      icon: Settings,
      description: 'Global system settings'
    },
    {
      id: 'monitoring',
      title: 'System Monitoring',
      icon: Activity,
      description: 'Performance and logs'
    }
  ];

  if (!isAdmin && !isSuperAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50/30 to-orange-50/20 flex items-center justify-center p-8">
        <Card className="w-full max-w-md backdrop-blur-glass bg-gradient-to-br from-white/90 to-white/70 border border-white/30 shadow-premium">
          <CardContent className="pt-8 pb-6">
            <div className="text-center">
              <div className="relative mx-auto w-16 h-16 mb-6">
                <div className="absolute inset-0 bg-red-200 rounded-full blur-lg" />
                <div className="relative w-16 h-16 bg-gradient-to-br from-red-100 to-pink-100 rounded-full flex items-center justify-center">
                  <Shield className="w-8 h-8 text-red-500" />
                </div>
              </div>
              <p className="font-bold text-lg text-slate-800 mb-2">Access Denied</p>
              <p className="text-sm text-slate-600 mb-6">You don't have permission to access the administration panel.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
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
            transform: translateX(30px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes pulseGlow {
          0%, 100% {
            box-shadow: 0 0 20px rgba(59, 130, 246, 0.3);
          }
          50% {
            box-shadow: 0 0 30px rgba(59, 130, 246, 0.5);
          }
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out;
        }

        .animate-slideInRight {
          animation: slideInRight 0.6s ease-out;
        }

        .animate-pulseGlow {
          animation: pulseGlow 2s infinite;
        }

        .backdrop-blur-glass {
          backdrop-filter: blur(20px);
        }

        .shadow-premium {
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.1);
        }

        .shadow-glow-blue {
          box-shadow: 0 0 20px rgba(59, 130, 246, 0.4);
        }

        .shadow-glow-purple {
          box-shadow: 0 0 20px rgba(147, 51, 234, 0.4);
        }
      `}</style>

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-indigo-50/20">
        {/* Premium Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-purple-600 via-blue-700 to-indigo-800 pb-20 pt-16">
          {/* Background Pattern */}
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

          <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-8 inline-flex items-center rounded-full bg-white/10 backdrop-blur-sm px-6 py-2 text-sm font-medium text-white/90 ring-1 ring-white/20">
                <Settings className="mr-2 h-4 w-4" />
                System Administration
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
                Admin <span className="bg-gradient-to-r from-purple-200 to-cyan-200 bg-clip-text text-transparent">Dashboard</span>
              </h1>
              <p className="mt-6 text-lg leading-8 text-purple-100">
                Comprehensive system administration with advanced monitoring, user management, and security controls.
                Maintain optimal system performance with powerful administrative tools.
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
          <div className="mx-auto max-w-7xl">

            {/* Quick Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-fadeInUp">
              <Card className="group relative overflow-hidden backdrop-blur-glass bg-gradient-to-br from-white/80 via-white/60 to-green-50/50 border border-white/20 shadow-premium hover:shadow-glow-blue transition-all duration-500 hover:scale-105">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-600">System Health</p>
                      <p className="text-2xl font-bold text-gray-900">{systemStats?.systemHealth || 'Loading...'}</p>
                    </div>
                    <div className="relative">
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="group relative overflow-hidden backdrop-blur-glass bg-gradient-to-br from-white/80 via-white/60 to-blue-50/50 border border-white/20 shadow-premium hover:shadow-glow-blue transition-all duration-500 hover:scale-105">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-600">Total Users</p>
                      <p className="text-2xl font-bold text-gray-900">{systemStats?.totalUsers || 0}</p>
                    </div>
                    <div className="relative">
                      <Users className="h-8 w-8 text-blue-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="group relative overflow-hidden backdrop-blur-glass bg-gradient-to-br from-white/80 via-white/60 to-purple-50/50 border border-white/20 shadow-premium hover:shadow-glow-purple transition-all duration-500 hover:scale-105">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-purple-600">System Uptime</p>
                      <p className="text-2xl font-bold text-gray-900">{systemStats?.systemUptime || '0%'}</p>
                    </div>
                    <div className="relative">
                      <Activity className="h-8 w-8 text-purple-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="group relative overflow-hidden backdrop-blur-glass bg-gradient-to-br from-white/80 via-white/60 to-orange-50/50 border border-white/20 shadow-premium hover:shadow-glow-blue transition-all duration-500 hover:scale-105">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-orange-600">Storage Used</p>
                      <p className="text-2xl font-bold text-gray-900">{systemStats?.storageUsed || '0 GB'}</p>
                      <p className="text-xs text-gray-500">of {systemStats?.storageTotal || '0 GB'}</p>
                    </div>
                    <div className="relative">
                      <HardDrive className="h-8 w-8 text-orange-500" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Admin Sections Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-slideInRight">
              {adminSections.map((section, index) => {
                const IconComponent = section.icon;
                return (
                  <Card
                    key={section.id}
                    className="group relative overflow-hidden backdrop-blur-glass bg-gradient-to-br from-white/90 via-white/70 to-white/50 border border-white/30 shadow-premium hover:shadow-glow-blue transition-all duration-500 hover:scale-105 cursor-pointer"
                    onClick={() => setActiveSection(section.id)}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.02] via-purple-500/[0.03] to-indigo-500/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <CardHeader className="relative">
                      <div className="flex items-center space-x-4">
                        <div className="relative">
                          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                          <div className="relative flex items-center justify-center w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl group-hover:scale-110 transition-transform duration-300">
                            <IconComponent className="h-6 w-6 text-blue-600" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-lg font-bold text-gray-900 group-hover:text-blue-700 transition-colors duration-300">
                            {section.title}
                          </CardTitle>
                          <p className="text-sm text-gray-600 mt-1">{section.description}</p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="relative pt-0">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="bg-blue-50 border-blue-200 text-blue-700">
                          {section.id === 'overview' ? 'Active' : 'Available'}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-blue-600 hover:text-blue-700"
                        >
                          Configure
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* System Status Panel */}
            <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium mt-8">
              <CardHeader>
                <CardTitle className="text-xl font-bold flex items-center gap-3">
                  <Server className="h-6 w-6 text-blue-600" />
                  System Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-10 h-10 bg-green-100 rounded-lg">
                      <Wifi className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Network Status</p>
                      <p className="text-xs text-green-600">Connected</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg">
                      <Database className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Database</p>
                      <p className="text-xs text-blue-600">Operational</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-10 h-10 bg-purple-100 rounded-lg">
                      <HardDrive className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Last Backup</p>
                      <p className="text-xs text-purple-600">{systemStats?.lastBackup || 'Never'}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-10 h-10 bg-orange-100 rounded-lg">
                      <Users className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Active Sessions</p>
                      <p className="text-xs text-orange-600">{systemStats?.activeConnections || 0} users</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminPage;