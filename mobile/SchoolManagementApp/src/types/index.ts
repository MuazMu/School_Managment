// User Types
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  avatar_url?: string;
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type UserRole = 'student' | 'teacher' | 'parent' | 'admin';

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Student Types
export interface Student extends User {
  student_id: string;
  class_id: string;
  date_of_birth: string;
  guardian_phone?: string;
  address?: string;
  enrollment_date: string;
}

export interface Grade {
  id: string;
  student_id: string;
  subject_id: string;
  subject_name: string;
  grade_value: string;
  grade_points: number;
  max_points: number;
  assignment_type: 'quiz' | 'exam' | 'homework' | 'project';
  date_recorded: string;
  teacher_comments?: string;
}

export interface Attendance {
  id: string;
  student_id: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  subject_id?: string;
  subject_name?: string;
  notes?: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  subject_id: string;
  subject_name: string;
  teacher_id: string;
  teacher_name: string;
  due_date: string;
  created_at: string;
  max_points: number;
  submission_status: 'not_submitted' | 'submitted' | 'late' | 'graded';
  submission?: AssignmentSubmission;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  submission_text?: string;
  file_attachments: FileAttachment[];
  submitted_at: string;
  grade?: number;
  feedback?: string;
}

// Teacher Types
export interface Teacher extends User {
  teacher_id: string;
  department: string;
  subjects: Subject[];
  classes: Class[];
}

export interface Class {
  id: string;
  name: string;
  grade_level: string;
  section: string;
  teacher_id: string;
  student_count: number;
  subjects: Subject[];
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description?: string;
  credits: number;
}

// Parent Types
export interface Parent extends User {
  children: Student[];
}

// Fee Types
export interface Fee {
  id: string;
  student_id: string;
  fee_type: string;
  amount: number;
  due_date: string;
  status: 'pending' | 'paid' | 'overdue' | 'partial';
  paid_amount: number;
  payment_date?: string;
  description?: string;
}

export interface Payment {
  id: string;
  fee_id: string;
  amount: number;
  payment_method: 'cash' | 'card' | 'bank_transfer' | 'online';
  transaction_id?: string;
  payment_date: string;
  status: 'success' | 'pending' | 'failed';
}

// Notification Types
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error' | 'announcement';
  recipient_id: string;
  sender_id?: string;
  is_read: boolean;
  created_at: string;
  data?: Record<string, any>;
}

// Calendar Types
export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  type: 'class' | 'exam' | 'event' | 'holiday' | 'meeting';
  location?: string;
  participants?: string[];
  is_recurring: boolean;
  recurrence_pattern?: string;
}

// File Types
export interface FileAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  uploaded_at: string;
}

// Communication Types
export interface Message {
  id: string;
  sender_id: string;
  sender_name: string;
  recipient_id: string;
  recipient_name: string;
  subject: string;
  content: string;
  attachments: FileAttachment[];
  is_read: boolean;
  sent_at: string;
  reply_to?: string;
}

// Dashboard Types
export interface DashboardStats {
  total_students?: number;
  total_teachers?: number;
  total_classes?: number;
  attendance_rate?: number;
  pending_assignments?: number;
  upcoming_events?: number;
}

// Form Types
export interface LoginForm {
  email: string;
  password: string;
}

export interface ForgotPasswordForm {
  email: string;
}

export interface ResetPasswordForm {
  token: string;
  password: string;
  confirm_password: string;
}

export interface ChangePasswordForm {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ProfileForm {
  first_name: string;
  last_name: string;
  phone?: string;
  address?: string;
}

// Navigation Types
export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token: string };
};

export type MainTabParamList = {
  Dashboard: undefined;
  Classes: undefined;
  Messages: undefined;
  Calendar: undefined;
  Profile: undefined;
};

export type StudentStackParamList = {
  Dashboard: undefined;
  Grades: undefined;
  Attendance: undefined;
  Assignments: undefined;
  AssignmentDetail: { assignmentId: string };
  SubmitAssignment: { assignmentId: string };
  Fees: undefined;
  Notifications: undefined;
};

export type TeacherStackParamList = {
  Dashboard: undefined;
  Classes: undefined;
  ClassDetail: { classId: string };
  Students: undefined;
  StudentDetail: { studentId: string };
  Attendance: undefined;
  MarkAttendance: { classId: string; date: string };
  Grades: undefined;
  EnterGrades: { classId: string; subjectId: string };
  Schedule: undefined;
  Messages: undefined;
};

export type ParentStackParamList = {
  Dashboard: undefined;
  Children: undefined;
  ChildDetail: { childId: string };
  ChildProgress: { childId: string };
  ChildAttendance: { childId: string };
  Fees: undefined;
  PayFees: { feeId: string };
  Messages: undefined;
  TeacherContact: { teacherId: string };
};

// API Response Types
export interface LoginResponse {
  user: User;
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

// Network Types
export interface NetworkState {
  isConnected: boolean;
  type: string;
}

// Error Types
export interface AppError {
  message: string;
  code?: string;
  details?: any;
}

// Sync Types
export interface SyncStatus {
  lastSync: string | null;
  pendingUploads: number;
  isOffline: boolean;
}

// Chart Types
export interface ChartData {
  labels: string[];
  datasets: {
    data: number[];
    color?: (opacity: number) => string;
    strokeWidth?: number;
  }[];
}

export interface GradeAnalytics {
  average_grade: number;
  highest_grade: number;
  lowest_grade: number;
  grade_trend: 'improving' | 'declining' | 'stable';
  subject_performance: {
    subject_name: string;
    average: number;
  }[];
}

export interface AttendanceAnalytics {
  attendance_rate: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  monthly_attendance: {
    month: string;
    rate: number;
  }[];
}