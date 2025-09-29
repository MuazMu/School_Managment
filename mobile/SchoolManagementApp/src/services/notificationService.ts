import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { apiService } from './api';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationService {
  private expoPushToken: string | null = null;

  async initialize(): Promise<string | null> {
    try {
      // Check if device supports push notifications
      if (!Device.isDevice) {
        console.warn('Push notifications only work on physical devices');
        return null;
      }

      // Request notification permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification!');
        return null;
      }

      // Get the push token
      const token = await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId,
      });

      this.expoPushToken = token.data;

      // Configure notification channels for Android
      if (Platform.OS === 'android') {
        await this.setupAndroidChannels();
      }

      // Register token with backend
      await this.registerTokenWithBackend(token.data);

      return token.data;
    } catch (error) {
      console.error('Error initializing notifications:', error);
      return null;
    }
  }

  private async setupAndroidChannels() {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2E86AB',
    });

    await Notifications.setNotificationChannelAsync('announcements', {
      name: 'Announcements',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2E86AB',
    });

    await Notifications.setNotificationChannelAsync('assignments', {
      name: 'Assignments',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#F18F01',
    });

    await Notifications.setNotificationChannelAsync('grades', {
      name: 'Grades',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#28A745',
    });

    await Notifications.setNotificationChannelAsync('fees', {
      name: 'Fees',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#C73E1D',
    });
  }

  private async registerTokenWithBackend(token: string) {
    try {
      await apiService.post('/notifications/register-token', {
        push_token: token,
        platform: Platform.OS,
      });
    } catch (error) {
      console.error('Failed to register push token with backend:', error);
    }
  }

  async scheduleLocalNotification(
    title: string,
    body: string,
    data?: any,
    trigger?: Notifications.NotificationTriggerInput
  ) {
    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
        },
        trigger: trigger || null,
      });
      return notificationId;
    } catch (error) {
      console.error('Error scheduling local notification:', error);
      return null;
    }
  }

  async cancelNotification(notificationId: string) {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  }

  async cancelAllNotifications() {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error canceling all notifications:', error);
    }
  }

  async getBadgeCount(): Promise<number> {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch (error) {
      console.error('Error getting badge count:', error);
      return 0;
    }
  }

  async setBadgeCount(count: number) {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.error('Error setting badge count:', error);
    }
  }

  getExpoPushToken(): string | null {
    return this.expoPushToken;
  }

  // Notification event listeners
  addNotificationReceivedListener(listener: (notification: Notifications.Notification) => void) {
    return Notifications.addNotificationReceivedListener(listener);
  }

  addNotificationResponseReceivedListener(
    listener: (response: Notifications.NotificationResponse) => void
  ) {
    return Notifications.addNotificationResponseReceivedListener(listener);
  }

  // Helper methods for different notification types
  async scheduleAssignmentReminder(assignmentTitle: string, dueDate: Date) {
    const reminderDate = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000); // 1 day before

    if (reminderDate > new Date()) {
      return this.scheduleLocalNotification(
        'Assignment Due Tomorrow',
        `Don't forget: ${assignmentTitle} is due tomorrow`,
        { type: 'assignment_reminder' },
        { date: reminderDate }
      );
    }
    return null;
  }

  async scheduleExamReminder(examTitle: string, examDate: Date) {
    const reminderDate = new Date(examDate.getTime() - 3 * 24 * 60 * 60 * 1000); // 3 days before

    if (reminderDate > new Date()) {
      return this.scheduleLocalNotification(
        'Exam Reminder',
        `${examTitle} is scheduled in 3 days`,
        { type: 'exam_reminder' },
        { date: reminderDate }
      );
    }
    return null;
  }

  async scheduleFeeReminder(feeType: string, dueDate: Date, amount: number) {
    const reminderDate = new Date(dueDate.getTime() - 7 * 24 * 60 * 60 * 1000); // 1 week before

    if (reminderDate > new Date()) {
      return this.scheduleLocalNotification(
        'Fee Payment Reminder',
        `${feeType} payment of $${amount} is due in 1 week`,
        { type: 'fee_reminder' },
        { date: reminderDate }
      );
    }
    return null;
  }

  // Handle deep linking from notifications
  handleNotificationResponse(response: Notifications.NotificationResponse) {
    const data = response.notification.request.content.data;

    switch (data?.type) {
      case 'assignment':
        // Navigate to assignment details
        return { screen: 'AssignmentDetail', params: { assignmentId: data.assignmentId } };
      case 'grade':
        // Navigate to grades screen
        return { screen: 'Grades' };
      case 'announcement':
        // Navigate to announcements
        return { screen: 'Notifications' };
      case 'fee':
        // Navigate to fees screen
        return { screen: 'Fees' };
      case 'message':
        // Navigate to messages
        return { screen: 'Messages' };
      default:
        return { screen: 'Dashboard' };
    }
  }
}

export const notificationService = new NotificationService();
export default notificationService;