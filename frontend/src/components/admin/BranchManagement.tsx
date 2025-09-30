import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Badge } from '@/components/ui/Badge';
import { apiClient } from '@/lib/api';
import { toast } from 'react-hot-toast';
import {
  Building2,
  Plus,
  Edit,
  Trash2,
  MapPin,
  Phone,
  Mail,
  Users,
  Calendar,
  TrendingUp,
  Eye,
  X,
  Save
} from 'lucide-react';

interface Branch {
  _id: string;
  name: string;
  code: string;
  type: string;
  status: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  contact: {
    phone: {
      primary: string;
    };
    email: {
      primary: string;
    };
  };
  capacity: {
    maxStudents: number;
    currentStudents: number;
    maxTeachers: number;
    currentTeachers: number;
  };
  metrics?: {
    academicPerformance: {
      averageGrade: number;
    };
    attendance: {
      averageDaily: number;
    };
  };
}

const BranchManagement: React.FC = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    type: 'branch',
    status: 'active',
    address: {
      street: '',
      city: '',
      state: '',
      country: '',
      postalCode: ''
    },
    contact: {
      phone: { primary: '' },
      email: { primary: '' }
    },
    capacity: {
      maxStudents: 500,
      maxTeachers: 50
    }
  });

  const queryClient = useQueryClient();

  // Fetch branches
  const { data: branches, isLoading, error } = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const response = await apiClient.get('/admin/branches');
      return response.data.data;
    }
  });

  // Fetch branch hierarchy
  const { data: hierarchy } = useQuery({
    queryKey: ['branch-hierarchy'],
    queryFn: async () => {
      const response = await apiClient.get('/admin/branches/hierarchy');
      return response.data.data;
    }
  });

  // Create branch mutation
  const createBranchMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.post('/admin/branches', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      queryClient.invalidateQueries({ queryKey: ['branch-hierarchy'] });
      toast.success('Branch created successfully');
      setShowCreateModal(false);
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to create branch');
    }
  });

  // Update branch mutation
  const updateBranchMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiClient.put(`/admin/branches/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      queryClient.invalidateQueries({ queryKey: ['branch-hierarchy'] });
      toast.success('Branch updated successfully');
      setEditingBranch(null);
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to update branch');
    }
  });

  // Delete branch mutation
  const deleteBranchMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient.delete(`/admin/branches/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      queryClient.invalidateQueries({ queryKey: ['branch-hierarchy'] });
      toast.success('Branch deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to delete branch');
    }
  });

  // Get branch metrics
  const getBranchMetrics = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient.get(`/admin/branches/${id}/metrics`);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Metrics updated');
      queryClient.invalidateQueries({ queryKey: ['branches'] });
    }
  });

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      type: 'branch',
      status: 'active',
      address: {
        street: '',
        city: '',
        state: '',
        country: '',
        postalCode: ''
      },
      contact: {
        phone: { primary: '' },
        email: { primary: '' }
      },
      capacity: {
        maxStudents: 500,
        maxTeachers: 50
      }
    });
  };

  const handleCreate = () => {
    if (!formData.name || !formData.code) {
      toast.error('Please fill in required fields');
      return;
    }
    createBranchMutation.mutate(formData);
  };

  const handleUpdate = () => {
    if (!editingBranch || !formData.name || !formData.code) {
      toast.error('Please fill in required fields');
      return;
    }
    updateBranchMutation.mutate({
      id: editingBranch._id,
      data: formData
    });
  };

  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch);
    setFormData({
      name: branch.name,
      code: branch.code,
      type: branch.type,
      status: branch.status,
      address: branch.address || {
        street: '',
        city: '',
        state: '',
        country: '',
        postalCode: ''
      },
      contact: branch.contact || {
        phone: { primary: '' },
        email: { primary: '' }
      },
      capacity: {
        maxStudents: branch.capacity?.maxStudents || 500,
        maxTeachers: branch.capacity?.maxTeachers || 50
      }
    });
  };

  const handleDelete = (branch: Branch) => {
    if (confirm(`Are you sure you want to delete ${branch.name}?`)) {
      deleteBranchMutation.mutate(branch._id);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'inactive':
        return 'secondary';
      case 'suspended':
        return 'destructive';
      default:
        return 'default';
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading branches...</div>;
  }

  if (error) {
    return (
      <div className="text-center py-8 text-red-600">
        Error loading branches. Please try again.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Branch Management</h2>
          <p className="text-gray-600">Manage school branches and locations</p>
        </div>
        <Button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Branch
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Branches</p>
                <p className="text-2xl font-bold">{branches?.length || 0}</p>
              </div>
              <Building2 className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active</p>
                <p className="text-2xl font-bold">
                  {branches?.filter((b: Branch) => b.status === 'active').length || 0}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Students</p>
                <p className="text-2xl font-bold">
                  {branches?.reduce((sum: number, b: Branch) => sum + (b.capacity?.currentStudents || 0), 0) || 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Teachers</p>
                <p className="text-2xl font-bold">
                  {branches?.reduce((sum: number, b: Branch) => sum + (b.capacity?.currentTeachers || 0), 0) || 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Branch List */}
      <Card>
        <CardHeader>
          <CardTitle>Branches</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Code</th>
                  <th className="text-left py-3 px-4">Name</th>
                  <th className="text-left py-3 px-4">Location</th>
                  <th className="text-left py-3 px-4">Type</th>
                  <th className="text-left py-3 px-4">Status</th>
                  <th className="text-left py-3 px-4">Capacity</th>
                  <th className="text-left py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {branches?.map((branch: Branch) => (
                  <tr key={branch._id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{branch.code}</td>
                    <td className="py-3 px-4">{branch.name}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="text-sm">
                          {branch.address?.city || 'N/A'}, {branch.address?.state || 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="secondary">{branch.type}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={getStatusColor(branch.status)}>
                        {branch.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm">
                        <div>Students: {branch.capacity?.currentStudents || 0}/{branch.capacity?.maxStudents || 0}</div>
                        <div>Teachers: {branch.capacity?.currentTeachers || 0}/{branch.capacity?.maxTeachers || 0}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => getBranchMetrics.mutate(branch._id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(branch)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(branch)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(!branches || branches.length === 0) && (
              <div className="text-center py-8 text-gray-500">
                No branches found. Create your first branch.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingBranch) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">
                {editingBranch ? 'Edit Branch' : 'Create New Branch'}
              </h3>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingBranch(null);
                  resetForm();
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Branch Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter branch name"
                  />
                </div>

                <div>
                  <Label htmlFor="code">Branch Code *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., BR001"
                  />
                </div>

                <div>
                  <Label htmlFor="type">Type</Label>
                  <select
                    id="type"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="main">Main</option>
                    <option value="branch">Branch</option>
                    <option value="satellite">Satellite</option>
                    <option value="virtual">Virtual</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="status">Status</Label>
                  <select
                    id="status"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Address</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <Label htmlFor="street">Street</Label>
                    <Input
                      id="street"
                      value={formData.address.street}
                      onChange={(e) => setFormData({
                        ...formData,
                        address: { ...formData.address, street: e.target.value }
                      })}
                      placeholder="Street address"
                    />
                  </div>

                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.address.city}
                      onChange={(e) => setFormData({
                        ...formData,
                        address: { ...formData.address, city: e.target.value }
                      })}
                      placeholder="City"
                    />
                  </div>

                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={formData.address.state}
                      onChange={(e) => setFormData({
                        ...formData,
                        address: { ...formData.address, state: e.target.value }
                      })}
                      placeholder="State"
                    />
                  </div>

                  <div>
                    <Label htmlFor="country">Country</Label>
                    <Input
                      id="country"
                      value={formData.address.country}
                      onChange={(e) => setFormData({
                        ...formData,
                        address: { ...formData.address, country: e.target.value }
                      })}
                      placeholder="Country"
                    />
                  </div>

                  <div>
                    <Label htmlFor="postalCode">Postal Code</Label>
                    <Input
                      id="postalCode"
                      value={formData.address.postalCode}
                      onChange={(e) => setFormData({
                        ...formData,
                        address: { ...formData.address, postalCode: e.target.value }
                      })}
                      placeholder="Postal code"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Contact</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={formData.contact.phone.primary}
                      onChange={(e) => setFormData({
                        ...formData,
                        contact: {
                          ...formData.contact,
                          phone: { primary: e.target.value }
                        }
                      })}
                      placeholder="Phone number"
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.contact.email.primary}
                      onChange={(e) => setFormData({
                        ...formData,
                        contact: {
                          ...formData.contact,
                          email: { primary: e.target.value }
                        }
                      })}
                      placeholder="Email address"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-2">Capacity</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="maxStudents">Max Students</Label>
                    <Input
                      id="maxStudents"
                      type="number"
                      value={formData.capacity.maxStudents}
                      onChange={(e) => setFormData({
                        ...formData,
                        capacity: { ...formData.capacity, maxStudents: parseInt(e.target.value) }
                      })}
                      placeholder="Maximum students"
                    />
                  </div>

                  <div>
                    <Label htmlFor="maxTeachers">Max Teachers</Label>
                    <Input
                      id="maxTeachers"
                      type="number"
                      value={formData.capacity.maxTeachers}
                      onChange={(e) => setFormData({
                        ...formData,
                        capacity: { ...formData.capacity, maxTeachers: parseInt(e.target.value) }
                      })}
                      placeholder="Maximum teachers"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingBranch(null);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={editingBranch ? handleUpdate : handleCreate}
                  className="flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  {editingBranch ? 'Update Branch' : 'Create Branch'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BranchManagement;