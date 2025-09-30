import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import {
  User,
  Mail,
  Lock,
  Shield,
  Key,
  Smartphone,
  Globe,
  History,
  Settings,
  Camera,
  Save,
  Eye,
  EyeOff,
  Check,
  X,
  AlertTriangle,
  LogOut,
  Trash2
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const ProfileManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState('personal');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [emailForm, setEmailForm] = useState({
    newEmail: '',
    password: ''
  });
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const queryClient = useQueryClient();
  const { user, updateUser } = useAuth();

  // Fetch profile data
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await apiClient.get('/profile/me');
      return response.data.data;
    }
  });

  // Fetch login history
  const { data: loginHistory } = useQuery({
    queryKey: ['loginHistory'],
    queryFn: async () => {
      const response = await apiClient.get('/profile/login-history');
      return response.data.data;
    }
  });

  // Fetch active sessions
  const { data: sessions } = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      const response = await apiClient.get('/profile/sessions');
      return response.data.data;
    }
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.put('/profile/me', data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      updateUser(data.data);
      toast.success('Profile updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    }
  });

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.post('/profile/change-password', data);
      return response.data;
    },
    onSuccess: () => {
      toast.success('Password changed successfully. Please log in again.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      // Redirect to login after password change
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to change password');
    }
  });

  // Change email mutation
  const changeEmailMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.post('/profile/change-email', data);
      return response.data;
    },
    onSuccess: () => {
      toast.success('Verification email sent to your new email address');
      setEmailForm({ newEmail: '', password: '' });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to change email');
    }
  });

  // Enable 2FA mutation
  const enable2FAMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.post('/profile/2fa/enable', data);
      return response.data;
    },
    onSuccess: (data) => {
      // Show QR code for 2FA setup
      toast.success('Scan the QR code with your authenticator app');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to enable 2FA');
    }
  });

  // Disable 2FA mutation
  const disable2FAMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.post('/profile/2fa/disable', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Two-factor authentication disabled');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to disable 2FA');
    }
  });

  // Revoke session mutation
  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await apiClient.post(`/profile/sessions/${sessionId}/revoke`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session revoked successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to revoke session');
    }
  });

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiClient.delete('/profile/me', { data });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Account deleted successfully');
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to delete account');
    }
  });

  const handlePasswordChange = () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    changePasswordMutation.mutate(passwordForm);
  };

  const handleEmailChange = () => {
    if (!emailForm.newEmail || !emailForm.password) {
      toast.error('Please fill in all fields');
      return;
    }

    changeEmailMutation.mutate(emailForm);
  };

  const handleDeleteAccount = () => {
    if (deleteConfirm !== 'DELETE') {
      toast.error('Please type DELETE to confirm');
      return;
    }

    deleteAccountMutation.mutate({
      password: '',
      confirmDelete: 'DELETE'
    });
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Profile Management</h1>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="personal">Personal Information</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="sessions">Sessions</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Personal Information Tab */}
          <TabsContent value="personal">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  updateProfileMutation.mutate({
                    name: formData.get('name'),
                    phone: formData.get('phone'),
                    bio: formData.get('bio')
                  });
                }}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        name="name"
                        defaultValue={profile?.name}
                        placeholder="Enter your full name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="email">Email</Label>
                      <div className="flex gap-2">
                        <Input
                          id="email"
                          value={profile?.email}
                          disabled
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setActiveTab('security')}
                        >
                          Change
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        name="phone"
                        defaultValue={profile?.phone}
                        placeholder="Enter phone number"
                      />
                    </div>

                    <div>
                      <Label htmlFor="role">Role</Label>
                      <Input
                        id="role"
                        value={profile?.role?.displayName || profile?.role?.name}
                        disabled
                      />
                    </div>

                    <div className="md:col-span-2">
                      <Label htmlFor="bio">Bio</Label>
                      <textarea
                        id="bio"
                        name="bio"
                        className="w-full px-3 py-2 border rounded-lg"
                        rows={4}
                        defaultValue={profile?.bio}
                        placeholder="Tell us about yourself"
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <Button type="submit" className="flex items-center gap-2">
                      <Save className="h-4 w-4" />
                      Save Changes
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security">
            <div className="space-y-6">
              {/* Change Password */}
              <Card>
                <CardHeader>
                  <CardTitle>Change Password</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="currentPassword">Current Password</Label>
                      <div className="relative">
                        <Input
                          id="currentPassword"
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={passwordForm.currentPassword}
                          onChange={(e) => setPasswordForm(prev => ({
                            ...prev,
                            currentPassword: e.target.value
                          }))}
                          placeholder="Enter current password"
                        />
                        <button
                          type="button"
                          className="absolute right-3 top-1/2 -translate-y-1/2"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-500" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-500" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="newPassword">New Password</Label>
                      <div className="relative">
                        <Input
                          id="newPassword"
                          type={showNewPassword ? 'text' : 'password'}
                          value={passwordForm.newPassword}
                          onChange={(e) => setPasswordForm(prev => ({
                            ...prev,
                            newPassword: e.target.value
                          }))}
                          placeholder="Enter new password"
                        />
                        <button
                          type="button"
                          className="absolute right-3 top-1/2 -translate-y-1/2"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-500" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-500" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="confirmPassword">Confirm New Password</Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) => setPasswordForm(prev => ({
                          ...prev,
                          confirmPassword: e.target.value
                        }))}
                        placeholder="Confirm new password"
                      />
                    </div>

                    <Button onClick={handlePasswordChange} className="flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Change Password
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Change Email */}
              <Card>
                <CardHeader>
                  <CardTitle>Change Email</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="newEmail">New Email</Label>
                      <Input
                        id="newEmail"
                        type="email"
                        value={emailForm.newEmail}
                        onChange={(e) => setEmailForm(prev => ({
                          ...prev,
                          newEmail: e.target.value
                        }))}
                        placeholder="Enter new email"
                      />
                    </div>

                    <div>
                      <Label htmlFor="emailPassword">Confirm Password</Label>
                      <Input
                        id="emailPassword"
                        type="password"
                        value={emailForm.password}
                        onChange={(e) => setEmailForm(prev => ({
                          ...prev,
                          password: e.target.value
                        }))}
                        placeholder="Enter your password"
                      />
                    </div>

                    <Button onClick={handleEmailChange} className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Change Email
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Two-Factor Authentication */}
              <Card>
                <CardHeader>
                  <CardTitle>Two-Factor Authentication</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-gray-600">
                      Add an extra layer of security to your account by enabling two-factor authentication.
                    </p>

                    {profile?.twoFactorEnabled ? (
                      <div className="space-y-4">
                        <Badge variant="success" className="flex items-center gap-2 w-fit">
                          <Shield className="h-4 w-4" />
                          2FA Enabled
                        </Badge>
                        <Button
                          variant="destructive"
                          onClick={() => {
                            if (confirm('Are you sure you want to disable 2FA?')) {
                              disable2FAMutation.mutate({ password: '' });
                            }
                          }}
                        >
                          Disable 2FA
                        </Button>
                      </div>
                    ) : (
                      <Button
                        onClick={() => enable2FAMutation.mutate({ password: '', method: 'authenticator' })}
                        className="flex items-center gap-2"
                      >
                        <Shield className="h-4 w-4" />
                        Enable 2FA
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Sessions Tab */}
          <TabsContent value="sessions">
            <Card>
              <CardHeader>
                <CardTitle>Active Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {sessions?.map((session: any) => (
                    <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">
                            {session.device || 'Unknown Device'}
                          </span>
                          {session.current && (
                            <Badge variant="success">Current</Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          IP: {session.ip} • {session.location || 'Unknown Location'}
                        </p>
                        <p className="text-sm text-gray-500">
                          Last active: {new Date(session.lastActive).toLocaleString()}
                        </p>
                      </div>
                      {!session.current && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => revokeSessionMutation.mutate(session.id)}
                        >
                          <LogOut className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Login History */}
                <div className="mt-8">
                  <h3 className="font-semibold mb-4">Recent Login Activity</h3>
                  <div className="space-y-2">
                    {loginHistory?.map((login: any, index: number) => (
                      <div key={index} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div>
                          <p className="text-sm">
                            {login.success ? (
                              <Check className="inline h-4 w-4 text-green-500 mr-2" />
                            ) : (
                              <X className="inline h-4 w-4 text-red-500 mr-2" />
                            )}
                            {login.success ? 'Successful login' : 'Failed login attempt'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(login.timestamp).toLocaleString()} • IP: {login.ip}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Account Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Danger Zone */}
                  <div className="p-4 border-2 border-red-200 rounded-lg bg-red-50">
                    <h3 className="font-semibold text-red-600 mb-4 flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5" />
                      Danger Zone
                    </h3>

                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-2">
                          Once you delete your account, there is no going back. Please be certain.
                        </p>
                        <Input
                          placeholder="Type DELETE to confirm"
                          value={deleteConfirm}
                          onChange={(e) => setDeleteConfirm(e.target.value)}
                          className="mb-2"
                        />
                        <Button
                          variant="destructive"
                          onClick={handleDeleteAccount}
                          disabled={deleteConfirm !== 'DELETE'}
                          className="flex items-center gap-2"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete Account
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ProfileManagement;