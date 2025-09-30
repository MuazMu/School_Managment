import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Switch } from '@/components/ui/switch';
import {
  Shield,
  Lock,
  Key,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  UserCheck,
  Globe,
  Smartphone,
  Mail,
  Clock,
  Calendar,
  RefreshCw,
  Activity,
  Fingerprint,
  ShieldCheck,
  ShieldOff,
  AlertCircle,
  Settings,
  Database,
  Wifi,
  WifiOff,
  Monitor,
  Server,
  Cloud,
  HardDrive,
  FileText,
  Download,
  Upload
} from 'lucide-react';

interface SecurityPolicy {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
  lastModified: string;
  modifiedBy: string;
}

interface AuthenticationSettings {
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumbers: boolean;
  passwordRequireSpecialChars: boolean;
  passwordExpirationDays: number;
  passwordHistoryCount: number;
  maxLoginAttempts: number;
  lockoutDuration: number;
  sessionTimeout: number;
  rememberMeDuration: number;
  twoFactorEnabled: boolean;
  twoFactorMethods: string[];
  singleSignOnEnabled: boolean;
  allowedDomains: string[];
  ipWhitelist: string[];
  ipBlacklist: string[];
}

const SecuritySettings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'policies' | 'authentication' | 'access' | 'audit' | 'backup'>('policies');
  const [showPasswordGenerator, setShowPasswordGenerator] = useState(false);

  // Mock data - replace with API calls
  const [authSettings, setAuthSettings] = useState<AuthenticationSettings>({
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireLowercase: true,
    passwordRequireNumbers: true,
    passwordRequireSpecialChars: true,
    passwordExpirationDays: 90,
    passwordHistoryCount: 5,
    maxLoginAttempts: 5,
    lockoutDuration: 30,
    sessionTimeout: 30,
    rememberMeDuration: 7,
    twoFactorEnabled: true,
    twoFactorMethods: ['sms', 'email', 'authenticator'],
    singleSignOnEnabled: false,
    allowedDomains: ['school.edu', 'admin.school.edu'],
    ipWhitelist: [],
    ipBlacklist: []
  });

  const [policies, setPolicies] = useState<SecurityPolicy[]>([
    {
      id: '1',
      name: 'Enforce Strong Passwords',
      description: 'Requires users to create passwords with minimum complexity requirements',
      enabled: true,
      severity: 'high',
      lastModified: '2024-01-15',
      modifiedBy: 'Admin User'
    },
    {
      id: '2',
      name: 'Two-Factor Authentication',
      description: 'Requires additional verification for sensitive operations',
      enabled: true,
      severity: 'critical',
      lastModified: '2024-01-10',
      modifiedBy: 'Security Admin'
    },
    {
      id: '3',
      name: 'Session Management',
      description: 'Automatically logs out inactive users after specified time',
      enabled: true,
      severity: 'medium',
      lastModified: '2024-01-08',
      modifiedBy: 'System'
    },
    {
      id: '4',
      name: 'IP Restriction',
      description: 'Restricts access based on IP addresses',
      enabled: false,
      severity: 'high',
      lastModified: '2024-01-05',
      modifiedBy: 'Network Admin'
    },
    {
      id: '5',
      name: 'Data Encryption',
      description: 'Encrypts sensitive data at rest and in transit',
      enabled: true,
      severity: 'critical',
      lastModified: '2024-01-01',
      modifiedBy: 'Security Admin'
    },
    {
      id: '6',
      name: 'Audit Logging',
      description: 'Logs all system activities for security monitoring',
      enabled: true,
      severity: 'high',
      lastModified: '2023-12-28',
      modifiedBy: 'System'
    }
  ]);

  const [auditLogs] = useState([
    {
      id: '1',
      timestamp: '2024-01-20 14:32:15',
      user: 'john.admin@school.edu',
      action: 'Login',
      resource: 'System',
      result: 'Success',
      ip: '192.168.1.100'
    },
    {
      id: '2',
      timestamp: '2024-01-20 14:28:10',
      user: 'sarah.teacher@school.edu',
      action: 'Password Change',
      resource: 'User Account',
      result: 'Success',
      ip: '192.168.1.101'
    },
    {
      id: '3',
      timestamp: '2024-01-20 14:15:22',
      user: 'unknown',
      action: 'Login Attempt',
      resource: 'System',
      result: 'Failed',
      ip: '203.0.113.42'
    },
    {
      id: '4',
      timestamp: '2024-01-20 13:45:08',
      user: 'mike.principal@school.edu',
      action: 'Role Assignment',
      resource: 'User Management',
      result: 'Success',
      ip: '192.168.1.50'
    }
  ]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const generatePassword = () => {
    const length = authSettings.passwordMinLength || 12;
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const special = '!@#$%^&*()_+-=[]{}|;:,.<>?';

    let chars = '';
    let password = '';

    if (authSettings.passwordRequireUppercase) chars += uppercase;
    if (authSettings.passwordRequireLowercase) chars += lowercase;
    if (authSettings.passwordRequireNumbers) chars += numbers;
    if (authSettings.passwordRequireSpecialChars) chars += special;

    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return password;
  };

  return (
    <>
      <style jsx global>{`
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes pulseGlow {
          0%, 100% {
            box-shadow: 0 0 20px rgba(239, 68, 68, 0.3);
          }
          50% {
            box-shadow: 0 0 30px rgba(239, 68, 68, 0.5);
          }
        }

        .animate-slideInRight {
          animation: slideInRight 0.5s ease-out;
        }

        .animate-pulseGlow {
          animation: pulseGlow 2s infinite;
        }
      `}</style>

      {/* Header Card */}
      <Card className="backdrop-blur-glass bg-gradient-to-r from-white/95 via-white/85 to-white/75 border border-white/30 shadow-premium mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="absolute inset-0 bg-red-200 rounded-xl blur-lg opacity-50" />
                <div className="relative w-12 h-12 bg-gradient-to-br from-red-100 to-pink-100 rounded-xl flex items-center justify-center">
                  <Shield className="w-6 h-6 text-red-600" />
                </div>
              </div>
              <div>
                <CardTitle className="text-2xl font-bold bg-gradient-to-r from-red-700 to-pink-700 bg-clip-text text-transparent">
                  Security Settings
                </CardTitle>
                <p className="text-sm text-gray-600">Configure system security and authentication policies</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Badge className="bg-green-100 text-green-800 border-green-200">
                <ShieldCheck className="w-3 h-3 mr-1" />
                Protected
              </Badge>
              <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                <Activity className="w-3 h-3 mr-1" />
                {policies.filter(p => p.enabled).length} Active Policies
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Navigation Tabs */}
      <Card className="backdrop-blur-glass bg-gradient-to-r from-white/95 via-white/85 to-white/75 border border-white/30 shadow-premium mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'policies', label: 'Security Policies', icon: Shield },
              { id: 'authentication', label: 'Authentication', icon: Lock },
              { id: 'access', label: 'Access Control', icon: UserCheck },
              { id: 'audit', label: 'Audit Logs', icon: FileText },
              { id: 'backup', label: 'Backup & Recovery', icon: Database }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-4 py-2 rounded-lg transition-all duration-300 ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-red-500 to-pink-600 text-white shadow-glow'
                      : 'bg-white/60 hover:bg-white/80 text-gray-700 hover:text-red-700 border border-white/50'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <Icon className="w-4 h-4" />
                    <span className="font-medium text-sm">{tab.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Security Policies Tab */}
      {activeTab === 'policies' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-slideInRight">
          {policies.map((policy, index) => (
            <Card
              key={policy.id}
              className="backdrop-blur-glass bg-gradient-to-br from-white/90 via-white/70 to-white/50 border border-white/30 shadow-premium hover:shadow-glow transition-all duration-300"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        policy.enabled ? 'bg-green-100' : 'bg-gray-100'
                      }`}>
                        {policy.enabled ? (
                          <ShieldCheck className="w-5 h-5 text-green-600" />
                        ) : (
                          <ShieldOff className="w-5 h-5 text-gray-600" />
                        )}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{policy.name}</h3>
                      <p className="text-sm text-gray-600">{policy.description}</p>
                    </div>
                  </div>
                  <Badge className={getSeverityColor(policy.severity)}>
                    {policy.severity}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-500">
                    <p>Last modified: {policy.lastModified}</p>
                    <p>By: {policy.modifiedBy}</p>
                  </div>
                  <Switch
                    checked={policy.enabled}
                    onCheckedChange={(checked) => {
                      setPolicies(policies.map(p =>
                        p.id === policy.id ? { ...p, enabled: checked } : p
                      ));
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Authentication Tab */}
      {activeTab === 'authentication' && (
        <div className="space-y-6 animate-slideInRight">
          {/* Password Requirements */}
          <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-bold">Password Requirements</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPasswordGenerator(true)}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Key className="w-4 h-4 mr-2" />
                  Generate Secure Password
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Minimum Length</label>
                  <Input
                    type="number"
                    value={authSettings.passwordMinLength}
                    onChange={(e) => setAuthSettings({
                      ...authSettings,
                      passwordMinLength: parseInt(e.target.value)
                    })}
                    min={6}
                    max={32}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Password Expiration (days)</label>
                  <Input
                    type="number"
                    value={authSettings.passwordExpirationDays}
                    onChange={(e) => setAuthSettings({
                      ...authSettings,
                      passwordExpirationDays: parseInt(e.target.value)
                    })}
                    min={0}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Require Uppercase Letters</span>
                  <Switch
                    checked={authSettings.passwordRequireUppercase}
                    onCheckedChange={(checked) => setAuthSettings({
                      ...authSettings,
                      passwordRequireUppercase: checked
                    })}
                  />
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Require Lowercase Letters</span>
                  <Switch
                    checked={authSettings.passwordRequireLowercase}
                    onCheckedChange={(checked) => setAuthSettings({
                      ...authSettings,
                      passwordRequireLowercase: checked
                    })}
                  />
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Require Numbers</span>
                  <Switch
                    checked={authSettings.passwordRequireNumbers}
                    onCheckedChange={(checked) => setAuthSettings({
                      ...authSettings,
                      passwordRequireNumbers: checked
                    })}
                  />
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Require Special Characters</span>
                  <Switch
                    checked={authSettings.passwordRequireSpecialChars}
                    onCheckedChange={(checked) => setAuthSettings({
                      ...authSettings,
                      passwordRequireSpecialChars: checked
                    })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Two-Factor Authentication */}
          <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium">
            <CardHeader>
              <CardTitle className="text-lg font-bold">Two-Factor Authentication</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Fingerprint className="w-8 h-8 text-blue-600" />
                  <div>
                    <p className="font-medium text-gray-900">Enable 2FA</p>
                    <p className="text-sm text-gray-600">Add an extra layer of security</p>
                  </div>
                </div>
                <Switch
                  checked={authSettings.twoFactorEnabled}
                  onCheckedChange={(checked) => setAuthSettings({
                    ...authSettings,
                    twoFactorEnabled: checked
                  })}
                />
              </div>

              {authSettings.twoFactorEnabled && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <Smartphone className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">SMS</span>
                    </div>
                    <Switch
                      checked={authSettings.twoFactorMethods.includes('sms')}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setAuthSettings({
                            ...authSettings,
                            twoFactorMethods: [...authSettings.twoFactorMethods, 'sms']
                          });
                        } else {
                          setAuthSettings({
                            ...authSettings,
                            twoFactorMethods: authSettings.twoFactorMethods.filter(m => m !== 'sms')
                          });
                        }
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Email</span>
                    </div>
                    <Switch
                      checked={authSettings.twoFactorMethods.includes('email')}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setAuthSettings({
                            ...authSettings,
                            twoFactorMethods: [...authSettings.twoFactorMethods, 'email']
                          });
                        } else {
                          setAuthSettings({
                            ...authSettings,
                            twoFactorMethods: authSettings.twoFactorMethods.filter(m => m !== 'email')
                          });
                        }
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <Shield className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Authenticator</span>
                    </div>
                    <Switch
                      checked={authSettings.twoFactorMethods.includes('authenticator')}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setAuthSettings({
                            ...authSettings,
                            twoFactorMethods: [...authSettings.twoFactorMethods, 'authenticator']
                          });
                        } else {
                          setAuthSettings({
                            ...authSettings,
                            twoFactorMethods: authSettings.twoFactorMethods.filter(m => m !== 'authenticator')
                          });
                        }
                      }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Session Management */}
          <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium">
            <CardHeader>
              <CardTitle className="text-lg font-bold">Session Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Session Timeout (minutes)</label>
                  <Input
                    type="number"
                    value={authSettings.sessionTimeout}
                    onChange={(e) => setAuthSettings({
                      ...authSettings,
                      sessionTimeout: parseInt(e.target.value)
                    })}
                    min={5}
                    max={1440}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Max Login Attempts</label>
                  <Input
                    type="number"
                    value={authSettings.maxLoginAttempts}
                    onChange={(e) => setAuthSettings({
                      ...authSettings,
                      maxLoginAttempts: parseInt(e.target.value)
                    })}
                    min={1}
                    max={10}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Lockout Duration (minutes)</label>
                  <Input
                    type="number"
                    value={authSettings.lockoutDuration}
                    onChange={(e) => setAuthSettings({
                      ...authSettings,
                      lockoutDuration: parseInt(e.target.value)
                    })}
                    min={5}
                    max={1440}
                    className="mt-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Audit Logs Tab */}
      {activeTab === 'audit' && (
        <Card className="backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/80 to-white/60 border border-white/30 shadow-premium animate-slideInRight">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-bold">Recent Security Events</CardTitle>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Export Logs
                </Button>
                <Button variant="outline" size="sm">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Timestamp</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">User</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Action</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Resource</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Result</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-600">{log.timestamp}</td>
                      <td className="py-3 px-4 text-sm text-gray-900">{log.user}</td>
                      <td className="py-3 px-4 text-sm text-gray-900">{log.action}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">{log.resource}</td>
                      <td className="py-3 px-4">
                        <Badge className={log.result === 'Success'
                          ? 'bg-green-100 text-green-800 border-green-200'
                          : 'bg-red-100 text-red-800 border-red-200'
                        }>
                          {log.result === 'Success' ? (
                            <>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              {log.result}
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 mr-1" />
                              {log.result}
                            </>
                          )}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">{log.ip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Password Generator Modal */}
      {showPasswordGenerator && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md backdrop-blur-glass bg-gradient-to-br from-white/95 via-white/90 to-white/85 border border-white/30 shadow-premium">
            <CardHeader>
              <CardTitle className="text-xl font-bold">Secure Password Generator</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-gray-100 rounded-lg font-mono text-center text-lg">
                  {generatePassword()}
                </div>
                <Button
                  onClick={() => navigator.clipboard.writeText(generatePassword())}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white"
                >
                  Copy to Clipboard
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowPasswordGenerator(false)}
                  className="w-full"
                >
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
};

export default SecuritySettings;