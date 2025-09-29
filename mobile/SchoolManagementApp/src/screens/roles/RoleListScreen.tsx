import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Role {
  _id: string;
  name: string;
  displayName: string;
  description?: string;
  category: 'system' | 'academic' | 'administrative' | 'parent' | 'student' | 'custom';
  level: number;
  isActive: boolean;
  isSystemRole: boolean;
  isDefault: boolean;
  permissions: Array<{
    permission: {
      _id: string;
      name: string;
      displayName: string;
      category: string;
    };
    granted: boolean;
    scope: string;
  }>;
  statistics: {
    userCount: number;
    activeUserCount: number;
  };
  metadata: {
    createdAt: string;
    updatedAt: string;
    createdBy?: {
      firstName: string;
      lastName: string;
    };
  };
}

const RoleListScreen: React.FC = ({ navigation }: any) => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredRoles, setFilteredRoles] = useState<Role[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('all');

  useEffect(() => {
    fetchRoles();
  }, []);

  useEffect(() => {
    filterRoles();
  }, [searchQuery, roles, filterCategory]);

  const fetchRoles = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await fetch(
        'http://localhost:5000/api/roles?includeStats=true',
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setRoles(data.data.roles);
      } else {
        Alert.alert('Error', 'Failed to fetch roles');
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterRoles = () => {
    let filtered = roles;

    // Filter by category
    if (filterCategory !== 'all') {
      filtered = filtered.filter(role => role.category === filterCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (role) =>
          role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          role.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (role.description && role.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredRoles(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchRoles();
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'system':
        return '#EF4444';
      case 'academic':
        return '#3B82F6';
      case 'administrative':
        return '#10B981';
      case 'parent':
        return '#8B5CF6';
      case 'student':
        return '#F59E0B';
      case 'custom':
        return '#6B7280';
      default:
        return '#6B7280';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'system':
        return 'settings-outline';
      case 'academic':
        return 'school-outline';
      case 'administrative':
        return 'business-outline';
      case 'parent':
        return 'people-outline';
      case 'student':
        return 'person-outline';
      case 'custom':
        return 'construct-outline';
      default:
        return 'shield-outline';
    }
  };

  const getLevelColor = (level: number) => {
    if (level >= 90) return '#EF4444';
    if (level >= 70) return '#F59E0B';
    if (level >= 50) return '#3B82F6';
    if (level >= 30) return '#10B981';
    return '#6B7280';
  };

  const handleCloneRole = async (roleId: string, roleName: string) => {
    Alert.alert(
      'Clone Role',
      `Are you sure you want to clone the role "${roleName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clone',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('userToken');
              await fetch(`http://localhost:5000/api/roles/${roleId}/clone`, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  name: `${roleName}_copy`,
                  displayName: `${roleName} (Copy)`,
                }),
              });

              Alert.alert('Success', 'Role cloned successfully');
              fetchRoles();
            } catch (error) {
              Alert.alert('Error', 'Failed to clone role');
            }
          },
        },
      ]
    );
  };

  const handleDeleteRole = async (roleId: string, roleName: string, userCount: number) => {
    if (userCount > 0) {
      Alert.alert(
        'Cannot Delete Role',
        `This role is assigned to ${userCount} users. Please reassign these users before deleting the role.`
      );
      return;
    }

    Alert.alert(
      'Delete Role',
      `Are you sure you want to delete the role "${roleName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('userToken');
              await fetch(`http://localhost:5000/api/roles/${roleId}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              });

              Alert.alert('Success', 'Role deleted successfully');
              fetchRoles();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete role');
            }
          },
        },
      ]
    );
  };

  const renderRoleItem = ({ item }: { item: Role }) => (
    <TouchableOpacity
      style={styles.roleCard}
      onPress={() => navigation.navigate('RoleDetail', { roleId: item._id })}
    >
      <View style={styles.roleHeader}>
        <View style={styles.roleInfo}>
          <View style={styles.roleTitle}>
            <View style={[styles.categoryIcon, { backgroundColor: getCategoryColor(item.category) }]}>
              <Icon
                name={getCategoryIcon(item.category)}
                size={16}
                color="#FFFFFF"
              />
            </View>
            <View style={styles.roleTitleText}>
              <Text style={styles.roleDisplayName}>{item.displayName}</Text>
              <Text style={styles.roleName}>{item.name}</Text>
            </View>
          </View>

          <View style={styles.roleBadges}>
            {item.isSystemRole && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>SYSTEM</Text>
              </View>
            )}
            {item.isDefault && (
              <View style={[styles.badge, styles.defaultBadge]}>
                <Text style={styles.badgeText}>DEFAULT</Text>
              </View>
            )}
            <View style={[styles.badge, { backgroundColor: item.isActive ? '#10B981' : '#EF4444' }]}>
              <Text style={styles.badgeText}>{item.isActive ? 'ACTIVE' : 'INACTIVE'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.levelIndicator}>
          <Text style={[styles.levelNumber, { color: getLevelColor(item.level) }]}>
            {item.level}
          </Text>
          <Text style={styles.levelLabel}>Level</Text>
        </View>
      </View>

      {item.description && (
        <Text style={styles.roleDescription} numberOfLines={2}>
          {item.description}
        </Text>
      )}

      <View style={styles.roleStats}>
        <View style={styles.statItem}>
          <Icon name="key-outline" size={16} color="#6B7280" />
          <Text style={styles.statText}>{item.permissions.length} Permissions</Text>
        </View>
        <View style={styles.statItem}>
          <Icon name="people-outline" size={16} color="#6B7280" />
          <Text style={styles.statText}>{item.statistics.userCount} Users</Text>
        </View>
        <View style={styles.statItem}>
          <Icon name="checkmark-circle-outline" size={16} color="#10B981" />
          <Text style={styles.statText}>{item.statistics.activeUserCount} Active</Text>
        </View>
      </View>

      <View style={styles.roleActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('RoleDetail', { roleId: item._id })}
        >
          <Icon name="eye-outline" size={16} color="#3B82F6" />
        </TouchableOpacity>

        {!item.isSystemRole && (
          <>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => navigation.navigate('EditRole', { roleId: item._id })}
            >
              <Icon name="create-outline" size={16} color="#10B981" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleCloneRole(item._id, item.displayName)}
            >
              <Icon name="copy-outline" size={16} color="#F59E0B" />
            </TouchableOpacity>

            {!item.isDefault && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleDeleteRole(item._id, item.displayName, item.statistics.userCount)}
              >
                <Icon name="trash-outline" size={16} color="#EF4444" />
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      <View style={styles.roleFooter}>
        <Text style={styles.createdText}>
          Created {new Date(item.metadata.createdAt).toLocaleDateString()}
          {item.metadata.createdBy && (
            <Text> by {item.metadata.createdBy.firstName} {item.metadata.createdBy.lastName}</Text>
          )}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderFilterButton = (category: string, label: string, icon: string) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        filterCategory === category && styles.activeFilterButton
      ]}
      onPress={() => setFilterCategory(category)}
    >
      <Icon
        name={icon}
        size={16}
        color={filterCategory === category ? '#FFFFFF' : '#6B7280'}
      />
      <Text style={[
        styles.filterButtonText,
        filterCategory === category && styles.activeFilterButtonText
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading roles...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Roles & Permissions</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('CreateRole')}
          >
            <Icon name="add" size={24} color="#3B82F6" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Icon name="search-outline" size={20} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search roles..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.filterContainer}>
          {renderFilterButton('all', 'All', 'apps-outline')}
          {renderFilterButton('system', 'System', 'settings-outline')}
          {renderFilterButton('academic', 'Academic', 'school-outline')}
          {renderFilterButton('administrative', 'Admin', 'business-outline')}
          {renderFilterButton('custom', 'Custom', 'construct-outline')}
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{roles.length}</Text>
          <Text style={styles.statLabel}>Total Roles</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{roles.filter(r => r.isActive).length}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{roles.filter(r => r.isSystemRole).length}</Text>
          <Text style={styles.statLabel}>System</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {roles.reduce((sum, r) => sum + r.statistics.userCount, 0)}
          </Text>
          <Text style={styles.statLabel}>Users</Text>
        </View>
      </View>

      <FlatList
        data={filteredRoles}
        renderItem={renderRoleItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="shield-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyText}>No roles found</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery || filterCategory !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Create your first role to get started'}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  addButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 16,
    color: '#1F2937',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    marginBottom: 8,
  },
  activeFilterButton: {
    backgroundColor: '#3B82F6',
  },
  filterButtonText: {
    marginLeft: 6,
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  activeFilterButtonText: {
    color: '#FFFFFF',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  statLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 2,
  },
  listContainer: {
    padding: 16,
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  roleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  roleInfo: {
    flex: 1,
    marginRight: 16,
  },
  roleTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  roleTitleText: {
    flex: 1,
  },
  roleDisplayName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  roleName: {
    fontSize: 12,
    color: '#6B7280',
  },
  roleBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  badge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  defaultBadge: {
    backgroundColor: '#3B82F6',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  levelIndicator: {
    alignItems: 'center',
  },
  levelNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  levelLabel: {
    fontSize: 10,
    color: '#6B7280',
  },
  roleDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 18,
  },
  roleStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#6B7280',
  },
  roleActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginBottom: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  roleFooter: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  createdText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});

export default RoleListScreen;