import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/Badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Plus,
  Edit,
  Trash2,
  Settings,
  DollarSign,
  Users,
  Calendar,
  Eye,
  EyeOff,
  Target,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';

interface FeeCategory {
  id: string;
  name: string;
  description: string;
  amount: number;
  type: 'mandatory' | 'optional';
  academic_year: string;
  term: 'first' | 'second' | 'third' | 'annual';
  due_date: string;
  late_fee_percentage: number;
  grace_period_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function FeeCategoryManagement() {
  const [categories, setCategories] = useState<FeeCategory[]>([
    {
      id: '1',
      name: 'Tuition Fee',
      description: 'Monthly tuition fee for academic instruction',
      amount: 500,
      type: 'mandatory',
      academic_year: '2024',
      term: 'first',
      due_date: '2024-01-15',
      late_fee_percentage: 5,
      grace_period_days: 5,
      is_active: true,
      created_at: '2024-01-01',
      updated_at: '2024-01-01'
    },
    {
      id: '2',
      name: 'Laboratory Fee',
      description: 'Fee for laboratory equipment and materials',
      amount: 150,
      type: 'mandatory',
      academic_year: '2024',
      term: 'first',
      due_date: '2024-01-15',
      late_fee_percentage: 2,
      grace_period_days: 10,
      is_active: true,
      created_at: '2024-01-01',
      updated_at: '2024-01-01'
    },
    {
      id: '3',
      name: 'Library Fee',
      description: 'Annual library access and book rental fee',
      amount: 75,
      type: 'mandatory',
      academic_year: '2024',
      term: 'annual',
      due_date: '2024-02-01',
      late_fee_percentage: 3,
      grace_period_days: 7,
      is_active: true,
      created_at: '2024-01-01',
      updated_at: '2024-01-01'
    },
    {
      id: '4',
      name: 'Transport Fee',
      description: 'Monthly school bus transportation fee',
      amount: 120,
      type: 'optional',
      academic_year: '2024',
      term: 'first',
      due_date: '2024-01-10',
      late_fee_percentage: 5,
      grace_period_days: 3,
      is_active: true,
      created_at: '2024-01-01',
      updated_at: '2024-01-01'
    },
    {
      id: '5',
      name: 'Sports Fee',
      description: 'Fee for sports activities and equipment',
      amount: 100,
      type: 'optional',
      academic_year: '2024',
      term: 'annual',
      due_date: '2024-03-01',
      late_fee_percentage: 2,
      grace_period_days: 15,
      is_active: false,
      created_at: '2024-01-01',
      updated_at: '2024-01-01'
    }
  ]);

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<FeeCategory | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formData, setFormData] = useState<Partial<FeeCategory>>({});

  const filteredCategories = categories.filter(category => {
    const matchesSearch = category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         category.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || category.type === typeFilter;
    const matchesStatus = statusFilter === 'all' ||
                         (statusFilter === 'active' && category.is_active) ||
                         (statusFilter === 'inactive' && !category.is_active);

    return matchesSearch && matchesType && matchesStatus;
  });

  const handleCreateCategory = () => {
    setFormData({
      name: '',
      description: '',
      amount: 0,
      type: 'mandatory',
      academic_year: '2024',
      term: 'first',
      due_date: '',
      late_fee_percentage: 0,
      grace_period_days: 5,
      is_active: true
    });
    setIsCreateDialogOpen(true);
  };

  const handleEditCategory = (category: FeeCategory) => {
    setSelectedCategory(category);
    setFormData(category);
    setIsEditDialogOpen(true);
  };

  const handleSaveCategory = () => {
    if (selectedCategory) {
      // Update existing category
      setCategories(prev => prev.map(cat =>
        cat.id === selectedCategory.id
          ? { ...cat, ...formData, updated_at: new Date().toISOString() }
          : cat
      ));
      setIsEditDialogOpen(false);
    } else {
      // Create new category
      const newCategory: FeeCategory = {
        ...formData as FeeCategory,
        id: Date.now().toString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      setCategories(prev => [...prev, newCategory]);
      setIsCreateDialogOpen(false);
    }

    setSelectedCategory(null);
    setFormData({});
  };

  const handleDeleteCategory = (categoryId: string) => {
    if (confirm('Are you sure you want to delete this fee category?')) {
      setCategories(prev => prev.filter(cat => cat.id !== categoryId));
    }
  };

  const toggleCategoryStatus = (categoryId: string) => {
    setCategories(prev => prev.map(cat =>
      cat.id === categoryId
        ? { ...cat, is_active: !cat.is_active, updated_at: new Date().toISOString() }
        : cat
    ));
  };

  const stats = {
    totalCategories: categories.length,
    activeCategories: categories.filter(cat => cat.is_active).length,
    mandatoryCategories: categories.filter(cat => cat.type === 'mandatory').length,
    totalAmount: categories.filter(cat => cat.is_active).reduce((sum, cat) => sum + cat.amount, 0)
  };

  return (
    <div className="space-y-6">
      {/* Header and Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-slate-200 dark:border-slate-700 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/20 dark:to-blue-900/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Categories</CardTitle>
            <Settings className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCategories}</div>
            <p className="text-xs text-muted-foreground">Fee categories defined</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-700 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/20 dark:to-green-900/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Categories</CardTitle>
            <Eye className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeCategories}</div>
            <p className="text-xs text-muted-foreground">Currently collecting</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-700 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/20 dark:to-purple-900/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mandatory Fees</CardTitle>
            <AlertTriangle className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.mandatoryCategories}</div>
            <p className="text-xs text-muted-foreground">Required payments</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-700 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950/20 dark:to-orange-900/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
            <DollarSign className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalAmount}</div>
            <p className="text-xs text-muted-foreground">Active fees sum</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card className="border-slate-200 dark:border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Fee Categories Management</span>
            <Button onClick={handleCreateCategory} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <Input
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="mandatory">Mandatory</SelectItem>
                <SelectItem value="optional">Optional</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Categories List */}
          <div className="space-y-4">
            {filteredCategories.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No fee categories found matching your filters.
              </div>
            ) : (
              filteredCategories.map((category) => (
                <Card key={category.id} className={`border transition-all duration-200 hover:shadow-md ${
                  category.is_active
                    ? 'border-slate-200 dark:border-slate-700'
                    : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50'
                }`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <h3 className="text-lg font-semibold">{category.name}</h3>
                          <Badge
                            variant={category.type === 'mandatory' ? 'destructive' : 'secondary'}
                            className="text-xs"
                          >
                            {category.type}
                          </Badge>
                          <Badge
                            variant={category.is_active ? 'default' : 'secondary'}
                            className="text-xs"
                          >
                            {category.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>

                        <p className="text-sm text-muted-foreground mb-4">{category.description}</p>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="font-medium text-green-600">${category.amount}</span>
                            <p className="text-muted-foreground">Amount</p>
                          </div>
                          <div>
                            <span className="font-medium">{category.term.charAt(0).toUpperCase() + category.term.slice(1)}</span>
                            <p className="text-muted-foreground">Term</p>
                          </div>
                          <div>
                            <span className="font-medium">{new Date(category.due_date).toLocaleDateString()}</span>
                            <p className="text-muted-foreground">Due Date</p>
                          </div>
                          <div>
                            <span className="font-medium">{category.late_fee_percentage}%</span>
                            <p className="text-muted-foreground">Late Fee</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleCategoryStatus(category.id)}
                          className="h-8 w-8 p-0"
                        >
                          {category.is_active ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditCategory(category)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteCategory(category.id)}
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isCreateDialogOpen || isEditDialogOpen} onOpenChange={() => {
        setIsCreateDialogOpen(false);
        setIsEditDialogOpen(false);
        setSelectedCategory(null);
        setFormData({});
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedCategory ? 'Edit Fee Category' : 'Create New Fee Category'}
            </DialogTitle>
            <DialogDescription>
              {selectedCategory ? 'Update the fee category details below.' : 'Fill in the details to create a new fee category.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Category Name</Label>
                <Input
                  id="name"
                  value={formData.name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Tuition Fee"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount ($)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={formData.amount || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select
                  value={formData.type || 'mandatory'}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, type: value as 'mandatory' | 'optional' }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mandatory">Mandatory</SelectItem>
                    <SelectItem value="optional">Optional</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="term">Term</Label>
                <Select
                  value={formData.term || 'first'}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, term: value as 'first' | 'second' | 'third' | 'annual' }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select term" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="first">First Term</SelectItem>
                    <SelectItem value="second">Second Term</SelectItem>
                    <SelectItem value="third">Third Term</SelectItem>
                    <SelectItem value="annual">Annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="due_date">Due Date</Label>
                <Input
                  id="due_date"
                  type="date"
                  value={formData.due_date || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="academic_year">Academic Year</Label>
                <Select
                  value={formData.academic_year || '2024'}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, academic_year: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2024">2024-2025</SelectItem>
                    <SelectItem value="2023">2023-2024</SelectItem>
                    <SelectItem value="2022">2022-2023</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="late_fee_percentage">Late Fee (%)</Label>
                <Input
                  id="late_fee_percentage"
                  type="number"
                  step="0.1"
                  value={formData.late_fee_percentage || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, late_fee_percentage: parseFloat(e.target.value) || 0 }))}
                  placeholder="0.0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="grace_period_days">Grace Period (Days)</Label>
                <Input
                  id="grace_period_days"
                  type="number"
                  value={formData.grace_period_days || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, grace_period_days: parseInt(e.target.value) || 0 }))}
                  placeholder="5"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe this fee category..."
                rows={3}
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active !== false}
                onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300"
              />
              <Label htmlFor="is_active">Active (Start collecting this fee immediately)</Label>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => {
                setIsCreateDialogOpen(false);
                setIsEditDialogOpen(false);
                setSelectedCategory(null);
                setFormData({});
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveCategory} className="bg-blue-600 hover:bg-blue-700">
              {selectedCategory ? 'Update Category' : 'Create Category'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}