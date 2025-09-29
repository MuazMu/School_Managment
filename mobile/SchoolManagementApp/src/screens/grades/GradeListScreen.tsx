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

interface GradeData {
  _id: string;
  studentId: {
    _id: string;
    firstName: string;
    lastName: string;
    studentId: string;
  };
  classId: {
    _id: string;
    name: string;
    section: string;
    grade: {
      name: string;
      level: number;
    };
  };
  examId: {
    _id: string;
    title: string;
    type: string;
    maxMarks: number;
  };
  obtainedMarks: number;
  percentage: number;
  grade: string;
  status: 'draft' | 'published' | 'finalized';
  remarks?: string;
  subject: string;
  gradedAt: string;
  gradedBy: {
    firstName: string;
    lastName: string;
  };
}

const GradeListScreen: React.FC = ({ navigation }: any) => {
  const [grades, setGrades] = useState<GradeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredGrades, setFilteredGrades] = useState<GradeData[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    fetchGrades();
  }, []);

  useEffect(() => {
    filterGrades();
  }, [searchQuery, grades, filterStatus]);

  const fetchGrades = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await fetch(
        'http://localhost:5000/api/grades',
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setGrades(data.data.grades);
      } else {
        Alert.alert('Error', 'Failed to fetch grades');
      }
    } catch (error) {
      console.error('Error fetching grades:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterGrades = () => {
    let filtered = grades;

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(grade => grade.status === filterStatus);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (grade) =>
          grade.studentId.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          grade.studentId.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          grade.studentId.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          grade.examId.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          grade.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
          grade.classId.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredGrades(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchGrades();
  };

  const getGradeColor = (grade: string) => {
    switch (grade.toUpperCase()) {
      case 'A+':
      case 'A':
        return '#10B981';
      case 'B+':
      case 'B':
        return '#3B82F6';
      case 'C+':
      case 'C':
        return '#F59E0B';
      case 'D+':
      case 'D':
        return '#EF4444';
      case 'F':
        return '#DC2626';
      default:
        return '#6B7280';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return '#10B981';
      case 'finalized':
        return '#3B82F6';
      case 'draft':
        return '#F59E0B';
      default:
        return '#6B7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'published':
        return 'checkmark-circle-outline';
      case 'finalized':
        return 'lock-closed-outline';
      case 'draft':
        return 'create-outline';
      default:
        return 'help-circle-outline';
    }
  };

  const renderGradeItem = ({ item }: { item: GradeData }) => (
    <TouchableOpacity
      style={styles.gradeCard}
      onPress={() => navigation.navigate('GradeDetail', { gradeId: item._id })}
    >
      <View style={styles.gradeHeader}>
        <View style={styles.studentInfo}>
          <Text style={styles.studentName}>
            {item.studentId.firstName} {item.studentId.lastName}
          </Text>
          <Text style={styles.studentId}>ID: {item.studentId.studentId}</Text>
        </View>
        <View style={styles.gradeDisplay}>
          <Text style={[styles.gradeText, { color: getGradeColor(item.grade) }]}>
            {item.grade}
          </Text>
          <Text style={styles.percentageText}>{item.percentage.toFixed(1)}%</Text>
        </View>
      </View>

      <View style={styles.examInfo}>
        <View style={styles.examDetails}>
          <Text style={styles.examTitle}>{item.examId.title}</Text>
          <Text style={styles.subjectText}>Subject: {item.subject}</Text>
        </View>
        <View style={styles.marksInfo}>
          <Text style={styles.marksText}>
            {item.obtainedMarks} / {item.examId.maxMarks}
          </Text>
          <Text style={styles.examType}>{item.examId.type}</Text>
        </View>
      </View>

      <View style={styles.classInfo}>
        <Icon name="school-outline" size={14} color="#6B7280" />
        <Text style={styles.classText}>
          {item.classId.name} - {item.classId.section}
        </Text>
        <Text style={styles.gradeLevel}>
          Grade {item.classId.grade.level}
        </Text>
      </View>

      {item.remarks && (
        <View style={styles.remarksSection}>
          <Text style={styles.remarksLabel}>Remarks:</Text>
          <Text style={styles.remarksText}>{item.remarks}</Text>
        </View>
      )}

      <View style={styles.cardFooter}>
        <View style={styles.statusContainer}>
          <Icon
            name={getStatusIcon(item.status)}
            size={14}
            color={getStatusColor(item.status)}
          />
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
        <Text style={styles.dateText}>
          {new Date(item.gradedAt).toLocaleDateString()}
        </Text>
      </View>

      <View style={styles.teacherInfo}>
        <Icon name="person-outline" size={12} color="#9CA3AF" />
        <Text style={styles.teacherText}>
          Graded by: {item.gradedBy.firstName} {item.gradedBy.lastName}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderFilterButton = (status: string, label: string) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        filterStatus === status && styles.activeFilterButton
      ]}
      onPress={() => setFilterStatus(status)}
    >
      <Text style={[
        styles.filterButtonText,
        filterStatus === status && styles.activeFilterButtonText
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading grades...</Text>
      </View>
    );
  }

  const stats = {
    total: grades.length,
    published: grades.filter(g => g.status === 'published').length,
    finalized: grades.filter(g => g.status === 'finalized').length,
    average: grades.length > 0 ?
      grades.reduce((sum, g) => sum + g.percentage, 0) / grades.length : 0
  };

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
          <Text style={styles.headerTitle}>Grades</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('CreateGrade')}
          >
            <Icon name="add" size={24} color="#3B82F6" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Icon name="search-outline" size={20} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search students, exams, subjects..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.filterContainer}>
          {renderFilterButton('all', 'All')}
          {renderFilterButton('draft', 'Draft')}
          {renderFilterButton('published', 'Published')}
          {renderFilterButton('finalized', 'Finalized')}
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total Grades</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats.published}</Text>
          <Text style={styles.statLabel}>Published</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats.finalized}</Text>
          <Text style={styles.statLabel}>Finalized</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{stats.average.toFixed(1)}%</Text>
          <Text style={styles.statLabel}>Average</Text>
        </View>
      </View>

      <FlatList
        data={filteredGrades}
        renderItem={renderGradeItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="trophy-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyText}>No grades found</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery || filterStatus !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Create your first grade entry to get started'}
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
    fontSize: 20,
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
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  activeFilterButton: {
    backgroundColor: '#3B82F6',
  },
  filterButtonText: {
    fontSize: 14,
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  statLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  listContainer: {
    padding: 16,
  },
  gradeCard: {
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
  gradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  studentId: {
    fontSize: 12,
    color: '#6B7280',
  },
  gradeDisplay: {
    alignItems: 'center',
  },
  gradeText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  percentageText: {
    fontSize: 12,
    color: '#6B7280',
  },
  examInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  examDetails: {
    flex: 1,
  },
  examTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  subjectText: {
    fontSize: 12,
    color: '#6B7280',
  },
  marksInfo: {
    alignItems: 'flex-end',
  },
  marksText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  examType: {
    fontSize: 11,
    color: '#6B7280',
    textTransform: 'capitalize',
  },
  classInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  classText: {
    marginLeft: 6,
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
    flex: 1,
  },
  gradeLevel: {
    fontSize: 11,
    color: '#6B7280',
  },
  remarksSection: {
    marginBottom: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  remarksLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  remarksText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  teacherInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teacherText: {
    marginLeft: 4,
    fontSize: 11,
    color: '#9CA3AF',
    fontStyle: 'italic',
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

export default GradeListScreen;