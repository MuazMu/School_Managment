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
  FileText,
  Layout,
  Settings,
  Copy,
  Edit,
  Trash2,
  Eye,
  Download,
  CheckCircle,
  XCircle,
  Palette,
  Code,
  Image
} from 'lucide-react';
// Simple toast replacement - replace with actual sonner implementation
const toast = {
  success: (message: string) => console.log('✅ Success:', message),
  error: (message: string) => console.log('❌ Error:', message),
};

interface ReportTemplate {
  id: string;
  template_name: string;
  report_type: string;
  template_code: string;
  description: string;
  layout_config: any;
  style_config: any;
  fields_config: any;
  is_active: boolean;
  is_default: boolean;
  created_by: string;
  created_at: string;
  last_used: string | null;
  usage_count: number;
}

export const ReportTemplates: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedType, setSelectedType] = useState('all');
  const [createForm, setCreateForm] = useState({
    template_name: '',
    report_type: '',
    description: '',
    layout_type: 'standard',
    color_theme: 'blue',
    include_header: true,
    include_footer: true,
    include_charts: true,
    include_summary: true,
    is_active: true
  });

  const queryClient = useQueryClient();

  const { data: templates = [], isLoading } = useQuery<ReportTemplate[]>({
    queryKey: ['report-templates', selectedType],
    queryFn: async () => {
      // This would be replaced with actual API call
      // const response = await fetch('/api/reports/templates')
      // return response.json()

      // Mock data for now
      return [
        {
          id: '1',
          template_name: 'Standard Student Progress Report',
          report_type: 'student_progress',
          template_code: 'TPL-STD-001',
          description: 'Comprehensive student progress report with grades, attendance, and behavior metrics',
          layout_config: { columns: 2, orientation: 'portrait' },
          style_config: { theme: 'blue', font: 'Arial' },
          fields_config: { include_grades: true, include_attendance: true },
          is_active: true,
          is_default: true,
          created_by: 'admin@school.com',
          created_at: '2024-01-15T10:30:00Z',
          last_used: '2024-01-20T14:22:00Z',
          usage_count: 45
        },
        {
          id: '2',
          template_name: 'Detailed Academic Analysis',
          report_type: 'academic_analysis',
          template_code: 'TPL-ACD-002',
          description: 'In-depth academic performance analysis with subject breakdowns and trends',
          layout_config: { columns: 1, orientation: 'landscape' },
          style_config: { theme: 'green', font: 'Helvetica' },
          fields_config: { include_charts: true, include_trends: true },
          is_active: true,
          is_default: false,
          created_by: 'teacher@school.com',
          created_at: '2024-01-10T09:15:00Z',
          last_used: '2024-01-18T11:45:00Z',
          usage_count: 23
        },
        {
          id: '3',
          template_name: 'Attendance Summary Report',
          report_type: 'attendance',
          template_code: 'TPL-ATT-003',
          description: 'Monthly attendance summary with patterns and alerts',
          layout_config: { columns: 2, orientation: 'portrait' },
          style_config: { theme: 'orange', font: 'Times' },
          fields_config: { include_patterns: true, include_alerts: true },
          is_active: true,
          is_default: false,
          created_by: 'admin@school.com',
          created_at: '2024-01-08T16:20:00Z',
          last_used: null,
          usage_count: 12
        },
        {
          id: '4',
          template_name: 'Financial Overview',
          report_type: 'financial',
          template_code: 'TPL-FIN-004',
          description: 'Financial performance and fee collection analysis',
          layout_config: { columns: 1, orientation: 'landscape' },
          style_config: { theme: 'purple', font: 'Arial' },
          fields_config: { include_charts: true, include_projections: true },
          is_active: false,
          is_default: false,
          created_by: 'finance@school.com',
          created_at: '2024-01-05T13:10:00Z',
          last_used: '2024-01-12T10:30:00Z',
          usage_count: 8
        }
      ];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (templateData: any) => {
      // This would be replaced with actual API call
      // const response = await fetch('/api/reports/templates', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(templateData)
      // })
      // return response.json()

      // Mock response
      return {
        id: Math.random().toString(36).substr(2, 9),
        ...templateData,
        template_code: `TPL-${templateData.report_type.toUpperCase()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
        created_by: 'current@user.com',
        created_at: new Date().toISOString(),
        last_used: null,
        usage_count: 0
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['report-templates'] });
      setIsCreateDialogOpen(false);
      setCreateForm({
        template_name: '',
        report_type: '',
        description: '',
        layout_type: 'standard',
        color_theme: 'blue',
        include_header: true,
        include_footer: true,
        include_charts: true,
        include_summary: true,
        is_active: true
      });
      toast.success('Template created successfully');
    },
    onError: (error: any) => {
      toast.error('Failed to create template');
    },
  });

  const deleteTemplate = useMutation({
    mutationFn: async (templateId: string) => {
      // This would be replaced with actual API call
      // const response = await fetch(`/api/reports/templates/${templateId}`, {
      //   method: 'DELETE'
      // })
      // return response.json()
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['report-templates'] });
      toast.success('Template deleted successfully');
    },
    onError: (error: any) => {
      toast.error('Failed to delete template');
    },
  });

  const duplicateTemplate = useMutation({
    mutationFn: async (template: ReportTemplate) => {
      const duplicatedTemplate = {
        ...template,
        template_name: `${template.template_name} (Copy)`,
        is_default: false,
        id: undefined
      };
      return createMutation.mutateAsync(duplicatedTemplate);
    },
    onSuccess: () => {
      toast.success('Template duplicated successfully');
    },
  });

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.template_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.template_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || template.report_type === selectedType;
    return matchesSearch && matchesType;
  });

  const handleCreateTemplate = () => {
    const templateData = {
      template_name: createForm.template_name,
      report_type: createForm.report_type,
      description: createForm.description,
      layout_config: {
        type: createForm.layout_type,
        orientation: 'portrait'
      },
      style_config: {
        theme: createForm.color_theme,
        font: 'Arial'
      },
      fields_config: {
        include_header: createForm.include_header,
        include_footer: createForm.include_footer,
        include_charts: createForm.include_charts,
        include_summary: createForm.include_summary
      },
      is_active: createForm.is_active,
      is_default: false
    };
    createMutation.mutate(templateData);
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'student_progress': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'academic_analysis': return 'bg-green-50 text-green-700 border-green-200';
      case 'attendance': return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'financial': return 'bg-purple-50 text-purple-700 border-purple-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getThemeColor = (theme: string) => {
    switch (theme) {
      case 'blue': return 'bg-blue-500';
      case 'green': return 'bg-green-500';
      case 'orange': return 'bg-orange-500';
      case 'purple': return 'bg-purple-500';
      case 'red': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading report templates...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Report Templates</h2>
          <p className="text-muted-foreground">Create and manage custom report templates for consistent formatting</p>
        </div>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Template
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Report Template</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="template_name">Template Name</Label>
                  <Input
                    id="template_name"
                    value={createForm.template_name}
                    onChange={(e) => setCreateForm(prev => ({...prev, template_name: e.target.value}))}
                    placeholder="Student Progress Report Template"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="report_type">Report Type</Label>
                  <Select value={createForm.report_type} onValueChange={(value) => setCreateForm(prev => ({...prev, report_type: value}))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select report type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student_progress">Student Progress</SelectItem>
                      <SelectItem value="academic_analysis">Academic Analysis</SelectItem>
                      <SelectItem value="attendance">Attendance Report</SelectItem>
                      <SelectItem value="financial">Financial Report</SelectItem>
                      <SelectItem value="class_summary">Class Summary</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({...prev, description: e.target.value}))}
                  placeholder="Describe what this template is used for..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="layout_type">Layout Type</Label>
                  <Select value={createForm.layout_type} onValueChange={(value) => setCreateForm(prev => ({...prev, layout_type: value}))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select layout" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standard">Standard Layout</SelectItem>
                      <SelectItem value="detailed">Detailed Layout</SelectItem>
                      <SelectItem value="summary">Summary Layout</SelectItem>
                      <SelectItem value="custom">Custom Layout</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="color_theme">Color Theme</Label>
                  <Select value={createForm.color_theme} onValueChange={(value) => setCreateForm(prev => ({...prev, color_theme: value}))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select theme" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="blue">Blue Theme</SelectItem>
                      <SelectItem value="green">Green Theme</SelectItem>
                      <SelectItem value="orange">Orange Theme</SelectItem>
                      <SelectItem value="purple">Purple Theme</SelectItem>
                      <SelectItem value="red">Red Theme</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-base font-medium">Template Features</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="include_header"
                      checked={createForm.include_header}
                      onCheckedChange={(checked) => setCreateForm(prev => ({...prev, include_header: checked}))}
                    />
                    <Label htmlFor="include_header">Include Header</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="include_footer"
                      checked={createForm.include_footer}
                      onCheckedChange={(checked) => setCreateForm(prev => ({...prev, include_footer: checked}))}
                    />
                    <Label htmlFor="include_footer">Include Footer</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="include_charts"
                      checked={createForm.include_charts}
                      onCheckedChange={(checked) => setCreateForm(prev => ({...prev, include_charts: checked}))}
                    />
                    <Label htmlFor="include_charts">Include Charts</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="include_summary"
                      checked={createForm.include_summary}
                      onCheckedChange={(checked) => setCreateForm(prev => ({...prev, include_summary: checked}))}
                    />
                    <Label htmlFor="include_summary">Include Summary</Label>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={createForm.is_active}
                  onCheckedChange={(checked) => setCreateForm(prev => ({...prev, is_active: checked}))}
                />
                <Label htmlFor="is_active">Activate template immediately</Label>
              </div>

              <div className="flex gap-2 pt-4">
                <Button onClick={handleCreateTemplate} disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Creating...' : 'Create Template'}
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
              placeholder="Search templates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="student_progress">Student Progress</SelectItem>
            <SelectItem value="academic_analysis">Academic Analysis</SelectItem>
            <SelectItem value="attendance">Attendance</SelectItem>
            <SelectItem value="financial">Financial</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((template) => (
            <Card key={template.id} className="hover:shadow-lg transition-all duration-300 hover:scale-[1.02]">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-lg">{template.template_name}</CardTitle>
                      {template.is_default && (
                        <Badge variant="outline" className="text-blue-600 bg-blue-50 border-blue-200">
                          Default
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Badge className={getTypeColor(template.report_type)}>
                        {template.report_type.replace('_', ' ')}
                      </Badge>
                      <Badge variant="outline" className={template.is_active ? 'text-green-600 bg-green-50' : 'text-gray-600 bg-gray-50'}>
                        {template.is_active ? (
                          <><CheckCircle className="h-3 w-3 mr-1" />Active</>
                        ) : (
                          <><XCircle className="h-3 w-3 mr-1" />Inactive</>
                        )}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Button size="sm" variant="ghost">
                      <Eye className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => duplicateTemplate.mutate(template)}>
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="ghost">
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-800" onClick={() => deleteTemplate.mutate(template.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">{template.description}</p>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Template Code:</span>
                    <code className="px-2 py-1 bg-gray-100 rounded text-xs font-mono">{template.template_code}</code>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Theme:</span>
                      <div className="flex items-center gap-1 mt-1">
                        <div className={`w-3 h-3 rounded-full ${getThemeColor(template.style_config.theme)}`}></div>
                        <span className="capitalize">{template.style_config.theme}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Usage:</span>
                      <div className="font-medium">{template.usage_count} times</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t">
                    <div className="text-xs text-muted-foreground">
                      Created {new Date(template.created_at).toLocaleDateString()}
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline">
                        <Layout className="h-3 w-3 mr-1" />
                        Preview
                      </Button>
                      <Button size="sm" variant="outline">
                        <Download className="h-3 w-3 mr-1" />
                        Use
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-2">
              {searchTerm || selectedType !== 'all' ? 'No templates match your filters' : 'No report templates yet'}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Create custom report templates to standardize your reporting process and save time
            </p>
            {!searchTerm && selectedType === 'all' && (
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Template
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Template Statistics */}
      {templates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Template Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-2xl font-bold text-blue-600">{templates.length}</div>
                <p className="text-sm text-blue-700">Total Templates</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="text-2xl font-bold text-green-600">
                  {templates.filter(t => t.is_active).length}
                </div>
                <p className="text-sm text-green-700">Active Templates</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-2xl font-bold text-purple-600">
                  {templates.reduce((sum, t) => sum + t.usage_count, 0)}
                </div>
                <p className="text-sm text-purple-700">Total Usage</p>
              </div>
              <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                <div className="text-2xl font-bold text-orange-600">
                  {new Set(templates.map(t => t.report_type)).size}
                </div>
                <p className="text-sm text-orange-700">Report Types</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};