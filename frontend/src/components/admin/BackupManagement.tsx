import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Progress } from '@/components/ui/Progress';
import {
  Database,
  Download,
  Upload,
  Clock,
  HardDrive,
  AlertTriangle,
  CheckCircle,
  FileArchive,
  Calendar,
  Settings,
  RefreshCw,
  Trash2,
  Eye,
  Shield,
  Server,
  Save,
  X,
  Info,
  ExternalLink
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { toast } from 'react-hot-toast';

interface BackupRecord {
  _id: string;
  filename: string;
  type: 'manual' | 'scheduled' | 'emergency';
  size: number;
  status: 'completed' | 'in_progress' | 'failed';
  createdAt: string;
  metadata: {
    collections: string[];
    recordCount: number;
    compressionRatio: number;
    checksum: string;
    createdBy: string;
  };
}

interface SystemInfo {
  totalSize: number;
  collections: Array<{
    name: string;
    count: number;
    size: number;
  }>;
  lastBackup: string;
  autoBackupEnabled: boolean;
  backupRetentionDays: number;
}

const BackupManagement: React.FC = () => {
  const [showCreateBackup, setShowCreateBackup] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<BackupRecord | null>(null);
  const [backupInProgress, setBackupInProgress] = useState(false);
  const [restoreInProgress, setRestoreInProgress] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);
  const [restoreProgress, setRestoreProgress] = useState(0);
  const [backupType, setBackupType] = useState<'full' | 'incremental'>('full');
  const [backupDescription, setBackupDescription] = useState('');

  const queryClient = useQueryClient();

  // Fetch backup records
  const { data: backups, isLoading: backupsLoading } = useQuery({
    queryKey: ['backups'],
    queryFn: async () => {
      const response = await apiClient.get('/api/system/backups');
      return response.data;
    }
  });

  // Fetch system info
  const { data: systemInfo, isLoading: systemInfoLoading } = useQuery({
    queryKey: ['system-info'],
    queryFn: async () => {
      const response = await apiClient.get('/api/system/info');
      return response.data;
    }
  });

  // Create backup mutation
  const createBackupMutation = useMutation({
    mutationFn: async (backupData: { type: string; description: string }) => {
      setBackupInProgress(true);
      setBackupProgress(0);

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setBackupProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + Math.random() * 10;
        });
      }, 500);

      const response = await apiClient.post('/api/system/backup', backupData);

      clearInterval(progressInterval);
      setBackupProgress(100);

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      queryClient.invalidateQueries({ queryKey: ['system-info'] });
      setShowCreateBackup(false);
      setBackupInProgress(false);
      setBackupProgress(0);
      setBackupDescription('');
      toast.success('Backup created successfully');
    },
    onError: (error: any) => {
      setBackupInProgress(false);
      setBackupProgress(0);
      toast.error(error.response?.data?.message || 'Failed to create backup');
    }
  });

  // Restore backup mutation
  const restoreBackupMutation = useMutation({
    mutationFn: async (backupId: string) => {
      setRestoreInProgress(true);
      setRestoreProgress(0);

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setRestoreProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + Math.random() * 10;
        });
      }, 500);

      const response = await apiClient.post(`/api/system/restore/${backupId}`);

      clearInterval(progressInterval);
      setRestoreProgress(100);

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      queryClient.invalidateQueries({ queryKey: ['system-info'] });
      setShowRestoreModal(false);
      setSelectedBackup(null);
      setRestoreInProgress(false);
      setRestoreProgress(0);
      toast.success('System restored successfully');
    },
    onError: (error: any) => {
      setRestoreInProgress(false);
      setRestoreProgress(0);
      toast.error(error.response?.data?.message || 'Failed to restore backup');
    }
  });

  // Delete backup mutation
  const deleteBackupMutation = useMutation({
    mutationFn: async (backupId: string) => {
      const response = await apiClient.delete(`/api/system/backups/${backupId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      queryClient.invalidateQueries({ queryKey: ['system-info'] });
      toast.success('Backup deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete backup');
    }
  });

  const handleCreateBackup = () => {
    createBackupMutation.mutate({
      type: backupType,
      description: backupDescription
    });
  };

  const handleRestore = (backup: BackupRecord) => {
    setSelectedBackup(backup);
    setShowRestoreModal(true);
  };

  const handleConfirmRestore = () => {
    if (selectedBackup) {
      restoreBackupMutation.mutate(selectedBackup._id);
    }
  };

  const handleDeleteBackup = (backupId: string) => {
    if (window.confirm('Are you sure you want to delete this backup? This action cannot be undone.')) {
      deleteBackupMutation.mutate(backupId);
    }
  };

  const handleDownloadBackup = (backup: BackupRecord) => {
    const downloadUrl = `/api/system/backups/${backup._id}/download`;
    window.open(downloadUrl, '_blank');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'failed': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'manual': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'scheduled': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'emergency': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Backup & Restore Management</h2>
          <p className="text-gray-600 mt-1">Manage system backups and restore operations</p>
        </div>
        <Button
          onClick={() => setShowCreateBackup(true)}
          disabled={backupInProgress}
          className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
        >
          {backupInProgress ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Creating Backup...
            </>
          ) : (
            <>
              <Database className="w-4 h-4 mr-2" />
              Create Backup
            </>
          )}
        </Button>
      </div>

      {/* System Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="backdrop-blur-glass bg-gradient-to-br from-white/90 via-white/70 to-blue-50/50 border border-white/30 shadow-premium">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Database Size</p>
                <p className="text-2xl font-bold text-gray-900">
                  {systemInfo ? formatFileSize(systemInfo.totalSize) : 'Loading...'}
                </p>
              </div>
              <Database className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-glass bg-gradient-to-br from-white/90 via-white/70 to-green-50/50 border border-white/30 shadow-premium">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Total Backups</p>
                <p className="text-2xl font-bold text-gray-900">{backups?.length || 0}</p>
              </div>
              <FileArchive className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-glass bg-gradient-to-br from-white/90 via-white/70 to-purple-50/50 border border-white/30 shadow-premium">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">Last Backup</p>
                <p className="text-sm font-bold text-gray-900">
                  {systemInfo?.lastBackup ? formatDate(systemInfo.lastBackup) : 'Never'}
                </p>
              </div>
              <Clock className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-glass bg-gradient-to-br from-white/90 via-white/70 to-orange-50/50 border border-white/30 shadow-premium">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-600">Auto Backup</p>
                <p className="text-sm font-bold text-gray-900">
                  {systemInfo?.autoBackupEnabled ? 'Enabled' : 'Disabled'}
                </p>
              </div>
              <Settings className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Collections Overview */}
      {systemInfo && (
        <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Server className="h-6 w-6 text-blue-600" />
              Database Collections
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {systemInfo.collections.map((collection) => (
                <div key={collection.name} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900 capitalize">{collection.name}</h4>
                    <Badge variant="outline">{collection.count} records</Badge>
                  </div>
                  <p className="text-sm text-gray-600">{formatFileSize(collection.size)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Backup Records */}
      <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <FileArchive className="h-6 w-6 text-blue-600" />
            Backup History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {backupsLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="animate-pulse p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-48"></div>
                    </div>
                    <div className="flex space-x-2">
                      <div className="h-8 bg-gray-200 rounded w-20"></div>
                      <div className="h-8 bg-gray-200 rounded w-20"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : backups?.length === 0 ? (
            <div className="text-center py-8">
              <FileArchive className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No backups found. Create your first backup.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {backups?.map((backup: BackupRecord) => (
                <div key={backup._id} className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-medium text-gray-900">{backup.filename}</h4>
                        <Badge className={getStatusColor(backup.status)}>
                          {backup.status}
                        </Badge>
                        <Badge className={getTypeColor(backup.type)}>
                          {backup.type}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">Size:</span> {formatFileSize(backup.size)}
                        </div>
                        <div>
                          <span className="font-medium">Records:</span> {backup.metadata.recordCount.toLocaleString()}
                        </div>
                        <div>
                          <span className="font-medium">Collections:</span> {backup.metadata.collections.length}
                        </div>
                        <div>
                          <span className="font-medium">Created:</span> {formatDate(backup.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadBackup(backup)}
                        className="hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRestore(backup)}
                        disabled={backup.status !== 'completed' || restoreInProgress}
                        className="hover:bg-green-50 hover:text-green-600"
                      >
                        <Upload className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteBackup(backup._id)}
                        className="hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Backup Modal */}
      <Modal
        isOpen={showCreateBackup}
        onClose={() => {
          if (!backupInProgress) {
            setShowCreateBackup(false);
            setBackupDescription('');
            setBackupType('full');
          }
        }}
        title="Create System Backup"
        size="md"
      >
        <div className="space-y-6">
          {backupInProgress ? (
            <div className="space-y-4">
              <div className="text-center">
                <RefreshCw className="h-12 w-12 text-blue-500 mx-auto mb-4 animate-spin" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Creating Backup</h3>
                <p className="text-gray-600">Please wait while we create your backup...</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progress</span>
                  <span>{Math.round(backupProgress)}%</span>
                </div>
                <Progress value={backupProgress} className="w-full" />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Backup Type
                </label>
                <select
                  value={backupType}
                  onChange={(e) => setBackupType(e.target.value as 'full' | 'incremental')}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="full">Full Backup</option>
                  <option value="incremental">Incremental Backup</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <Input
                  value={backupDescription}
                  onChange={(e) => setBackupDescription(e.target.value)}
                  placeholder="Enter backup description"
                />
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start">
                  <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3" />
                  <div>
                    <h4 className="text-sm font-medium text-yellow-800">Important Notice</h4>
                    <p className="text-sm text-yellow-700 mt-1">
                      Creating a backup may temporarily affect system performance. We recommend running backups during low-usage periods.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={() => setShowCreateBackup(false)}
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateBackup}
                  disabled={createBackupMutation.isPending}
                  className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white"
                >
                  <Database className="w-4 h-4 mr-2" />
                  Create Backup
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Restore Confirmation Modal */}
      <Modal
        isOpen={showRestoreModal}
        onClose={() => {
          if (!restoreInProgress) {
            setShowRestoreModal(false);
            setSelectedBackup(null);
          }
        }}
        title="Restore System Backup"
        size="md"
      >
        <div className="space-y-6">
          {restoreInProgress ? (
            <div className="space-y-4">
              <div className="text-center">
                <RefreshCw className="h-12 w-12 text-green-500 mx-auto mb-4 animate-spin" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Restoring System</h3>
                <p className="text-gray-600">Please wait while we restore your system...</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progress</span>
                  <span>{Math.round(restoreProgress)}%</span>
                </div>
                <Progress value={restoreProgress} className="w-full" />
              </div>
            </div>
          ) : (
            <>
              {selectedBackup && (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">Backup Details</h4>
                    <div className="space-y-1 text-sm text-blue-800">
                      <p><strong>Filename:</strong> {selectedBackup.filename}</p>
                      <p><strong>Size:</strong> {formatFileSize(selectedBackup.size)}</p>
                      <p><strong>Created:</strong> {formatDate(selectedBackup.createdAt)}</p>
                      <p><strong>Records:</strong> {selectedBackup.metadata.recordCount.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 mr-3" />
                      <div>
                        <h4 className="text-sm font-medium text-red-800">Warning</h4>
                        <p className="text-sm text-red-700 mt-1">
                          Restoring this backup will completely replace all current data. This action cannot be undone.
                          Make sure you have a recent backup of your current data before proceeding.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowRestoreModal(false);
                    setSelectedBackup(null);
                  }}
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmRestore}
                  disabled={restoreBackupMutation.isPending}
                  className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Restore System
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default BackupManagement;