import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Users,
  UserPlus,
  UserCheck,
  UserX,
  Search,
  Filter,
  Edit,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Shield,
  Building2,
  Key,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  Upload,
  RefreshCw,
  MoreVertical,
  UserCog,
  Lock,
  Unlock
} from 'lucide-react';
import { useBranch } from '@/contexts/BranchContext';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  status: 'active' | 'inactive' | 'suspended' | 'pending';
  branchId: string;
  branchIds: string[];
  department: string;
  joinDate: string;
  lastLogin: string;
  avatar?: string;
  permissions: string[];
  twoFactorEnabled: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  address?: string;
  city?: string;
  country?: string;
}

const UserManagement: React.FC = () => {
  const { branches } = useBranch();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterBranch, setFilterBranch] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  // Mock data - replace with API calls
  const [users, setUsers] = useState<User[]>([
    {
      id: '1',
      firstName: 'John',
      lastName: 'Smith',
      email: 'john.smith@school.edu',
      phone: '+1-555-0101',
      role: 'admin',
      status: 'active',
      branchId: 'branch-1',
      branchIds: ['branch-1', 'branch-2'],
      department: 'Administration',
      joinDate: '2023-01-15',
      lastLogin: '2024-01-20 14:30:00',
      permissions: ['users.manage', 'roles.manage', 'branches.manage'],
      twoFactorEnabled: true,
      emailVerified: true,
      phoneVerified: true,
      address: '123 Main St',
      city: 'New York',
      country: 'USA'
    },
    {
      id: '2',
      firstName: 'Sarah',
      lastName: 'Johnson',
      email: 'sarah.johnson@school.edu',
      phone: '+1-555-0102',
      role: 'teacher',
      status: 'active',
      branchId: 'branch-2',
      branchIds: ['branch-2'],
      department: 'Mathematics',
      joinDate: '2023-03-20',
      lastLogin: '2024-01-20 10:15:00',
      permissions: ['students.view', 'grades.manage', 'attendance.manage'],
      twoFactorEnabled: false,
      emailVerified: true,
      phoneVerified: false,
      address: '456 Oak Ave',
      city: 'Boston',
      country: 'USA'
    },
    {
      id: '3',
      firstName: 'Michael',
      lastName: 'Brown',
      email: 'michael.brown@school.edu',
      phone: '+1-555-0103',
      role: 'principal',
      status: 'active',
      branchId: 'branch-1',
      branchIds: ['branch-1'],
      department: 'Administration',
      joinDate: '2022-08-01',
      lastLogin: '2024-01-19 16:45:00',
      permissions: ['*'],
      twoFactorEnabled: true,
      emailVerified: true,
      phoneVerified: true,
      address: '789 Elm St',
      city: 'New York',
      country: 'USA'
    },
    {
      id: '4',
      firstName: 'Emily',
      lastName: 'Davis',
      email: 'emily.davis@school.edu',
      phone: '+1-555-0104',
      role: 'accountant',
      status: 'active',
      branchId: 'branch-1',
      branchIds: ['branch-1', 'branch-2', 'branch-3'],
      department: 'Finance',
      joinDate: '2023-05-10',
      lastLogin: '2024-01-20 09:00:00',
      permissions: ['finance.manage', 'reports.view'],
      twoFactorEnabled: true,
      emailVerified: true,
      phoneVerified: true,
      address: '321 Pine Rd',
      city: 'Chicago',
      country: 'USA'
    },
    {
      id: '5',
      firstName: 'Robert',
      lastName: 'Wilson',
      email: 'robert.wilson@school.edu',
      phone: '+1-555-0105',
      role: 'teacher',
      status: 'suspended',
      branchId: 'branch-3',
      branchIds: ['branch-3'],
      department: 'Science',
      joinDate: '2023-09-15',
      lastLogin: '2024-01-15 11:30:00',
      permissions: ['students.view', 'grades.manage'],
      twoFactorEnabled: false,
      emailVerified: true,
      phoneVerified: false,
      address: '654 Maple Dr',
      city: 'Houston',
      country: 'USA'
    },
    {
      id: '6',
      firstName: 'Lisa',
      lastName: 'Anderson',
      email: 'lisa.anderson@school.edu',
      phone: '+1-555-0106',
      role: 'receptionist',
      status: 'pending',
      branchId: 'branch-2',
      branchIds: ['branch-2'],
      department: 'Front Office',
      joinDate: '2024-01-15',
      lastLogin: 'Never',
      permissions: ['visitors.manage'],
      twoFactorEnabled: false,
      emailVerified: false,
      phoneVerified: false,
      address: '987 Cedar Ln',
      city: 'Phoenix',
      country: 'USA'
    }
  ]);

  const roles = [
    { id: 'admin', name: 'Administrator', color: 'bg-red-100 text-red-800 border-red-200' },
    { id: 'principal', name: 'Principal', color: 'bg-purple-100 text-purple-800 border-purple-200' },
    { id: 'teacher', name: 'Teacher', color: 'bg-blue-100 text-blue-800 border-blue-200' },
    { id: 'accountant', name: 'Accountant', color: 'bg-green-100 text-green-800 border-green-200' },
    { id: 'receptionist', name: 'Receptionist', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    { id: 'student', name: 'Student', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
    { id: 'parent', name: 'Parent', color: 'bg-pink-100 text-pink-800 border-pink-200' }
  ];

  const [formData, setFormData] = useState<Partial<User>>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'teacher',
    status: 'pending',
    branchId: '',
    branchIds: [],
    department: '',
    permissions: [],
    twoFactorEnabled: false,
    emailVerified: false,
    phoneVerified: false
  });

  const filteredUsers = users.filter(user => {
    const matchesSearch =
      user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = filterRole === 'all' || user.role === filterRole;
    const matchesBranch = filterBranch === 'all' ||
      user.branchId === filterBranch ||
      user.branchIds.includes(filterBranch);
    const matchesStatus = filterStatus === 'all' || user.status === filterStatus;

    return matchesSearch && matchesRole && matchesBranch && matchesStatus;
  });

  const handleBulkAction = (action: string) => {
    if (selectedUsers.length === 0) return;

    switch (action) {
      case 'activate':
        setUsers(users.map(u =>
          selectedUsers.includes(u.id) ? { ...u, status: 'active' as const } : u
        ));
        break;
      case 'deactivate':
        setUsers(users.map(u =>
          selectedUsers.includes(u.id) ? { ...u, status: 'inactive' as const } : u
        ));
        break;
      case 'delete':
        if (confirm(`Are you sure you want to delete ${selectedUsers.length} users?`)) {
          setUsers(users.filter(u => !selectedUsers.includes(u.id)));
        }
        break;
    }
    setSelectedUsers([]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 border-green-200';
      case 'inactive': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'suspended': return 'bg-red-100 text-red-800 border-red-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getRoleColor = (role: string) => {
    return roles.find(r => r.id === role)?.color || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  return (
    <>
      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>

      {/* Header Card */}
      <Card className="backdrop-blur-glass bg-gradient-to-r from-white/95 via-white/85 to-white/75 border border-white/30 shadow-premium mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="absolute inset-0 bg-blue-200 rounded-xl blur-lg opacity-50" />
                <div className="relative w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div>
                <CardTitle className="text-2xl font-bold bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent">
                  User Management
                </CardTitle>
                <p className="text-sm text-gray-600">Manage users across all branches</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                <Users className="w-3 h-3 mr-1" />
                {users.length} Total Users
              </Badge>
              <Badge className="bg-green-100 text-green-800 border-green-200">
                <UserCheck className="w-3 h-3 mr-1" />
                {users.filter(u => u.status === 'active').length} Active
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-fadeIn">
        {[
          {
            title: 'Active Users',
            value: users.filter(u => u.status === 'active').length,
            total: users.length,
            icon: UserCheck,
            color: 'from-green-500 to-emerald-600'
          },
          {
            title: 'Verified Users',
            value: users.filter(u => u.emailVerified).length,
            total: users.length,
            icon: Shield,
            color: 'from-blue-500 to-indigo-600'
          },
          {
            title: '2FA Enabled',
            value: users.filter(u => u.twoFactorEnabled).length,
            total: users.length,
            icon: Lock,
            color: 'from-purple-500 to-pink-600'
          },
          {
            title: 'Multi-Branch',
            value: users.filter(u => u.branchIds.length > 1).length,
            total: users.length,
            icon: Building2,
            color: 'from-orange-500 to-red-600'
          }
        ].map((stat, index) => {
          const Icon = stat.icon;
          const percentage = (stat.value / stat.total) * 100;

          return (
            <Card key={index} className="group backdrop-blur-glass bg-gradient-to-br from-white/80 via-white/60 to-white/40 border border-white/20 shadow-premium hover:scale-105 transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-2xl font-bold text-gray-900">{stat.value}</span>
                </div>
                <p className="text-sm font-medium text-gray-700 mb-2">{stat.title}</p>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full bg-gradient-to-r ${stat.color} transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filters and Actions */}
      <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium mb-6">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 flex flex-col md:flex-row gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search users by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={filterRole} onValueChange={setFilterRole}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  {roles.map(role => (
                    <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterBranch} onValueChange={setFilterBranch}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All Branches" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map(branch => (
                    <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              {selectedUsers.length > 0 && (
                <div className="flex items-center gap-2">
                  <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                    {selectedUsers.length} selected
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('activate')}
                    className="text-green-600 hover:text-green-700"
                  >
                    Activate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('deactivate')}
                    className="text-orange-600 hover:text-orange-700"
                  >
                    Deactivate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('delete')}
                    className="text-red-600 hover:text-red-700"
                  >
                    Delete
                  </Button>
                </div>
              )}
              <Button
                onClick={() => setShowAddModal(true)}
                className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:shadow-glow"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add User
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="p-4 text-left">
                    <input
                      type="checkbox"
                      checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedUsers(filteredUsers.map(u => u.id));
                        } else {
                          setSelectedUsers([]);
                        }
                      }}
                      className="rounded border-gray-300"
                    />
                  </th>
                  <th className="p-4 text-left text-sm font-medium text-gray-700">User</th>
                  <th className="p-4 text-left text-sm font-medium text-gray-700">Role</th>
                  <th className="p-4 text-left text-sm font-medium text-gray-700">Branch</th>
                  <th className="p-4 text-left text-sm font-medium text-gray-700">Department</th>
                  <th className="p-4 text-left text-sm font-medium text-gray-700">Status</th>
                  <th className="p-4 text-left text-sm font-medium text-gray-700">Security</th>
                  <th className="p-4 text-left text-sm font-medium text-gray-700">Last Login</th>
                  <th className="p-4 text-left text-sm font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user, index) => (
                  <tr
                    key={user.id}
                    className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                      selectedUsers.includes(user.id) ? 'bg-blue-50' : ''
                    }`}
                  >
                    <td className="p-4">
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedUsers([...selectedUsers, user.id]);
                          } else {
                            setSelectedUsers(selectedUsers.filter(id => id !== user.id));
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-bold text-blue-600">
                            {user.firstName[0]}{user.lastName[0]}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-sm text-gray-600">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <Badge className={getRoleColor(user.role)}>
                        {roles.find(r => r.id === user.role)?.name || user.role}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {user.branchIds.length > 2 ? (
                          <Badge variant="outline" className="bg-blue-50 border-blue-200 text-blue-700">
                            {user.branchIds.length} branches
                          </Badge>
                        ) : (
                          user.branchIds.map(branchId => {
                            const branch = branches.find(b => b.id === branchId);
                            return branch ? (
                              <Badge key={branchId} variant="outline" className="bg-gray-50 border-gray-200 text-gray-700">
                                {branch.name}
                              </Badge>
                            ) : null;
                          })
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-gray-700">{user.department}</span>
                    </td>
                    <td className="p-4">
                      <Badge className={getStatusColor(user.status)}>
                        {user.status === 'active' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {user.status === 'inactive' && <XCircle className="w-3 h-3 mr-1" />}
                        {user.status === 'suspended' && <AlertCircle className="w-3 h-3 mr-1" />}
                        {user.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                        {user.status}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        {user.emailVerified && (
                          <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center" title="Email Verified">
                            <Mail className="w-3 h-3 text-green-600" />
                          </div>
                        )}
                        {user.twoFactorEnabled && (
                          <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center" title="2FA Enabled">
                            <Shield className="w-3 h-3 text-blue-600" />
                          </div>
                        )}
                        {user.phoneVerified && (
                          <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center" title="Phone Verified">
                            <Phone className="w-3 h-3 text-purple-600" />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-gray-600">
                        {user.lastLogin === 'Never' ? 'Never' : new Date(user.lastLogin).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingUser(user);
                            setFormData(user);
                          }}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete ${user.firstName} ${user.lastName}?`)) {
                              setUsers(users.filter(u => u.id !== user.id));
                            }
                          }}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit User Modal */}
      {(showAddModal || editingUser) && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/90 to-white/85 border border-white/30 shadow-premium">
            <CardHeader>
              <CardTitle className="text-xl font-bold">
                {editingUser ? 'Edit User' : 'Add New User'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">First Name</label>
                  <Input
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="Enter first name"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Last Name</label>
                  <Input
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Enter last name"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Email</label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="user@school.edu"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Phone</label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1-555-0000"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Role</label>
                  <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map(role => (
                        <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Department</label>
                  <Input
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="Enter department"
                    className="mt-1"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-gray-700">Assigned Branches</label>
                  <div className="mt-2 space-y-2">
                    {branches.map(branch => (
                      <div key={branch.id} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={formData.branchIds?.includes(branch.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                branchIds: [...(formData.branchIds || []), branch.id]
                              });
                            } else {
                              setFormData({
                                ...formData,
                                branchIds: formData.branchIds?.filter(id => id !== branch.id)
                              });
                            }
                          }}
                          className="rounded border-gray-300"
                        />
                        <label className="text-sm text-gray-700">{branch.name}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between space-x-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={formData.twoFactorEnabled}
                      onCheckedChange={(checked) => setFormData({ ...formData, twoFactorEnabled: checked })}
                    />
                    <label className="text-sm font-medium text-gray-700">Enable 2FA</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={formData.emailVerified}
                      onCheckedChange={(checked) => setFormData({ ...formData, emailVerified: checked })}
                    />
                    <label className="text-sm font-medium text-gray-700">Email Verified</label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingUser(null);
                    setFormData({
                      firstName: '',
                      lastName: '',
                      email: '',
                      phone: '',
                      role: 'teacher',
                      status: 'pending',
                      branchId: '',
                      branchIds: [],
                      department: ''
                    });
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (editingUser) {
                      setUsers(users.map(u =>
                        u.id === editingUser.id ? { ...u, ...formData } as User : u
                      ));
                      setEditingUser(null);
                    } else {
                      const newUser: User = {
                        ...formData as User,
                        id: `user-${Date.now()}`,
                        joinDate: new Date().toISOString().split('T')[0],
                        lastLogin: 'Never'
                      };
                      setUsers([...users, newUser]);
                      setShowAddModal(false);
                    }
                    setFormData({
                      firstName: '',
                      lastName: '',
                      email: '',
                      phone: '',
                      role: 'teacher',
                      status: 'pending',
                      branchId: '',
                      branchIds: [],
                      department: ''
                    });
                  }}
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white"
                >
                  {editingUser ? 'Update User' : 'Add User'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
};

export default UserManagement;