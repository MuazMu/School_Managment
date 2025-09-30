import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { Modal } from '@/components/ui/Modal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import {
  Plus,
  Edit3,
  Trash2,
  Shield,
  Users,
  Settings,
  Eye,
  Save,
  X,
  CheckCircle,
  AlertTriangle,
  Info,
  Search,
  Filter,
  MoreVertical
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
}

interface Role {
  _id: string;
  name: string;
  description: string;
  permissions: Permission[];
  hierarchy: number;
  parentRole?: string;
  childRoles: string[];
  isSystemRole: boolean;
  isActive: boolean;
  organizationId: string;
  metadata: {
    userCount: number;
    lastModified: string;
    createdBy: string;
  };
}

interface RoleFormData {
  name: string;
  description: string;
  permissions: string[];
  hierarchy: number;
  parentRole?: string;
  isActive: boolean;
}

const RoleManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState('roles');
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [showEditRole, setShowEditRole] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState<boolean | null>(null);
  const [roleFormData, setRoleFormData] = useState<RoleFormData>({
    name: '',
    description: '',
    permissions: [],
    hierarchy: 1,
    isActive: true
  });

  const queryClient = useQueryClient();

  // Fetch roles
  const { data: roles, isLoading: rolesLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      // Mock data for now since backend might not be available
      return [
        {
          _id: '1',
          name: 'Super Admin',
          description: 'Full system access',
          permissions: [],
          hierarchy: 10,
          isSystemRole: true,
          isActive: true,
          organizationId: 'org1',
          metadata: { userCount: 1, lastModified: new Date().toISOString(), createdBy: 'system' },
          childRoles: []
        },
        {
          _id: '2',
          name: 'Admin',
          description: 'Administrative access',
          permissions: [],
          hierarchy: 8,
          isSystemRole: true,
          isActive: true,
          organizationId: 'org1',
          metadata: { userCount: 3, lastModified: new Date().toISOString(), createdBy: 'system' },
          childRoles: []
        }
      ];
    }
  });

  // Fetch permissions
  const { data: permissions, isLoading: permissionsLoading } = useQuery({
    queryKey: ['permissions'],
    queryFn: async () => {
      // Mock data for now since backend might not be available
      return [
        {
          _id: '1',
          name: 'Create Users',
          description: 'Create new users',
          module: 'users',
          actions: ['create'],
          isActive: true,
          isSystemPermission: true
        },
        {
          _id: '2',
          name: 'Manage Students',
          description: 'Full student management',
          module: 'students',
          actions: ['create', 'read', 'update', 'delete'],
          isActive: true,
          isSystemPermission: true
        }
      ];
    }
  });

  // Create role mutation
  const createRoleMutation = useMutation({
    mutationFn: async (roleData: RoleFormData) => {
      const response = await apiClient.post('/api/admin/roles', roleData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setShowCreateRole(false);
      resetForm();
      toast.success('Role created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create role');
    }
  });

  // Update role mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, roleData }: { id: string; roleData: Partial<RoleFormData> }) => {
      const response = await apiClient.put(`/api/admin/roles/${id}`, roleData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setShowEditRole(false);
      setSelectedRole(null);
      resetForm();
      toast.success('Role updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update role');
    }
  });

  // Delete role mutation
  const deleteRoleMutation = useMutation({
    mutationFn: async (roleId: string) => {
      const response = await apiClient.delete(`/api/admin/roles/${roleId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      toast.success('Role deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete role');
    }
  });

  const resetForm = () => {
    setRoleFormData({
      name: '',
      description: '',
      permissions: [],
      hierarchy: 1,
      isActive: true
    });
  };

  const handleCreateRole = () => {
    setShowCreateRole(true);
    resetForm();
  };

  const handleEditRole = (role: Role) => {
    setSelectedRole(role);
    setRoleFormData({
      name: role.name,
      description: role.description,
      permissions: role.permissions.map(p => p._id),
      hierarchy: role.hierarchy,
      parentRole: role.parentRole,
      isActive: role.isActive
    });
    setShowEditRole(true);
  };

  const handleDeleteRole = (roleId: string) => {
    if (window.confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
      deleteRoleMutation.mutate(roleId);
    }
  };

  const handleSubmitRole = () => {
    if (showCreateRole) {
      createRoleMutation.mutate(roleFormData);
    } else if (selectedRole) {
      updateRoleMutation.mutate({ id: selectedRole._id, roleData: roleFormData });
    }
  };

  const handlePermissionToggle = (permissionId: string) => {
    setRoleFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(id => id !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  const filteredRoles = roles?.filter((role: Role) => {
    const matchesSearch = role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         role.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterActive === null || role.isActive === filterActive;
    return matchesSearch && matchesFilter;
  });

  const groupedPermissions = permissions?.reduce((acc: any, permission: Permission) => {
    if (!acc[permission.module]) {
      acc[permission.module] = [];
    }
    acc[permission.module].push(permission);
    return acc;
  }, {}) || {};

  const getRoleHierarchyColor = (hierarchy: number) => {
    if (hierarchy >= 9) return 'bg-red-100 text-red-800 border-red-200';
    if (hierarchy >= 7) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (hierarchy >= 5) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (hierarchy >= 3) return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  const getHierarchyLabel = (hierarchy: number) => {
    if (hierarchy >= 9) return 'Super Admin';
    if (hierarchy >= 7) return 'Admin';
    if (hierarchy >= 5) return 'Manager';
    if (hierarchy >= 3) return 'Supervisor';
    return 'User';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Role & Permission Management</h2>
          <p className="text-gray-600 mt-1">Manage system roles and assign permissions dynamically</p>
        </div>
        <Button
          onClick={handleCreateRole}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Role
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search roles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select
          value={filterActive === null ? 'all' : filterActive.toString()}
          onValueChange={(value) => setFilterActive(value === 'all' ? null : value === 'true')}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="true">Active Only</SelectItem>
            <SelectItem value="false">Inactive Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rolesLoading ? (
          // Loading skeletons
          Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="animate-pulse">
              <CardHeader className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="h-3 bg-gray-200 rounded"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                <div className="flex gap-2">
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                  <div className="h-6 bg-gray-200 rounded w-20"></div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          filteredRoles?.map((role: Role) => (
            <Card
              key={role._id}
              className="group relative overflow-hidden backdrop-blur-glass bg-gradient-to-br from-white/90 via-white/70 to-white/50 border border-white/30 shadow-premium hover:shadow-glow-blue transition-all duration-500 hover:scale-105"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.02] via-purple-500/[0.03] to-indigo-500/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

              <CardHeader className="relative">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <div className="relative flex items-center justify-center w-10 h-10 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg">
                        <Shield className="h-5 w-5 text-blue-600" />
                      </div>
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-gray-900 group-hover:text-blue-700 transition-colors duration-300">
                        {role.name}
                      </CardTitle>
                      <p className="text-sm text-gray-600 mt-1">{role.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditRole(role)}
                      className="h-8 w-8 p-0 hover:bg-blue-100 hover:text-blue-600"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    {!role.isSystemRole && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteRole(role._id)}
                        className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="relative space-y-4">
                <div className="flex items-center justify-between">
                  <Badge className={getRoleHierarchyColor(role.hierarchy)}>
                    {getHierarchyLabel(role.hierarchy)} (Level {role.hierarchy})
                  </Badge>
                  <Badge variant={role.isActive ? "default" : "secondary"}>
                    {role.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Permissions:</span>
                    <span className="font-medium text-gray-900">{role.permissions.length}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Users:</span>
                    <span className="font-medium text-gray-900">{role.metadata.userCount}</span>
                  </div>
                  {role.isSystemRole && (
                    <div className="flex items-center text-xs text-orange-600">
                      <Info className="w-3 h-3 mr-1" />
                      System Role
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-gray-200">
                  <div className="flex flex-wrap gap-1">
                    {role.permissions.slice(0, 3).map((permission) => (
                      <Badge key={permission._id} variant="outline" className="text-xs">
                        {permission.name}
                      </Badge>
                    ))}
                    {role.permissions.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{role.permissions.length - 3} more
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Create/Edit Role Modal */}
      <Modal
        isOpen={showCreateRole || showEditRole}
        onClose={() => {
          setShowCreateRole(false);
          setShowEditRole(false);
          setSelectedRole(null);
          resetForm();
        }}
        title={showCreateRole ? 'Create New Role' : 'Edit Role'}
        size="lg"
      >
        <div className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Role Name *
              </label>
              <Input
                value={roleFormData.name}
                onChange={(e) => setRoleFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter role name"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hierarchy Level *
              </label>
              <Input
                type="number"
                min="1"
                max="10"
                value={roleFormData.hierarchy}
                onChange={(e) => setRoleFormData(prev => ({ ...prev, hierarchy: parseInt(e.target.value) }))}
                placeholder="1-10"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <Input
              value={roleFormData.description}
              onChange={(e) => setRoleFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter role description"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">
              Active Role
            </label>
            <Switch
              checked={roleFormData.isActive}
              onCheckedChange={(checked) => setRoleFormData(prev => ({ ...prev, isActive: checked }))}
            />
          </div>

          {/* Permissions Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-4">
              Permissions ({roleFormData.permissions.length} selected)
            </label>

            <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4 space-y-4">
              {Object.entries(groupedPermissions).map(([module, modulePermissions]) => (
                <div key={module} className="space-y-2">
                  <h4 className="font-medium text-gray-900 capitalize">{module}</h4>
                  <div className="grid grid-cols-1 gap-2 pl-4">
                    {(modulePermissions as Permission[]).map((permission) => (
                      <div key={permission._id} className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          id={permission._id}
                          checked={roleFormData.permissions.includes(permission._id)}
                          onChange={() => handlePermissionToggle(permission._id)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor={permission._id} className="flex-1">
                          <div className="text-sm font-medium text-gray-900">{permission.name}</div>
                          <div className="text-xs text-gray-600">{permission.description}</div>
                          <div className="flex gap-1 mt-1">
                            {permission.actions.map((action) => (
                              <Badge key={action} variant="outline" className="text-xs">
                                {action}
                              </Badge>
                            ))}
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateRole(false);
                setShowEditRole(false);
                setSelectedRole(null);
                resetForm();
              }}
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleSubmitRole}
              disabled={!roleFormData.name || createRoleMutation.isPending || updateRoleMutation.isPending}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
            >
              <Save className="w-4 h-4 mr-2" />
              {showCreateRole ? 'Create Role' : 'Update Role'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RoleManagement;