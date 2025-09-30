import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import SystemOverview from '@/components/admin/SystemOverview';
import BranchManagement from '@/components/admin/BranchManagement';
import UserManagement from '@/components/admin/UserManagement';
import RoleManagement from '@/components/admin/RoleManagement';
import PermissionManagement from '@/components/admin/PermissionManagement';
import SecuritySettings from '@/components/admin/SecuritySettings';
import SystemConfiguration from '@/components/admin/SystemConfiguration';
import SystemMonitoring from '@/components/admin/SystemMonitoring';
import BackupRestore from '@/components/admin/BackupRestore';
import {
  Activity,
  Building2,
  Users,
  Shield,
  Key,
  Lock,
  Settings,
  Monitor,
  Database,
  AlertTriangle
} from 'lucide-react';

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const { user } = useAuth();
  const { connected, subscribe, unsubscribe } = useSocket();
  const queryClient = useQueryClient();

  // Check if user is admin
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'superadmin';
  const isSuperAdmin = user?.role === 'super_admin' || user?.role === 'superadmin';

  useEffect(() => {
    if (connected) {
      // Subscribe to admin events
      subscribe('role:changed', (data) => {
        queryClient.invalidateQueries({ queryKey: ['roles'] });
        toast.success('Roles updated');
      });

      subscribe('permission:changed', (data) => {
        queryClient.invalidateQueries({ queryKey: ['permissions'] });
        toast.success('Permissions updated');
      });

      subscribe('branch:changed', (data) => {
        queryClient.invalidateQueries({ queryKey: ['branches'] });
        toast.success('Branch updated');
      });

      subscribe('user:new-invitation', (data) => {
        queryClient.invalidateQueries({ queryKey: ['users'] });
        toast.success('New user invited');
      });

      subscribe('backup:finished', (data) => {
        queryClient.invalidateQueries({ queryKey: ['backups'] });
        toast.success('Backup completed');
      });

      subscribe('security:notification', (data) => {
        toast.error(`Security Alert: ${data.message}`);
      });
    }

    return () => {
      if (connected) {
        unsubscribe('role:changed');
        unsubscribe('permission:changed');
        unsubscribe('branch:changed');
        unsubscribe('user:new-invitation');
        unsubscribe('backup:finished');
        unsubscribe('security:notification');
      }
    };
  }, [connected, subscribe, unsubscribe, queryClient]);

  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-red-700 mb-2">Access Denied</h2>
          <p className="text-red-600">You don't have permission to access the admin dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-gray-600">Manage system settings, users, and configurations</p>
        {connected && (
          <div className="mt-2 text-sm text-green-600 flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            Real-time updates active
          </div>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2 h-auto p-1">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="branches" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Branches
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="permissions" className="flex items-center gap-2">
            <Key className="h-4 w-4" />
            Permissions
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            Security
          </TabsTrigger>
          <TabsTrigger value="config" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Config
          </TabsTrigger>
          <TabsTrigger value="monitoring" className="flex items-center gap-2">
            <Monitor className="h-4 w-4" />
            Monitor
          </TabsTrigger>
          <TabsTrigger value="backup" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Backup
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="overview">
            <SystemOverview />
          </TabsContent>

          <TabsContent value="branches">
            <BranchManagement />
          </TabsContent>

          <TabsContent value="users">
            <UserManagement />
          </TabsContent>

          <TabsContent value="roles">
            <RoleManagement />
          </TabsContent>

          <TabsContent value="permissions">
            <PermissionManagement />
          </TabsContent>

          <TabsContent value="security">
            <SecuritySettings />
          </TabsContent>

          <TabsContent value="config">
            <SystemConfiguration />
          </TabsContent>

          <TabsContent value="monitoring">
            <SystemMonitoring />
          </TabsContent>

          <TabsContent value="backup">
            <BackupRestore />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};

export default AdminDashboard;