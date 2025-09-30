import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useSocket } from '@/contexts/SocketContext';
import { apiClient } from '@/lib/api';
import {
  Activity,
  Server,
  Database,
  Users,
  Clock,
  HardDrive,
  Cpu,
  MemoryStick,
  Wifi,
  CheckCircle,
  AlertTriangle,
  XCircle,
  RefreshCw,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const SystemOverview: React.FC = () => {
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metricsHistory, setMetricsHistory] = useState<any[]>([]);
  const { subscribe, unsubscribe, connected } = useSocket();

  useEffect(() => {
    fetchSystemHealth();

    // Subscribe to real-time system metrics
    if (connected) {
      subscribe('system:metrics', (data) => {
        setSystemHealth(prev => ({
          ...prev,
          metrics: data.metrics
        }));
        setMetricsHistory(prev => [...prev.slice(-29), data.metrics].slice(-30));
      });

      subscribe('system:alerts', (alerts) => {
        setSystemHealth(prev => ({
          ...prev,
          alerts
        }));
      });
    }

    return () => {
      unsubscribe('system:metrics');
      unsubscribe('system:alerts');
    };
  }, [connected, subscribe, unsubscribe]);

  const fetchSystemHealth = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/admin/system/health');
      setSystemHealth(response.data.data);
      setMetricsHistory([response.data.data.metrics]);
    } catch (error) {
      console.error('Failed to fetch system health:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchSystemHealth();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'connected':
      case 'running':
        return 'text-green-500';
      case 'degraded':
      case 'warning':
        return 'text-yellow-500';
      case 'critical':
      case 'error':
      case 'disconnected':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'connected':
      case 'running':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'degraded':
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'critical':
      case 'error':
      case 'disconnected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Activity className="h-5 w-5 text-gray-500" />;
    }
  };

  const formatBytes = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-500" />
      </div>
    );
  }

  if (!systemHealth) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Unable to load system health data</p>
      </div>
    );
  }

  const cpuData = metricsHistory.map((m, i) => ({
    time: i,
    usage: m?.cpu?.usage || 0
  }));

  const memoryData = metricsHistory.map((m, i) => ({
    time: i,
    percentage: m?.memory?.percentage || 0
  }));

  const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#3B82F6'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">System Overview</h2>
          <p className="text-gray-600">Real-time system health and statistics</p>
        </div>
        <Button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Connection Status */}
      <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
        <Wifi className={`h-5 w-5 ${connected ? 'text-green-500' : 'text-red-500'}`} />
        <span className="text-sm">
          WebSocket: {connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">System Status</p>
                <p className={`text-lg font-semibold ${getStatusColor(systemHealth.application?.status)}`}>
                  {systemHealth.application?.status || 'Unknown'}
                </p>
              </div>
              {getStatusIcon(systemHealth.application?.status)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Database</p>
                <p className={`text-lg font-semibold ${getStatusColor(systemHealth.database?.status)}`}>
                  {systemHealth.database?.status || 'Unknown'}
                </p>
              </div>
              <Database className={`h-5 w-5 ${getStatusColor(systemHealth.database?.status)}`} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Uptime</p>
                <p className="text-lg font-semibold">
                  {formatUptime(systemHealth.application?.uptime || 0)}
                </p>
              </div>
              <Clock className="h-5 w-5 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Users</p>
                <p className="text-lg font-semibold">
                  {systemHealth.application?.activeUsers || 0}
                </p>
              </div>
              <Users className="h-5 w-5 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resource Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="h-5 w-5" />
              CPU Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Current Usage</span>
                <span className="font-semibold">
                  {systemHealth.metrics?.cpu?.usage?.toFixed(2) || 0}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Cores</span>
                <span className="font-semibold">
                  {systemHealth.metrics?.cpu?.cores || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Load Average</span>
                <span className="font-semibold">
                  {systemHealth.metrics?.cpu?.loadAverage?.map(l => l.toFixed(2)).join(', ') || 'N/A'}
                </span>
              </div>
              {cpuData.length > 1 && (
                <ResponsiveContainer width="100%" height={150}>
                  <LineChart data={cpuData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" hide />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="usage" stroke="#3B82F6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Memory Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MemoryStick className="h-5 w-5" />
              Memory Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Used</span>
                <span className="font-semibold">
                  {formatBytes(systemHealth.metrics?.memory?.used || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Total</span>
                <span className="font-semibold">
                  {formatBytes(systemHealth.metrics?.memory?.total || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Percentage</span>
                <span className="font-semibold">
                  {systemHealth.metrics?.memory?.percentage?.toFixed(2) || 0}%
                </span>
              </div>
              {memoryData.length > 1 && (
                <ResponsiveContainer width="100%" height={150}>
                  <AreaChart data={memoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" hide />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Area type="monotone" dataKey="percentage" stroke="#10B981" fill="#10B981" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Database Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Database Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <p className={`font-semibold ${getStatusColor(systemHealth.database?.status)}`}>
                {systemHealth.database?.status || 'Unknown'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Collections</p>
              <p className="font-semibold">{systemHealth.database?.collections || 0}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Size</p>
              <p className="font-semibold">{formatBytes(systemHealth.database?.size || 0)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Active Connections</p>
              <p className="font-semibold">{systemHealth.database?.connections?.active || 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Usage Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Usage Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">
                {systemHealth.usage?.totalUsers || 0}
              </p>
              <p className="text-sm text-gray-600">Total Users</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                {systemHealth.usage?.totalStudents || 0}
              </p>
              <p className="text-sm text-gray-600">Total Students</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-600">
                {systemHealth.usage?.totalTeachers || 0}
              </p>
              <p className="text-sm text-gray-600">Total Teachers</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">
                {systemHealth.usage?.totalClasses || 0}
              </p>
              <p className="text-sm text-gray-600">Total Classes</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* System Alerts */}
      {systemHealth.alerts && systemHealth.alerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              System Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {systemHealth.alerts.map((alert: any, index: number) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg flex items-center gap-3 ${
                    alert.severity === 'critical' ? 'bg-red-50' :
                    alert.severity === 'high' ? 'bg-orange-50' :
                    alert.severity === 'medium' ? 'bg-yellow-50' :
                    'bg-blue-50'
                  }`}
                >
                  {alert.severity === 'critical' ? (
                    <XCircle className="h-5 w-5 text-red-500" />
                  ) : alert.severity === 'high' ? (
                    <AlertTriangle className="h-5 w-5 text-orange-500" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{alert.message}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(alert.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={alert.resolved ? 'success' : 'destructive'}>
                    {alert.resolved ? 'Resolved' : 'Active'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SystemOverview;