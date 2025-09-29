import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View, Text } from 'react-native';

// Authentication Screens
import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';

// Teacher Portal Screens
import TeacherDashboard from '../screens/TeacherPortal/TeacherDashboard';
import ClassManagement from '../screens/TeacherPortal/ClassManagement';
import GradeBook from '../screens/TeacherPortal/GradeBook';
import AttendanceScreen from '../screens/TeacherPortal/AttendanceScreen';
import LessonPlansScreen from '../screens/TeacherPortal/LessonPlansScreen';

// Student Portal Screens
import StudentDashboard from '../screens/StudentPortal/StudentDashboard';
import StudyMaterials from '../screens/StudentPortal/StudyMaterials';
import Assignments from '../screens/StudentPortal/Assignments';
import Grades from '../screens/StudentPortal/Grades';
import Calendar from '../screens/StudentPortal/Calendar';

// Parent Portal Screens
import ParentDashboard from '../screens/ParentPortal/ParentDashboard';
import ChildProgress from '../screens/ParentPortal/ChildProgress';
import ParentCommunication from '../screens/ParentPortal/ParentCommunication';
import ParentCalendar from '../screens/ParentPortal/ParentCalendar';
import ChildAttendance from '../screens/ParentPortal/ChildAttendance';

// Inventory Management Screens
import InventoryDashboardScreen from '../screens/inventory/InventoryDashboardScreen';
import AssetListScreen from '../screens/inventory/AssetListScreen';

// System Administration Screens
import SystemAdminScreen from '../screens/admin/SystemAdminScreen';

// Common Screens
import ProfileScreen from '../screens/common/ProfileScreen';
import SettingsScreen from '../screens/common/SettingsScreen';
import NotificationsScreen from '../screens/common/NotificationsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Teacher Tab Navigator
function TeacherTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'TeacherDashboard':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Classes':
              iconName = focused ? 'people' : 'people-outline';
              break;
            case 'GradeBook':
              iconName = focused ? 'book' : 'book-outline';
              break;
            case 'Attendance':
              iconName = focused ? 'checkmark-circle' : 'checkmark-circle-outline';
              break;
            case 'LessonPlans':
              iconName = focused ? 'document-text' : 'document-text-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8
        },
        headerShown: false
      })}
    >
      <Tab.Screen
        name="TeacherDashboard"
        component={TeacherDashboard}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="Classes"
        component={ClassManagement}
        options={{ tabBarLabel: 'Classes' }}
      />
      <Tab.Screen
        name="GradeBook"
        component={GradeBook}
        options={{ tabBarLabel: 'Grades' }}
      />
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{ tabBarLabel: 'Attendance' }}
      />
      <Tab.Screen
        name="LessonPlans"
        component={LessonPlansScreen}
        options={{ tabBarLabel: 'Lessons' }}
      />
    </Tab.Navigator>
  );
}

// Student Tab Navigator
function StudentTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'StudentDashboard':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'StudyMaterials':
              iconName = focused ? 'library' : 'library-outline';
              break;
            case 'Assignments':
              iconName = focused ? 'document' : 'document-outline';
              break;
            case 'Grades':
              iconName = focused ? 'trophy' : 'trophy-outline';
              break;
            case 'Calendar':
              iconName = focused ? 'calendar' : 'calendar-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#10B981',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8
        },
        headerShown: false
      })}
    >
      <Tab.Screen
        name="StudentDashboard"
        component={StudentDashboard}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="StudyMaterials"
        component={StudyMaterials}
        options={{ tabBarLabel: 'Materials' }}
      />
      <Tab.Screen
        name="Assignments"
        component={Assignments}
        options={{ tabBarLabel: 'Tasks' }}
      />
      <Tab.Screen
        name="Grades"
        component={Grades}
        options={{ tabBarLabel: 'Grades' }}
      />
      <Tab.Screen
        name="Calendar"
        component={Calendar}
        options={{ tabBarLabel: 'Calendar' }}
      />
    </Tab.Navigator>
  );
}

// Parent Tab Navigator
function ParentTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'ParentDashboard':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'ChildProgress':
              iconName = focused ? 'trending-up' : 'trending-up-outline';
              break;
            case 'Communication':
              iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
              break;
            case 'ParentCalendar':
              iconName = focused ? 'calendar' : 'calendar-outline';
              break;
            case 'ChildAttendance':
              iconName = focused ? 'time' : 'time-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#8B5CF6',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8
        },
        headerShown: false
      })}
    >
      <Tab.Screen
        name="ParentDashboard"
        component={ParentDashboard}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="ChildProgress"
        component={ChildProgress}
        options={{ tabBarLabel: 'Progress' }}
      />
      <Tab.Screen
        name="Communication"
        component={ParentCommunication}
        options={{ tabBarLabel: 'Messages' }}
      />
      <Tab.Screen
        name="ParentCalendar"
        component={ParentCalendar}
        options={{ tabBarLabel: 'Calendar' }}
      />
      <Tab.Screen
        name="ChildAttendance"
        component={ChildAttendance}
        options={{ tabBarLabel: 'Attendance' }}
      />
    </Tab.Navigator>
  );
}

// Admin Tab Navigator
function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'SystemAdmin':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
            case 'InventoryDashboard':
              iconName = focused ? 'cube' : 'cube-outline';
              break;
            case 'AssetList':
              iconName = focused ? 'list' : 'list-outline';
              break;
            case 'Users':
              iconName = focused ? 'people' : 'people-outline';
              break;
            case 'Reports':
              iconName = focused ? 'analytics' : 'analytics-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#EF4444',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8
        },
        headerShown: false
      })}
    >
      <Tab.Screen
        name="SystemAdmin"
        component={SystemAdminScreen}
        options={{ tabBarLabel: 'System' }}
      />
      <Tab.Screen
        name="InventoryDashboard"
        component={InventoryDashboardScreen}
        options={{ tabBarLabel: 'Inventory' }}
      />
      <Tab.Screen
        name="AssetList"
        component={AssetListScreen}
        options={{ tabBarLabel: 'Assets' }}
      />
      <Tab.Screen
        name="Users"
        component={DashboardScreen} // Placeholder
        options={{ tabBarLabel: 'Users' }}
      />
      <Tab.Screen
        name="Reports"
        component={DashboardScreen} // Placeholder
        options={{ tabBarLabel: 'Reports' }}
      />
    </Tab.Navigator>
  );
}

// Staff/General Tab Navigator
function StaffTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Inventory':
              iconName = focused ? 'cube' : 'cube-outline';
              break;
            case 'Calendar':
              iconName = focused ? 'calendar' : 'calendar-outline';
              break;
            case 'Profile':
              iconName = focused ? 'person' : 'person-outline';
              break;
            case 'Settings':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#F59E0B',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8
        },
        headerShown: false
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="Inventory"
        component={InventoryDashboardScreen}
        options={{ tabBarLabel: 'Inventory' }}
      />
      <Tab.Screen
        name="Calendar"
        component={Calendar}
        options={{ tabBarLabel: 'Calendar' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarLabel: 'Settings' }}
      />
    </Tab.Navigator>
  );
}

// Main App Navigator
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
          animation: 'slide_from_right'
        }}
      >
        {/* Authentication */}
        <Stack.Screen name="Login" component={LoginScreen} />

        {/* Role-based Tab Navigators */}
        <Stack.Screen name="TeacherTabs" component={TeacherTabs} />
        <Stack.Screen name="StudentTabs" component={StudentTabs} />
        <Stack.Screen name="ParentTabs" component={ParentTabs} />
        <Stack.Screen name="AdminTabs" component={AdminTabs} />
        <Stack.Screen name="StaffTabs" component={StaffTabs} />

        {/* Common Screens */}
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            headerShown: true,
            title: 'Profile',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{
            headerShown: true,
            title: 'Settings',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{
            headerShown: true,
            title: 'Notifications',
            headerBackTitle: 'Back'
          }}
        />

        {/* Inventory Management Detail Screens */}
        <Stack.Screen
          name="AssetDetail"
          component={AssetListScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Asset Details',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="AddAsset"
          component={AssetListScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Add Asset',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="EditAsset"
          component={AssetListScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Edit Asset',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="AssetAssignment"
          component={AssetListScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Assign Asset',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="ScanAsset"
          component={AssetListScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Scan Asset QR Code',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="TransactionHistory"
          component={AssetListScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Transaction History',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="InventoryReports"
          component={AssetListScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Inventory Reports',
            headerBackTitle: 'Back'
          }}
        />

        {/* System Admin Detail Screens */}
        <Stack.Screen
          name="SystemLogs"
          component={SystemAdminScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'System Logs',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="UserManagement"
          component={SystemAdminScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'User Management',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="SystemConfig"
          component={SystemAdminScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'System Configuration',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="BackupManagement"
          component={SystemAdminScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Backup Management',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="SecurityMonitor"
          component={SystemAdminScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Security Monitor',
            headerBackTitle: 'Back'
          }}
        />
        <Stack.Screen
          name="PerformanceAnalytics"
          component={SystemAdminScreen} // Placeholder
          options={{
            headerShown: true,
            title: 'Performance Analytics',
            headerBackTitle: 'Back'
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// Export type definitions for navigation
export type RootStackParamList = {
  Login: undefined;
  TeacherTabs: undefined;
  StudentTabs: undefined;
  ParentTabs: undefined;
  AdminTabs: undefined;
  StaffTabs: undefined;
  Profile: undefined;
  Settings: undefined;
  Notifications: undefined;
  AssetDetail: { assetId: string };
  AddAsset: undefined;
  EditAsset: { assetId: string };
  AssetAssignment: { assetId?: string };
  ScanAsset: undefined;
  TransactionHistory: undefined;
  InventoryReports: undefined;
  SystemLogs: undefined;
  UserManagement: undefined;
  SystemConfig: undefined;
  BackupManagement: undefined;
  SecurityMonitor: undefined;
  PerformanceAnalytics: undefined;
};

export type TeacherTabParamList = {
  TeacherDashboard: undefined;
  Classes: undefined;
  GradeBook: undefined;
  Attendance: undefined;
  LessonPlans: undefined;
};

export type StudentTabParamList = {
  StudentDashboard: undefined;
  StudyMaterials: undefined;
  Assignments: undefined;
  Grades: undefined;
  Calendar: undefined;
};

export type ParentTabParamList = {
  ParentDashboard: undefined;
  ChildProgress: undefined;
  Communication: undefined;
  ParentCalendar: undefined;
  ChildAttendance: undefined;
};

export type AdminTabParamList = {
  SystemAdmin: undefined;
  InventoryDashboard: undefined;
  AssetList: undefined;
  Users: undefined;
  Reports: undefined;
};

export type StaffTabParamList = {
  Dashboard: undefined;
  Inventory: undefined;
  Calendar: undefined;
  Profile: undefined;
  Settings: undefined;
};