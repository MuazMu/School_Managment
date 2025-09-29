import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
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

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  changeType = 'neutral',
  icon: Icon,
  color,
  index = 0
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
            <p className="text-sm font-medium text-slate-600 mb-1">{title}</p>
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

const ActivityCard: React.FC<{ activities: ActivityItem[] }> = ({ activities }) => {
  return (
    <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-slate-900 flex items-center">
          <Bell className="h-5 w-5 text-blue-600 mr-2" />
          Recent Activities
        </h3>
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

const EventsCard: React.FC<{ events: UpcomingEvent[] }> = ({ events }) => {
  return (
    <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-slate-900 flex items-center">
          <Calendar className="h-5 w-5 text-purple-600 mr-2" />
          Upcoming Events
        </h3>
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

  // Sample data - replace with real data from your API
  const stats = [
    {
      title: 'Total Students',
      value: '2,847',
      change: '+12.5%',
      changeType: 'increase' as const,
      icon: Users,
      color: 'blue' as const,
    },
    {
      title: 'Active Teachers',
      value: '184',
      change: '+3.2%',
      changeType: 'increase' as const,
      icon: GraduationCap,
      color: 'green' as const,
    },
    {
      title: 'Classes Running',
      value: '96',
      change: '+2.1%',
      changeType: 'increase' as const,
      icon: BookOpen,
      color: 'purple' as const,
    },
    {
      title: 'Monthly Revenue',
      value: '$124,500',
      change: '-2.3%',
      changeType: 'decrease' as const,
      icon: DollarSign,
      color: 'orange' as const,
    },
  ];

  const recentActivities: ActivityItem[] = [
    {
      id: '1',
      type: 'enrollment',
      message: 'New student enrolled in Grade 10-A',
      time: '2 minutes ago',
      icon: Users,
      color: 'blue',
    },
    {
      id: '2',
      type: 'payment',
      message: 'Fee payment received from John Smith',
      time: '15 minutes ago',
      icon: DollarSign,
      color: 'green',
    },
    {
      id: '3',
      type: 'exam',
      message: 'Mathematics exam scheduled for Grade 9',
      time: '1 hour ago',
      icon: Award,
      color: 'purple',
    },
    {
      id: '4',
      type: 'attendance',
      message: 'Attendance marked for all morning classes',
      time: '2 hours ago',
      icon: Clock,
      color: 'orange',
    },
  ];

  const upcomingEvents: UpcomingEvent[] = [
    {
      id: '1',
      title: 'Parent-Teacher Meeting',
      date: 'Tomorrow',
      time: '9:00 AM',
      type: 'meeting',
    },
    {
      id: '2',
      title: 'Science Exhibition',
      date: 'Oct 15, 2024',
      time: '10:00 AM',
      type: 'event',
    },
    {
      id: '3',
      title: 'Mid-term Examinations',
      date: 'Oct 20, 2024',
      time: 'All Day',
      type: 'exam',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard
            key={stat.title}
            {...stat}
            index={index}
          />
        ))}
      </div>

      {/* Secondary Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityCard activities={recentActivities} />
        <EventsCard events={upcomingEvents} />
      </div>

      {/* Quick Actions */}
      <QuickActionsCard />
    </div>
  );
};