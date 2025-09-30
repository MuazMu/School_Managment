import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Cpu,
  HardDrive,
  MemoryStick,
  Users,
  Clock,
  Database,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Wifi,
  Server,
  Shield,
  Zap,
  Eye,
  Bell,
  Download,
  Upload,
  Globe,
  BarChart3,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Filter,
  Calendar,
  Search,
  FileText,
  AlertCircle
} from 'lucide-react';

interface MetricData {
  timestamp: number;
  value: number;
}

interface SystemMetrics {
  cpu: {
    usage: number;
    cores: number;
    temperature: number;
    history: MetricData[];
  };
  memory: {
    used: number;
    total: number;
    percentage: number;
    history: MetricData[];
  };
  disk: {
    used: number;
    total: number;
    percentage: number;
    readSpeed: number;
    writeSpeed: number;
  };
  network: {
    downloadSpeed: number;
    uploadSpeed: number;
    latency: number;
    history: MetricData[];
  };
}

interface ActiveSession {
  id: string;
  user: string;
  role: string;
  loginTime: Date;
  lastActivity: Date;
  ipAddress: string;
  device: string;
  location: string;
}

interface APIMetric {
  endpoint: string;
  method: string;
  averageResponseTime: number;
  requests: number;
  errors: number;
  status: 'healthy' | 'warning' | 'critical';
}

interface DatabaseMetric {
  connectionPool: number;
  maxConnections: number;
  activeQueries: number;
  slowQueries: number;
  averageQueryTime: number;
  status: 'healthy' | 'warning' | 'critical';
}

interface SystemAlert {
  id: string;
  type: 'error' | 'warning' | 'info';
  message: string;
  timestamp: Date;
  component: string;
  resolved: boolean;
}

interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'error' | 'warn' | 'info' | 'debug';
  component: string;
  message: string;
  details?: string;
}

interface ServiceHealth {
  name: string;
  status: 'healthy' | 'warning' | 'critical';
  uptime: number;
  lastCheck: Date;
  responseTime: number;
  url?: string;
}

const SystemMonitoring: React.FC = () => {
  const [isRealTime, setIsRealTime] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [timeRange, setTimeRange] = useState('1h');
  const [logFilter, setLogFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const updateInterval = useRef<NodeJS.Timeout | null>(null);

  // Mock data states
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics>({
    cpu: {
      usage: 45.2,
      cores: 8,
      temperature: 62,
      history: []
    },
    memory: {
      used: 12.4,
      total: 32,
      percentage: 38.8,
      history: []
    },
    disk: {
      used: 456,
      total: 1000,
      percentage: 45.6,
      readSpeed: 125.5,
      writeSpeed: 89.3
    },
    network: {
      downloadSpeed: 1250.5,
      uploadSpeed: 458.7,
      latency: 12,
      history: []
    }
  });

  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([
    {
      id: '1',
      user: 'John Doe',
      role: 'Administrator',
      loginTime: new Date(Date.now() - 3600000),
      lastActivity: new Date(Date.now() - 300000),
      ipAddress: '192.168.1.101',
      device: 'Chrome on Windows',
      location: 'New York, US'
    },
    {
      id: '2',
      user: 'Jane Smith',
      role: 'Teacher',
      loginTime: new Date(Date.now() - 7200000),
      lastActivity: new Date(Date.now() - 60000),
      ipAddress: '192.168.1.102',
      device: 'Safari on macOS',
      location: 'California, US'
    },
    {
      id: '3',
      user: 'Mike Johnson',
      role: 'Student',
      loginTime: new Date(Date.now() - 1800000),
      lastActivity: new Date(Date.now() - 30000),
      ipAddress: '192.168.1.103',
      device: 'Chrome on Android',
      location: 'Texas, US'
    }
  ]);

  const [apiMetrics, setApiMetrics] = useState<APIMetric[]>([
    {
      endpoint: '/api/v1/students',
      method: 'GET',
      averageResponseTime: 145,
      requests: 2847,
      errors: 3,
      status: 'healthy'
    },
    {
      endpoint: '/api/v1/grades',
      method: 'POST',
      averageResponseTime: 320,
      requests: 1256,
      errors: 12,
      status: 'warning'
    },
    {
      endpoint: '/api/v1/attendance',
      method: 'GET',
      averageResponseTime: 89,
      requests: 3421,
      errors: 0,
      status: 'healthy'
    },
    {
      endpoint: '/api/v1/notifications',
      method: 'POST',
      averageResponseTime: 1250,
      requests: 567,
      errors: 45,
      status: 'critical'
    }
  ]);

  const [databaseMetrics, setDatabaseMetrics] = useState<DatabaseMetric>({
    connectionPool: 25,
    maxConnections: 100,
    activeQueries: 8,
    slowQueries: 2,
    averageQueryTime: 45,
    status: 'healthy'
  });

  const [systemAlerts, setSystemAlerts] = useState<SystemAlert[]>([
    {
      id: '1',
      type: 'warning',
      message: 'High memory usage detected on server node-02',
      timestamp: new Date(Date.now() - 600000),
      component: 'Memory Monitor',
      resolved: false
    },
    {
      id: '2',
      type: 'error',
      message: 'Database connection timeout on grades service',
      timestamp: new Date(Date.now() - 1200000),
      component: 'Database Monitor',
      resolved: false
    },
    {
      id: '3',
      type: 'info',
      message: 'Scheduled maintenance completed successfully',
      timestamp: new Date(Date.now() - 3600000),
      component: 'System Maintenance',
      resolved: true
    }
  ]);

  const [systemLogs, setSystemLogs] = useState<LogEntry[]>([
    {
      id: '1',
      timestamp: new Date(Date.now() - 60000),
      level: 'info',
      component: 'Auth Service',
      message: 'User login successful',
      details: 'User: john.doe@school.edu, IP: 192.168.1.101'
    },
    {
      id: '2',
      timestamp: new Date(Date.now() - 120000),
      level: 'warn',
      component: 'Grade Service',
      message: 'Slow query detected',
      details: 'Query execution time: 2.3s, Table: student_grades'
    },
    {
      id: '3',
      timestamp: new Date(Date.now() - 180000),
      level: 'error',
      component: 'Email Service',
      message: 'Failed to send notification email',
      details: 'SMTP timeout, Recipient: parent@email.com'
    },
    {
      id: '4',
      timestamp: new Date(Date.now() - 240000),
      level: 'debug',
      component: 'API Gateway',
      message: 'Request rate limit applied',
      details: 'IP: 192.168.1.105, Endpoint: /api/v1/students'
    }
  ]);

  const [serviceHealth, setServiceHealth] = useState<ServiceHealth[]>([
    {
      name: 'Authentication Service',
      status: 'healthy',
      uptime: 99.9,
      lastCheck: new Date(),
      responseTime: 45,
      url: 'https://auth.school.edu'
    },
    {
      name: 'Grade Management',
      status: 'warning',
      uptime: 98.5,
      lastCheck: new Date(),
      responseTime: 234,
      url: 'https://grades.school.edu'
    },
    {
      name: 'Student Portal',
      status: 'healthy',
      uptime: 99.7,
      lastCheck: new Date(),
      responseTime: 123,
      url: 'https://portal.school.edu'
    },
    {
      name: 'Email Service',
      status: 'critical',
      uptime: 95.2,
      lastCheck: new Date(),
      responseTime: 0,
      url: 'https://mail.school.edu'
    },
    {
      name: 'File Storage',
      status: 'healthy',
      uptime: 99.9,
      lastCheck: new Date(),
      responseTime: 89,
      url: 'https://files.school.edu'
    },
    {
      name: 'Notification System',
      status: 'warning',
      uptime: 97.8,
      lastCheck: new Date(),
      responseTime: 456,
      url: 'https://notify.school.edu'
    }
  ]);

  // Generate mock history data
  useEffect(() => {
    const generateHistory = () => {
      const now = Date.now();
      const history: MetricData[] = [];

      for (let i = 59; i >= 0; i--) {
        history.push({
          timestamp: now - (i * 60000), // 1 minute intervals
          value: Math.random() * 100
        });
      }

      return history;
    };

    setSystemMetrics(prev => ({
      ...prev,
      cpu: { ...prev.cpu, history: generateHistory() },
      memory: { ...prev.memory, history: generateHistory() },
      network: { ...prev.network, history: generateHistory() }
    }));
  }, []);

  // Real-time updates
  useEffect(() => {
    if (isRealTime) {
      updateInterval.current = setInterval(() => {
        // Update system metrics
        setSystemMetrics(prev => ({
          ...prev,
          cpu: {
            ...prev.cpu,
            usage: Math.max(0, Math.min(100, prev.cpu.usage + (Math.random() - 0.5) * 10)),
            temperature: Math.max(30, Math.min(80, prev.cpu.temperature + (Math.random() - 0.5) * 5)),
            history: [
              ...prev.cpu.history.slice(1),
              { timestamp: Date.now(), value: prev.cpu.usage }
            ]
          },
          memory: {
            ...prev.memory,
            percentage: Math.max(0, Math.min(100, prev.memory.percentage + (Math.random() - 0.5) * 5)),
            history: [
              ...prev.memory.history.slice(1),
              { timestamp: Date.now(), value: prev.memory.percentage }
            ]
          },
          network: {
            ...prev.network,
            downloadSpeed: Math.max(0, prev.network.downloadSpeed + (Math.random() - 0.5) * 200),
            uploadSpeed: Math.max(0, prev.network.uploadSpeed + (Math.random() - 0.5) * 100),
            latency: Math.max(1, Math.min(100, prev.network.latency + (Math.random() - 0.5) * 5)),
            history: [
              ...prev.network.history.slice(1),
              { timestamp: Date.now(), value: prev.network.downloadSpeed }
            ]
          }
        }));

        // Update last activity for active sessions
        setActiveSessions(prev =>
          prev.map(session => ({
            ...session,
            lastActivity: Math.random() > 0.7 ? new Date() : session.lastActivity
          }))
        );
      }, 3000);
    } else {
      if (updateInterval.current) {
        clearInterval(updateInterval.current);
      }
    }

    return () => {
      if (updateInterval.current) {
        clearInterval(updateInterval.current);
      }
    };
  }, [isRealTime]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'warning':
        return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'critical':
        return 'text-red-400 bg-red-500/20 border-red-500/30';
      default:
        return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle size={16} className="text-green-400" />;
      case 'warning':
        return <AlertTriangle size={16} className="text-yellow-400" />;
      case 'critical':
        return <XCircle size={16} className="text-red-400" />;
      default:
        return <AlertCircle size={16} className="text-gray-400" />;
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatUptime = (percentage: number) => {
    const downtime = (100 - percentage) / 100 * 30 * 24 * 60; // minutes in 30 days
    if (downtime < 60) {
      return `${downtime.toFixed(0)}m downtime`;
    } else if (downtime < 1440) {
      return `${(downtime / 60).toFixed(1)}h downtime`;
    } else {
      return `${(downtime / 1440).toFixed(1)}d downtime`;
    }
  };

  const filteredLogs = systemLogs.filter(log => {
    const matchesFilter = logFilter === 'all' || log.level === logFilter;
    const matchesSearch = searchTerm === '' ||
      log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.component.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const renderMetricCard = (title: string, value: string, icon: React.ElementType, color: string, trend?: number) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6 hover:bg-white/15 transition-all"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-300 text-sm font-medium">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {trend !== undefined && (
            <div className={`flex items-center mt-2 text-sm ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {trend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              <span className="ml-1">{Math.abs(trend).toFixed(1)}%</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-r ${color}`}>
          {React.createElement(icon, { size: 24, className: "text-white" })}
        </div>
      </div>
    </motion.div>
  );

  const renderMiniChart = (data: MetricData[], color: string) => (
    <div className="h-16 w-full">
      <svg width="100%" height="100%" className="overflow-visible">
        <defs>
          <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path
          d={data.map((point, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = 100 - (point.value / 100) * 100;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
          }).join(' ')}
          fill="none"
          stroke={color}
          strokeWidth="2"
          className="drop-shadow-sm"
        />
        <path
          d={`${data.map((point, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = 100 - (point.value / 100) * 100;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
          }).join(' ')} L 100 100 L 0 100 Z`}
          fill={`url(#gradient-${color})`}
        />
      </svg>
    </div>
  );

  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {renderMetricCard("CPU Usage", `${systemMetrics.cpu.usage.toFixed(1)}%`, Cpu, "from-blue-500 to-blue-600", 2.3)}
        {renderMetricCard("Memory Usage", `${systemMetrics.memory.percentage.toFixed(1)}%`, MemoryStick, "from-green-500 to-green-600", -1.2)}
        {renderMetricCard("Active Users", activeSessions.length.toString(), Users, "from-purple-500 to-purple-600", 5.7)}
        {renderMetricCard("API Response", "145ms", Clock, "from-orange-500 to-orange-600", -3.4)}
      </div>

      {/* System Health Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Resource Usage */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Resource Usage</h3>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-300">CPU</span>
                <span className="text-white font-medium">{systemMetrics.cpu.usage.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${systemMetrics.cpu.usage}%` }}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full"
                  transition={{ duration: 0.5 }}
                />
              </div>
              <div className="mt-2">
                {renderMiniChart(systemMetrics.cpu.history, '#3B82F6')}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-300">Memory</span>
                <span className="text-white font-medium">{systemMetrics.memory.used.toFixed(1)} / {systemMetrics.memory.total} GB</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${systemMetrics.memory.percentage}%` }}
                  className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full"
                  transition={{ duration: 0.5 }}
                />
              </div>
              <div className="mt-2">
                {renderMiniChart(systemMetrics.memory.history, '#10B981')}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-300">Disk</span>
                <span className="text-white font-medium">{systemMetrics.disk.used} / {systemMetrics.disk.total} GB</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${systemMetrics.disk.percentage}%` }}
                  className="bg-gradient-to-r from-purple-500 to-purple-600 h-3 rounded-full"
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Service Health */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Service Health</h3>
          <div className="space-y-3">
            {serviceHealth.slice(0, 6).map((service, index) => (
              <motion.div
                key={service.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex items-center space-x-3">
                  {getStatusIcon(service.status)}
                  <div>
                    <p className="text-white font-medium">{service.name}</p>
                    <p className="text-gray-400 text-sm">{service.uptime}% uptime</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white text-sm">{service.responseTime}ms</p>
                  <span className={`px-2 py-1 rounded text-xs border ${getStatusColor(service.status)}`}>
                    {service.status}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Active Alerts */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-6">Active Alerts</h3>
        <div className="space-y-3">
          {systemAlerts.filter(alert => !alert.resolved).slice(0, 5).map((alert, index) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-4 rounded-lg border ${
                alert.type === 'error' ? 'bg-red-500/10 border-red-500/30' :
                alert.type === 'warning' ? 'bg-yellow-500/10 border-yellow-500/30' :
                'bg-blue-500/10 border-blue-500/30'
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className="mt-1">
                  {alert.type === 'error' && <XCircle size={16} className="text-red-400" />}
                  {alert.type === 'warning' && <AlertTriangle size={16} className="text-yellow-400" />}
                  {alert.type === 'info' && <CheckCircle size={16} className="text-blue-400" />}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">{alert.message}</p>
                  <div className="flex items-center space-x-4 mt-2 text-sm text-gray-400">
                    <span>{alert.component}</span>
                    <span>{alert.timestamp.toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );

  const renderPerformanceTab = () => (
    <div className="space-y-6">
      {/* Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">System Performance Trends</h3>
          <div className="h-64 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <BarChart3 size={48} className="mx-auto mb-4 opacity-50" />
              <p>Performance charts would be rendered here</p>
              <p className="text-sm mt-2">Real-time CPU, Memory, and Network usage</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Network Traffic</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Download Speed</span>
              <span className="text-white font-medium">{formatBytes(systemMetrics.network.downloadSpeed * 1024)}/s</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Upload Speed</span>
              <span className="text-white font-medium">{formatBytes(systemMetrics.network.uploadSpeed * 1024)}/s</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Latency</span>
              <span className="text-white font-medium">{systemMetrics.network.latency}ms</span>
            </div>
            <div className="mt-6">
              {renderMiniChart(systemMetrics.network.history, '#8B5CF6')}
            </div>
          </div>
        </motion.div>
      </div>

      {/* API Performance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-6">API Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/20">
                <th className="text-left text-gray-300 py-3">Endpoint</th>
                <th className="text-left text-gray-300 py-3">Method</th>
                <th className="text-left text-gray-300 py-3">Avg Response</th>
                <th className="text-left text-gray-300 py-3">Requests</th>
                <th className="text-left text-gray-300 py-3">Errors</th>
                <th className="text-left text-gray-300 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {apiMetrics.map((metric, index) => (
                <motion.tr
                  key={metric.endpoint}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="border-b border-white/10 hover:bg-white/5"
                >
                  <td className="py-3 text-white font-mono text-sm">{metric.endpoint}</td>
                  <td className="py-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      metric.method === 'GET' ? 'bg-green-500/20 text-green-400' :
                      metric.method === 'POST' ? 'bg-blue-500/20 text-blue-400' :
                      metric.method === 'PUT' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {metric.method}
                    </span>
                  </td>
                  <td className="py-3 text-white">{metric.averageResponseTime}ms</td>
                  <td className="py-3 text-white">{metric.requests.toLocaleString()}</td>
                  <td className="py-3 text-white">{metric.errors}</td>
                  <td className="py-3">
                    <span className={`px-2 py-1 rounded text-xs border ${getStatusColor(metric.status)}`}>
                      {metric.status}
                    </span>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Database Performance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-6">Database Performance</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="text-center">
            <Database className="h-8 w-8 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{databaseMetrics.connectionPool}</p>
            <p className="text-gray-300 text-sm">Active Connections</p>
            <p className="text-gray-400 text-xs mt-1">of {databaseMetrics.maxConnections} max</p>
          </div>
          <div className="text-center">
            <Activity className="h-8 w-8 text-green-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{databaseMetrics.activeQueries}</p>
            <p className="text-gray-300 text-sm">Active Queries</p>
          </div>
          <div className="text-center">
            <Clock className="h-8 w-8 text-yellow-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{databaseMetrics.averageQueryTime}ms</p>
            <p className="text-gray-300 text-sm">Avg Query Time</p>
          </div>
          <div className="text-center">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{databaseMetrics.slowQueries}</p>
            <p className="text-gray-300 text-sm">Slow Queries</p>
          </div>
        </div>
      </motion.div>
    </div>
  );

  const renderUsersTab = () => (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-6">Active User Sessions</h3>
        <div className="space-y-4">
          {activeSessions.map((session, index) => (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors"
            >
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold">
                    {session.user.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
                <div>
                  <p className="text-white font-medium">{session.user}</p>
                  <p className="text-gray-400 text-sm">{session.role}</p>
                </div>
              </div>

              <div className="hidden md:block text-center">
                <p className="text-white text-sm">{session.device}</p>
                <p className="text-gray-400 text-xs">{session.location}</p>
              </div>

              <div className="text-right">
                <p className="text-white text-sm">
                  Active {Math.floor((Date.now() - session.lastActivity.getTime()) / 60000)}m ago
                </p>
                <p className="text-gray-400 text-xs">{session.ipAddress}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );

  const renderLogsTab = () => (
    <div className="space-y-6">
      {/* Log Filters */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-4"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter size={16} className="text-gray-400" />
              <select
                value={logFilter}
                onChange={(e) => setLogFilter(e.target.value)}
                className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Levels</option>
                <option value="error">Error</option>
                <option value="warn">Warning</option>
                <option value="info">Info</option>
                <option value="debug">Debug</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Search size={16} className="text-gray-400" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </motion.div>

      {/* Log Entries */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-6">System Logs</h3>
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {filteredLogs.map((log, index) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`p-4 rounded-lg border ${
                log.level === 'error' ? 'bg-red-500/10 border-red-500/30' :
                log.level === 'warn' ? 'bg-yellow-500/10 border-yellow-500/30' :
                log.level === 'info' ? 'bg-blue-500/10 border-blue-500/30' :
                'bg-gray-500/10 border-gray-500/30'
              }`}
            >
              <div className="flex items-start space-x-3">
                <span className={`px-2 py-1 rounded text-xs font-medium uppercase ${
                  log.level === 'error' ? 'bg-red-500/20 text-red-400' :
                  log.level === 'warn' ? 'bg-yellow-500/20 text-yellow-400' :
                  log.level === 'info' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-gray-500/20 text-gray-400'
                }`}>
                  {log.level}
                </span>
                <div className="flex-1">
                  <div className="flex items-center space-x-4 text-sm text-gray-400 mb-1">
                    <span>{log.timestamp.toLocaleTimeString()}</span>
                    <span>{log.component}</span>
                  </div>
                  <p className="text-white">{log.message}</p>
                  {log.details && (
                    <p className="text-gray-300 text-sm mt-2 font-mono">{log.details}</p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'performance', label: 'Performance', icon: BarChart3 },
    { id: 'users', label: 'Active Users', icon: Users },
    { id: 'logs', label: 'System Logs', icon: FileText }
  ];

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
                <div className="p-3 bg-gradient-to-r from-green-500 to-blue-600 rounded-xl">
                  <Activity className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white">System Monitoring</h1>
                  <p className="text-gray-300">Real-time system performance and health monitoring</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <span className="text-gray-300">Real-time Updates</span>
                  <button
                    onClick={() => setIsRealTime(!isRealTime)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      isRealTime ? 'bg-green-500' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        isRealTime ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="1h">Last Hour</option>
                  <option value="24h">Last 24 Hours</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>
                <button
                  onClick={() => window.location.reload()}
                  className="p-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white transition-colors"
                >
                  <RefreshCw size={20} />
                </button>
              </div>
            </div>

            {isRealTime && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 flex items-center space-x-2 text-green-400"
              >
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-sm">Live monitoring active - Updates every 3 seconds</span>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-2">
            <nav className="flex space-x-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 px-4 py-3 rounded-lg transition-all ${
                      activeTab === tab.id
                        ? 'bg-gradient-to-r from-blue-500/20 to-purple-600/20 border border-blue-500/30 text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon size={18} />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </motion.div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'overview' && renderOverviewTab()}
            {activeTab === 'performance' && renderPerformanceTab()}
            {activeTab === 'users' && renderUsersTab()}
            {activeTab === 'logs' && renderLogsTab()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default SystemMonitoring;