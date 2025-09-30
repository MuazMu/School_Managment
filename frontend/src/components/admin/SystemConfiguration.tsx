import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  Globe,
  Clock,
  Mail,
  Smartphone,
  Database,
  Bell,
  Wrench,
  Palette,
  Flag,
  Save,
  RotateCcw,
  School,
  MapPin,
  Phone,
  Calendar,
  Server,
  Shield,
  Zap,
  Eye,
  EyeOff,
  Check,
  AlertTriangle,
  Download,
  Upload
} from 'lucide-react';

interface ConfigSection {
  id: string;
  title: string;
  icon: React.ElementType;
  color: string;
}

interface NotificationPreferences {
  email: boolean;
  sms: boolean;
  push: boolean;
  inApp: boolean;
}

interface SystemConfig {
  academicYear: {
    currentYear: string;
    startDate: string;
    endDate: string;
    terms: number;
  };
  schoolInfo: {
    name: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    logo: string;
  };
  localization: {
    timezone: string;
    language: string;
    dateFormat: string;
    currency: string;
  };
  emailGateway: {
    provider: string;
    smtpHost: string;
    smtpPort: number;
    username: string;
    password: string;
    encryption: string;
  };
  smsGateway: {
    provider: string;
    apiKey: string;
    senderId: string;
    enabled: boolean;
  };
  apiSettings: {
    rateLimit: number;
    timeout: number;
    retryAttempts: number;
    apiKey: string;
  };
  fileStorage: {
    provider: string;
    maxFileSize: number;
    allowedTypes: string[];
    compressionEnabled: boolean;
  };
  notifications: {
    types: NotificationPreferences;
    frequency: string;
    quietHours: {
      enabled: boolean;
      start: string;
      end: string;
    };
  };
  maintenance: {
    enabled: boolean;
    message: string;
    allowedIPs: string[];
    scheduledDowntime: string;
  };
  branding: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    logoUrl: string;
    faviconUrl: string;
    customCSS: string;
  };
  features: {
    [key: string]: boolean;
  };
}

const SystemConfiguration: React.FC = () => {
  const [activeSection, setActiveSection] = useState('academic');
  const [showPasswords, setShowPasswords] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const [config, setConfig] = useState<SystemConfig>({
    academicYear: {
      currentYear: '2024-2025',
      startDate: '2024-09-01',
      endDate: '2025-06-30',
      terms: 4
    },
    schoolInfo: {
      name: 'Springfield Academy',
      address: '123 Education Street, Springfield, ST 12345',
      phone: '+1 (555) 123-4567',
      email: 'info@springfieldacademy.edu',
      website: 'https://springfieldacademy.edu',
      logo: '/assets/school-logo.png'
    },
    localization: {
      timezone: 'America/New_York',
      language: 'en-US',
      dateFormat: 'MM/DD/YYYY',
      currency: 'USD'
    },
    emailGateway: {
      provider: 'Gmail',
      smtpHost: 'smtp.gmail.com',
      smtpPort: 587,
      username: 'noreply@springfieldacademy.edu',
      password: '********',
      encryption: 'TLS'
    },
    smsGateway: {
      provider: 'Twilio',
      apiKey: '********',
      senderId: 'SpringfieldAcademy',
      enabled: true
    },
    apiSettings: {
      rateLimit: 1000,
      timeout: 30000,
      retryAttempts: 3,
      apiKey: '********'
    },
    fileStorage: {
      provider: 'AWS S3',
      maxFileSize: 50,
      allowedTypes: ['pdf', 'doc', 'docx', 'jpg', 'png', 'gif'],
      compressionEnabled: true
    },
    notifications: {
      types: {
        email: true,
        sms: true,
        push: true,
        inApp: true
      },
      frequency: 'immediate',
      quietHours: {
        enabled: true,
        start: '22:00',
        end: '07:00'
      }
    },
    maintenance: {
      enabled: false,
      message: 'System is currently under maintenance. Please try again later.',
      allowedIPs: ['192.168.1.1', '10.0.0.1'],
      scheduledDowntime: ''
    },
    branding: {
      primaryColor: '#3B82F6',
      secondaryColor: '#1E40AF',
      accentColor: '#F59E0B',
      logoUrl: '/assets/school-logo.png',
      faviconUrl: '/assets/favicon.ico',
      customCSS: ''
    },
    features: {
      onlinePayments: true,
      mobileApp: true,
      parentPortal: true,
      attendanceTracking: true,
      gradeBook: true,
      messaging: true,
      reports: true,
      calendar: true,
      library: false,
      transportation: false
    }
  });

  const configSections: ConfigSection[] = [
    { id: 'academic', title: 'Academic Year', icon: Calendar, color: 'from-blue-500 to-blue-600' },
    { id: 'school', title: 'School Info', icon: School, color: 'from-green-500 to-green-600' },
    { id: 'localization', title: 'Localization', icon: Globe, color: 'from-purple-500 to-purple-600' },
    { id: 'email', title: 'Email Gateway', icon: Mail, color: 'from-red-500 to-red-600' },
    { id: 'sms', title: 'SMS Gateway', icon: Smartphone, color: 'from-yellow-500 to-yellow-600' },
    { id: 'api', title: 'API Settings', icon: Database, color: 'from-indigo-500 to-indigo-600' },
    { id: 'storage', title: 'File Storage', icon: Server, color: 'from-pink-500 to-pink-600' },
    { id: 'notifications', title: 'Notifications', icon: Bell, color: 'from-teal-500 to-teal-600' },
    { id: 'maintenance', title: 'Maintenance', icon: Wrench, color: 'from-orange-500 to-orange-600' },
    { id: 'branding', title: 'Branding', icon: Palette, color: 'from-violet-500 to-violet-600' },
    { id: 'features', title: 'Feature Flags', icon: Flag, color: 'from-cyan-500 to-cyan-600' }
  ];

  const handleConfigChange = (section: string, field: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section as keyof SystemConfig],
        [field]: value
      }
    }));
    setHasChanges(true);
  };

  const handleNestedConfigChange = (section: string, nestedField: string, field: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section as keyof SystemConfig],
        [nestedField]: {
          ...(prev[section as keyof SystemConfig] as any)[nestedField],
          [field]: value
        }
      }
    }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    setSaving(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    setSaving(false);
    setHasChanges(false);
    setLastSaved(new Date());
  };

  const handleReset = () => {
    // Reset to original values (simplified for demo)
    setHasChanges(false);
  };

  const renderAcademicSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Current Academic Year
          </label>
          <input
            type="text"
            value={config.academicYear.currentYear}
            onChange={(e) => handleConfigChange('academicYear', 'currentYear', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Number of Terms
          </label>
          <select
            value={config.academicYear.terms}
            onChange={(e) => handleConfigChange('academicYear', 'terms', parseInt(e.target.value))}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value={2}>2 Semesters</option>
            <option value={3}>3 Trimesters</option>
            <option value={4}>4 Quarters</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Start Date
          </label>
          <input
            type="date"
            value={config.academicYear.startDate}
            onChange={(e) => handleConfigChange('academicYear', 'startDate', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            End Date
          </label>
          <input
            type="date"
            value={config.academicYear.endDate}
            onChange={(e) => handleConfigChange('academicYear', 'endDate', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          />
        </div>
      </div>
    </div>
  );

  const renderSchoolInfoSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            School Name
          </label>
          <input
            type="text"
            value={config.schoolInfo.name}
            onChange={(e) => handleConfigChange('schoolInfo', 'name', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Address
          </label>
          <textarea
            value={config.schoolInfo.address}
            onChange={(e) => handleConfigChange('schoolInfo', 'address', e.target.value)}
            rows={3}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400 resize-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Phone Number
          </label>
          <input
            type="tel"
            value={config.schoolInfo.phone}
            onChange={(e) => handleConfigChange('schoolInfo', 'phone', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={config.schoolInfo.email}
            onChange={(e) => handleConfigChange('schoolInfo', 'email', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Website URL
          </label>
          <input
            type="url"
            value={config.schoolInfo.website}
            onChange={(e) => handleConfigChange('schoolInfo', 'website', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            School Logo URL
          </label>
          <input
            type="url"
            value={config.schoolInfo.logo}
            onChange={(e) => handleConfigChange('schoolInfo', 'logo', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
      </div>
    </div>
  );

  const renderLocalizationSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Timezone
          </label>
          <select
            value={config.localization.timezone}
            onChange={(e) => handleConfigChange('localization', 'timezone', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value="America/New_York">Eastern Time (ET)</option>
            <option value="America/Chicago">Central Time (CT)</option>
            <option value="America/Denver">Mountain Time (MT)</option>
            <option value="America/Los_Angeles">Pacific Time (PT)</option>
            <option value="UTC">UTC</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Language
          </label>
          <select
            value={config.localization.language}
            onChange={(e) => handleConfigChange('localization', 'language', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value="en-US">English (US)</option>
            <option value="en-GB">English (UK)</option>
            <option value="es-ES">Spanish</option>
            <option value="fr-FR">French</option>
            <option value="de-DE">German</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Date Format
          </label>
          <select
            value={config.localization.dateFormat}
            onChange={(e) => handleConfigChange('localization', 'dateFormat', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Currency
          </label>
          <select
            value={config.localization.currency}
            onChange={(e) => handleConfigChange('localization', 'currency', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="CAD">CAD (C$)</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderEmailGatewaySection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Email Provider
          </label>
          <select
            value={config.emailGateway.provider}
            onChange={(e) => handleConfigChange('emailGateway', 'provider', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value="Gmail">Gmail</option>
            <option value="Outlook">Outlook</option>
            <option value="SendGrid">SendGrid</option>
            <option value="Mailgun">Mailgun</option>
            <option value="Custom SMTP">Custom SMTP</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            SMTP Host
          </label>
          <input
            type="text"
            value={config.emailGateway.smtpHost}
            onChange={(e) => handleConfigChange('emailGateway', 'smtpHost', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            SMTP Port
          </label>
          <input
            type="number"
            value={config.emailGateway.smtpPort}
            onChange={(e) => handleConfigChange('emailGateway', 'smtpPort', parseInt(e.target.value))}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Username
          </label>
          <input
            type="email"
            value={config.emailGateway.username}
            onChange={(e) => handleConfigChange('emailGateway', 'username', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Password
          </label>
          <div className="relative">
            <input
              type={showPasswords ? "text" : "password"}
              value={config.emailGateway.password}
              onChange={(e) => handleConfigChange('emailGateway', 'password', e.target.value)}
              className="w-full px-4 py-3 pr-12 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
            />
            <button
              type="button"
              onClick={() => setShowPasswords(!showPasswords)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
            >
              {showPasswords ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Encryption
          </label>
          <select
            value={config.emailGateway.encryption}
            onChange={(e) => handleConfigChange('emailGateway', 'encryption', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value="TLS">TLS</option>
            <option value="SSL">SSL</option>
            <option value="None">None</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderSMSGatewaySection = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">SMS Gateway Settings</h3>
        <div className="flex items-center space-x-2">
          <span className="text-gray-300">Enabled</span>
          <button
            onClick={() => handleConfigChange('smsGateway', 'enabled', !config.smsGateway.enabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              config.smsGateway.enabled ? 'bg-blue-500' : 'bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                config.smsGateway.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            SMS Provider
          </label>
          <select
            value={config.smsGateway.provider}
            onChange={(e) => handleConfigChange('smsGateway', 'provider', e.target.value)}
            disabled={!config.smsGateway.enabled}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white disabled:opacity-50"
          >
            <option value="Twilio">Twilio</option>
            <option value="Nexmo">Nexmo</option>
            <option value="AWS SNS">AWS SNS</option>
            <option value="MessageBird">MessageBird</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Sender ID
          </label>
          <input
            type="text"
            value={config.smsGateway.senderId}
            onChange={(e) => handleConfigChange('smsGateway', 'senderId', e.target.value)}
            disabled={!config.smsGateway.enabled}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400 disabled:opacity-50"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            API Key
          </label>
          <div className="relative">
            <input
              type={showPasswords ? "text" : "password"}
              value={config.smsGateway.apiKey}
              onChange={(e) => handleConfigChange('smsGateway', 'apiKey', e.target.value)}
              disabled={!config.smsGateway.enabled}
              className="w-full px-4 py-3 pr-12 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => setShowPasswords(!showPasswords)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
            >
              {showPasswords ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAPISettingsSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Rate Limit (requests/hour)
          </label>
          <input
            type="number"
            value={config.apiSettings.rateLimit}
            onChange={(e) => handleConfigChange('apiSettings', 'rateLimit', parseInt(e.target.value))}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Timeout (milliseconds)
          </label>
          <input
            type="number"
            value={config.apiSettings.timeout}
            onChange={(e) => handleConfigChange('apiSettings', 'timeout', parseInt(e.target.value))}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Retry Attempts
          </label>
          <input
            type="number"
            value={config.apiSettings.retryAttempts}
            onChange={(e) => handleConfigChange('apiSettings', 'retryAttempts', parseInt(e.target.value))}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            API Key
          </label>
          <div className="relative">
            <input
              type={showPasswords ? "text" : "password"}
              value={config.apiSettings.apiKey}
              onChange={(e) => handleConfigChange('apiSettings', 'apiKey', e.target.value)}
              className="w-full px-4 py-3 pr-12 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
            />
            <button
              type="button"
              onClick={() => setShowPasswords(!showPasswords)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
            >
              {showPasswords ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderFileStorageSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Storage Provider
          </label>
          <select
            value={config.fileStorage.provider}
            onChange={(e) => handleConfigChange('fileStorage', 'provider', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value="AWS S3">AWS S3</option>
            <option value="Google Cloud Storage">Google Cloud Storage</option>
            <option value="Azure Blob Storage">Azure Blob Storage</option>
            <option value="Local Storage">Local Storage</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Max File Size (MB)
          </label>
          <input
            type="number"
            value={config.fileStorage.maxFileSize}
            onChange={(e) => handleConfigChange('fileStorage', 'maxFileSize', parseInt(e.target.value))}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Allowed File Types
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {config.fileStorage.allowedTypes.map((type, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm border border-blue-500/30"
              >
                {type}
              </span>
            ))}
          </div>
          <input
            type="text"
            placeholder="Add file type (e.g., pdf, doc)"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                const value = e.currentTarget.value.trim();
                if (value && !config.fileStorage.allowedTypes.includes(value)) {
                  handleConfigChange('fileStorage', 'allowedTypes', [...config.fileStorage.allowedTypes, value]);
                  e.currentTarget.value = '';
                }
              }
            }}
          />
        </div>
        <div className="md:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Enable Compression</span>
            <button
              onClick={() => handleConfigChange('fileStorage', 'compressionEnabled', !config.fileStorage.compressionEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                config.fileStorage.compressionEnabled ? 'bg-blue-500' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  config.fileStorage.compressionEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNotificationsSection = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Notification Types</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(config.notifications.types).map(([type, enabled]) => (
            <div key={type} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
              <span className="text-gray-300 capitalize">{type}</span>
              <button
                onClick={() => handleNestedConfigChange('notifications', 'types', type, !enabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  enabled ? 'bg-blue-500' : 'bg-gray-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Notification Frequency
          </label>
          <select
            value={config.notifications.frequency}
            onChange={(e) => handleConfigChange('notifications', 'frequency', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          >
            <option value="immediate">Immediate</option>
            <option value="hourly">Hourly Digest</option>
            <option value="daily">Daily Digest</option>
            <option value="weekly">Weekly Digest</option>
          </select>
        </div>
        <div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-300">Quiet Hours</span>
            <button
              onClick={() => handleNestedConfigChange('notifications', 'quietHours', 'enabled', !config.notifications.quietHours.enabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                config.notifications.quietHours.enabled ? 'bg-blue-500' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  config.notifications.quietHours.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          {config.notifications.quietHours.enabled && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Start Time</label>
                <input
                  type="time"
                  value={config.notifications.quietHours.start}
                  onChange={(e) => handleNestedConfigChange('notifications', 'quietHours', 'start', e.target.value)}
                  className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">End Time</label>
                <input
                  type="time"
                  value={config.notifications.quietHours.end}
                  onChange={(e) => handleNestedConfigChange('notifications', 'quietHours', 'end', e.target.value)}
                  className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white text-sm"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderMaintenanceSection = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">Maintenance Mode</h3>
        <div className="flex items-center space-x-2">
          <span className="text-gray-300">Enabled</span>
          <button
            onClick={() => handleConfigChange('maintenance', 'enabled', !config.maintenance.enabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              config.maintenance.enabled ? 'bg-red-500' : 'bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                config.maintenance.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {config.maintenance.enabled && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
          <div className="flex items-center space-x-2 text-red-400 mb-2">
            <AlertTriangle size={20} />
            <span className="font-medium">Maintenance mode is currently active</span>
          </div>
          <p className="text-red-300 text-sm">
            The system is in maintenance mode. Only users with allowed IP addresses can access the system.
          </p>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Maintenance Message
          </label>
          <textarea
            value={config.maintenance.message}
            onChange={(e) => handleConfigChange('maintenance', 'message', e.target.value)}
            rows={3}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400 resize-none"
            placeholder="Enter message to display during maintenance..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Allowed IP Addresses
          </label>
          <div className="space-y-2">
            {config.maintenance.allowedIPs.map((ip, index) => (
              <div key={index} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={ip}
                  onChange={(e) => {
                    const newIPs = [...config.maintenance.allowedIPs];
                    newIPs[index] = e.target.value;
                    handleConfigChange('maintenance', 'allowedIPs', newIPs);
                  }}
                  className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
                  placeholder="Enter IP address"
                />
                <button
                  onClick={() => {
                    const newIPs = config.maintenance.allowedIPs.filter((_, i) => i !== index);
                    handleConfigChange('maintenance', 'allowedIPs', newIPs);
                  }}
                  className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              onClick={() => handleConfigChange('maintenance', 'allowedIPs', [...config.maintenance.allowedIPs, ''])}
              className="w-full px-4 py-2 border-2 border-dashed border-gray-600 rounded-lg text-gray-400 hover:border-gray-500 hover:text-gray-300 transition-colors"
            >
              + Add IP Address
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Scheduled Downtime
          </label>
          <input
            type="datetime-local"
            value={config.maintenance.scheduledDowntime}
            onChange={(e) => handleConfigChange('maintenance', 'scheduledDowntime', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
          />
        </div>
      </div>
    </div>
  );

  const renderBrandingSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Primary Color
          </label>
          <div className="flex items-center space-x-3">
            <input
              type="color"
              value={config.branding.primaryColor}
              onChange={(e) => handleConfigChange('branding', 'primaryColor', e.target.value)}
              className="w-12 h-12 rounded-lg border border-white/20 bg-transparent cursor-pointer"
            />
            <input
              type="text"
              value={config.branding.primaryColor}
              onChange={(e) => handleConfigChange('branding', 'primaryColor', e.target.value)}
              className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Secondary Color
          </label>
          <div className="flex items-center space-x-3">
            <input
              type="color"
              value={config.branding.secondaryColor}
              onChange={(e) => handleConfigChange('branding', 'secondaryColor', e.target.value)}
              className="w-12 h-12 rounded-lg border border-white/20 bg-transparent cursor-pointer"
            />
            <input
              type="text"
              value={config.branding.secondaryColor}
              onChange={(e) => handleConfigChange('branding', 'secondaryColor', e.target.value)}
              className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Accent Color
          </label>
          <div className="flex items-center space-x-3">
            <input
              type="color"
              value={config.branding.accentColor}
              onChange={(e) => handleConfigChange('branding', 'accentColor', e.target.value)}
              className="w-12 h-12 rounded-lg border border-white/20 bg-transparent cursor-pointer"
            />
            <input
              type="text"
              value={config.branding.accentColor}
              onChange={(e) => handleConfigChange('branding', 'accentColor', e.target.value)}
              className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Logo URL
          </label>
          <input
            type="url"
            value={config.branding.logoUrl}
            onChange={(e) => handleConfigChange('branding', 'logoUrl', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
            placeholder="https://example.com/logo.png"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Favicon URL
          </label>
          <input
            type="url"
            value={config.branding.faviconUrl}
            onChange={(e) => handleConfigChange('branding', 'faviconUrl', e.target.value)}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400"
            placeholder="https://example.com/favicon.ico"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Custom CSS
        </label>
        <textarea
          value={config.branding.customCSS}
          onChange={(e) => handleConfigChange('branding', 'customCSS', e.target.value)}
          rows={6}
          className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-400 resize-none font-mono text-sm"
          placeholder="/* Add your custom CSS here */&#10;.custom-class {&#10;  /* Your styles */&#10;}"
        />
      </div>
    </div>
  );

  const renderFeaturesSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(config.features).map(([feature, enabled]) => (
          <div
            key={feature}
            className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors"
          >
            <div>
              <span className="text-white font-medium capitalize">
                {feature.replace(/([A-Z])/g, ' $1').trim()}
              </span>
              <p className="text-gray-400 text-sm mt-1">
                {feature === 'onlinePayments' && 'Enable online payment processing'}
                {feature === 'mobileApp' && 'Mobile application access'}
                {feature === 'parentPortal' && 'Parent access portal'}
                {feature === 'attendanceTracking' && 'Student attendance tracking'}
                {feature === 'gradeBook' && 'Grade book management'}
                {feature === 'messaging' && 'Internal messaging system'}
                {feature === 'reports' && 'Reporting and analytics'}
                {feature === 'calendar' && 'Academic calendar'}
                {feature === 'library' && 'Library management system'}
                {feature === 'transportation' && 'School transportation tracking'}
              </p>
            </div>
            <button
              onClick={() => handleConfigChange('features', feature, !enabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                enabled ? 'bg-blue-500' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'academic':
        return renderAcademicSection();
      case 'school':
        return renderSchoolInfoSection();
      case 'localization':
        return renderLocalizationSection();
      case 'email':
        return renderEmailGatewaySection();
      case 'sms':
        return renderSMSGatewaySection();
      case 'api':
        return renderAPISettingsSection();
      case 'storage':
        return renderFileStorageSection();
      case 'notifications':
        return renderNotificationsSection();
      case 'maintenance':
        return renderMaintenanceSection();
      case 'branding':
        return renderBrandingSection();
      case 'features':
        return renderFeaturesSection();
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center space-x-4 mb-4 lg:mb-0">
                <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl">
                  <Settings className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white">System Configuration</h1>
                  <p className="text-gray-300">Configure system settings and preferences</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                {lastSaved && (
                  <div className="text-sm text-gray-300">
                    Last saved: {lastSaved.toLocaleTimeString()}
                  </div>
                )}
                <button
                  onClick={handleReset}
                  disabled={!hasChanges || saving}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center space-x-2"
                >
                  <RotateCcw size={16} />
                  <span>Reset</span>
                </button>
                <button
                  onClick={handleSave}
                  disabled={!hasChanges || saving}
                  className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all flex items-center space-x-2"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {hasChanges && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg"
              >
                <div className="flex items-center space-x-2 text-yellow-400">
                  <AlertTriangle size={16} />
                  <span className="text-sm">You have unsaved changes</span>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1"
          >
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Configuration Sections</h2>
              <nav className="space-y-2">
                {configSections.map((section) => {
                  const Icon = section.icon;
                  return (
                    <button
                      key={section.id}
                      onClick={() => setActiveSection(section.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                        activeSection === section.id
                          ? 'bg-gradient-to-r from-blue-500/20 to-purple-600/20 border border-blue-500/30 text-white'
                          : 'text-gray-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div className={`p-2 rounded-lg bg-gradient-to-r ${section.color}`}>
                        <Icon size={16} className="text-white" />
                      </div>
                      <span className="font-medium">{section.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </motion.div>

          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-3"
          >
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSection}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center space-x-3 mb-6">
                    {(() => {
                      const section = configSections.find(s => s.id === activeSection);
                      if (section) {
                        const Icon = section.icon;
                        return (
                          <>
                            <div className={`p-3 rounded-xl bg-gradient-to-r ${section.color}`}>
                              <Icon size={24} className="text-white" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">{section.title}</h2>
                          </>
                        );
                      }
                      return null;
                    })()}
                  </div>
                  {renderSectionContent()}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default SystemConfiguration;