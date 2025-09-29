import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  FlatList,
  Dimensions
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import { apiCall } from '../../utils/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';

const { width } = Dimensions.get('window');

interface DashboardStats {
  systemHealth: Array<{ _id: string; totalCount: number; avgResponseTime?: number }>;
  errorTrends: Array<{ _id: { date: string; category: string }; count: number }>;
  topErrors: Array<{ _id: { message: string; category: string }; count: number; lastOccurrence: string }>;
  userStats: Array<{ _id: string; count: number; active: number }>;
  backupStats: { totalBackups: number; successRate: number; totalSize: number };
  configCount: number;
  recentLogs: Array<{
    _id: string;
    level: string;
    message: string;
    timestamp: string;
    userId?: { personalInfo: { firstName: string; lastName: string } };
  }>;
  lastUpdated: string;
}

const SystemAdminScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const navigation = useNavigation();

  const fetchDashboardStats = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError(null);

      const response = await apiCall('/admin/dashboard?timeRange=24');
      setStats(response.data);
    } catch (err: any) {
      console.error('Error fetching admin dashboard:', err);
      setError(err.message || 'Failed to load dashboard stats');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();

    let interval: NodeJS.Timeout;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchDashboardStats(false);
      }, 30000); // 30 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const onRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    fetchDashboardStats(false);
  };

  const handleManagementAction = (action: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    switch (action) {
      case 'system_logs':
        navigation.navigate('SystemLogs' as never);
        break;
      case 'user_management':
        navigation.navigate('UserManagement' as never);
        break;
      case 'system_config':
        navigation.navigate('SystemConfig' as never);
        break;
      case 'backup_management':
        navigation.navigate('BackupManagement' as never);
        break;
      case 'security_monitor':
        navigation.navigate('SecurityMonitor' as never);
        break;
      case 'performance_analytics':
        navigation.navigate('PerformanceAnalytics' as never);
        break;
      default:
        break;
    }
  };

  const getHealthStatus = () => {
    if (!stats?.systemHealth) return { status: 'unknown', color: '#9CA3AF' };

    const errorCount = stats.systemHealth.find(h => h._id === 'error')?.totalCount || 0;
    const criticalCount = stats.systemHealth.find(h => h._id === 'critical')?.totalCount || 0;

    if (criticalCount > 0) return { status: 'critical', color: '#EF4444' };
    if (errorCount > 10) return { status: 'warning', color: '#F59E0B' };
    return { status: 'healthy', color: '#10B981' };
  };

  const getLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'critical':
        return '#EF4444';
      case 'error':
        return '#F59E0B';
      case 'warning':
        return '#FBBF24';
      case 'info':
        return '#3B82F6';
      default:
        return '#6B7280';
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const renderStatCard = ({ item, index }: { item: any; index: number }) => (
    <View style={[styles.statCard, { marginLeft: index === 0 ? 20 : 10 }]}>
      <LinearGradient
        colors={item.colors}
        style={styles.statCardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.statCardContent}>
          <Ionicons name={item.icon} size={24} color="#FFFFFF" style={styles.statIcon} />
          <Text style={styles.statValue}>{item.value}</Text>
          <Text style={styles.statLabel}>{item.label}</Text>
        </View>
      </LinearGradient>
    </View>
  );

  const renderManagementCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.managementCard}
      onPress={() => handleManagementAction(item.action)}
      activeOpacity={0.7}
    >
      <LinearGradient
        colors={item.colors}
        style={styles.managementCardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.managementCardContent}>
          <Ionicons name={item.icon} size={32} color="#FFFFFF" />
          <Text style={styles.managementTitle}>{item.title}</Text>
          <Text style={styles.managementDescription}>{item.description}</Text>
          <View style={styles.managementBadge}>
            <Text style={styles.managementBadgeText}>{item.badge}</Text>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const renderRecentLog = ({ item }: { item: any }) => (
    <View style={styles.logCard}>
      <View style={styles.logHeader}>
        <View style={[styles.logLevelBadge, { backgroundColor: getLevelColor(item.level) }]}>
          <Text style={styles.logLevelText}>{item.level.toUpperCase()}</Text>
        </View>
        <Text style={styles.logTime}>
          {new Date(item.timestamp).toLocaleTimeString()}
        </Text>
      </View>
      <Text style={styles.logMessage} numberOfLines={2}>{item.message}</Text>
      {item.userId && (
        <Text style={styles.logUser}>
          {item.userId.personalInfo.firstName} {item.userId.personalInfo.lastName}
        </Text>
      )}
    </View>
  );

  if (loading && !stats) {
    return <LoadingSpinner message="Loading system dashboard..." />;
  }

  if (error && !stats) {
    return (
      <ErrorMessage
        message={error}
        onRetry={() => fetchDashboardStats()}
      />
    );
  }

  const healthStatus = getHealthStatus();

  const statCards = [
    {
      icon: 'pulse',
      value: healthStatus.status.toUpperCase(),
      label: 'System Health',
      colors: [healthStatus.color, healthStatus.color]
    },
    {
      icon: 'people',
      value: stats?.userStats?.reduce((sum, stat) => sum + stat.count, 0) || 0,
      label: 'Total Users',
      colors: ['#3B82F6', '#1D4ED8']
    },
    {
      icon: 'settings',
      value: stats?.configCount || 0,
      label: 'Configurations',
      colors: ['#8B5CF6', '#7C3AED']
    },
    {
      icon: 'archive',
      value: `${Math.round(stats?.backupStats?.successRate || 0)}%`,
      label: 'Backup Success',
      colors: ['#10B981', '#059669']
    }
  ];

  const managementCards = [
    {
      icon: 'document-text',
      title: 'System Logs',
      description: 'Monitor system activities and errors',
      badge: `${stats?.recentLogs?.length || 0} recent`,
      action: 'system_logs',
      colors: ['#F59E0B', '#D97706']
    },
    {
      icon: 'people',
      title: 'User Management',
      description: 'Manage users and permissions',
      badge: `${stats?.userStats?.length || 0} types`,
      action: 'user_management',
      colors: ['#3B82F6', '#1D4ED8']
    },
    {
      icon: 'settings',
      title: 'System Config',
      description: 'Configure system settings',
      badge: `${stats?.configCount || 0} settings`,
      action: 'system_config',
      colors: ['#8B5CF6', '#7C3AED']
    },
    {
      icon: 'archive',
      title: 'Backup Management',
      description: 'Schedule and monitor backups',
      badge: `${stats?.backupStats?.totalBackups || 0} backups`,
      action: 'backup_management',
      colors: ['#10B981', '#059669']
    },
    {
      icon: 'shield-checkmark',
      title: 'Security Monitor',
      description: 'Monitor security events',
      badge: 'Security logs',
      action: 'security_monitor',
      colors: ['#EF4444', '#DC2626']
    },
    {
      icon: 'analytics',
      title: 'Performance Analytics',
      description: 'System performance metrics',
      badge: 'Real-time',
      action: 'performance_analytics',
      colors: ['#6366F1', '#4F46E5']
    }
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.header}
        >
          <BlurView intensity={20} style={styles.headerBlur}>
            <View style={styles.headerContent}>
              <Text style={styles.headerTitle}>System Administration</Text>
              <Text style={styles.headerSubtitle}>Monitor and manage your system</Text>
              <View style={styles.healthIndicator}>
                <View style={[styles.healthDot, { backgroundColor: healthStatus.color }]} />
                <Text style={styles.healthText}>System {healthStatus.status}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.autoRefreshToggle}
              onPress={() => setAutoRefresh(!autoRefresh)}
            >
              <Ionicons
                name={autoRefresh ? 'sync' : 'sync-outline'}
                size={20}
                color="#FFFFFF"
              />
              <Text style={styles.autoRefreshText}>
                {autoRefresh ? 'Auto Refresh On' : 'Auto Refresh Off'}
              </Text>
            </TouchableOpacity>
          </BlurView>
        </LinearGradient>

        {/* Statistics Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>System Overview</Text>
          <FlatList
            data={statCards}
            renderItem={renderStatCard}
            keyExtractor={(item, index) => index.toString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statCardsContainer}
          />
        </View>

        {/* Management Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>System Management</Text>
          <FlatList
            data={managementCards}
            renderItem={renderManagementCard}
            keyExtractor={(item) => item.action}
            numColumns={2}
            scrollEnabled={false}
            contentContainerStyle={styles.managementGrid}
          />
        </View>

        {/* Recent System Events */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent System Events</Text>
            <TouchableOpacity onPress={() => handleManagementAction('system_logs')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {stats?.recentLogs && stats.recentLogs.length > 0 ? (
            <FlatList
              data={stats.recentLogs.slice(0, 5)}
              renderItem={renderRecentLog}
              keyExtractor={(item) => item._id}
              scrollEnabled={false}
            />
          ) : (
            <Text style={styles.emptyText}>No recent system events</Text>
          )}
        </View>

        {/* System Alerts */}
        {stats?.topErrors && stats.topErrors.length > 0 && (
          <View style={styles.alertSection}>
            <LinearGradient
              colors={['#FEE2E2', '#FECACA']}
              style={styles.alertCard}
            >
              <Ionicons name="warning" size={24} color="#DC2626" />
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>System Issues Detected</Text>
                <Text style={styles.alertMessage}>
                  {stats.topErrors.length} recurring error{stats.topErrors.length > 1 ? 's' : ''} need attention
                </Text>
              </View>
              <TouchableOpacity onPress={() => handleManagementAction('system_logs')}>
                <Ionicons name="chevron-forward" size={20} color="#DC2626" />
              </TouchableOpacity>
            </LinearGradient>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC'
  },
  scrollView: {
    flex: 1
  },
  header: {
    height: 140,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 20
  },
  headerBlur: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 20
  },
  headerContent: {
    alignItems: 'center'
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E5E7EB',
    opacity: 0.9,
    marginBottom: 10
  },
  healthIndicator: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  healthDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6
  },
  healthText: {
    fontSize: 14,
    color: '#E5E7EB',
    fontWeight: '500'
  },
  autoRefreshToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end'
  },
  autoRefreshText: {
    fontSize: 12,
    color: '#E5E7EB',
    marginLeft: 4
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 20
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 15
  },
  viewAllText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '500'
  },
  statCardsContainer: {
    paddingRight: 20
  },
  statCard: {
    width: 120,
    height: 100,
    marginRight: 10,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  statCardGradient: {
    flex: 1,
    padding: 15,
    justifyContent: 'center'
  },
  statCardContent: {
    alignItems: 'center'
  },
  statIcon: {
    marginBottom: 8
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 2,
    textAlign: 'center'
  },
  statLabel: {
    fontSize: 11,
    color: '#E5E7EB',
    textAlign: 'center'
  },
  managementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  managementCard: {
    width: (width - 60) / 2,
    height: 160,
    marginBottom: 15,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6
  },
  managementCardGradient: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between'
  },
  managementCardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1
  },
  managementTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4
  },
  managementDescription: {
    fontSize: 11,
    color: '#E5E7EB',
    textAlign: 'center',
    marginBottom: 8
  },
  managementBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10
  },
  managementBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '500'
  },
  logCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  logLevelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8
  },
  logLevelText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600'
  },
  logTime: {
    fontSize: 12,
    color: '#9CA3AF'
  },
  logMessage: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 6
  },
  logUser: {
    fontSize: 12,
    color: '#6B7280'
  },
  alertSection: {
    marginTop: 20,
    paddingHorizontal: 20,
    marginBottom: 30
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: '#FECACA'
  },
  alertContent: {
    flex: 1,
    marginLeft: 12
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 2
  },
  alertMessage: {
    fontSize: 13,
    color: '#B91C1C'
  },
  emptyText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 20
  }
});

export default SystemAdminScreen;