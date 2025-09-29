import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Dimensions,
  Platform,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface Child {
  id: string;
  name: string;
  studentId: string;
  grade: string;
  section: string;
  profileImage?: string;
  overallGrade: string;
  attendance: number;
  lastUpdated: string;
}

interface ParentStats {
  totalChildren: number;
  avgAttendance: number;
  pendingFees: number;
  upcomingEvents: number;
  unreadMessages: number;
  avgGrade: string;
}

interface RecentActivity {
  id: string;
  childName: string;
  type: 'attendance' | 'assignment' | 'grade' | 'fee' | 'announcement';
  title: string;
  description: string;
  timestamp: string;
  status?: string;
}

interface FeeInfo {
  childName: string;
  totalDue: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
}

const ParentDashboard: React.FC = () => {
  const [children, setChildren] = useState<Child[]>([]);
  const [parentStats, setParentStats] = useState<ParentStats>({
    totalChildren: 0,
    avgAttendance: 0,
    pendingFees: 0,
    upcomingEvents: 0,
    unreadMessages: 0,
    avgGrade: '0'
  });

  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [feeInfo, setFeeInfo] = useState<FeeInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);

      // Mock data - replace with actual API calls
      await new Promise(resolve => setTimeout(resolve, 1000));

      setChildren([
        {
          id: '1',
          name: 'Sarah Johnson',
          studentId: 'STU-2024-001',
          grade: 'Grade 10',
          section: 'A',
          overallGrade: 'A-',
          attendance: 94,
          lastUpdated: '2 hours ago'
        },
        {
          id: '2',
          name: 'Michael Johnson',
          studentId: 'STU-2024-045',
          grade: 'Grade 7',
          section: 'B',
          overallGrade: 'B+',
          attendance: 89,
          lastUpdated: '1 hour ago'
        }
      ]);

      setParentStats({
        totalChildren: 2,
        avgAttendance: 91.5,
        pendingFees: 1250,
        upcomingEvents: 3,
        unreadMessages: 5,
        avgGrade: 'A-'
      });

      setRecentActivities([
        {
          id: '1',
          childName: 'Sarah Johnson',
          type: 'assignment',
          title: 'Math Assignment Submitted',
          description: 'Algebra homework submitted successfully',
          timestamp: '2 hours ago',
          status: 'completed'
        },
        {
          id: '2',
          childName: 'Michael Johnson',
          type: 'attendance',
          title: 'Attendance Marked',
          description: 'Present for all classes today',
          timestamp: '3 hours ago',
          status: 'present'
        },
        {
          id: '3',
          childName: 'Sarah Johnson',
          type: 'grade',
          title: 'Physics Test Graded',
          description: 'Scored A- in recent physics test',
          timestamp: '1 day ago',
          status: 'graded'
        }
      ]);

      setFeeInfo([
        {
          childName: 'Sarah Johnson',
          totalDue: 750,
          dueDate: '2024-01-30',
          status: 'pending'
        },
        {
          childName: 'Michael Johnson',
          totalDue: 500,
          dueDate: '2024-01-30',
          status: 'pending'
        }
      ]);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const quickActions = [
    {
      title: 'Fee Payment',
      icon: 'payment',
      color: '#10B981',
      onPress: () => console.log('Navigate to fee payment')
    },
    {
      title: 'Academic Reports',
      icon: 'assessment',
      color: '#3B82F6',
      onPress: () => console.log('Navigate to reports')
    },
    {
      title: 'Messages',
      icon: 'message',
      color: '#8B5CF6',
      onPress: () => console.log('Navigate to messages')
    },
    {
      title: 'Events',
      icon: 'event',
      color: '#F59E0B',
      onPress: () => console.log('Navigate to events')
    }
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'assignment': return 'assignment';
      case 'attendance': return 'how-to-reg';
      case 'grade': return 'grade';
      case 'fee': return 'payment';
      case 'announcement': return 'notifications';
      default: return 'info';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return '#10B981';
      case 'pending': return '#F59E0B';
      case 'overdue': return '#EF4444';
      case 'completed': return '#10B981';
      case 'present': return '#10B981';
      case 'graded': return '#3B82F6';
      default: return '#6B7280';
    }
  };

  const StatCard = ({ title, value, icon, color }: any) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
    </View>
  );

  const ChildCard = ({ child }: { child: Child }) => (
    <TouchableOpacity style={styles.childCard}>
      <View style={styles.childAvatar}>
        <Icon name="person" size={32} color="#fff" />
      </View>
      <View style={styles.childInfo}>
        <Text style={styles.childName}>{child.name}</Text>
        <Text style={styles.childDetails}>{child.grade} - Section {child.section}</Text>
        <Text style={styles.childId}>{child.studentId}</Text>
      </View>
      <View style={styles.childStats}>
        <View style={styles.childStatItem}>
          <Text style={styles.childStatLabel}>Grade</Text>
          <Text style={styles.childStatValue}>{child.overallGrade}</Text>
        </View>
        <View style={styles.childStatItem}>
          <Text style={styles.childStatLabel}>Attendance</Text>
          <Text style={styles.childStatValue}>{child.attendance}%</Text>
        </View>
      </View>
      <Icon name="chevron-right" size={24} color="#9CA3AF" />
    </TouchableOpacity>
  );

  const QuickActionCard = ({ title, icon, color, onPress }: any) => (
    <TouchableOpacity style={styles.quickActionCard} onPress={onPress}>
      <View style={[styles.quickActionIcon, { backgroundColor: color }]}>
        <Icon name={icon} size={24} color="#fff" />
      </View>
      <Text style={styles.quickActionTitle}>{title}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#3B82F6', '#1D4ED8']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Parent Portal</Text>
            <Text style={styles.headerSubtitle}>Stay connected with your children's progress</Text>
          </View>
          <TouchableOpacity style={styles.notificationButton}>
            <Icon name="notifications" size={24} color="#fff" />
            {parentStats.unreadMessages > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>{parentStats.unreadMessages}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Children Overview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Children</Text>
          {children.map((child) => (
            <ChildCard key={child.id} child={child} />
          ))}
        </View>

        {/* Stats Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard
              title="Children"
              value={parentStats.totalChildren}
              icon="people"
              color="#3B82F6"
            />
            <StatCard
              title="Avg Attendance"
              value={`${parentStats.avgAttendance}%`}
              icon="trending-up"
              color="#10B981"
            />
            <StatCard
              title="Pending Fees"
              value={`$${parentStats.pendingFees}`}
              icon="payment"
              color="#F59E0B"
            />
            <StatCard
              title="Upcoming Events"
              value={parentStats.upcomingEvents}
              icon="event"
              color="#8B5CF6"
            />
            <StatCard
              title="Messages"
              value={parentStats.unreadMessages}
              icon="message"
              color="#EF4444"
            />
            <StatCard
              title="Avg Grade"
              value={parentStats.avgGrade}
              icon="school"
              color="#06B6D4"
            />
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action, index) => (
              <QuickActionCard
                key={index}
                title={action.title}
                icon={action.icon}
                color={action.color}
                onPress={action.onPress}
              />
            ))}
          </View>
        </View>

        {/* Fee Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Fee Information</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {feeInfo.map((fee, index) => (
            <View key={index} style={styles.feeCard}>
              <View style={styles.feeIcon}>
                <Icon name="payment" size={20} color="#F59E0B" />
              </View>
              <View style={styles.feeContent}>
                <Text style={styles.feeChildName}>{fee.childName}</Text>
                <Text style={styles.feeDueDate}>Due: {fee.dueDate}</Text>
              </View>
              <View style={styles.feeAmount}>
                <Text style={styles.feeAmountText}>${fee.totalDue}</Text>
                <View style={[styles.feeStatus, { backgroundColor: getStatusColor(fee.status) + '20' }]}>
                  <Text style={[styles.feeStatusText, { color: getStatusColor(fee.status) }]}>
                    {fee.status.charAt(0).toUpperCase() + fee.status.slice(1)}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Recent Activities */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activities</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {recentActivities.map((activity) => (
            <View key={activity.id} style={styles.activityCard}>
              <View style={styles.activityIcon}>
                <Icon
                  name={getActivityIcon(activity.type)}
                  size={20}
                  color="#3B82F6"
                />
              </View>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                <Text style={styles.activityChildName}>{activity.childName}</Text>
                <Text style={styles.activityDescription}>{activity.description}</Text>
                <Text style={styles.activityTime}>{activity.timestamp}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#DBEAFE',
    marginTop: 4,
  },
  notificationButton: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '500',
  },
  childCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  childAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  childInfo: {
    flex: 1,
  },
  childName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  childDetails: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  childId: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 2,
  },
  childStats: {
    flexDirection: 'row',
    marginRight: 12,
  },
  childStatItem: {
    alignItems: 'center',
    marginHorizontal: 8,
  },
  childStatLabel: {
    fontSize: 10,
    color: '#6B7280',
  },
  childStatValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    margin: 6,
    width: (width - 64) / 2,
    borderLeftWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  statTitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    width: (width - 52) / 2,
    alignItems: 'center',
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1F2937',
    textAlign: 'center',
  },
  feeCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  feeIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#FEF3C7',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  feeContent: {
    flex: 1,
  },
  feeChildName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  feeDueDate: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  feeAmount: {
    alignItems: 'flex-end',
  },
  feeAmountText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  feeStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  feeStatusText: {
    fontSize: 10,
    fontWeight: '500',
  },
  activityCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  activityIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  activityChildName: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 2,
  },
  activityDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  activityTime: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 4,
  },
});

export default ParentDashboard;