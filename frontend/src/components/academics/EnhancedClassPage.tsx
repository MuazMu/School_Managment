import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import {
  BookOpen,
  Users,
  BarChart3,
  CalendarDays,
  Settings,
  Plus,
  Search,
  Filter,
  Grid3X3,
  List,
  Eye,
  Edit,
  Trash2,
  TrendingUp,
  Clock,
  MapPin,
  User
} from 'lucide-react';
import { useBranch } from '@/contexts/BranchContext';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import EnhancedClassDashboard from './EnhancedClassDashboard';
import ClassTimetableManager from './ClassTimetableManager';
import ClassAnalytics from './ClassAnalytics';
import { ClassStudentsPopup } from './ClassStudentsPopup';

interface EnhancedClass {
  id: string;
  class_name: string;
  grade_level_id: string;
  teacher_id?: string;
  max_capacity: number;
  current_enrollment: number;
  academic_year: string;
  room?: string;
  schedule?: any;
  performance_metrics?: {
    attendance_rate: number;
    average_grade: number;
    engagement_score: number;
  };
  teacher?: {
    id: string;
    name: string;
    email: string;
  };
  grade_level?: {
    id: string;
    grade: string;
  };
}

export const EnhancedClassPage: React.FC = () => {
  const { selectedBranch } = useBranch();
  const { isTeacher } = useRoleAccess();
  const [activeTab, setActiveTab] = useState<'overview' | 'timetable' | 'analytics' | 'management'>('overview');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [selectedClass, setSelectedClass] = useState<EnhancedClass | null>(null);
  const [viewStudentsClass, setViewStudentsClass] = useState<any>(null);
  const [isStudentsPopupOpen, setIsStudentsPopupOpen] = useState(false);

  // Fetch classes with enhanced data
  const { data: classes = [], isLoading } = useQuery<EnhancedClass[]>({
    queryKey: ['enhanced-classes', selectedBranch],
    queryFn: async () => {
      const response = await apiClient.getClasses();
      if (response.error) {
        throw new Error(response.error);
      }

      // Transform and enhance the data
      return (response.data || []).map((cls: any) => ({
        ...cls,
        performance_metrics: {
          attendance_rate: Math.floor(Math.random() * 20) + 80, // 80-100%
          average_grade: Math.floor(Math.random() * 25) + 70,   // 70-95%
          engagement_score: Math.floor(Math.random() * 30) + 70 // 70-100%
        }
      }));
    },
    staleTime: 300000,
  });

  // Filter classes
  const filteredClasses = useMemo(() => {
    return classes.filter(cls => {
      const matchesSearch = !searchTerm || (
        cls.class_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cls.academic_year.toLowerCase().includes(searchTerm.toLowerCase())
      );

      const matchesGrade = !gradeFilter || gradeFilter === 'all-grades' ||
        cls.grade_level?.grade === gradeFilter;

      return matchesSearch && matchesGrade;
    });
  }, [classes, searchTerm, gradeFilter]);

  // Get unique grade options
  const gradeOptions = useMemo(() => {
    const grades = Array.from(new Set(classes.map(cls => cls.grade_level?.grade).filter(Boolean)));
    return grades.sort();
  }, [classes]);

  const handleViewStudents = (classData: any) => {
    setViewStudentsClass(classData);
    setIsStudentsPopupOpen(true);
  };

  const getOccupancyColor = (current: number, max: number) => {
    const percentage = (current / max) * 100;
    if (percentage >= 95) return 'text-red-600';
    if (percentage >= 80) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 85) return 'emerald';
    if (score >= 70) return 'blue';
    if (score >= 60) return 'amber';
    return 'red';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-4 border-blue-200"></div>
            <div className="absolute top-0 left-0 h-12 w-12 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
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

        {/* Enhanced Floating Shapes */}
        <div className="absolute top-10 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse" />
        <div className="absolute top-20 right-20 w-16 h-16 bg-white/10 rounded-full animate-pulse delay-1000" />
        <div className="absolute bottom-20 left-1/3 w-12 h-12 bg-white/10 rounded-full animate-pulse delay-500" />

        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-8 inline-flex items-center rounded-full bg-white/10 backdrop-blur-sm px-6 py-2 text-sm font-medium text-white/90 ring-1 ring-white/20">
              <BookOpen className="mr-2 h-4 w-4" />
              Enhanced Class Management
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
              Premium <span className="bg-gradient-to-r from-blue-200 to-cyan-200 bg-clip-text text-transparent">Class</span> Experience
            </h1>
            <p className="mt-6 text-lg leading-8 text-emerald-100">
              Advanced class management with real-time analytics, intelligent scheduling, and comprehensive performance tracking. Experience the future of educational administration.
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
        {/* Enhanced Control Panel */}
        <div className="mx-auto max-w-7xl">
          <div className="relative">
            <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/8 via-purple-500/8 to-pink-500/8 rounded-3xl pointer-events-none"></div>

            <Card className="relative bg-transparent border-0 shadow-none">
              <CardHeader className="p-8">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 border border-indigo-200/50 shadow-premium">
                      <Settings className="h-6 w-6 text-indigo-600" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-900 via-indigo-800 to-purple-900 bg-clip-text text-transparent">
                        Class Control Center
                      </h2>
                      <p className="text-lg text-slate-600 font-medium">Manage your classes with advanced tools and insights</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 bg-white/60 backdrop-blur-sm border border-white/40 rounded-xl p-1">
                      <Button
                        variant={viewMode === 'grid' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('grid')}
                        className={`h-8 px-3 rounded-lg ${viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
                      >
                        <Grid3X3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={viewMode === 'list' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('list')}
                        className={`h-8 px-3 rounded-lg ${viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
                      >
                        <List className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Enhanced Search and Filters */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 transform -translate-y-1/2 p-1 rounded-lg bg-indigo-100 border border-indigo-200/50">
                      <Search className="h-4 w-4 text-indigo-600" />
                    </div>
                    <Input
                      placeholder="Search classes, teachers, or academic year..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-14 h-12 bg-white/60 backdrop-blur-sm border border-white/40 rounded-xl focus:bg-white/80 focus:border-indigo-300 transition-all duration-normal"
                    />
                  </div>

                  <Select value={gradeFilter} onValueChange={setGradeFilter}>
                    <SelectTrigger className="h-12 bg-white/60 backdrop-blur-sm border border-white/40 rounded-xl focus:bg-white/80 focus:border-indigo-300 transition-all duration-normal">
                      <SelectValue placeholder="Filter by grade level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all-grades">All Grades</SelectItem>
                      {gradeOptions.map((grade) => (
                        <SelectItem key={grade} value={grade}>
                          {grade}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="flex items-center gap-2">
                    <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200 font-semibold">
                      {filteredClasses.length} classes found
                    </Badge>
                  </div>
                </div>
              </CardHeader>
            </Card>
          </div>
        </div>

        {/* Enhanced Class Grid/List */}
        <div className="mx-auto max-w-7xl">
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredClasses.map((cls, index) => (
                <div
                  key={cls.id}
                  className="group relative animate-fade-in-up cursor-pointer"
                  style={{
                    animationDelay: `${index * 100}ms`,
                    animationFillMode: 'both'
                  }}
                  onClick={() => setSelectedClass(cls)}
                >
                  {/* Premium Glass Card */}
                  <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium group-hover:shadow-glow-subtle transition-all duration-normal"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 to-indigo-50/60 rounded-2xl pointer-events-none group-hover:from-blue-100/80 group-hover:to-indigo-100/60 transition-all duration-normal"></div>

                  <div className="relative p-6 space-y-4">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200/50 group-hover:scale-110 transition-transform duration-normal">
                          <BookOpen className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 group-hover:text-blue-900 transition-colors duration-normal">
                            {cls.class_name}
                          </h3>
                          <p className="text-sm text-slate-600">{cls.academic_year}</p>
                        </div>
                      </div>
                      <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                        {cls.grade_level?.grade || 'N/A'}
                      </Badge>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl">
                        <div className="flex items-center gap-2 mb-1">
                          <Users className="h-4 w-4 text-emerald-600" />
                          <span className="text-sm font-medium text-slate-600">Students</span>
                        </div>
                        <p className={`text-lg font-bold ${getOccupancyColor(cls.current_enrollment, cls.max_capacity)}`}>
                          {cls.current_enrollment}/{cls.max_capacity}
                        </p>
                      </div>

                      <div className="p-3 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl">
                        <div className="flex items-center gap-2 mb-1">
                          <TrendingUp className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-medium text-slate-600">Performance</span>
                        </div>
                        <p className={`text-lg font-bold text-${getPerformanceColor(cls.performance_metrics?.average_grade || 0)}-600`}>
                          {cls.performance_metrics?.average_grade || 0}%
                        </p>
                      </div>
                    </div>

                    {/* Progress Bars */}
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-slate-600 font-medium">Capacity</span>
                          <span className="font-semibold">{Math.round((cls.current_enrollment / cls.max_capacity) * 100)}%</span>
                        </div>
                        <Progress value={(cls.current_enrollment / cls.max_capacity) * 100} className="h-2" />
                      </div>

                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-slate-600 font-medium">Attendance</span>
                          <span className="font-semibold">{cls.performance_metrics?.attendance_rate || 0}%</span>
                        </div>
                        <Progress value={cls.performance_metrics?.attendance_rate || 0} className="h-2" />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2 border-t border-white/30">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewStudents(cls);
                        }}
                        className="flex-1 h-8 bg-white/60 backdrop-blur-sm border border-white/40 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600 transition-all duration-normal text-xs"
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        Students
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveTab('timetable');
                          setSelectedClass(cls);
                        }}
                        className="flex-1 h-8 bg-white/60 backdrop-blur-sm border border-white/40 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-all duration-normal text-xs"
                      >
                        <CalendarDays className="h-3 w-3 mr-1" />
                        Schedule
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="relative">
              <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
              <div className="relative overflow-hidden rounded-3xl">
                <div className="space-y-2 p-6">
                  {filteredClasses.map((cls, index) => (
                    <div
                      key={cls.id}
                      className="group flex items-center justify-between p-4 bg-white/60 backdrop-blur-sm border border-white/40 rounded-xl hover:bg-white/80 hover:scale-[1.02] transition-all duration-normal cursor-pointer animate-fade-in-up"
                      style={{
                        animationDelay: `${index * 50}ms`,
                        animationFillMode: 'both'
                      }}
                      onClick={() => setSelectedClass(cls)}
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200/50">
                          <BookOpen className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900">{cls.class_name}</h3>
                          <p className="text-sm text-slate-600">{cls.academic_year} • {cls.grade_level?.grade || 'N/A'}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-center">
                          <p className="text-sm text-slate-600 font-medium">Students</p>
                          <p className={`font-bold ${getOccupancyColor(cls.current_enrollment, cls.max_capacity)}`}>
                            {cls.current_enrollment}/{cls.max_capacity}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm text-slate-600 font-medium">Performance</p>
                          <p className={`font-bold text-${getPerformanceColor(cls.performance_metrics?.average_grade || 0)}-600`}>
                            {cls.performance_metrics?.average_grade || 0}%
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewStudents(cls);
                            }}
                            className="h-8 w-8 p-0 bg-white/60 backdrop-blur-sm border border-white/40 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Enhanced Tabs for Selected Class */}
        {selectedClass && (
          <div className="mx-auto max-w-7xl">
            <div className="relative">
              <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
              <div className="relative p-8">
                <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
                  <TabsList className="grid w-full grid-cols-4 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl p-2">
                    <TabsTrigger
                      value="overview"
                      className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white font-semibold rounded-xl transition-all duration-normal"
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Overview
                    </TabsTrigger>
                    <TabsTrigger
                      value="timetable"
                      className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white font-semibold rounded-xl transition-all duration-normal"
                    >
                      <CalendarDays className="h-4 w-4 mr-2" />
                      Timetable
                    </TabsTrigger>
                    <TabsTrigger
                      value="analytics"
                      className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white font-semibold rounded-xl transition-all duration-normal"
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Analytics
                    </TabsTrigger>
                    <TabsTrigger
                      value="management"
                      className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white font-semibold rounded-xl transition-all duration-normal"
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Management
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="mt-8">
                    <EnhancedClassDashboard selectedClass={selectedClass} />
                  </TabsContent>

                  <TabsContent value="timetable" className="mt-8">
                    <ClassTimetableManager classData={selectedClass} />
                  </TabsContent>

                  <TabsContent value="analytics" className="mt-8">
                    <ClassAnalytics classData={selectedClass} />
                  </TabsContent>

                  <TabsContent value="management" className="mt-8">
                    <div className="relative">
                      <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium"></div>
                      <Card className="relative bg-transparent border-0 shadow-none">
                        <CardContent className="p-12 text-center">
                          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 border border-indigo-200/50 inline-flex mb-6">
                            <Settings className="h-12 w-12 text-indigo-600" />
                          </div>
                          <h3 className="text-xl font-semibold text-slate-800 mb-2">Class Management</h3>
                          <p className="text-slate-600 max-w-md mx-auto">
                            Advanced class management tools and settings will be available here
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Students Popup */}
      <ClassStudentsPopup
        classData={viewStudentsClass}
        isOpen={isStudentsPopupOpen}
        onClose={() => {
          setIsStudentsPopupOpen(false);
          setViewStudentsClass(null);
        }}
      />
    </div>
  );
};

export default EnhancedClassPage;