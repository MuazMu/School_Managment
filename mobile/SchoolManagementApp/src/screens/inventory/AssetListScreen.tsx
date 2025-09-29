import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Alert,
  Dimensions,
  Modal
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

interface Asset {
  _id: string;
  assetId: string;
  name: string;
  category: string;
  status: string;
  condition: string;
  location: {
    building?: string;
    room?: string;
    department?: string;
  };
  currentAssignment?: {
    assignedTo?: {
      personalInfo: {
        firstName: string;
        lastName: string;
      };
    };
  };
  purchaseInfo?: {
    purchasePrice?: number;
    purchaseDate?: string;
  };
  depreciation?: {
    currentValue?: number;
  };
}

const AssetListScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [filteredAssets, setFilteredAssets] = useState<Asset[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const navigation = useNavigation();

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'furniture', label: 'Furniture' },
    { value: 'electronics', label: 'Electronics' },
    { value: 'books', label: 'Books' },
    { value: 'laboratory', label: 'Laboratory' },
    { value: 'sports', label: 'Sports' },
    { value: 'vehicles', label: 'Vehicles' },
    { value: 'other', label: 'Other' }
  ];

  const statuses = [
    { value: 'all', label: 'All Statuses' },
    { value: 'available', label: 'Available' },
    { value: 'assigned', label: 'Assigned' },
    { value: 'in_use', label: 'In Use' },
    { value: 'under_maintenance', label: 'Maintenance' },
    { value: 'damaged', label: 'Damaged' },
    { value: 'lost', label: 'Lost' },
    { value: 'disposed', label: 'Disposed' }
  ];

  const fetchAssets = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError(null);

      const queryParams = new URLSearchParams();
      if (selectedCategory !== 'all') queryParams.append('category', selectedCategory);
      if (selectedStatus !== 'all') queryParams.append('status', selectedStatus);
      if (searchQuery.trim()) queryParams.append('search', searchQuery.trim());

      const response = await apiCall(`/inventory?${queryParams.toString()}`);
      setAssets(response.data.assets);
      setFilteredAssets(response.data.assets);
    } catch (err: any) {
      console.error('Error fetching assets:', err);
      setError(err.message || 'Failed to load assets');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, [selectedCategory, selectedStatus]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = assets.filter(asset =>
        asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.assetId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredAssets(filtered);
    } else {
      setFilteredAssets(assets);
    }
  }, [searchQuery, assets]);

  const onRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRefreshing(true);
    fetchAssets(false);
  };

  const handleAssetPress = (asset: Asset) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('AssetDetail' as never, { assetId: asset._id } as never);
  };

  const handleQuickAction = (asset: Asset, action: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    switch (action) {
      case 'assign':
        navigation.navigate('AssetAssignment' as never, { assetId: asset._id } as never);
        break;
      case 'return':
        handleReturnAsset(asset);
        break;
      case 'maintenance':
        navigation.navigate('AssetMaintenance' as never, { assetId: asset._id } as never);
        break;
      case 'edit':
        navigation.navigate('EditAsset' as never, { assetId: asset._id } as never);
        break;
      default:
        break;
    }
  };

  const handleReturnAsset = async (asset: Asset) => {
    Alert.alert(
      'Return Asset',
      `Are you sure you want to return ${asset.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Return',
          style: 'default',
          onPress: async () => {
            try {
              await apiCall(`/inventory/${asset._id}/return`, {
                method: 'POST',
                body: JSON.stringify({
                  notes: 'Returned via mobile app'
                })
              });

              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Success', 'Asset returned successfully');
              fetchAssets(false);
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to return asset');
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'available':
        return '#10B981';
      case 'assigned':
        return '#3B82F6';
      case 'in_use':
        return '#6366F1';
      case 'under_maintenance':
        return '#F59E0B';
      case 'damaged':
        return '#EF4444';
      case 'lost':
        return '#DC2626';
      case 'disposed':
        return '#6B7280';
      default:
        return '#9CA3AF';
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition.toLowerCase()) {
      case 'excellent':
        return '#10B981';
      case 'good':
        return '#3B82F6';
      case 'fair':
        return '#F59E0B';
      case 'poor':
        return '#EF4444';
      case 'damaged':
        return '#DC2626';
      default:
        return '#9CA3AF';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const renderAssetCard = ({ item }: { item: Asset }) => (
    <TouchableOpacity
      style={styles.assetCard}
      onPress={() => handleAssetPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.assetHeader}>
        <View style={styles.assetInfo}>
          <Text style={styles.assetName} numberOfLines={2}>{item.name}</Text>
          <Text style={styles.assetId}>#{item.assetId}</Text>
          <Text style={styles.assetCategory}>{item.category.replace('_', ' ')}</Text>
        </View>
        <View style={styles.assetActions}>
          <TouchableOpacity
            style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}
            onPress={() => {}}
          >
            <Text style={styles.statusText}>{item.status.replace('_', ' ')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.assetDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="location" size={16} color="#6B7280" />
          <Text style={styles.detailText}>
            {item.location?.building || 'No location'} - {item.location?.room || 'No room'}
          </Text>
        </View>

        {item.currentAssignment?.assignedTo && (
          <View style={styles.detailRow}>
            <Ionicons name="person" size={16} color="#6B7280" />
            <Text style={styles.detailText}>
              {item.currentAssignment.assignedTo.personalInfo.firstName} {item.currentAssignment.assignedTo.personalInfo.lastName}
            </Text>
          </View>
        )}

        <View style={styles.detailRow}>
          <MaterialIcons name="monetization-on" size={16} color="#6B7280" />
          <Text style={styles.detailText}>
            {formatCurrency(item.depreciation?.currentValue || item.purchaseInfo?.purchasePrice || 0)}
          </Text>
        </View>
      </View>

      <View style={styles.assetFooter}>
        <View style={[styles.conditionBadge, { backgroundColor: getConditionColor(item.condition) }]}>
          <Text style={styles.conditionText}>{item.condition}</Text>
        </View>
        <View style={styles.quickActions}>
          {item.status === 'available' && (
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => handleQuickAction(item, 'assign')}
            >
              <Ionicons name="person-add" size={18} color="#3B82F6" />
            </TouchableOpacity>
          )}
          {item.status === 'assigned' && (
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => handleQuickAction(item, 'return')}
            >
              <Ionicons name="arrow-back" size={18} color="#10B981" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.quickActionBtn}
            onPress={() => handleQuickAction(item, 'edit')}
          >
            <Ionicons name="create" size={18} color="#F59E0B" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderFilterModal = () => (
    <Modal
      visible={showFilterModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowFilterModal(false)}
    >
      <BlurView intensity={100} style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter Assets</Text>
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Ionicons name="close" size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Category</Text>
            <FlatList
              data={categories}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.filterOption,
                    selectedCategory === item.value && styles.filterOptionSelected
                  ]}
                  onPress={() => setSelectedCategory(item.value)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    selectedCategory === item.value && styles.filterOptionTextSelected
                  ]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Status</Text>
            <FlatList
              data={statuses}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.filterOption,
                    selectedStatus === item.value && styles.filterOptionSelected
                  ]}
                  onPress={() => setSelectedStatus(item.value)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    selectedStatus === item.value && styles.filterOptionTextSelected
                  ]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                setSelectedCategory('all');
                setSelectedStatus('all');
                setSearchQuery('');
              }}
            >
              <Text style={styles.clearButtonText}>Clear All</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => setShowFilterModal(false)}
            >
              <Text style={styles.applyButtonText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>
    </Modal>
  );

  if (loading && assets.length === 0) {
    return <LoadingSpinner message="Loading assets..." />;
  }

  if (error && assets.length === 0) {
    return (
      <ErrorMessage
        message={error}
        onRetry={() => fetchAssets()}
      />
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search assets..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9CA3AF"
            />
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerActionBtn}
              onPress={() => setShowFilterModal(true)}
            >
              <Ionicons name="filter" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerActionBtn}
              onPress={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}
            >
              <Ionicons name={viewMode === 'list' ? 'grid' : 'list'} size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Assets List */}
      <FlatList
        data={filteredAssets}
        renderItem={renderAssetCard}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.assetsList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="cube-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No Assets Found</Text>
            <Text style={styles.emptyMessage}>
              {searchQuery || selectedCategory !== 'all' || selectedStatus !== 'all'
                ? 'Try adjusting your search criteria'
                : 'Start by adding your first asset'
              }
            </Text>
          </View>
        }
      />

      {/* Filter Modal */}
      {renderFilterModal()}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddAsset' as never)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={['#10B981', '#059669']}
          style={styles.fabGradient}
        >
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC'
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginRight: 15
  },
  searchIcon: {
    marginRight: 10
  },
  searchInput: {
    flex: 1,
    height: 44,
    color: '#FFFFFF',
    fontSize: 16
  },
  headerActions: {
    flexDirection: 'row'
  },
  headerActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8
  },
  assetsList: {
    padding: 20,
    paddingBottom: 100
  },
  assetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4
  },
  assetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12
  },
  assetInfo: {
    flex: 1,
    marginRight: 12
  },
  assetName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4
  },
  assetId: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2
  },
  assetCategory: {
    fontSize: 12,
    color: '#9CA3AF',
    textTransform: 'capitalize'
  },
  assetActions: {
    alignItems: 'flex-end'
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8
  },
  statusText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '600',
    textTransform: 'capitalize'
  },
  assetDetails: {
    marginBottom: 12
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6
  },
  detailText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    flex: 1
  },
  assetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  conditionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  conditionText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '500',
    textTransform: 'capitalize'
  },
  quickActions: {
    flexDirection: 'row'
  },
  quickActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937'
  },
  filterSection: {
    marginBottom: 25
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12
  },
  filterOption: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F9FAFB'
  },
  filterOptionSelected: {
    backgroundColor: '#EBF8FF'
  },
  filterOptionText: {
    fontSize: 14,
    color: '#374151'
  },
  filterOptionTextSelected: {
    color: '#3B82F6',
    fontWeight: '600'
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20
  },
  clearButton: {
    flex: 1,
    paddingVertical: 12,
    marginRight: 10,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center'
  },
  clearButtonText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500'
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 10,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    alignItems: 'center'
  },
  applyButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600'
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8
  },
  emptyMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center'
  }
});

export default AssetListScreen;