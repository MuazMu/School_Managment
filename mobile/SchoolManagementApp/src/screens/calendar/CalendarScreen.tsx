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
  ScrollView,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface CalendarEvent {
  _id: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  eventType: 'exam' | 'assignment' | 'holiday' | 'meeting' | 'event' | 'deadline';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  isAllDay: boolean;
  location?: string;
  organizer: {
    firstName: string;
    lastName: string;
  };
  attendees: Array<{
    userId: string;
    status: 'pending' | 'accepted' | 'declined';
  }>;
  reminders: Array<{
    type: 'popup' | 'email';
    minutesBefore: number;
  }>;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly';
    interval: number;
    endDate?: string;
  };
  status: 'draft' | 'published' | 'cancelled';
}

const { width } = Dimensions.get('window');

const CalendarScreen: React.FC = ({ navigation }: any) => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'list' | 'agenda'>('agenda');
  const [filterType, setFilterType] = useState<string>('all');

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await fetch(
        'http://localhost:5000/api/calendar/events',
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setEvents(data.data.events);
      } else {
        Alert.alert('Error', 'Failed to fetch calendar events');
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchEvents();
  };

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case 'exam':
        return '#EF4444';
      case 'assignment':
        return '#F59E0B';
      case 'holiday':
        return '#10B981';
      case 'meeting':
        return '#3B82F6';
      case 'event':
        return '#8B5CF6';
      case 'deadline':
        return '#DC2626';
      default:
        return '#6B7280';
    }
  };

  const getEventTypeIcon = (type: string) => {
    switch (type) {
      case 'exam':
        return 'document-text-outline';
      case 'assignment':
        return 'create-outline';
      case 'holiday':
        return 'sunny-outline';
      case 'meeting':
        return 'people-outline';
      case 'event':
        return 'calendar-outline';
      case 'deadline':
        return 'time-outline';
      default:
        return 'calendar-outline';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return '#DC2626';
      case 'high':
        return '#EF4444';
      case 'medium':
        return '#F59E0B';
      case 'low':
        return '#10B981';
      default:
        return '#6B7280';
    }
  };

  const formatEventTime = (startDate: string, endDate: string, isAllDay: boolean) => {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isAllDay) {
      return 'All Day';
    }

    const startTime = start.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const endTime = end.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return `${startTime} - ${endTime}`;
  };

  const getEventsForDate = (date: Date) => {
    return events.filter(event => {
      const eventStart = new Date(event.startDate);
      const eventEnd = new Date(event.endDate);

      return date >= new Date(eventStart.toDateString()) &&
             date <= new Date(eventEnd.toDateString());
    });
  };

  const getUpcomingEvents = () => {
    const now = new Date();
    return events
      .filter(event => new Date(event.startDate) > now)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 10);
  };

  const generateCalendarDays = () => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days = [];
    const currentDate = new Date(startDate);

    for (let i = 0; i < 42; i++) {
      days.push({
        date: new Date(currentDate),
        isCurrentMonth: currentDate.getMonth() === month,
        isToday: currentDate.toDateString() === new Date().toDateString(),
        events: getEventsForDate(currentDate),
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return days;
  };

  const renderEventItem = ({ item }: { item: CalendarEvent }) => (
    <TouchableOpacity
      style={[styles.eventCard, { borderLeftColor: getEventTypeColor(item.eventType) }]}
      onPress={() => navigation.navigate('EventDetail', { eventId: item._id })}
    >
      <View style={styles.eventHeader}>
        <View style={styles.eventTypeContainer}>
          <Icon
            name={getEventTypeIcon(item.eventType)}
            size={16}
            color={getEventTypeColor(item.eventType)}
          />
          <Text style={[styles.eventType, { color: getEventTypeColor(item.eventType) }]}>
            {item.eventType.toUpperCase()}
          </Text>
        </View>
        <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(item.priority) }]}>
          <Text style={styles.priorityText}>{item.priority.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={styles.eventTitle}>{item.title}</Text>

      {item.description && (
        <Text style={styles.eventDescription} numberOfLines={2}>
          {item.description}
        </Text>
      )}

      <View style={styles.eventDetails}>
        <View style={styles.timeContainer}>
          <Icon name="time-outline" size={14} color="#6B7280" />
          <Text style={styles.timeText}>
            {formatEventTime(item.startDate, item.endDate, item.isAllDay)}
          </Text>
        </View>

        {item.location && (
          <View style={styles.locationContainer}>
            <Icon name="location-outline" size={14} color="#6B7280" />
            <Text style={styles.locationText}>{item.location}</Text>
          </View>
        )}
      </View>

      <View style={styles.eventFooter}>
        <View style={styles.organizerInfo}>
          <Icon name="person-outline" size={12} color="#9CA3AF" />
          <Text style={styles.organizerText}>
            {item.organizer.firstName} {item.organizer.lastName}
          </Text>
        </View>
        <Text style={styles.dateText}>
          {new Date(item.startDate).toLocaleDateString()}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderCalendarDay = ({ item }: any) => (
    <TouchableOpacity
      style={[
        styles.calendarDay,
        !item.isCurrentMonth && styles.otherMonth,
        item.isToday && styles.today,
      ]}
      onPress={() => setSelectedDate(item.date)}
    >
      <Text style={[
        styles.dayNumber,
        !item.isCurrentMonth && styles.otherMonthText,
        item.isToday && styles.todayText,
      ]}>
        {item.date.getDate()}
      </Text>
      {item.events.length > 0 && (
        <View style={styles.eventIndicator}>
          <Text style={styles.eventCount}>{item.events.length}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderFilterButton = (type: string, label: string, icon: string) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        filterType === type && styles.activeFilterButton
      ]}
      onPress={() => setFilterType(type)}
    >
      <Icon
        name={icon}
        size={16}
        color={filterType === type ? '#FFFFFF' : '#6B7280'}
      />
      <Text style={[
        styles.filterButtonText,
        filterType === type && styles.activeFilterButtonText
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading calendar...</Text>
      </View>
    );
  }

  const calendarDays = generateCalendarDays();
  const upcomingEvents = getUpcomingEvents();
  const todaysEvents = getEventsForDate(new Date());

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
          <Text style={styles.headerTitle}>Calendar</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('CreateEvent')}
          >
            <Icon name="add" size={24} color="#3B82F6" />
          </TouchableOpacity>
        </View>

        <View style={styles.monthNavigation}>
          <TouchableOpacity
            onPress={() => {
              const newDate = new Date(selectedDate);
              newDate.setMonth(newDate.getMonth() - 1);
              setSelectedDate(newDate);
            }}
          >
            <Icon name="chevron-back" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Text>
          <TouchableOpacity
            onPress={() => {
              const newDate = new Date(selectedDate);
              newDate.setMonth(newDate.getMonth() + 1);
              setSelectedDate(newDate);
            }}
          >
            <Icon name="chevron-forward" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.toggleButton, viewMode === 'agenda' && styles.activeToggle]}
            onPress={() => setViewMode('agenda')}
          >
            <Text style={[styles.toggleText, viewMode === 'agenda' && styles.activeToggleText]}>
              Agenda
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, viewMode === 'list' && styles.activeToggle]}
            onPress={() => setViewMode('list')}
          >
            <Text style={[styles.toggleText, viewMode === 'list' && styles.activeToggleText]}>
              List
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {viewMode === 'agenda' ? (
        <ScrollView
          style={styles.agendaContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Mini Calendar */}
          <View style={styles.miniCalendar}>
            <View style={styles.weekHeader}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                <Text key={index} style={styles.weekDay}>{day}</Text>
              ))}
            </View>
            <FlatList
              data={calendarDays}
              renderItem={renderCalendarDay}
              numColumns={7}
              scrollEnabled={false}
            />
          </View>

          {/* Today's Events */}
          {todaysEvents.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Today's Events</Text>
              {todaysEvents.map((event) => (
                <View key={event._id} style={styles.miniEventCard}>
                  <View style={[styles.eventDot, { backgroundColor: getEventTypeColor(event.eventType) }]} />
                  <View style={styles.miniEventContent}>
                    <Text style={styles.miniEventTitle}>{event.title}</Text>
                    <Text style={styles.miniEventTime}>
                      {formatEventTime(event.startDate, event.endDate, event.isAllDay)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Upcoming Events */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Upcoming Events</Text>
            {upcomingEvents.slice(0, 5).map((event) => (
              <TouchableOpacity
                key={event._id}
                style={styles.upcomingEventCard}
                onPress={() => navigation.navigate('EventDetail', { eventId: event._id })}
              >
                <View style={[styles.eventDot, { backgroundColor: getEventTypeColor(event.eventType) }]} />
                <View style={styles.upcomingEventContent}>
                  <Text style={styles.upcomingEventTitle}>{event.title}</Text>
                  <Text style={styles.upcomingEventDate}>
                    {new Date(event.startDate).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.listContainer}>
          {/* Filter Buttons */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContainer}
          >
            {renderFilterButton('all', 'All', 'calendar-outline')}
            {renderFilterButton('exam', 'Exams', 'document-text-outline')}
            {renderFilterButton('assignment', 'Assignments', 'create-outline')}
            {renderFilterButton('holiday', 'Holidays', 'sunny-outline')}
            {renderFilterButton('meeting', 'Meetings', 'people-outline')}
            {renderFilterButton('event', 'Events', 'calendar-outline')}
          </ScrollView>

          {/* Event List */}
          <FlatList
            data={filterType === 'all' ? events : events.filter(e => e.eventType === filterType)}
            renderItem={renderEventItem}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.eventsList}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Icon name="calendar-outline" size={64} color="#9CA3AF" />
                <Text style={styles.emptyText}>No events found</Text>
                <Text style={styles.emptySubtext}>
                  Create your first event to get started
                </Text>
              </View>
            }
          />
        </View>
      )}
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
  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeToggle: {
    backgroundColor: '#3B82F6',
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeToggleText: {
    color: '#FFFFFF',
  },
  agendaContainer: {
    flex: 1,
  },
  miniCalendar: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    paddingVertical: 4,
  },
  calendarDay: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 1,
    borderRadius: 6,
  },
  otherMonth: {
    opacity: 0.3,
  },
  today: {
    backgroundColor: '#3B82F6',
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  otherMonthText: {
    color: '#9CA3AF',
  },
  todayText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  eventIndicator: {
    position: 'absolute',
    bottom: 2,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventCount: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  section: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  miniEventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  eventDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  miniEventContent: {
    flex: 1,
  },
  miniEventTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 2,
  },
  miniEventTime: {
    fontSize: 12,
    color: '#6B7280',
  },
  upcomingEventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  upcomingEventContent: {
    flex: 1,
  },
  upcomingEventTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 2,
  },
  upcomingEventDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  listContainer: {
    flex: 1,
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  activeFilterButton: {
    backgroundColor: '#3B82F6',
  },
  filterButtonText: {
    marginLeft: 6,
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  activeFilterButtonText: {
    color: '#FFFFFF',
  },
  eventsList: {
    padding: 16,
  },
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eventType: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: 'bold',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  eventDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
    lineHeight: 18,
  },
  eventDetails: {
    marginBottom: 12,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeText: {
    marginLeft: 6,
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    marginLeft: 6,
    fontSize: 13,
    color: '#6B7280',
  },
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  organizerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  organizerText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#9CA3AF',
  },
  dateText: {
    fontSize: 12,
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
  },
});

export default CalendarScreen;