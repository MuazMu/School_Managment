import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, GraduationCap, Users, BookOpen, TrendingUp, Award, AlertCircle, CheckCircle } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useBranch } from '@/contexts/BranchContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface GradeLevel {
  id: string;
  grade: string;
  max_capacity: number;
  current_enrollment: number;
  created_at: string;
  updated_at: string;
}

interface GradeLevelCreate {
  grade: string;
  branch_id?: string;
}

export default function GradeLevelsPage() {
  const { selectedBranch } = useBranch();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingGradeLevel, setEditingGradeLevel] = useState<GradeLevel | null>(null);
  const [formData, setFormData] = useState<GradeLevelCreate>({
    grade: '',
  });

  // Fetch grade levels using branch-aware endpoint
  const { data: gradeLevels = [], isLoading } = useQuery({
    queryKey: ['grade-levels', selectedBranch],
    queryFn: async () => {
      const { data, error } = await apiClient.getGradeLevelsByBranch(selectedBranch);
      if (error) throw new Error(error);
      return data || [];
    },
    enabled: !!selectedBranch,
  });

  // Fetch all students for enrollment calculation
  const { data: allStudents = [] } = useQuery({
    queryKey: ['students', selectedBranch],
    queryFn: async () => {
      const { data, error } = await apiClient.getStudents();
      if (error) throw new Error(error);
      return data || [];
    },
    enabled: !!selectedBranch,
  });

  // Fetch all classes for capacity calculation
  const { data: allClasses = [] } = useQuery({
    queryKey: ['classes', selectedBranch],
    queryFn: async () => {
      const { data, error } = await apiClient.getClasses();
      if (error) throw new Error(error);
      return data || [];
    },
    enabled: !!selectedBranch,
  });

  // Create grade level mutation
  const createMutation = useMutation({
    mutationFn: async (data: GradeLevelCreate) => {
      const dataToSubmit = {
        ...data,
        ...(selectedBranch && selectedBranch !== 'all' ? { branch_id: selectedBranch } : {})
      };
      const { data: result, error } = await apiClient.createGradeLevel(dataToSubmit);
      if (error) throw new Error(error);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grade-levels'] });
      setIsCreateDialogOpen(false);
      setFormData({ grade: '' });
      toast({
        title: 'Success',
        description: 'Grade level created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create grade level',
        variant: 'destructive',
      });
    },
  });

  // Update grade level mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<GradeLevelCreate> }) => {
      const { data: result, error } = await apiClient.updateGradeLevel(id, data);
      if (error) throw new Error(error);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grade-levels'] });
      setEditingGradeLevel(null);
      setFormData({ grade: '' });
      toast({
        title: 'Success',
        description: 'Grade level updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update grade level',
        variant: 'destructive',
      });
    },
  });

  // Delete grade level mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await apiClient.deleteGradeLevel(id);
      if (error) throw new Error(error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grade-levels'] });
      toast({
        title: 'Success',
        description: 'Grade level deleted successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete grade level',
        variant: 'destructive',
      });
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.grade.trim()) return;
    createMutation.mutate(formData);
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGradeLevel || !formData.grade.trim()) return;
    updateMutation.mutate({
      id: editingGradeLevel.id,
      data: { grade: formData.grade }
    });
  };

  const handleDelete = (gradeLevel: GradeLevel) => {
    if (window.confirm(`Are you sure you want to delete "${gradeLevel.grade}"?`)) {
      deleteMutation.mutate(gradeLevel.id);
    }
  };

  const startEdit = (gradeLevel: GradeLevel) => {
    setEditingGradeLevel(gradeLevel);
    setFormData({ grade: gradeLevel.grade });
  };

  // Calculate real-time statistics for each grade level
  const getGradeLevelStats = (gradeLevel: GradeLevel) => {
    // Filter classes for this grade level
    const gradeClasses = allClasses.filter(cls => cls.grade_level_id === gradeLevel.id);

    // Calculate total capacity from all classes
    const totalCapacity = gradeClasses.reduce((sum, cls) => sum + (cls.max_capacity || 0), 0);

    // Calculate enrollment by counting students in grade classes
    const enrolledStudents = allStudents.filter(student => {
      if (!student.class_id) return false;
      return gradeClasses.some(cls => cls.id === student.class_id);
    });

    return {
      currentEnrollment: enrolledStudents.length,
      maxCapacity: totalCapacity || gradeLevel.max_capacity,
    };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Premium Hero Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-cyan-500/10 rounded-3xl">
          <div className="absolute top-4 left-4 w-16 h-16 bg-emerald-400/20 rounded-full animate-pulse"></div>
          <div className="absolute bottom-4 right-8 w-12 h-12 bg-teal-400/20 rounded-full animate-pulse delay-1000"></div>
          <div className="absolute top-8 right-16 w-8 h-8 bg-cyan-400/20 rounded-full animate-pulse delay-2000"></div>
        </div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-8">
          <div className="flex items-center space-x-6">
            <div className="relative">
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl shadow-glow-emerald rotate-3 hover:rotate-0 transition-transform duration-300">
                <GraduationCap className="h-10 w-10 text-white" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-gradient-to-r from-teal-400 to-cyan-400 rounded-full animate-bounce"></div>
            </div>
            <div className="flex-1">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 bg-clip-text text-transparent mb-2">
                Grade Level Management
              </h1>
              <p className="text-lg text-slate-600 max-w-2xl">
                Organize and manage educational grade levels with real-time enrollment tracking and capacity management
              </p>
            </div>
          </div>

          {/* Wave decoration */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-b-3xl"></div>
        </div>
      </div>

      {/* Action Bar */}
      <Card className="bg-white/80 backdrop-blur-glass border-white/20 shadow-premium">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Award className="h-5 w-5 text-emerald-600" />
                <span className="font-medium text-slate-700">Quick Actions</span>
              </div>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Grade Level
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-white/95 backdrop-blur-glass border-white/20">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 to-teal-50/50 rounded-lg"></div>
                <div className="relative">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-semibold text-slate-800">Create New Grade Level</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateSubmit} className="space-y-4 mt-4">
                    <div>
                      <Label htmlFor="grade" className="text-sm font-medium text-slate-700">Grade Level Name</Label>
                      <Input
                        id="grade"
                        value={formData.grade}
                        onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                        placeholder="e.g., Grade 1, KG1, Pre-K"
                        required
                        className="mt-1 bg-white/50 border-white/20 focus:border-emerald-500"
                      />
                    </div>
                    <div className="flex space-x-3 pt-4">
                      <Button
                        type="submit"
                        disabled={createMutation.isPending}
                        className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white"
                      >
                        {createMutation.isPending ? 'Creating...' : 'Create Grade Level'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsCreateDialogOpen(false)}
                        className="border-slate-300 text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Grade Levels Grid */}
      {gradeLevels.length === 0 ? (
        <Card className="bg-white/80 backdrop-blur-glass border-white/20 shadow-premium">
          <CardContent className="p-12 text-center">
            <div className="relative mb-6">
              <div className="w-24 h-24 bg-gradient-to-r from-emerald-100 to-teal-100 rounded-full mx-auto flex items-center justify-center">
                <GraduationCap className="h-12 w-12 text-emerald-600" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-r from-teal-400 to-cyan-400 rounded-full animate-bounce"></div>
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">No Grade Levels Yet</h3>
            <p className="text-slate-600 mb-6 max-w-md mx-auto">
              Start organizing your school by creating the first grade level. This will help you manage students by their educational level.
            </p>
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create First Grade Level
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {gradeLevels.map((gradeLevel, index) => {
            const stats = getGradeLevelStats(gradeLevel);
            const percentage = stats.maxCapacity > 0 ? (stats.currentEnrollment / stats.maxCapacity) * 100 : 0;
            const isNearCapacity = percentage >= 80;
            const isFull = percentage >= 95;

            return (
              <Card
                key={gradeLevel.id}
                className={`bg-white/80 backdrop-blur-glass border-white/20 shadow-premium hover:shadow-glow-emerald transition-all duration-300 transform hover:scale-105 animate-fade-in`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold text-slate-800 flex items-center">
                      <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center mr-3">
                        <GraduationCap className="h-5 w-5 text-white" />
                      </div>
                      {gradeLevel.grade}
                    </CardTitle>
                    <div className="flex space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(gradeLevel)}
                        className="h-8 w-8 p-0 hover:bg-emerald-100 hover:text-emerald-700"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(gradeLevel)}
                        className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-600">Enrollment</span>
                    <Badge
                      variant={isFull ? "destructive" : isNearCapacity ? "warning" : "secondary"}
                      className="text-xs"
                    >
                      {stats.currentEnrollment}/{stats.maxCapacity}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Capacity</span>
                      <span className={`font-medium ${isFull ? 'text-red-600' : isNearCapacity ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                    <Progress
                      value={percentage}
                      className={`h-2 ${isFull ? 'bg-red-100' : isNearCapacity ? 'bg-amber-100' : 'bg-emerald-100'}`}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <div className="flex items-center text-xs text-slate-500">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Created {new Date(gradeLevel.created_at).toLocaleDateString()}
                    </div>
                    {isFull && (
                      <div className="flex items-center text-xs text-red-600">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        At Capacity
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingGradeLevel} onOpenChange={() => setEditingGradeLevel(null)}>
        <DialogContent className="bg-white/95 backdrop-blur-glass border-white/20">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 to-teal-50/50 rounded-lg"></div>
          <div className="relative">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold text-slate-800">Edit Grade Level</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdateSubmit} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="edit-grade" className="text-sm font-medium text-slate-700">Grade Level Name</Label>
                <Input
                  id="edit-grade"
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  placeholder="e.g., Grade 1, KG1, Pre-K"
                  required
                  className="mt-1 bg-white/50 border-white/20 focus:border-emerald-500"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <Button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white"
                >
                  {updateMutation.isPending ? 'Updating...' : 'Update Grade Level'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingGradeLevel(null)}
                  className="border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}