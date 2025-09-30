import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { Modal } from '@/components/ui/Modal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Plus,
  Edit3,
  Trash2,
  Key,
  Shield,
  Settings,
  Eye,
  Save,
  X,
  Search,
  Filter,
  Code,
  Users,
  Database,
  FileText,
  Calendar,
  DollarSign,
  GraduationCap,
  BookOpen,
  BarChart3
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { toast } from 'react-hot-toast';

interface Permission {
  _id: string;
  name: string;
  description: string;
  module: string;
  actions: string[];
  resourceType?: string;
  conditions?: any;
  isActive: boolean;
  isSystemPermission: boolean;
  createdAt: string;
  updatedAt: string;
}

interface PermissionFormData {
  name: string;
  description: string;
  module: string;
  actions: string[];
  resourceType?: string;
  conditions?: any;
  isActive: boolean;
}

const PermissionManagement: React.FC = () => {
  const [showCreatePermission, setShowCreatePermission] = useState(false);
  const [showEditPermission, setShowEditPermission] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState<Permission | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterModule, setFilterModule] = useState<string>('all');
  const [filterActive, setFilterActive] = useState<boolean | null>(null);
  const [permissionFormData, setPermissionFormData] = useState<PermissionFormData>({
    name: '',
    description: '',
    module: '',
    actions: [],
    isActive: true
  });

  const queryClient = useQueryClient();

  // Available modules and their icons
  const moduleIcons: Record<string, React.ElementType> = {
    users: Users,
    students: GraduationCap,
    teachers: Users,
    classes: BookOpen,
    attendance: Calendar,
    grades: BarChart3,
    finance: DollarSign,
    reports: FileText,
    system: Settings,
    database: Database
  };

  // Available actions
  const availableActions = [
    'create', 'read', 'update', 'delete', 'manage',
    'approve', 'reject', 'export', 'import', 'backup',
    'restore', 'configure', 'monitor', 'audit'
  ];

  // Available modules
  const availableModules = [
    'users', 'students', 'teachers', 'classes', 'attendance',
    'grades', 'finance', 'reports', 'system', 'database'
  ];

  // Fetch permissions
  const { data: permissions, isLoading: permissionsLoading } = useQuery({
    queryKey: ['permissions'],
    queryFn: async () => {
      // Mock data for now since backend might not be available
      return [
        {
          _id: '1',
          name: 'Create Users',
          description: 'Create new users in the system',
          module: 'users',
          actions: ['create'],
          isActive: true,
          isSystemPermission: true
        },
        {
          _id: '2',
          name: 'Manage Students',
          description: 'Full student management access',
          module: 'students',
          actions: ['create', 'read', 'update', 'delete'],
          isActive: true,
          isSystemPermission: true
        },
        {
          _id: '3',
          name: 'View Reports',
          description: 'Access to system reports',
          module: 'reports',
          actions: ['read', 'export'],
          isActive: true,
          isSystemPermission: false
        },
        {
          _id: '4',
          name: 'Manage Classes',
          description: 'Manage class schedules and assignments',
          module: 'classes',
          actions: ['create', 'read', 'update', 'delete'],
          isActive: true,
          isSystemPermission: false
        }
      ];
    }
  });

  // Create permission mutation
  const createPermissionMutation = useMutation({
    mutationFn: async (permissionData: PermissionFormData) => {
      const response = await apiClient.post('/api/admin/permissions', permissionData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      setShowCreatePermission(false);
      resetForm();
      toast.success('Permission created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create permission');
    }
  });

  // Update permission mutation
  const updatePermissionMutation = useMutation({
    mutationFn: async ({ id, permissionData }: { id: string; permissionData: Partial<PermissionFormData> }) => {
      const response = await apiClient.put(`/api/admin/permissions/${id}`, permissionData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      setShowEditPermission(false);
      setSelectedPermission(null);
      resetForm();
      toast.success('Permission updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update permission');
    }
  });

  // Delete permission mutation
  const deletePermissionMutation = useMutation({
    mutationFn: async (permissionId: string) => {
      const response = await apiClient.delete(`/api/admin/permissions/${permissionId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      toast.success('Permission deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete permission');
    }
  });

  const resetForm = () => {
    setPermissionFormData({
      name: '',
      description: '',
      module: '',
      actions: [],
      isActive: true
    });
  };

  const handleCreatePermission = () => {
    setShowCreatePermission(true);
    resetForm();
  };

  const handleEditPermission = (permission: Permission) => {
    setSelectedPermission(permission);
    setPermissionFormData({
      name: permission.name,
      description: permission.description,
      module: permission.module,
      actions: permission.actions,
      resourceType: permission.resourceType,
      conditions: permission.conditions,
      isActive: permission.isActive
    });
    setShowEditPermission(true);
  };

  const handleDeletePermission = (permissionId: string) => {
    if (window.confirm('Are you sure you want to delete this permission? This action cannot be undone.')) {
      deletePermissionMutation.mutate(permissionId);
    }
  };

  const handleSubmitPermission = () => {
    if (showCreatePermission) {
      createPermissionMutation.mutate(permissionFormData);
    } else if (selectedPermission) {
      updatePermissionMutation.mutate({ id: selectedPermission._id, permissionData: permissionFormData });
    }
  };

  const handleActionToggle = (action: string) => {
    setPermissionFormData(prev => ({
      ...prev,
      actions: prev.actions.includes(action)
        ? prev.actions.filter(a => a !== action)
        : [...prev.actions, action]
    }));
  };

  const filteredPermissions = permissions?.filter((permission: Permission) => {
    const matchesSearch = permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         permission.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         permission.module.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesModule = filterModule === 'all' || permission.module === filterModule;
    const matchesActive = filterActive === null || permission.isActive === filterActive;
    return matchesSearch && matchesModule && matchesActive;
  });

  const groupedPermissions = filteredPermissions?.reduce((acc: any, permission: Permission) => {
    if (!acc[permission.module]) {
      acc[permission.module] = [];
    }
    acc[permission.module].push(permission);
    return acc;
  }, {}) || {};

  const getModuleColor = (module: string) => {
    const colors: Record<string, string> = {
      users: 'bg-blue-100 text-blue-800 border-blue-200',
      students: 'bg-green-100 text-green-800 border-green-200',
      teachers: 'bg-purple-100 text-purple-800 border-purple-200',
      classes: 'bg-orange-100 text-orange-800 border-orange-200',
      attendance: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      grades: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      finance: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      reports: 'bg-cyan-100 text-cyan-800 border-cyan-200',
      system: 'bg-red-100 text-red-800 border-red-200',
      database: 'bg-slate-100 text-slate-800 border-slate-200'
    };
    return colors[module] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Permission Management</h2>
          <p className="text-gray-600 mt-1">Create and manage system permissions by module</p>
        </div>
        <Button
          onClick={handleCreatePermission}
          className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Permission
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search permissions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select
          value={filterModule}
          onValueChange={setFilterModule}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Modules</SelectItem>
            {availableModules.map(module => (
              <SelectItem key={module} value={module}>
                {module.charAt(0).toUpperCase() + module.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filterActive === null ? 'all' : filterActive.toString()}
          onValueChange={(value) => setFilterActive(value === 'all' ? null : value === 'true')}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="true">Active Only</SelectItem>
            <SelectItem value="false">Inactive Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Permissions by Module */}
      <div className="space-y-8">
        {Object.entries(groupedPermissions).map(([module, modulePermissions]) => {
          const IconComponent = moduleIcons[module] || Key;
          return (
            <div key={module} className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg">
                  <IconComponent className="h-4 w-4 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 capitalize">
                  {module} Module
                </h3>
                <Badge className={getModuleColor(module)}>
                  {(modulePermissions as Permission[]).length} permissions
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(modulePermissions as Permission[]).map((permission: Permission) => (
                  <Card
                    key={permission._id}
                    className="group relative overflow-hidden backdrop-blur-glass bg-gradient-to-br from-white/90 via-white/70 to-white/50 border border-white/30 shadow-premium hover:shadow-glow-blue transition-all duration-500 hover:scale-105"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-green-500/[0.02] via-emerald-500/[0.03] to-teal-500/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                    <CardHeader className="relative pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-lg blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="relative flex items-center justify-center w-8 h-8 bg-gradient-to-br from-green-100 to-emerald-100 rounded-lg">
                              <Key className="h-4 w-4 text-green-600" />
                            </div>
                          </div>
                          <div className="flex-1">
                            <CardTitle className="text-sm font-bold text-gray-900 group-hover:text-green-700 transition-colors duration-300">
                              {permission.name}
                            </CardTitle>
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                              {permission.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditPermission(permission)}
                            className="h-7 w-7 p-0 hover:bg-green-100 hover:text-green-600"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          {!permission.isSystemPermission && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeletePermission(permission._id)}
                              className="h-7 w-7 p-0 hover:bg-red-100 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="relative pt-0 space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge className={getModuleColor(permission.module)}>
                          {permission.module}
                        </Badge>
                        <Badge variant={permission.isActive ? "default" : "secondary"}>
                          {permission.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>

                      <div>
                        <p className="text-xs text-gray-600 mb-2">Actions:</p>
                        <div className="flex flex-wrap gap-1">
                          {permission.actions.map((action) => (
                            <Badge key={action} variant="outline" className="text-xs">
                              {action}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {permission.isSystemPermission && (
                        <div className="flex items-center text-xs text-orange-600">
                          <Shield className="w-3 h-3 mr-1" />
                          System Permission
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create/Edit Permission Modal */}
      <Modal
        isOpen={showCreatePermission || showEditPermission}
        onClose={() => {
          setShowCreatePermission(false);
          setShowEditPermission(false);
          setSelectedPermission(null);
          resetForm();
        }}
        title={showCreatePermission ? 'Create New Permission' : 'Edit Permission'}
        size="lg"
      >
        <div className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Permission Name *
              </label>
              <Input
                value={permissionFormData.name}
                onChange={(e) => setPermissionFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter permission name"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Module *
              </label>
              <Select
                value={permissionFormData.module}
                onValueChange={(value) => setPermissionFormData(prev => ({ ...prev, module: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Module" />
                </SelectTrigger>
                <SelectContent>
                  {availableModules.map(module => (
                    <SelectItem key={module} value={module}>
                      {module.charAt(0).toUpperCase() + module.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <Input
              value={permissionFormData.description}
              onChange={(e) => setPermissionFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter permission description"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Resource Type (Optional)
            </label>
            <Input
              value={permissionFormData.resourceType || ''}
              onChange={(e) => setPermissionFormData(prev => ({ ...prev, resourceType: e.target.value }))}
              placeholder="e.g., user, student, class"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">
              Active Permission
            </label>
            <Switch
              checked={permissionFormData.isActive}
              onCheckedChange={(checked) => setPermissionFormData(prev => ({ ...prev, isActive: checked }))}
            />
          </div>

          {/* Actions Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-4">
              Actions ({permissionFormData.actions.length} selected)
            </label>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {availableActions.map((action) => (
                <div key={action} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id={action}
                    checked={permissionFormData.actions.includes(action)}
                    onChange={() => handleActionToggle(action)}
                    className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                  />
                  <label htmlFor={action} className="text-sm text-gray-700 capitalize">
                    {action}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <Button
              variant="outline"
              onClick={() => {
                setShowCreatePermission(false);
                setShowEditPermission(false);
                setSelectedPermission(null);
                resetForm();
              }}
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleSubmitPermission}
              disabled={!permissionFormData.name || !permissionFormData.module || permissionFormData.actions.length === 0 || createPermissionMutation.isPending || updatePermissionMutation.isPending}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
            >
              <Save className="w-4 h-4 mr-2" />
              {showCreatePermission ? 'Create Permission' : 'Update Permission'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default PermissionManagement;