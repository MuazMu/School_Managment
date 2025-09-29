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
  totalAssets: number;
  availableAssets: number;
  assignedAssets: number;
  maintenanceAssets: number;
  totalValue: number;
  topCategories: Array<{ _id: string; count: number; value: number }>;
  recentTransactions: Array<{
    _id: string;
    type: string;
    assetId: { name: string; assetId: string };
    performedBy: { personalInfo: { firstName: string; lastName: string } };
    transactionDate: string;
  }>;
  overdueReturns: number;
  lowStockCategories: Array<{ category: string; count: number }>;
}

const InventoryDashboardScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigation = useNavigation();

  const fetchDashboardStats = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError(null);

      const response = await apiCall('/inventory/dashboard');
      setStats(response.data);
    } catch (err: any) {
      console.error('Error fetching inventory dashboard:', err);
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const onRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    fetchDashboardStats(false);
  };

  const handleQuickAction = (action: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    switch (action) {
      case 'add_asset':
        navigation.navigate('AddAsset' as never);
        break;
      case 'scan_qr':
        navigation.navigate('ScanAsset' as never);
        break;
      case 'assign_asset':
        navigation.navigate('AssetAssignment' as never);
        break;
      case 'view_reports':
        navigation.navigate('InventoryReports' as never);
        break;
      default:
        break;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'available':
        return '#10B981';
      case 'assigned':
        return '#3B82F6';
      case 'maintenance':
        return '#F59E0B';
      case 'damaged':
        return '#EF4444';
      default:
        return '#6B7280';
    }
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

  const renderQuickAction = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.quickActionCard}
      onPress={() => handleQuickAction(item.action)}
      activeOpacity={0.7}
    >
      <View style={[styles.quickActionIcon, { backgroundColor: item.color }]}>
        <Ionicons name={item.icon} size={24} color="#FFFFFF" />
      </View>
      <Text style={styles.quickActionLabel}>{item.label}</Text>
    </TouchableOpacity>
  );

  const renderRecentTransaction = ({ item }: { item: any }) => (
    <View style={styles.transactionCard}>
      <View style={styles.transactionHeader}>
        <View style={[styles.transactionTypeIcon, { backgroundColor: getStatusColor(item.type) }]}>
          <MaterialIcons
            name={
              item.type === 'assigned' ? 'assignment' :
              item.type === 'returned' ? 'assignment-return' :
              item.type === 'maintenance_start' ? 'build' :
              'swap-horiz'
            }
            size={16}
            color="#FFFFFF"
          />
        </View>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionAsset}>{item.assetId?.name}</Text>
          <Text style={styles.transactionId}>#{item.assetId?.assetId}</Text>
        </View>
      </View>
      <Text style={styles.transactionUser}>
        {item.performedBy?.personalInfo?.firstName} {item.performedBy?.personalInfo?.lastName}
      </Text>
      <Text style={styles.transactionDate}>
        {new Date(item.transactionDate).toLocaleDateString()}
      </Text>
    </View>
  );

  if (loading && !stats) {
    return <LoadingSpinner message="Loading inventory dashboard..." />;
  }

  if (error && !stats) {
    return (
      <ErrorMessage
        message={error}
        onRetry={() => fetchDashboardStats()}
      />
    );
  }

  const statCards = [
    {
      icon: 'cube',
      value: stats?.totalAssets || 0,
      label: 'Total Assets',
      colors: ['#667eea', '#764ba2']
    },
    {
      icon: 'checkmark-circle',
      value: stats?.availableAssets || 0,
      label: 'Available',
      colors: ['#10B981', '#059669']
    },
    {
      icon: 'person',
      value: stats?.assignedAssets || 0,
      label: 'Assigned',
      colors: ['#3B82F6', '#1D4ED8']
    },
    {
      icon: 'build',
      value: stats?.maintenanceAssets || 0,
      label: 'Maintenance',
      colors: ['#F59E0B', '#D97706']
    },
    {
      icon: 'cash',
      value: formatCurrency(stats?.totalValue || 0),
      label: 'Total Value',
      colors: ['#8B5CF6', '#7C3AED']
    }
  ];

  const quickActions = [
    {
      icon: 'add-circle',
      label: 'Add Asset',
      action: 'add_asset',
      color: '#10B981'
    },
    {
      icon: 'qr-code',
      label: 'Scan QR',
      action: 'scan_qr',
      color: '#3B82F6'
    },
    {
      icon: 'person-add',
      label: 'Assign Asset',
      action: 'assign_asset',
      color: '#F59E0B'
    },
    {
      icon: 'bar-chart',
      label: 'Reports',
      action: 'view_reports',
      color: '#8B5CF6'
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
              <Text style={styles.headerTitle}>Inventory Dashboard</Text>
              <Text style={styles.headerSubtitle}>Manage your school assets</Text>
            </View>
          </BlurView>
        </LinearGradient>

        {/* Statistics Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <FlatList
            data={statCards}
            renderItem={renderStatCard}
            keyExtractor={(item, index) => index.toString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statCardsContainer}
          />
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <FlatList
            data={quickActions}
            renderItem={renderQuickAction}
            keyExtractor={(item) => item.action}
            numColumns={2}
            scrollEnabled={false}
            contentContainerStyle={styles.quickActionsGrid}
          />
        </View>

        {/* Recent Transactions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate('TransactionHistory' as never)}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {stats?.recentTransactions && stats.recentTransactions.length > 0 ? (
            <FlatList
              data={stats.recentTransactions.slice(0, 5)}
              renderItem={renderRecentTransaction}
              keyExtractor={(item) => item._id}
              scrollEnabled={false}
            />
          ) : (
            <Text style={styles.emptyText}>No recent transactions</Text>
          )}
        </View>

        {/* Alerts */}
        {(stats?.overdueReturns || 0) > 0 && (
          <View style={styles.alertSection}>
            <LinearGradient
              colors={['#FEE2E2', '#FECACA']}
              style={styles.alertCard}
            >
              <Ionicons name="warning" size={24} color="#DC2626" />
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>Overdue Returns</Text>
                <Text style={styles.alertMessage}>
                  {stats.overdueReturns} assets are overdue for return
                </Text>
              </View>
              <TouchableOpacity onPress={() => navigation.navigate('OverdueAssets' as never)}>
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
    height: 120,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 20
  },
  headerBlur: {
    flex: 1,
    justifyContent: 'flex-end',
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
    opacity: 0.9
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
    width: 140,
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 2
  },
  statLabel: {
    fontSize: 12,
    color: '#E5E7EB',
    textAlign: 'center'
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  quickActionCard: {
    width: (width - 60) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10
  },
  quickActionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center'
  },
  transactionCard: {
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
  transactionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  transactionTypeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  transactionInfo: {
    flex: 1
  },
  transactionAsset: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937'
  },
  transactionId: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2
  },
  transactionUser: {
    fontSize: 13,
    color: '#374151',
    marginBottom: 4
  },
  transactionDate: {
    fontSize: 12,
    color: '#9CA3AF'
  },
  alertSection: {
    marginTop: 20,
    paddingHorizontal: 20,
    marginBottom: 30
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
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

export default InventoryDashboardScreen;