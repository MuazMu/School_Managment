import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Search,
  Plus,
  Clock,
  Calendar,
  Settings,
  Play,
  Pause,
  Edit,
  Trash2,
  Mail,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  Zap,
  Users,
  FileText
} from 'lucide-react';
// Simple toast replacement - replace with actual sonner implementation
const toast = {
  success: (message: string) => console.log('✅ Success:', message),
  error: (message: string) => console.log('❌ Error:', message),
};

interface ReportSchedule {
  id: string;
  schedule_name: string;
  report_type: string;
  schedule_code: string;
  frequency: string;
  next_run_date: string;
  is_active: boolean;
  email_recipients: string[];
  parameters: any;
  created_at: string;
  last_run: string | null;
  status: string;
  run_count: number;
  template_id?: string;
}

export const ReportSchedules: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [createForm, setCreateForm] = useState({
    schedule_name: '',
    report_type: '',
    frequency: '',
    email_recipients: '',
    template_id: '',
    auto_send: true,
    include_attachments: true,
    is_active: true,
    description: '',
    run_time: '09:00'
  });

  const queryClient = useQueryClient();

  const { data: schedules = [], isLoading } = useQuery<ReportSchedule[]>({
    queryKey: ['report-schedules', selectedStatus],
    queryFn: async () => {
      // This would be replaced with actual API call
      // const response = await fetch('/api/reports/schedules')
      // return response.json()

      // Mock data for now
      return [
        {
          id: '1',
          schedule_name: 'Weekly Student Progress Reports',
          report_type: 'student_progress',
          schedule_code: 'SCH-STU-001',
          frequency: 'WEEKLY',
          next_run_date: '2024-01-29T09:00:00Z',
          is_active: true,
          email_recipients: ['principal@school.com', 'teachers@school.com'],
          parameters: { format: 'PDF', include_charts: true },
          created_at: '2024-01-15T10:30:00Z',
          last_run: '2024-01-22T09:00:00Z',
          status: 'active',
          run_count: 12,
          template_id: 'tpl-001'
        },
        {
          id: '2',
          schedule_name: 'Monthly Attendance Analytics',
          report_type: 'attendance_analytics',
          schedule_code: 'SCH-ATT-002',
          frequency: 'MONTHLY',
          next_run_date: '2024-02-01T08:00:00Z',
          is_active: true,
          email_recipients: ['admin@school.com', 'hr@school.com'],
          parameters: { format: 'Excel', include_trends: true },
          created_at: '2024-01-10T14:20:00Z',
          last_run: '2024-01-01T08:00:00Z',
          status: 'active',
          run_count: 6,
          template_id: 'tpl-002'
        },
        {
          id: '3',
          schedule_name: 'Daily Attendance Summary',
          report_type: 'attendance',
          schedule_code: 'SCH-ATT-003',
          frequency: 'DAILY',
          next_run_date: '2024-01-24T07:30:00Z',
          is_active: false,
          email_recipients: ['attendance@school.com'],
          parameters: { format: 'PDF', auto_send: true },
          created_at: '2024-01-08T16:45:00Z',
          last_run: '2024-01-20T07:30:00Z',
          status: 'paused',
          run_count: 45,
          template_id: 'tpl-003'
        },
        {
          id: '4',
          schedule_name: 'Quarterly Financial Report',
          report_type: 'financial',
          schedule_code: 'SCH-FIN-004',
          frequency: 'QUARTERLY',
          next_run_date: '2024-04-01T10:00:00Z',
          is_active: true,
          email_recipients: ['finance@school.com', 'board@school.com'],
          parameters: { format: 'PDF', include_projections: true },
          created_at: '2024-01-05T11:15:00Z',
          last_run: '2024-01-01T10:00:00Z',
          status: 'active',
          run_count: 2,
          template_id: 'tpl-004'
        },
        {
          id: '5',
          schedule_name: 'Academic Performance Review',
          report_type: 'academic_analytics',
          schedule_code: 'SCH-ACD-005',
          frequency: 'MONTHLY',
          next_run_date: '2024-02-15T11:00:00Z',
          is_active: true,
          email_recipients: ['academic@school.com', 'principal@school.com'],
          parameters: { format: 'PDF', detailed: true },
          created_at: '2024-01-02T09:00:00Z',
          last_run: null,
          status: 'error',
          run_count: 0,
          template_id: 'tpl-005'
        }
      ];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (scheduleData: any) => {
      // This would be replaced with actual API call
      // const response = await fetch('/api/reports/schedules', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(scheduleData)
      // })
      // return response.json()

      // Mock response
      return {
        id: Math.random().toString(36).substr(2, 9),
        ...scheduleData,
        schedule_code: `SCH-${scheduleData.report_type.toUpperCase()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
        created_at: new Date().toISOString(),
        last_run: null,
        status: scheduleData.is_active ? 'active' : 'paused',
        run_count: 0,
        next_run_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // Tomorrow
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['report-schedules'] });
      setIsCreateDialogOpen(false);
      setCreateForm({
        schedule_name: '',
        report_type: '',
        frequency: '',
        email_recipients: '',
        template_id: '',
        auto_send: true,
        include_attachments: true,
        is_active: true,
        description: '',
        run_time: '09:00'
      });
      toast.success('Schedule created successfully');
    },
    onError: (error: any) => {
      toast.error('Failed to create schedule');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      // This would be replaced with actual API call
      // const response = await fetch(`/api/reports/schedules/${id}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ is_active })
      // })
      // return response.json()
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['report-schedules'] });
      toast.success('Schedule updated successfully');
    },
    onError: (error: any) => {
      toast.error('Failed to update schedule');
    },
  });

  const deleteSchedule = useMutation({
    mutationFn: async (scheduleId: string) => {
      // This would be replaced with actual API call
      // const response = await fetch(`/api/reports/schedules/${scheduleId}`, {
      //   method: 'DELETE'
      // })
      // return response.json()
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['report-schedules'] });
      toast.success('Schedule deleted successfully');
    },
    onError: (error: any) => {
      toast.error('Failed to delete schedule');
    },
  });

  const filteredSchedules = schedules.filter(schedule => {
    const matchesSearch = schedule.schedule_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         schedule.report_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         schedule.schedule_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || schedule.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  const handleCreateSchedule = () => {
    const scheduleData = {
      schedule_name: createForm.schedule_name,
      report_type: createForm.report_type,
      frequency: createForm.frequency,
      email_recipients: createForm.email_recipients.split(',').map(email => email.trim()).filter(email => email),
      template_id: createForm.template_id || undefined,
      parameters: {
        format: "PDF",
        auto_send: createForm.auto_send,
        include_attachments: createForm.include_attachments,
        run_time: createForm.run_time
      },
      is_active: createForm.is_active
    };
    createMutation.mutate(scheduleData);
  };

  const handleToggleSchedule = (id: string, currentStatus: boolean) => {
    toggleMutation.mutate({ id, is_active: !currentStatus });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'text-green-600 bg-green-50 border-green-200';
      case 'paused': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'error': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return <CheckCircle className="h-4 w-4" />;
      case 'paused': return <Pause className="h-4 w-4" />;
      case 'error': return <AlertCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getFrequencyIcon = (frequency: string) => {
    switch (frequency.toLowerCase()) {
      case 'daily': return <Calendar className="h-4 w-4" />;
      case 'weekly': return <Calendar className="h-4 w-4" />;
      case 'monthly': return <Calendar className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getFrequencyColor = (frequency: string) => {
    switch (frequency.toLowerCase()) {
      case 'daily': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'weekly': return 'text-green-600 bg-green-50 border-green-200';
      case 'monthly': return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'quarterly': return 'text-orange-600 bg-orange-50 border-orange-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading report schedules...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Report Schedules</h2>
          <p className="text-muted-foreground">Automate report generation and distribution</p>
        </div>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Schedule
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Report Schedule</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="schedule_name">Schedule Name</Label>
                  <Input
                    id="schedule_name"
                    value={createForm.schedule_name}
                    onChange={(e) => setCreateForm(prev => ({...prev, schedule_name: e.target.value}))}
                    placeholder="Weekly Student Progress Reports"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="report_type">Report Type</Label>
                  <Select value={createForm.report_type} onValueChange={(value) => setCreateForm(prev => ({...prev, report_type: value}))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select report type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="academic">Academic Performance</SelectItem>
                      <SelectItem value="attendance">Attendance Summary</SelectItem>
                      <SelectItem value="financial">Financial Reports</SelectItem>
                      <SelectItem value="student_progress">Student Progress</SelectItem>
                      <SelectItem value="class_summary">Class Summary</SelectItem>
                      <SelectItem value="academic_analytics">Academic Analytics</SelectItem>
                      <SelectItem value="attendance_analytics">Attendance Analytics</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="frequency">Frequency</Label>
                  <Select value={createForm.frequency} onValueChange={(value) => setCreateForm(prev => ({...prev, frequency: value}))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DAILY">Daily</SelectItem>
                      <SelectItem value="WEEKLY">Weekly</SelectItem>
                      <SelectItem value="MONTHLY">Monthly</SelectItem>
                      <SelectItem value="QUARTERLY">Quarterly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="run_time">Run Time</Label>
                  <Input
                    id="run_time"
                    type="time"
                    value={createForm.run_time}
                    onChange={(e) => setCreateForm(prev => ({...prev, run_time: e.target.value}))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email_recipients">Email Recipients</Label>
                <Input
                  id="email_recipients"
                  value={createForm.email_recipients}
                  onChange={(e) => setCreateForm(prev => ({...prev, email_recipients: e.target.value}))}
                  placeholder="admin@school.com, principal@school.com"
                />
                <p className="text-xs text-muted-foreground">Separate multiple emails with commas</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="template_id">Report Template (Optional)</Label>
                <Select value={createForm.template_id} onValueChange={(value) => setCreateForm(prev => ({...prev, template_id: value}))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Use default template" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Default Template</SelectItem>
                    <SelectItem value="tpl-001">Standard Student Progress</SelectItem>
                    <SelectItem value="tpl-002">Detailed Academic Analysis</SelectItem>
                    <SelectItem value="tpl-003">Attendance Summary</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                <Label className="text-base font-medium">Schedule Options</Label>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="auto_send"
                      checked={createForm.auto_send}
                      onCheckedChange={(checked) => setCreateForm(prev => ({...prev, auto_send: checked}))}
                    />
                    <Label htmlFor="auto_send">Automatically send via email</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="include_attachments"
                      checked={createForm.include_attachments}
                      onCheckedChange={(checked) => setCreateForm(prev => ({...prev, include_attachments: checked}))}
                    />
                    <Label htmlFor="include_attachments">Include report as attachment</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_active"
                      checked={createForm.is_active}
                      onCheckedChange={(checked) => setCreateForm(prev => ({...prev, is_active: checked}))}
                    />
                    <Label htmlFor="is_active">Start immediately</Label>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button onClick={handleCreateSchedule} disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Creating...' : 'Create Schedule'}
                </Button>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4 flex-wrap">
        <div className="flex-1 min-w-64">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search schedules..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="error">Error</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Schedules List */}
      {filteredSchedules.length > 0 ? (
        <div className="space-y-4">
          {filteredSchedules.map((schedule) => (
            <Card key={schedule.id} className="hover:shadow-lg transition-all duration-300">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <CardTitle className="text-lg">{schedule.schedule_name}</CardTitle>
                    <div className="flex gap-2 flex-wrap">
                      <Badge className={getFrequencyColor(schedule.frequency)}>
                        {getFrequencyIcon(schedule.frequency)}
                        <span className="ml-1">{schedule.frequency}</span>
                      </Badge>
                      <Badge variant="outline">{schedule.report_type.replace('_', ' ')}</Badge>
                      <Badge className={getStatusColor(schedule.status)}>
                        {getStatusIcon(schedule.status)}
                        <span className="ml-1 capitalize">{schedule.status}</span>
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleSchedule(schedule.id, schedule.is_active)}
                      disabled={toggleMutation.isPending}
                    >
                      {schedule.is_active ? (
                        <Pause className="h-3 w-3" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                    </Button>
                    <Button size="sm" variant="outline">
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="outline" className="text-red-600 hover:text-red-800" onClick={() => deleteSchedule.mutate(schedule.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-blue-600" />
                      <span className="font-medium">Next Run:</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {new Date(schedule.next_run_date).toLocaleString()}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-green-600" />
                      <span className="font-medium">Last Run:</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {schedule.last_run ? new Date(schedule.last_run).toLocaleString() : 'Never'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-purple-600" />
                      <span className="font-medium">Recipients:</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {schedule.email_recipients.length} recipient{schedule.email_recipients.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <Zap className="h-4 w-4 text-orange-600" />
                      <span className="font-medium">Runs:</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {schedule.run_count} times
                    </p>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-gray-700">Recipients:</p>
                    <span className="text-xs text-gray-500">
                      Schedule Code: {schedule.schedule_code}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {schedule.email_recipients.map((email, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {email}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Created: {new Date(schedule.created_at).toLocaleDateString()}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">
                      <FileText className="h-3 w-3 mr-1" />
                      View Details
                    </Button>
                    <Button size="sm" variant="outline">
                      <Download className="h-3 w-3 mr-1" />
                      Run Now
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-2">
              {searchTerm || selectedStatus !== 'all' ? 'No schedules match your filters' : 'No report schedules yet'}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Set up automated report generation and email distribution to streamline your workflow
            </p>
            {!searchTerm && selectedStatus === 'all' && (
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Schedule
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Statistics */}
      {schedules.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Schedule Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-5">
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-2xl font-bold text-blue-600">{schedules.length}</div>
                <p className="text-sm text-blue-700">Total Schedules</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="text-2xl font-bold text-green-600">
                  {schedules.filter(s => s.is_active).length}
                </div>
                <p className="text-sm text-green-700">Active Schedules</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-2xl font-bold text-purple-600">
                  {schedules.reduce((sum, s) => sum + s.email_recipients.length, 0)}
                </div>
                <p className="text-sm text-purple-700">Total Recipients</p>
              </div>
              <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                <div className="text-2xl font-bold text-orange-600">
                  {schedules.reduce((sum, s) => sum + s.run_count, 0)}
                </div>
                <p className="text-sm text-orange-700">Total Runs</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="text-2xl font-bold text-gray-600">
                  {new Set(schedules.map(s => s.report_type)).size}
                </div>
                <p className="text-sm text-gray-700">Report Types</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};