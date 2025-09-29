import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/Button';
import {
  Users,
  BookOpen,
  CalendarDays,
  TrendingUp,
  Clock,
  Award,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  Target,
  Brain,
  Zap
} from 'lucide-react';
import { useBranch } from '@/contexts/BranchContext';

interface ClassStats {
  totalStudents: number;
  activeStudents: number;
  averageAttendance: number;
  averagePerformance: number;
  upcomingExams: number;
  pendingAssignments: number;
  classCapacity: number;
  occupancyRate: number;
}

interface PerformanceMetric {
  label: string;
  value: number;
  change: number;
  status: 'up' | 'down' | 'stable';
  color: string;
}

interface EnhancedClassDashboardProps {
  selectedClass?: any;
}

export const EnhancedClassDashboard: React.FC<EnhancedClassDashboardProps> = ({
  selectedClass
}) => {
  const { selectedBranch } = useBranch();
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'semester'>('month');

  // Fetch enhanced class statistics
  const { data: classStats, isLoading: isStatsLoading } = useQuery<ClassStats>({
    queryKey: ['class-stats', selectedClass?.id, timeframe],
    queryFn: async () => {
      if (!selectedClass) return null;

      // Mock enhanced statistics - in real app, this would be from API
      return {
        totalStudents: selectedClass.max_capacity || 30,
        activeStudents: Math.floor((selectedClass.max_capacity || 30) * 0.85),
        averageAttendance: 87.5,
        averagePerformance: 78.3,
        upcomingExams: 3,
        pendingAssignments: 7,
        classCapacity: selectedClass.max_capacity || 30,
        occupancyRate: Math.floor(((selectedClass.max_capacity || 30) * 0.85) / (selectedClass.max_capacity || 30) * 100)
      };
    },
    enabled: !!selectedClass
  });

  // Performance metrics data
  const performanceMetrics: PerformanceMetric[] = useMemo(() => [
    {
      label: 'Attendance Rate',
      value: classStats?.averageAttendance || 0,
      change: +2.3,
      status: 'up',
      color: 'emerald'
    },
    {
      label: 'Academic Performance',
      value: classStats?.averagePerformance || 0,
      change: +1.8,
      status: 'up',
      color: 'blue'
    },
    {
      label: 'Assignment Completion',
      value: 92.1,
      change: -0.5,
      status: 'down',
      color: 'amber'
    },
    {
      label: 'Class Engagement',
      value: 88.7,
      change: +3.2,
      status: 'up',
      color: 'purple'
    }
  ], [classStats]);

  if (!selectedClass) {
    return (
      <div className="relative">
        <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-500/8 via-gray-500/8 to-slate-500/8 rounded-3xl pointer-events-none"></div>

        <Card className="relative bg-transparent border-0 shadow-none">
          <CardContent className="p-12 text-center">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-100 to-gray-100 border border-slate-200/50 inline-flex mb-6">
              <BookOpen className="h-12 w-12 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">Select a Class</h3>
            <p className="text-slate-600 max-w-md mx-auto">
              Choose a class from the list to view comprehensive analytics and management tools
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="relative">
        <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/8 via-indigo-500/8 to-purple-500/8 rounded-3xl pointer-events-none"></div>

        <Card className="relative bg-transparent border-0 shadow-none">
          <CardHeader className="p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200/50 shadow-premium">
                  <BookOpen className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold bg-gradient-to-r from-slate-900 via-blue-800 to-indigo-900 bg-clip-text text-transparent">
                    {selectedClass.class_name}
                  </CardTitle>
                  <p className="text-lg text-slate-600 font-medium">Enhanced Class Analytics Dashboard</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value as any)}
                  className="px-4 py-2 bg-white/60 backdrop-blur-sm border border-white/40 rounded-xl text-sm font-medium text-slate-700 focus:bg-white/80 focus:border-blue-300 transition-all duration-normal"
                >
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="semester">This Semester</option>
                </select>
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {performanceMetrics.map((metric, index) => (
          <div
            key={metric.label}
            className="group relative animate-fade-in-up"
            style={{
              animationDelay: `${index * 100}ms`,
              animationFillMode: 'both'
            }}
          >
            <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium group-hover:shadow-glow-subtle transition-all duration-normal"></div>
            <div className={`absolute inset-0 rounded-2xl transition-all duration-normal bg-gradient-to-br from-${metric.color}-50/80 to-${metric.color}-50/60 border border-${metric.color}-200/50`}></div>

            <div className="relative p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm">
                  {metric.label}
                </h3>
                <div className={`p-2 rounded-xl bg-${metric.color}-100 border border-${metric.color}-200`}>
                  {metric.label.includes('Attendance') && <Users className="h-4 w-4 text-emerald-600" />}
                  {metric.label.includes('Performance') && <TrendingUp className="h-4 w-4 text-blue-600" />}
                  {metric.label.includes('Assignment') && <Target className="h-4 w-4 text-amber-600" />}
                  {metric.label.includes('Engagement') && <Brain className="h-4 w-4 text-purple-600" />}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">
                    {metric.value.toFixed(1)}%
                  </span>
                  <div className={`flex items-center gap-1 text-xs font-semibold ${
                    metric.status === 'up' ? 'text-emerald-600' :
                    metric.status === 'down' ? 'text-red-600' : 'text-slate-600'
                  }`}>
                    {metric.status === 'up' ? '↗' : metric.status === 'down' ? '↘' : '→'}
                    {Math.abs(metric.change)}%
                  </div>
                </div>
                <Progress value={metric.value} className="h-2" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Detailed Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Class Overview */}
        <div className="relative">
          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/8 via-teal-500/8 to-cyan-500/8 rounded-3xl pointer-events-none"></div>

          <Card className="relative bg-transparent border-0 shadow-none">
            <CardHeader className="p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-100 to-teal-100 border border-emerald-200/50">
                  <Users className="h-5 w-5 text-emerald-600" />
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-slate-900 via-emerald-800 to-teal-900 bg-clip-text text-transparent">
                  Class Overview
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 pb-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <span className="text-sm font-medium text-slate-600">Total Students</span>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {classStats?.activeStudents || 0}
                  </p>
                </div>

                <div className="p-4 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-sm font-medium text-slate-600">Capacity</span>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {classStats?.classCapacity || 0}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 font-medium">Occupancy Rate</span>
                  <span className="font-bold text-slate-900">{classStats?.occupancyRate || 0}%</span>
                </div>
                <Progress value={classStats?.occupancyRate || 0} className="h-2" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl">
                  <CalendarDays className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-600">Upcoming Exams</p>
                    <p className="font-bold text-slate-900">{classStats?.upcomingExams || 0}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl">
                  <Clock className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-600">Pending Tasks</p>
                    <p className="font-bold text-slate-900">{classStats?.pendingAssignments || 0}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="relative">
          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/8 via-indigo-500/8 to-blue-500/8 rounded-3xl pointer-events-none"></div>

          <Card className="relative bg-transparent border-0 shadow-none">
            <CardHeader className="p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-purple-100 to-indigo-100 border border-purple-200/50">
                  <Zap className="h-5 w-5 text-purple-600" />
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-slate-900 via-purple-800 to-indigo-900 bg-clip-text text-transparent">
                  Quick Actions
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 pb-6 space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <Button className="justify-start h-12 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 border border-blue-200 text-blue-700 font-semibold transition-all duration-normal">
                  <BookOpen className="h-4 w-4 mr-3" />
                  View Timetable
                </Button>

                <Button className="justify-start h-12 bg-gradient-to-r from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 border border-emerald-200 text-emerald-700 font-semibold transition-all duration-normal">
                  <Users className="h-4 w-4 mr-3" />
                  Manage Students
                </Button>

                <Button className="justify-start h-12 bg-gradient-to-r from-purple-50 to-indigo-50 hover:from-purple-100 hover:to-indigo-100 border border-purple-200 text-purple-700 font-semibold transition-all duration-normal">
                  <BarChart3 className="h-4 w-4 mr-3" />
                  View Reports
                </Button>

                <Button className="justify-start h-12 bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 border border-amber-200 text-amber-700 font-semibold transition-all duration-normal">
                  <CalendarDays className="h-4 w-4 mr-3" />
                  Schedule Exam
                </Button>
              </div>

              <div className="pt-4 border-t border-white/30">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-emerald-600" />
                      <span className="text-sm font-medium text-slate-700">Class Health</span>
                    </div>
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Excellent</Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                      <span className="text-sm font-medium text-slate-700">Alerts</span>
                    </div>
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200">2 Pending</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EnhancedClassDashboard;