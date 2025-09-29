import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/Badge';
// DateRangePicker component would be imported here when available
// import { DateRangePicker } from '@/components/ui/date-range-picker';
// import { DateRange } from 'react-day-picker';
import {
  Calendar,
  Users,
  Clock,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  BarChart3,
  Award,
  UserCheck,
  UserX,
  Download,
  Target,
  Zap
} from 'lucide-react';

interface AttendanceSummary {
  total_students: number;
  average_attendance_rate: number;
  total_absences: number;
  total_late_arrivals: number;
  perfect_attendance: string[];
  concerning_attendance: Array<{
    student_id: string;
    attendance_rate: number;
  }>;
  class_attendance_rates: Record<string, number>;
  daily_trends: Record<string, number>;
  total_records: number;
  date_range: {
    start_date: string;
    end_date: string;
  };
}

interface Class {
  class_id: string;
  class_name: string;
}

export const AttendanceAnalytics: React.FC = () => {
  const [dateRange, setDateRange] = useState<any | undefined>();
  const [selectedClass, setSelectedClass] = useState<string>('all');

  const { data: attendanceSummary, isLoading } = useQuery<AttendanceSummary>({
    queryKey: ['attendance-summary-v2', dateRange, selectedClass],
    queryFn: async () => {
      // This would be replaced with actual API call
      // const response = await fetch('/api/reports/attendance-reports/summary', {
      //   method: 'POST',
      //   body: JSON.stringify({
      //     start_date: dateRange?.from?.toISOString().split('T')[0],
      //     end_date: dateRange?.to?.toISOString().split('T')[0],
      //     class_id: selectedClass !== 'all' ? selectedClass : undefined
      //   })
      // })
      // return response.json()

      // Mock data for now
      return {
        total_students: 1247,
        average_attendance_rate: 94.2,
        total_absences: 189,
        total_late_arrivals: 67,
        perfect_attendance: [
          'STU001', 'STU045', 'STU078', 'STU123', 'STU167',
          'STU234', 'STU289', 'STU345', 'STU456', 'STU567'
        ],
        concerning_attendance: [
          { student_id: 'STU999', attendance_rate: 45.2 },
          { student_id: 'STU888', attendance_rate: 52.8 },
          { student_id: 'STU777', attendance_rate: 61.3 },
          { student_id: 'STU666', attendance_rate: 68.7 },
          { student_id: 'STU555', attendance_rate: 72.1 }
        ],
        class_attendance_rates: {
          'Grade 1A': 96.8,
          'Grade 1B': 95.2,
          'Grade 2A': 94.7,
          'Grade 2B': 93.9,
          'Grade 3A': 94.1,
          'Grade 3B': 92.8,
          'Grade 4A': 93.5,
          'Grade 4B': 94.3,
          'Grade 5A': 91.7,
          'Grade 5B': 92.4
        },
        daily_trends: {
          Monday: 95.6,
          Tuesday: 96.2,
          Wednesday: 94.8,
          Thursday: 93.7,
          Friday: 91.2
        },
        total_records: 24835,
        date_range: {
          start_date: '2024-01-01',
          end_date: '2024-12-31'
        }
      };
    },
  });

  const { data: classes = [] } = useQuery<Class[]>({
    queryKey: ['classes-list'],
    queryFn: async () => {
      // This would be replaced with actual API call
      // const response = await fetch('/api/classes')
      // return response.json()

      // Mock data for now
      return [
        { class_id: 'grade1a', class_name: 'Grade 1A' },
        { class_id: 'grade1b', class_name: 'Grade 1B' },
        { class_id: 'grade2a', class_name: 'Grade 2A' },
        { class_id: 'grade2b', class_name: 'Grade 2B' },
        { class_id: 'grade3a', class_name: 'Grade 3A' },
        { class_id: 'grade3b', class_name: 'Grade 3B' }
      ];
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading attendance analytics...</div>;
  }

  const getAttendanceColor = (rate: number) => {
    if (rate >= 95) return 'text-green-600 bg-green-50 border-green-200';
    if (rate >= 90) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (rate >= 85) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (rate >= 75) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getProgressBarColor = (rate: number) => {
    if (rate >= 95) return 'bg-green-500';
    if (rate >= 90) return 'bg-blue-500';
    if (rate >= 85) return 'bg-yellow-500';
    if (rate >= 75) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const formatDateRange = () => {
    if (attendanceSummary?.date_range) {
      const start = new Date(attendanceSummary.date_range.start_date).toLocaleDateString();
      const end = new Date(attendanceSummary.date_range.end_date).toLocaleDateString();
      return `${start} - ${end}`;
    }
    return 'All time';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Attendance Analytics</h2>
          <p className="text-muted-foreground">
            Comprehensive attendance analysis and insights • {formatDateRange()}
          </p>
        </div>

        <Button>
          <Download className="h-4 w-4 mr-2" />
          Export Report
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        {/* We'll use a placeholder for DateRangePicker since it may not be available */}
        <div className="w-72 p-2 border rounded-md bg-white">
          <span className="text-sm text-gray-500">Date Range Picker (Placeholder)</span>
        </div>

        <Select value={selectedClass} onValueChange={setSelectedClass}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {classes.map((classItem) => (
              <SelectItem key={classItem.class_id} value={classItem.class_id}>
                {classItem.class_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Rate</CardTitle>
            <BarChart3 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceSummary?.average_attendance_rate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Average attendance rate</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceSummary?.total_students || 0}</div>
            <p className="text-xs text-muted-foreground">Students tracked</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Absences</CardTitle>
            <UserX className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceSummary?.total_absences || 0}</div>
            <p className="text-xs text-muted-foreground">Total absence records</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Late Arrivals</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceSummary?.total_late_arrivals || 0}</div>
            <p className="text-xs text-muted-foreground">Students arriving late</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Perfect Attendance */}
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Award className="h-5 w-5 mr-2 text-yellow-500" />
              Perfect Attendance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {attendanceSummary?.perfect_attendance && attendanceSummary.perfect_attendance.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-muted-foreground">
                    {attendanceSummary.perfect_attendance.length} students with perfect attendance
                  </p>
                  <Badge variant="outline" className="text-green-600 bg-green-50 border-green-200">
                    Excellent
                  </Badge>
                </div>
                <div className="grid gap-2 max-h-48 overflow-y-auto">
                  {attendanceSummary.perfect_attendance.map((studentId) => (
                    <div key={studentId} className="flex items-center justify-between p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                      <div className="flex items-center">
                        <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                        <span className="text-sm font-medium">{studentId}</span>
                      </div>
                      <Badge variant="outline" className="text-green-600 bg-white border-green-300">
                        100%
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No perfect attendance records for the selected period
              </p>
            )}
          </CardContent>
        </Card>

        {/* Concerning Attendance */}
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-red-600" />
              Needs Attention
            </CardTitle>
          </CardHeader>
          <CardContent>
            {attendanceSummary?.concerning_attendance && attendanceSummary.concerning_attendance.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-muted-foreground">
                    Students with attendance below 75%
                  </p>
                  <Badge variant="outline" className="text-red-600 bg-red-50 border-red-200">
                    Priority
                  </Badge>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {attendanceSummary.concerning_attendance.map((student) => (
                    <div key={student.student_id} className="flex items-center justify-between p-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg border border-red-200">
                      <div className="flex items-center">
                        <AlertTriangle className="h-4 w-4 text-red-600 mr-2" />
                        <span className="text-sm font-medium">{student.student_id}</span>
                      </div>
                      <Badge variant="outline" className="text-red-600 bg-white border-red-300">
                        {student.attendance_rate}%
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No concerning attendance patterns detected
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Class Performance */}
      <Card className="hover:shadow-lg transition-all duration-300">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Class Attendance Rates
          </CardTitle>
        </CardHeader>
        <CardContent>
          {attendanceSummary?.class_attendance_rates && Object.keys(attendanceSummary.class_attendance_rates).length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Object.entries(attendanceSummary.class_attendance_rates).map(([classId, rate]) => {
                return (
                  <div key={classId} className={`p-4 rounded-xl border transition-all duration-300 hover:shadow-md ${getAttendanceColor(rate)}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-semibold">{classId}</span>
                      <Badge variant="outline" className="bg-white">
                        {rate}%
                      </Badge>
                    </div>
                    <div className="w-full bg-white/50 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${getProgressBarColor(rate)} transition-all duration-500`}
                        style={{ width: `${Math.min(rate, 100)}%` }}
                      ></div>
                    </div>
                    <div className="mt-2 text-xs opacity-75">
                      {rate >= 95 ? 'Excellent' : rate >= 90 ? 'Good' : rate >= 85 ? 'Fair' : 'Needs Improvement'}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No class attendance data available
            </p>
          )}
        </CardContent>
      </Card>

      {/* Daily Trends */}
      <Card className="hover:shadow-lg transition-all duration-300">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Daily Attendance Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          {attendanceSummary?.daily_trends && Object.keys(attendanceSummary.daily_trends).length > 0 ? (
            <div className="space-y-4">
              {Object.entries(attendanceSummary.daily_trends).map(([day, rate]) => (
                <div key={day} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium w-20">{day}</span>
                    <Badge variant="outline" className={getAttendanceColor(rate)}>
                      {rate}%
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className={`h-4 rounded-full ${getProgressBarColor(rate)} transition-all duration-500`}
                      style={{ width: `${Math.min(rate, 100)}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No daily trend data available
            </p>
          )}

          <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <Zap className="w-5 h-5 text-blue-600 mt-0.5" />
              </div>
              <div>
                <h4 className="font-medium text-blue-900 mb-1">Weekly Pattern Insight</h4>
                <p className="text-sm text-blue-700">
                  <strong>Friday</strong> typically shows lower attendance rates at{' '}
                  <strong>{attendanceSummary?.daily_trends.Friday}%</strong>. Consider implementing
                  engagement activities or reviewing scheduling for end-of-week classes to improve attendance.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <Card className="bg-gradient-to-r from-slate-50 to-gray-50 border-gray-200 hover:shadow-lg transition-all duration-300">
        <CardHeader>
          <CardTitle className="flex items-center text-gray-900">
            <Target className="h-5 w-5 mr-2" />
            Attendance Summary Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="text-center p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="text-2xl font-bold text-gray-900">{attendanceSummary?.total_records || 0}</div>
              <p className="text-sm text-gray-600 mt-1">Total Attendance Records</p>
            </div>

            <div className="text-center p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="text-2xl font-bold text-green-600">
                {attendanceSummary ?
                  Math.round((attendanceSummary.total_records - attendanceSummary.total_absences) / attendanceSummary.total_records * 100) || 0
                  : 0}%
              </div>
              <p className="text-sm text-gray-600 mt-1">Present Rate</p>
            </div>

            <div className="text-center p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="text-2xl font-bold text-orange-600">
                {attendanceSummary ?
                  (attendanceSummary.total_late_arrivals / Math.max(attendanceSummary.total_records, 1) * 100).toFixed(1)
                  : 0}%
              </div>
              <p className="text-sm text-gray-600 mt-1">Late Arrival Rate</p>
            </div>

            <div className="text-center p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="text-2xl font-bold text-yellow-600">
                {attendanceSummary?.perfect_attendance.length || 0}
              </div>
              <p className="text-sm text-gray-600 mt-1">Perfect Attendance</p>
            </div>
          </div>

          <div className="mt-6 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <TrendingUp className="w-5 h-5 text-green-600 mt-0.5" />
              </div>
              <div>
                <h4 className="font-medium text-green-900 mb-1">Overall Performance</h4>
                <p className="text-sm text-green-700">
                  The school maintains an excellent attendance rate of{' '}
                  <strong>{attendanceSummary?.average_attendance_rate.toFixed(1)}%</strong>, which is above
                  the recommended 90% threshold. Continue monitoring students with concerning attendance patterns
                  and implement targeted interventions as needed.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};