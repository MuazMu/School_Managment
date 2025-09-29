import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/Button';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  BookOpen,
  Award,
  Target,
  Clock,
  AlertCircle,
  CheckCircle,
  Eye,
  Download,
  Filter
} from 'lucide-react';

interface ClassAnalyticsProps {
  classData: any;
}

interface AnalyticsData {
  attendance: {
    overall: number;
    trend: 'up' | 'down' | 'stable';
    weeklyData: Array<{ week: string; rate: number }>;
  };
  performance: {
    overall: number;
    trend: 'up' | 'down' | 'stable';
    subjects: Array<{ subject: string; average: number; change: number }>;
  };
  engagement: {
    participation: number;
    assignments: number;
    submissions: number;
  };
  insights: Array<{
    type: 'positive' | 'warning' | 'info';
    title: string;
    description: string;
  }>;
}

const MOCK_ANALYTICS: AnalyticsData = {
  attendance: {
    overall: 87.5,
    trend: 'up',
    weeklyData: [
      { week: 'Week 1', rate: 85 },
      { week: 'Week 2', rate: 88 },
      { week: 'Week 3', rate: 87 },
      { week: 'Week 4', rate: 90 }
    ]
  },
  performance: {
    overall: 78.3,
    trend: 'up',
    subjects: [
      { subject: 'Mathematics', average: 82, change: +3.5 },
      { subject: 'English', average: 76, change: +1.2 },
      { subject: 'Science', average: 80, change: -0.8 },
      { subject: 'History', average: 75, change: +2.1 }
    ]
  },
  engagement: {
    participation: 92.1,
    assignments: 88.7,
    submissions: 94.3
  },
  insights: [
    {
      type: 'positive',
      title: 'Excellent Attendance',
      description: 'Class attendance has improved by 5% over the last month'
    },
    {
      type: 'warning',
      title: 'Science Performance Dip',
      description: 'Science scores have decreased slightly, consider additional support'
    },
    {
      type: 'info',
      title: 'High Engagement',
      description: 'Student participation is above average for this grade level'
    }
  ]
};

export const ClassAnalytics: React.FC<ClassAnalyticsProps> = ({ classData }) => {
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'semester'>('month');
  const [activeTab, setActiveTab] = useState<'overview' | 'attendance' | 'performance' | 'engagement'>('overview');

  // Fetch analytics data
  const { data: analytics = MOCK_ANALYTICS, isLoading } = useQuery<AnalyticsData>({
    queryKey: ['class-analytics', classData?.id, timeframe],
    queryFn: async () => {
      if (!classData?.id) return MOCK_ANALYTICS;

      // Mock API call - in real app, this would fetch from backend
      return MOCK_ANALYTICS;
    },
    enabled: !!classData?.id
  });

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-emerald-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <BarChart3 className="h-4 w-4 text-slate-600" />;
    }
  };

  const getInsightIcon = (type: 'positive' | 'warning' | 'info') => {
    switch (type) {
      case 'positive':
        return <CheckCircle className="h-5 w-5 text-emerald-600" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-amber-600" />;
      default:
        return <Eye className="h-5 w-5 text-blue-600" />;
    }
  };

  const getInsightColor = (type: 'positive' | 'warning' | 'info') => {
    switch (type) {
      case 'positive':
        return 'from-emerald-50/80 to-green-50/80 border-emerald-200/50';
      case 'warning':
        return 'from-amber-50/80 to-yellow-50/80 border-amber-200/50';
      default:
        return 'from-blue-50/80 to-indigo-50/80 border-blue-200/50';
    }
  };

  if (!classData) {
    return (
      <div className="relative">
        <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
        <Card className="relative bg-transparent border-0 shadow-none">
          <CardContent className="p-12 text-center">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-100 to-gray-100 border border-slate-200/50 inline-flex mb-6">
              <BarChart3 className="h-12 w-12 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">Select a Class</h3>
            <p className="text-slate-600 max-w-md mx-auto">
              Choose a class to view detailed analytics and performance insights
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="relative">
        <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/8 via-indigo-500/8 to-blue-500/8 rounded-3xl pointer-events-none"></div>

        <Card className="relative bg-transparent border-0 shadow-none">
          <CardHeader className="p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-100 to-indigo-100 border border-purple-200/50 shadow-premium">
                  <BarChart3 className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold bg-gradient-to-r from-slate-900 via-purple-800 to-indigo-900 bg-clip-text text-transparent">
                    {classData.class_name} Analytics
                  </CardTitle>
                  <p className="text-lg text-slate-600 font-medium">Comprehensive performance insights</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value as any)}
                  className="px-4 py-2 bg-white/60 backdrop-blur-sm border border-white/40 rounded-xl text-sm font-medium text-slate-700 focus:bg-white/80 focus:border-purple-300 transition-all duration-normal"
                >
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="semester">This Semester</option>
                </select>

                <Button className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold px-6 rounded-xl shadow-premium hover:shadow-glow-purple hover:scale-105 transition-all duration-normal border-0">
                  <Download className="h-4 w-4 mr-2" />
                  Export Report
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Tab Navigation */}
      <div className="relative">
        <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium"></div>
        <div className="relative p-2">
          <div className="flex gap-2">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'attendance', label: 'Attendance', icon: Users },
              { id: 'performance', label: 'Performance', icon: Award },
              { id: 'engagement', label: 'Engagement', icon: Target }
            ].map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? 'default' : 'ghost'}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all duration-normal ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-premium'
                    : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Content based on active tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Key Metrics */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Attendance Metric */}
              <div className="relative animate-fade-in-up">
                <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium"></div>
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/80 to-green-50/80 rounded-2xl pointer-events-none"></div>

                <div className="relative p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm">Attendance Rate</h3>
                    <div className="p-2 rounded-xl bg-emerald-100 border border-emerald-200">
                      <Users className="h-4 w-4 text-emerald-600" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900">
                      {analytics.attendance.overall}%
                    </span>
                    {getTrendIcon(analytics.attendance.trend)}
                  </div>
                  <Progress value={analytics.attendance.overall} className="h-2" />
                </div>
              </div>

              {/* Performance Metric */}
              <div className="relative animate-fade-in-up" style={{ animationDelay: '100ms', animationFillMode: 'both' }}>
                <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium"></div>
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 to-indigo-50/80 rounded-2xl pointer-events-none"></div>

                <div className="relative p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm">Performance</h3>
                    <div className="p-2 rounded-xl bg-blue-100 border border-blue-200">
                      <Award className="h-4 w-4 text-blue-600" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900">
                      {analytics.performance.overall}%
                    </span>
                    {getTrendIcon(analytics.performance.trend)}
                  </div>
                  <Progress value={analytics.performance.overall} className="h-2" />
                </div>
              </div>

              {/* Engagement Metric */}
              <div className="relative animate-fade-in-up" style={{ animationDelay: '200ms', animationFillMode: 'both' }}>
                <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium"></div>
                <div className="absolute inset-0 bg-gradient-to-br from-purple-50/80 to-indigo-50/80 rounded-2xl pointer-events-none"></div>

                <div className="relative p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm">Engagement</h3>
                    <div className="p-2 rounded-xl bg-purple-100 border border-purple-200">
                      <Target className="h-4 w-4 text-purple-600" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900">
                      {analytics.engagement.participation}%
                    </span>
                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                  </div>
                  <Progress value={analytics.engagement.participation} className="h-2" />
                </div>
              </div>
            </div>

            {/* Subject Performance */}
            <div className="relative">
              <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium"></div>
              <div className="absolute inset-0 bg-gradient-to-br from-slate-50/80 to-gray-50/80 rounded-2xl pointer-events-none"></div>

              <Card className="relative bg-transparent border-0 shadow-none">
                <CardHeader className="p-6">
                  <CardTitle className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-slate-100 to-gray-100 border border-slate-200/50">
                      <BookOpen className="h-5 w-5 text-slate-600" />
                    </div>
                    <span className="text-xl font-bold text-slate-900">Subject Performance</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-6 pb-6">
                  <div className="space-y-4">
                    {analytics.performance.subjects.map((subject, index) => (
                      <div
                        key={subject.subject}
                        className="flex items-center justify-between p-4 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl animate-fade-in-up"
                        style={{
                          animationDelay: `${index * 100}ms`,
                          animationFillMode: 'both'
                        }}
                      >
                        <div>
                          <h4 className="font-semibold text-slate-900">{subject.subject}</h4>
                          <p className="text-sm text-slate-600">Average: {subject.average}%</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className={`flex items-center gap-1 text-xs font-semibold ${
                            subject.change >= 0 ? 'text-emerald-600' : 'text-red-600'
                          }`}>
                            {subject.change >= 0 ? '↗' : '↘'}
                            {Math.abs(subject.change).toFixed(1)}%
                          </div>
                          <Progress value={subject.average} className="w-20 h-2" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Insights Panel */}
          <div className="relative">
            <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium"></div>
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/80 to-purple-50/80 rounded-2xl pointer-events-none"></div>

            <Card className="relative bg-transparent border-0 shadow-none">
              <CardHeader className="p-6">
                <CardTitle className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-100 to-purple-100 border border-indigo-200/50">
                    <Eye className="h-5 w-5 text-indigo-600" />
                  </div>
                  <span className="text-xl font-bold bg-gradient-to-r from-slate-900 via-indigo-800 to-purple-900 bg-clip-text text-transparent">
                    Key Insights
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6 pb-6">
                <div className="space-y-4">
                  {analytics.insights.map((insight, index) => (
                    <div
                      key={index}
                      className={`relative p-4 rounded-xl animate-fade-in-up`}
                      style={{
                        animationDelay: `${index * 150}ms`,
                        animationFillMode: 'both'
                      }}
                    >
                      <div className={`absolute inset-0 bg-gradient-to-br ${getInsightColor(insight.type)} rounded-xl`}></div>
                      <div className="relative">
                        <div className="flex items-start gap-3">
                          {getInsightIcon(insight.type)}
                          <div>
                            <h4 className="font-semibold text-slate-900 mb-1">{insight.title}</h4>
                            <p className="text-sm text-slate-600">{insight.description}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Other tab content would go here */}
      {activeTab === 'attendance' && (
        <div className="relative">
          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
          <Card className="relative bg-transparent border-0 shadow-none">
            <CardContent className="p-12 text-center">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-100 to-green-100 border border-emerald-200/50 inline-flex mb-6">
                <Users className="h-12 w-12 text-emerald-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-800 mb-2">Attendance Analytics</h3>
              <p className="text-slate-600 max-w-md mx-auto">
                Detailed attendance tracking and trends will be displayed here
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="relative">
          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
          <Card className="relative bg-transparent border-0 shadow-none">
            <CardContent className="p-12 text-center">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200/50 inline-flex mb-6">
                <Award className="h-12 w-12 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-800 mb-2">Performance Analytics</h3>
              <p className="text-slate-600 max-w-md mx-auto">
                Academic performance metrics and detailed analysis will be shown here
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'engagement' && (
        <div className="relative">
          <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
          <Card className="relative bg-transparent border-0 shadow-none">
            <CardContent className="p-12 text-center">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-100 to-indigo-100 border border-purple-200/50 inline-flex mb-6">
                <Target className="h-12 w-12 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-800 mb-2">Engagement Analytics</h3>
              <p className="text-slate-600 max-w-md mx-auto">
                Student engagement metrics and participation analysis will be displayed here
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ClassAnalytics;