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
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface DashboardStats {
  totalStudents: number;
  totalSubjects: number;
  upcomingClasses: number;
  pendingAssignments: number;
  attendanceToday: number;
  averageGrade: string;
}

interface ClassSchedule {
  id: string;
  subject: string;
  grade: string;
  section: string;
  time: string;
  room: string;
  duration: string;
}

interface RecentActivity {
  id: string;
  type: 'assignment' | 'attendance' | 'grade' | 'announcement';
  title: string;
  description: string;
  timestamp: string;
  status?: string;
}

const TeacherDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalSubjects: 0,
    upcomingClasses: 0,
    pendingAssignments: 0,
    attendanceToday: 0,
    averageGrade: '0'
  });

  const [todaySchedule, setTodaySchedule] = useState<ClassSchedule[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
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

      setStats({
        totalStudents: 245,
        totalSubjects: 4,
        upcomingClasses: 6,
        pendingAssignments: 12,
        attendanceToday: 85,
        averageGrade: 'B+'
      });

      setTodaySchedule([
        {
          id: '1',
          subject: 'Mathematics',
          grade: 'Grade 10',
          section: 'A',
          time: '09:00 AM',
          room: 'Room 101',
          duration: '45 min'
        },
        {
          id: '2',
          subject: 'Physics',
          grade: 'Grade 11',
          section: 'B',
          time: '10:30 AM',
          room: 'Lab 1',
          duration: '45 min'
        },
        {
          id: '3',
          subject: 'Mathematics',
          grade: 'Grade 9',
          section: 'C',
          time: '02:00 PM',
          room: 'Room 102',
          duration: '45 min'
        }
      ]);

      setRecentActivities([
        {
          id: '1',
          type: 'assignment',
          title: 'Algebra Quiz Submitted',
          description: '32 students submitted their algebra quiz',
          timestamp: '2 hours ago',
          status: 'completed'
        },
        {
          id: '2',
          type: 'attendance',
          title: 'Attendance Marked',
          description: 'Grade 10-A attendance marked for today',
          timestamp: '3 hours ago',
          status: 'completed'
        },
        {
          id: '3',
          type: 'grade',
          title: 'Grades Updated',
          description: 'Physics test grades published for Grade 11-B',
          timestamp: '5 hours ago',
          status: 'completed'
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
      title: 'Mark Attendance',
      icon: 'how-to-reg',
      color: '#10B981',
      onPress: () => console.log('Navigate to attendance')
    },
    {
      title: 'Create Assignment',
      icon: 'assignment',
      color: '#3B82F6',
      onPress: () => console.log('Navigate to create assignment')
    },
    {
      title: 'Grade Papers',
      icon: 'grade',
      color: '#8B5CF6',
      onPress: () => console.log('Navigate to grading')
    },
    {
      title: 'View Students',
      icon: 'people',
      color: '#F59E0B',
      onPress: () => console.log('Navigate to students')
    }
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'assignment': return 'assignment';
      case 'attendance': return 'how-to-reg';
      case 'grade': return 'grade';
      case 'announcement': return 'notifications';
      default: return 'info';
    }
  };

  const StatCard = ({ title, value, icon, color }: any) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
        <Icon name={icon} size={24} color={color} />
      </View>
    </View>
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
            <Text style={styles.headerTitle}>Teacher Dashboard</Text>
            <Text style={styles.headerSubtitle}>Welcome back, Professor!</Text>
          </View>
          <TouchableOpacity style={styles.notificationButton}>
            <Icon name="notifications" size={24} color="#fff" />
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>3</Text>
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Stats Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard
              title="Total Students"
              value={stats.totalStudents}
              icon="people"
              color="#3B82F6"
            />
            <StatCard
              title="Subjects"
              value={stats.totalSubjects}
              icon="book"
              color="#10B981"
            />
            <StatCard
              title="Upcoming Classes"
              value={stats.upcomingClasses}
              icon="schedule"
              color="#8B5CF6"
            />
            <StatCard
              title="Pending Tasks"
              value={stats.pendingAssignments}
              icon="assignment"
              color="#F59E0B"
            />
            <StatCard
              title="Attendance Today"
              value={`${stats.attendanceToday}%`}
              icon="trending-up"
              color="#06B6D4"
            />
            <StatCard
              title="Average Grade"
              value={stats.averageGrade}
              icon="school"
              color="#EF4444"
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

        {/* Today's Schedule */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's Schedule</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {todaySchedule.map((classItem) => (
            <View key={classItem.id} style={styles.scheduleCard}>
              <View style={styles.scheduleTime}>
                <Text style={styles.scheduleTimeText}>{classItem.time}</Text>
                <Text style={styles.scheduleDuration}>{classItem.duration}</Text>
              </View>
              <View style={styles.scheduleContent}>
                <Text style={styles.scheduleSubject}>{classItem.subject}</Text>
                <Text style={styles.scheduleDetails}>
                  {classItem.grade} - Section {classItem.section}
                </Text>
                <Text style={styles.scheduleRoom}>{classItem.room}</Text>
              </View>
              <TouchableOpacity style={styles.scheduleAction}>
                <Icon name="chevron-right" size={24} color="#9CA3AF" />
              </TouchableOpacity>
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
  },
  viewAllText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 8,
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  statTitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
  scheduleCard: {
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
  scheduleTime: {
    alignItems: 'center',
    marginRight: 16,
  },
  scheduleTimeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  scheduleDuration: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 2,
  },
  scheduleContent: {
    flex: 1,
  },
  scheduleSubject: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  scheduleDetails: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  scheduleRoom: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 2,
  },
  scheduleAction: {
    padding: 8,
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

export default TeacherDashboard;