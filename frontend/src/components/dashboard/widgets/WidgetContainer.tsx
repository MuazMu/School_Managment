import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useBranch } from '@/contexts/BranchContext';
import { cn } from '@/lib/utils';
import {
  Users,
  GraduationCap,
  BookOpen,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Bell,
  Award,
  Clock,
  BarChart3,
  Activity,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Star
} from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'increase' | 'decrease' | 'neutral';
  icon: React.ElementType;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'indigo';
  index?: number;
}

interface ActivityItem {
  id: string;
  type: string;
  message: string;
  time: string;
  icon: React.ElementType;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red';
}

interface UpcomingEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  type: 'meeting' | 'event' | 'exam';
}

const StatCard: React.FC<StatCardProps & { branchContext?: string }> = ({
  title,
  value,
  change,
  changeType = 'neutral',
  icon: Icon,
  color,
  index = 0,
  branchContext
}) => {
  const colorClasses = {
    blue: {
      gradient: 'from-blue-500 to-blue-600',
      glow: 'shadow-glow-blue',
      bg: 'from-blue-50 to-blue-100',
      text: 'text-blue-600'
    },
    green: {
      gradient: 'from-emerald-500 to-emerald-600',
      glow: 'shadow-glow-green',
      bg: 'from-emerald-50 to-emerald-100',
      text: 'text-emerald-600'
    },
    purple: {
      gradient: 'from-purple-500 to-purple-600',
      glow: 'shadow-glow-purple',
      bg: 'from-purple-50 to-purple-100',
      text: 'text-purple-600'
    },
    orange: {
      gradient: 'from-orange-500 to-orange-600',
      glow: 'shadow-glow-orange',
      bg: 'from-orange-50 to-orange-100',
      text: 'text-orange-600'
    },
    red: {
      gradient: 'from-red-500 to-red-600',
      glow: 'shadow-glow-red',
      bg: 'from-red-50 to-red-100',
      text: 'text-red-600'
    },
    indigo: {
      gradient: 'from-indigo-500 to-indigo-600',
      glow: 'shadow-glow-indigo',
      bg: 'from-indigo-50 to-indigo-100',
      text: 'text-indigo-600'
    }
  };

  const theme = colorClasses[color];

  return (
    <div
      className="group animate-fade-in-up"
      style={{ animationDelay: `${index * 100}ms` }}
    >
      <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6 hover:shadow-card-hover transition-all duration-300 group-hover:scale-105 overflow-hidden">
        {/* Background gradient overlay */}
        <div className={cn(
          "absolute inset-0 bg-gradient-to-br opacity-5 transition-opacity duration-300 group-hover:opacity-10",
          theme.bg
        )}></div>

        <div className="relative flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <p className="text-sm font-medium text-slate-600">{title}</p>
              {branchContext && (
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                  {branchContext}
                </span>
              )}
            </div>
            <p className="text-3xl font-bold text-slate-900 mb-2">{value}</p>

            {change && (
              <div className="flex items-center">
                {changeType === 'increase' ? (
                  <TrendingUp className="h-4 w-4 text-emerald-500 mr-1" />
                ) : changeType === 'decrease' ? (
                  <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                ) : (
                  <Activity className="h-4 w-4 text-slate-500 mr-1" />
                )}
                <span className={cn(
                  "text-sm font-medium",
                  changeType === 'increase' ? "text-emerald-600" :
                  changeType === 'decrease' ? "text-red-600" : "text-slate-600"
                )}>
                  {change}
                </span>
                <span className="text-sm text-slate-500 ml-1">from last month</span>
              </div>
            )}
          </div>

          <div className={cn(
            "flex items-center justify-center w-12 h-12 bg-gradient-to-r rounded-xl transition-all duration-300 group-hover:scale-110",
            theme.gradient,
            theme.glow
          )}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>

        {/* Hover shimmer effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 transform translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
      </div>
    </div>
  );
};

const ActivityCard: React.FC<{ activities: ActivityItem[]; branchName?: string; isAllBranches?: boolean }> = ({ activities, branchName, isAllBranches }) => {
  return (
    <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex flex-col">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center">
            <Bell className="h-5 w-5 text-blue-600 mr-2" />
            Recent Activities
          </h3>
          {branchName && !isAllBranches && (
            <span className="text-xs text-slate-500 mt-1 ml-7">
              {branchName}
            </span>
          )}
          {isAllBranches && (
            <span className="text-xs text-purple-600 mt-1 ml-7 font-medium">
              All Branches
            </span>
          )}
        </div>
        <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
      </div>

      <div className="space-y-4">
        {activities.map((activity, index) => {
          const Icon = activity.icon;
          const colorClasses = {
            blue: 'bg-blue-100 text-blue-600',
            green: 'bg-emerald-100 text-emerald-600',
            purple: 'bg-purple-100 text-purple-600',
            orange: 'bg-orange-100 text-orange-600',
            red: 'bg-red-100 text-red-600',
          };

          return (
            <div
              key={activity.id}
              className="flex items-start space-x-3 animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className={cn(
                "flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0",
                colorClasses[activity.color]
              )}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900">{activity.message}</p>
                <p className="text-xs text-slate-500">{activity.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const EventsCard: React.FC<{ events: UpcomingEvent[]; branchName?: string; isAllBranches?: boolean }> = ({ events, branchName, isAllBranches }) => {
  return (
    <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex flex-col">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center">
            <Calendar className="h-5 w-5 text-purple-600 mr-2" />
            Upcoming Events
          </h3>
          {branchName && !isAllBranches && (
            <span className="text-xs text-slate-500 mt-1 ml-7">
              {branchName}
            </span>
          )}
          {isAllBranches && (
            <span className="text-xs text-purple-600 mt-1 ml-7 font-medium">
              All Branches
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {events.map((event, index) => (
          <div
            key={event.id}
            className="flex items-center justify-between p-3 rounded-xl bg-white/50 hover:bg-white/70 transition-all duration-200 animate-fade-in-up border border-white/20"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <div>
                <p className="text-sm font-medium text-slate-900">{event.title}</p>
                <p className="text-xs text-slate-500">{event.date} • {event.time}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {event.type === 'exam' && <Award className="h-4 w-4 text-yellow-500" />}
              {event.type === 'meeting' && <Users className="h-4 w-4 text-blue-500" />}
              {event.type === 'event' && <Star className="h-4 w-4 text-purple-500" />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const QuickActionsCard: React.FC = () => {
  const actions = [
    { label: 'Add Student', icon: Users, href: '/students', color: 'blue' },
    { label: 'Take Attendance', icon: Clock, href: '/attendance', color: 'green' },
    { label: 'Schedule Exam', icon: Award, href: '/exams', color: 'purple' },
    { label: 'Manage Payments', icon: DollarSign, href: '/payments', color: 'orange' },
  ];

  return (
    <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-6 flex items-center">
        <Sparkles className="h-5 w-5 text-indigo-600 mr-2" />
        Quick Actions
      </h3>

      <div className="grid grid-cols-2 gap-3">
        {actions.map((action, index) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              className="flex flex-col items-center p-4 rounded-xl bg-white/50 hover:bg-white/70 hover:shadow-glow-blue/20 transition-all duration-200 group animate-scale-in border border-white/20"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <Icon className="h-6 w-6 text-slate-600 group-hover:text-blue-600 transition-colors mb-2" />
              <span className="text-sm font-medium text-slate-700 group-hover:text-blue-700 transition-colors text-center">
                {action.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const WidgetContainer: React.FC = () => {
  const { user } = useAuth();
  const { currentBranch, isAllBranchesSelected, branches } = useBranch();

  // Branch-specific mock data structure
  const branchData = {
    '1': { // Main Campus
      stats: {
        students: 1250,
        teachers: 85,
        classes: 45,
        revenue: 58200
      },
      changes: {
        students: '+8.5%',
        teachers: '+2.1%',
        classes: '+1.8%',
        revenue: '+5.2%'
      },
      activities: [
        { id: '1-1', type: 'enrollment', message: 'New student enrolled in Grade 12-A (Main Campus)', time: '5 minutes ago', icon: Users, color: 'blue' as const },
        { id: '1-2', type: 'payment', message: 'Fee payment received - Main Campus', time: '20 minutes ago', icon: DollarSign, color: 'green' as const },
        { id: '1-3', type: 'exam', message: 'Physics exam scheduled - Grade 11 Main', time: '1 hour ago', icon: Award, color: 'purple' as const }
      ],
      events: [
        { id: '1-1', title: 'Main Campus Parent Meeting', date: 'Tomorrow', time: '9:00 AM', type: 'meeting' as const },
        { id: '1-2', title: 'Main Campus Science Fair', date: 'Oct 15, 2024', time: '10:00 AM', type: 'event' as const }
      ]
    },
    '2': { // North Branch
      stats: {
        students: 890,
        teachers: 52,
        classes: 28,
        revenue: 32100
      },
      changes: {
        students: '+12.2%',
        teachers: '+4.8%',
        classes: '+3.6%',
        revenue: '+8.1%'
      },
      activities: [
        { id: '2-1', type: 'enrollment', message: 'New student enrolled in Grade 8-B (North Branch)', time: '10 minutes ago', icon: Users, color: 'blue' as const },
        { id: '2-2', type: 'attendance', message: 'Perfect attendance - North Branch Grade 10', time: '1 hour ago', icon: Clock, color: 'green' as const },
        { id: '2-3', type: 'exam', message: 'Math quiz completed - North Branch', time: '3 hours ago', icon: Award, color: 'orange' as const }
      ],
      events: [
        { id: '2-1', title: 'North Branch Sports Day', date: 'Oct 12, 2024', time: '8:00 AM', type: 'event' as const },
        { id: '2-2', title: 'North Branch Mid-terms', date: 'Oct 18, 2024', time: 'All Day', type: 'exam' as const }
      ]
    },
    '3': { // South Branch
      stats: {
        students: 707,
        teachers: 47,
        classes: 23,
        revenue: 34200
      },
      changes: {
        students: '+15.8%',
        teachers: '+1.2%',
        classes: '+0.9%',
        revenue: '-1.8%'
      },
      activities: [
        { id: '3-1', type: 'payment', message: 'Monthly fees collected - South Branch', time: '30 minutes ago', icon: DollarSign, color: 'green' as const },
        { id: '3-2', type: 'enrollment', message: 'Transfer student joined Grade 9-C (South)', time: '2 hours ago', icon: Users, color: 'blue' as const },
        { id: '3-3', type: 'exam', message: 'Chemistry lab test - South Branch', time: '4 hours ago', icon: Award, color: 'purple' as const }
      ],
      events: [
        { id: '3-1', title: 'South Branch Art Exhibition', date: 'Oct 14, 2024', time: '2:00 PM', type: 'event' as const },
        { id: '3-2', title: 'South Branch Faculty Meeting', date: 'Oct 16, 2024', time: '4:00 PM', type: 'meeting' as const }
      ]
    }
  };

  // Calculate aggregated data for all branches
  const aggregatedData = useMemo(() => {
    const branches = Object.values(branchData);
    return {
      stats: {
        students: branches.reduce((sum, branch) => sum + branch.stats.students, 0),
        teachers: branches.reduce((sum, branch) => sum + branch.stats.teachers, 0),
        classes: branches.reduce((sum, branch) => sum + branch.stats.classes, 0),
        revenue: branches.reduce((sum, branch) => sum + branch.stats.revenue, 0)
      },
      activities: branches.flatMap(branch => branch.activities).slice(0, 4) as ActivityItem[],
      events: branches.flatMap(branch => branch.events).slice(0, 3) as UpcomingEvent[]
    };
  }, []);

  // Get current data based on selected branch
  const getCurrentData = (): {
    stats: { students: number; teachers: number; classes: number; revenue: number };
    changes: { students: string; teachers: string; classes: string; revenue: string };
    activities: ActivityItem[];
    events: UpcomingEvent[];
  } => {
    if (isAllBranchesSelected) {
      return {
        ...aggregatedData,
        changes: {
          students: '+12.1%',
          teachers: '+3.0%',
          classes: '+2.1%',
          revenue: '+3.8%'
        }
      };
    } else {
      const branchId = currentBranch?.id;
      return branchData[branchId as keyof typeof branchData] || branchData['1'];
    }
  };

  const currentData = getCurrentData();

  // Stats configuration with dynamic data
  const stats = [
    {
      title: isAllBranchesSelected ? 'Total Students' : 'Branch Students',
      value: currentData.stats.students.toLocaleString(),
      change: currentData.changes.students,
      changeType: currentData.changes.students.includes('+') ? 'increase' as const : 'decrease' as const,
      icon: Users,
      color: 'blue' as const,
    },
    {
      title: isAllBranchesSelected ? 'Total Teachers' : 'Branch Teachers',
      value: currentData.stats.teachers.toString(),
      change: currentData.changes.teachers,
      changeType: currentData.changes.teachers.includes('+') ? 'increase' as const : 'decrease' as const,
      icon: GraduationCap,
      color: 'green' as const,
    },
    {
      title: isAllBranchesSelected ? 'Total Classes' : 'Branch Classes',
      value: currentData.stats.classes.toString(),
      change: currentData.changes.classes,
      changeType: currentData.changes.classes.includes('+') ? 'increase' as const : 'decrease' as const,
      icon: BookOpen,
      color: 'purple' as const,
    },
    {
      title: isAllBranchesSelected ? 'Total Revenue' : 'Branch Revenue',
      value: `$${currentData.stats.revenue.toLocaleString()}`,
      change: currentData.changes.revenue,
      changeType: currentData.changes.revenue.includes('+') ? 'increase' as const : 'decrease' as const,
      icon: DollarSign,
      color: 'orange' as const,
    },
  ];

  const recentActivities: ActivityItem[] = currentData.activities;

  const upcomingEvents: UpcomingEvent[] = currentData.events;

  return (
    <div className="space-y-8">
      {/* Branch Status Banner */}
      <div className="animate-fade-in-up">
        <div className={`relative overflow-hidden rounded-2xl border backdrop-blur-glass p-6 ${
          isAllBranchesSelected
            ? 'bg-gradient-to-r from-purple-50/80 to-indigo-50/80 border-purple-200/60'
            : 'bg-gradient-to-r from-blue-50/80 to-cyan-50/80 border-blue-200/60'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className={`p-3 rounded-xl ${
                isAllBranchesSelected
                  ? 'bg-gradient-to-r from-purple-500 to-indigo-500'
                  : 'bg-gradient-to-r from-blue-500 to-cyan-500'
              }`}>
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {isAllBranchesSelected ? 'Consolidated Dashboard' : `${currentBranch?.name} Dashboard`}
                </h2>
                <p className="text-sm text-slate-600">
                  {isAllBranchesSelected
                    ? `Viewing combined data from all ${branches.filter(b => b.id !== 'all').length} branches`
                    : `Branch-specific metrics and activities for ${currentBranch?.location}`
                  }
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500 mb-1">Last Updated</p>
              <p className="text-sm font-medium text-slate-700">Just now</p>
            </div>
          </div>

          {/* Animated background pattern */}
          <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 opacity-10">
            <div className={`w-full h-full rounded-full ${
              isAllBranchesSelected
                ? 'bg-gradient-to-br from-purple-400 to-indigo-400'
                : 'bg-gradient-to-br from-blue-400 to-cyan-400'
            } animate-pulse`}></div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard
            key={stat.title}
            {...stat}
            index={index}
            branchContext={isAllBranchesSelected ? 'All Branches' : currentBranch?.name}
          />
        ))}
      </div>

      {/* Secondary Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityCard
          activities={recentActivities}
          branchName={currentBranch?.name}
          isAllBranches={isAllBranchesSelected}
        />
        <EventsCard
          events={upcomingEvents}
          branchName={currentBranch?.name}
          isAllBranches={isAllBranchesSelected}
        />
      </div>

      {/* Quick Actions */}
      <QuickActionsCard />
    </div>
  );
};