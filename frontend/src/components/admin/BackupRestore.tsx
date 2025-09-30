import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { apiClient } from '@/lib/api';
import { toast } from 'react-hot-toast';
import {
  Database,
  Download,
  Upload,
  RefreshCw,
  Clock,
  HardDrive,
  Shield,
  AlertTriangle,
  CheckCircle,
  FileArchive,
  Calendar,
  User
} from 'lucide-react';

interface Backup {
  _id: string;
  name: string;
  description: string;
  type: string;
  status: string;
  size: number;
  path: string;
  includesFiles: boolean;
  createdBy: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  lastRestoredAt?: string;
  restoredBy?: string;
}

const BackupRestore: React.FC = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<Backup | null>(null);
  const [backupDescription, setBackupDescription] = useState('');
  const [includeFiles, setIncludeFiles] = useState(false);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);

  const queryClient = useQueryClient();

  // Fetch backups
  const { data: backups, isLoading } = useQuery({
    queryKey: ['backups'],
    queryFn: async () => {
      const response = await apiClient.get('/admin/backups');
      return response.data.data;
    }
  });

  // Create backup mutation
  const createBackupMutation = useMutation({
    mutationFn: async (data: { description: string; includeFiles: boolean }) => {
      const response = await apiClient.post('/admin/backup', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      toast.success('Backup created successfully');
      setShowCreateModal(false);
      setBackupDescription('');
      setIncludeFiles(false);
      setIsCreatingBackup(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to create backup');
      setIsCreatingBackup(false);
    }
  });

  // Restore backup mutation
  const restoreBackupMutation = useMutation({
    mutationFn: async (backupId: string) => {
      const response = await apiClient.post(`/admin/restore/${backupId}`, {
        confirmRestore: true
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      toast.success('Restore initiated successfully');
      setSelectedBackup(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to restore backup');
    }
  });

  const handleCreateBackup = () => {
    if (!backupDescription) {
      toast.error('Please provide a description for the backup');
      return;
    }

    setIsCreatingBackup(true);
    createBackupMutation.mutate({
      description: backupDescription,
      includeFiles: includeFiles
    });
  };

  const handleRestore = (backup: Backup) => {
    if (confirm(`Are you sure you want to restore from backup "${backup.name}"? This will replace current data.`)) {
      restoreBackupMutation.mutate(backup._id);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'warning';
      case 'failed':
        return 'destructive';
      default:
        return 'default';
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading backups...</div>;
  }

  const latestBackup = backups && backups.length > 0 ? backups[0] : null;
  const totalBackupSize = backups?.reduce((sum: number, b: Backup) => sum + b.size, 0) || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Backup & Restore</h2>
          <p className="text-gray-600">Manage database backups and system restore points</p>
        </div>
        <Button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2"
        >
          <Database className="h-4 w-4" />
          Create Backup
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Backups</p>
                <p className="text-2xl font-bold">{backups?.length || 0}</p>
              </div>
              <FileArchive className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Size</p>
                <p className="text-2xl font-bold">{formatFileSize(totalBackupSize)}</p>
              </div>
              <HardDrive className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Last Backup</p>
                <p className="text-lg font-semibold">
                  {latestBackup ? new Date(latestBackup.createdAt).toLocaleDateString() : 'Never'}
                </p>
              </div>
              <Clock className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <Badge variant="success" className="mt-1">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Healthy
                </Badge>
              </div>
              <Shield className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Warning Card */}
      <Card className="border-yellow-200 bg-yellow-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="font-semibold text-yellow-800">Important Notice</p>
              <p className="text-sm text-yellow-700 mt-1">
                Restoring a backup will replace all current data. Always ensure you have a recent backup before performing a restore operation.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Backups List */}
      <Card>
        <CardHeader>
          <CardTitle>Available Backups</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Name</th>
                  <th className="text-left py-3 px-4">Description</th>
                  <th className="text-left py-3 px-4">Type</th>
                  <th className="text-left py-3 px-4">Size</th>
                  <th className="text-left py-3 px-4">Created</th>
                  <th className="text-left py-3 px-4">Created By</th>
                  <th className="text-left py-3 px-4">Status</th>
                  <th className="text-left py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {backups?.map((backup: Backup) => (
                  <tr key={backup._id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="font-medium">{backup.name}</div>
                      {backup.includesFiles && (
                        <Badge variant="secondary" className="mt-1 text-xs">
                          Includes Files
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 px-4">{backup.description}</td>
                    <td className="py-3 px-4">
                      <Badge variant="outline">{backup.type}</Badge>
                    </td>
                    <td className="py-3 px-4">{formatFileSize(backup.size)}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span className="text-sm">
                          {new Date(backup.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-sm">{backup.createdBy?.name || 'System'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={getStatusColor(backup.status)}>
                        {backup.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            // Download backup
                            window.open(`/api/admin/backups/${backup._id}/download`, '_blank');
                          }}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRestore(backup)}
                        >
                          <Upload className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(!backups || backups.length === 0) && (
              <div className="text-center py-8 text-gray-500">
                No backups found. Create your first backup.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create Backup Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-semibold mb-4">Create New Backup</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Backup Description *
                </label>
                <textarea
                  value={backupDescription}
                  onChange={(e) => setBackupDescription(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                  rows={3}
                  placeholder="Enter backup description (e.g., Before major update)"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="includeFiles"
                  checked={includeFiles}
                  onChange={(e) => setIncludeFiles(e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="includeFiles" className="text-sm">
                  Include uploaded files (increases backup size)
                </label>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">
                  <strong>Note:</strong> The backup process may take several minutes depending on the database size.
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowCreateModal(false);
                    setBackupDescription('');
                    setIncludeFiles(false);
                  }}
                  disabled={isCreatingBackup}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateBackup}
                  disabled={isCreatingBackup}
                  className="flex items-center gap-2"
                >
                  {isCreatingBackup ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Database className="h-4 w-4" />
                      Create Backup
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BackupRestore;