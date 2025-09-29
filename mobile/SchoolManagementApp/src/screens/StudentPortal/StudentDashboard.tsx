import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface StudentDashboardData {
  studentInfo: {
    name: string;
    studentId: string;
    grade: string;
    section: string;
    profilePicture?: string;
  };
  academicOverview: {
    attendance: number;
    averageGrade: string;
    pendingAssignments: number;
    upcomingExams: number;
  };
  recentGrades: Array<{
    subject: string;
    grade: string;
    marks: number;
    maxMarks: number;
    date: string;
  }>;
  upcomingEvents: Array<{
    title: string;
    date: string;
    type: 'exam' | 'assignment' | 'event';
  }>;
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    type: 'grade' | 'assignment' | 'announcement';
    timestamp: string;
    read: boolean;
  }>;
}

const { width } = Dimensions.get('window');

const StudentDashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<StudentDashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // TODO: Replace with actual API call
      // const response = await fetch('/api/student/dashboard');
      // const data = await response.json();

      // Mock data for demonstration
      const mockData: StudentDashboardData = {
        studentInfo: {
          name: 'Sarah Johnson',
          studentId: 'STU-2024-0001',
          grade: '11',
          section: 'A'
        },
        academicOverview: {
          attendance: 92,
          averageGrade: 'A',
          pendingAssignments: 3,
          upcomingExams: 2
        },
        recentGrades: [
          {
            subject: 'Mathematics',
            grade: 'A+',
            marks: 95,
            maxMarks: 100,
            date: '2024-01-15'
          },
          {
            subject: 'Physics',
            grade: 'A',
            marks: 88,
            maxMarks: 100,
            date: '2024-01-14'
          },
          {
            subject: 'Chemistry',
            grade: 'B+',
            marks: 82,
            maxMarks: 100,
            date: '2024-01-12'
          }
        ],
        upcomingEvents: [
          {
            title: 'Math Quiz',
            date: '2024-01-20',
            type: 'exam'
          },
          {
            title: 'Science Project Due',
            date: '2024-01-22',
            type: 'assignment'
          },
          {
            title: 'Sports Day',
            date: '2024-01-25',
            type: 'event'
          }
        ],
        notifications: [
          {
            id: '1',
            title: 'New Grade Posted',
            message: 'Your Mathematics test grade has been posted: A+',
            type: 'grade',
            timestamp: '2 hours ago',
            read: false
          },
          {
            id: '2',
            title: 'Assignment Reminder',
            message: 'Science project deadline is approaching (Due: Jan 22)',
            type: 'assignment',
            timestamp: '1 day ago',
            read: false
          },
          {
            id: '3',
            title: 'School Announcement',
            message: 'Sports Day event scheduled for January 25th',
            type: 'announcement',
            timestamp: '2 days ago',
            read: true
          }
        ]
      };

      setDashboardData(mockData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const getAttendanceColor = (percentage: number) => {
    if (percentage >= 90) return '#10B981';
    if (percentage >= 75) return '#F59E0B';
    return '#EF4444';
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'exam':
        return 'document-text';
      case 'assignment':
        return 'clipboard';
      case 'event':
        return 'calendar';
      default:
        return 'information-circle';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'grade':
        return 'school';
      case 'assignment':
        return 'clipboard';
      case 'announcement':
        return 'megaphone';
      default:
        return 'notifications';
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="school" size={64} color="#3B82F6" />
          <Text style={styles.loadingText}>Loading Dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!dashboardData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color="#EF4444" />
          <Text style={styles.errorText}>Failed to load dashboard</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadDashboardData}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={['#3B82F6', '#1E40AF']}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.studentInfo}>
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>
                  {dashboardData.studentInfo.name.split(' ').map(n => n[0]).join('')}
                </Text>
              </View>
              <View style={styles.studentDetails}>
                <Text style={styles.studentName}>{dashboardData.studentInfo.name}</Text>
                <Text style={styles.studentMeta}>
                  {dashboardData.studentInfo.studentId} • Grade {dashboardData.studentInfo.grade}{dashboardData.studentInfo.section}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.notificationButton}>
              <Ionicons name="notifications" size={24} color="#FFFFFF" />
              {dashboardData.notifications.filter(n => !n.read).length > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {dashboardData.notifications.filter(n => !n.read).length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Academic Overview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Academic Overview</Text>
          <View style={styles.overviewGrid}>
            <View style={styles.overviewCard}>
              <View style={[styles.overviewIcon, { backgroundColor: getAttendanceColor(dashboardData.academicOverview.attendance) + '20' }]}>
                <Ionicons
                  name="calendar-check"
                  size={24}
                  color={getAttendanceColor(dashboardData.academicOverview.attendance)}
                />
              </View>
              <Text style={styles.overviewValue}>{dashboardData.academicOverview.attendance}%</Text>
              <Text style={styles.overviewLabel}>Attendance</Text>
            </View>

            <View style={styles.overviewCard}>
              <View style={[styles.overviewIcon, { backgroundColor: '#10B98120' }]}>
                <Ionicons name="trophy" size={24} color="#10B981" />
              </View>
              <Text style={styles.overviewValue}>{dashboardData.academicOverview.averageGrade}</Text>
              <Text style={styles.overviewLabel}>Average Grade</Text>
            </View>

            <View style={styles.overviewCard}>
              <View style={[styles.overviewIcon, { backgroundColor: '#F59E0B20' }]}>
                <Ionicons name="clipboard" size={24} color="#F59E0B" />
              </View>
              <Text style={styles.overviewValue}>{dashboardData.academicOverview.pendingAssignments}</Text>
              <Text style={styles.overviewLabel}>Pending Tasks</Text>
            </View>

            <View style={styles.overviewCard}>
              <View style={[styles.overviewIcon, { backgroundColor: '#8B5CF620' }]}>
                <Ionicons name="document-text" size={24} color="#8B5CF6" />
              </View>
              <Text style={styles.overviewValue}>{dashboardData.academicOverview.upcomingExams}</Text>
              <Text style={styles.overviewLabel}>Upcoming Exams</Text>
            </View>
          </View>
        </View>

        {/* Recent Grades */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Grades</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.gradesContainer}>
            {dashboardData.recentGrades.map((grade, index) => (
              <View key={index} style={styles.gradeCard}>
                <View style={styles.gradeHeader}>
                  <Text style={styles.gradeSubject}>{grade.subject}</Text>
                  <View style={styles.gradeValue}>
                    <Text style={styles.gradeText}>{grade.grade}</Text>
                  </View>
                </View>
                <View style={styles.gradeDetails}>
                  <Text style={styles.gradeMarks}>{grade.marks}/{grade.maxMarks}</Text>
                  <Text style={styles.gradeDate}>{grade.date}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Upcoming Events */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming Events</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>View Calendar</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.eventsContainer}>
            {dashboardData.upcomingEvents.map((event, index) => (
              <View key={index} style={styles.eventCard}>
                <View style={styles.eventIcon}>
                  <Ionicons
                    name={getEventIcon(event.type) as any}
                    size={20}
                    color="#3B82F6"
                  />
                </View>
                <View style={styles.eventDetails}>
                  <Text style={styles.eventTitle}>{event.title}</Text>
                  <Text style={styles.eventDate}>{event.date}</Text>
                </View>
                <View style={styles.eventType}>
                  <Text style={[styles.eventTypeText, {
                    color: event.type === 'exam' ? '#EF4444' :
                           event.type === 'assignment' ? '#F59E0B' : '#10B981'
                  }]}>
                    {event.type.charAt(0).toUpperCase() + event.type.slice(1)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Recent Notifications */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Notifications</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.notificationsContainer}>
            {dashboardData.notifications.slice(0, 3).map((notification) => (
              <View key={notification.id} style={[
                styles.notificationCard,
                { backgroundColor: notification.read ? '#FFFFFF' : '#F3F4F620' }
              ]}>
                <View style={styles.notificationIcon}>
                  <Ionicons
                    name={getNotificationIcon(notification.type) as any}
                    size={20}
                    color="#3B82F6"
                  />
                </View>
                <View style={styles.notificationContent}>
                  <Text style={styles.notificationTitle}>{notification.title}</Text>
                  <Text style={styles.notificationMessage}>{notification.message}</Text>
                  <Text style={styles.notificationTime}>{notification.timestamp}</Text>
                </View>
                {!notification.read && <View style={styles.unreadDot} />}
              </View>
            ))}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity style={styles.quickActionCard}>
              <View style={[styles.quickActionIcon, { backgroundColor: '#3B82F620' }]}>
                <Ionicons name="school" size={24} color="#3B82F6" />
              </View>
              <Text style={styles.quickActionText}>View Grades</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.quickActionCard}>
              <View style={[styles.quickActionIcon, { backgroundColor: '#10B98120' }]}>
                <Ionicons name="calendar" size={24} color="#10B981" />
              </View>
              <Text style={styles.quickActionText}>Attendance</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.quickActionCard}>
              <View style={[styles.quickActionIcon, { backgroundColor: '#F59E0B20' }]}>
                <Ionicons name="clipboard" size={24} color="#F59E0B" />
              </View>
              <Text style={styles.quickActionText}>Assignments</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.quickActionCard}>
              <View style={[styles.quickActionIcon, { backgroundColor: '#8B5CF620' }]}>
                <Ionicons name="chatbubble" size={24} color="#8B5CF6" />
              </View>
              <Text style={styles.quickActionText}>Messages</Text>
            </TouchableOpacity>
          </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    marginTop: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  studentMeta: {
    fontSize: 14,
    color: '#FFFFFF80',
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
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadgeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  seeAllText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
  },
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  overviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    width: (width - 52) / 2,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    alignItems: 'center',
  },
  overviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  overviewValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  overviewLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  gradesContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  gradeCard: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  gradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  gradeSubject: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  gradeValue: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  gradeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  gradeDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gradeMarks: {
    fontSize: 14,
    color: '#6B7280',
  },
  gradeDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  eventsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  eventIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#3B82F620',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  eventDetails: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  eventDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  eventType: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  eventTypeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  notificationsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    position: 'relative',
  },
  notificationIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#3B82F620',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  notificationMessage: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3B82F6',
    position: 'absolute',
    top: 16,
    right: 8,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    width: (width - 52) / 2,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default StudentDashboard;