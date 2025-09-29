// Exam Management Types and Interfaces

export interface Exam {
  _id: string;
  examId: string;
  organizationId: string;
  title: string;
  description?: string;
  subject: string;
  grade: string;
  section?: string;
  examType: 'midterm' | 'final' | 'quiz' | 'assignment' | 'practical' | 'oral';
  totalMarks: number;
  passingMarks: number;
  duration: number; // in minutes
  date: string;
  startTime: string;
  endTime: string;
  venue?: string;
  instructions?: string;
  status: 'draft' | 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
  createdBy: string;
  teacherId: string;
  studentIds?: string[];
  questions?: Question[];
  results?: ExamResult[];
  settings: ExamSettings;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  _id?: string;
  questionId: string;
  type: 'multiple_choice' | 'true_false' | 'short_answer' | 'essay' | 'fill_blank';
  question: string;
  options?: string[]; // For multiple choice
  correctAnswer?: string | string[];
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  category?: string;
  explanation?: string;
  attachments?: string[];
}

export interface ExamResult {
  _id?: string;
  examId: string;
  studentId: string;
  studentName?: string;
  studentRollNumber?: string;
  answers?: StudentAnswer[];
  totalScore: number;
  percentage: number;
  grade: string;
  rank?: number;
  status: 'absent' | 'in_progress' | 'completed' | 'evaluated';
  startedAt?: string;
  completedAt?: string;
  timeSpent?: number; // in minutes
  feedback?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentAnswer {
  questionId: string;
  answer: string | string[];
  isCorrect?: boolean;
  pointsAwarded: number;
  timeSpent?: number;
}

export interface ExamSettings {
  allowRetakes: boolean;
  maxAttempts: number;
  randomizeQuestions: boolean;
  randomizeOptions: boolean;
  showResultsImmediately: boolean;
  allowReview: boolean;
  preventCheating: boolean;
  lockdownBrowser: boolean;
  webcamMonitoring: boolean;
  autoSubmit: boolean;
  lateSubmissionAllowed: boolean;
  lateSubmissionPenalty: number; // percentage deduction
}

export interface ExamSchedule {
  _id: string;
  examId: string;
  exam?: Exam;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  invigilatorIds: string[];
  invigilators?: Teacher[];
  studentIds: string[];
  students?: Student[];
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamStatistics {
  examId: string;
  totalStudents: number;
  appearedStudents: number;
  absentStudents: number;
  averageScore: number;
  averagePercentage: number;
  highestScore: number;
  lowestScore: number;
  passRate: number;
  gradeDistribution: GradeDistribution[];
  difficultyAnalysis: DifficultyAnalysis[];
  questionAnalysis: QuestionAnalysis[];
}

export interface GradeDistribution {
  grade: string;
  count: number;
  percentage: number;
  range: string;
}

export interface DifficultyAnalysis {
  difficulty: 'easy' | 'medium' | 'hard';
  totalQuestions: number;
  averageScore: number;
  successRate: number;
}

export interface QuestionAnalysis {
  questionId: string;
  question: string;
  totalAttempts: number;
  correctAttempts: number;
  successRate: number;
  averageTimeSpent: number;
  mostCommonWrongAnswer?: string;
}

export interface ExamTemplate {
  _id?: string;
  templateId: string;
  organizationId: string;
  title: string;
  description?: string;
  subject: string;
  grade: string;
  examType: Exam['examType'];
  duration: number;
  totalMarks: number;
  passingMarks: number;
  questions: Question[];
  settings: ExamSettings;
  isActive: boolean;
  usageCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionBank {
  _id?: string;
  questionBankId: string;
  organizationId: string;
  title: string;
  description?: string;
  subject: string;
  grade: string;
  category?: string;
  questions: Question[];
  tags: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamCalendar {
  examId: string;
  title: string;
  subject: string;
  grade: string;
  section?: string;
  date: string;
  startTime: string;
  endTime: string;
  venue?: string;
  examType: Exam['examType'];
  status: Exam['status'];
  studentCount: number;
  color?: string;
}

export interface ExamNotification {
  _id: string;
  examId: string;
  recipientIds: string[];
  type: 'reminder' | 'schedule_change' | 'result_published' | 'exam_cancelled';
  title: string;
  message: string;
  scheduledAt?: string;
  sentAt?: string;
  status: 'pending' | 'sent' | 'failed';
  createdAt: string;
}

export interface BulkResultImport {
  examId: string;
  file: File;
  mapping: {
    studentIdentifier: 'studentId' | 'rollNumber' | 'email';
    scoreColumn: string;
    remarksColumn?: string;
  };
  preview?: ResultPreview[];
}

export interface ResultPreview {
  studentId?: string;
  studentName?: string;
  rollNumber?: string;
  email?: string;
  score: number;
  percentage: number;
  grade: string;
  remarks?: string;
  status: 'valid' | 'duplicate' | 'student_not_found' | 'invalid_score';
  errors?: string[];
}

export interface ExamReport {
  _id: string;
  reportId: string;
  examId: string;
  exam?: Exam;
  type: 'individual' | 'class' | 'subject' | 'comparative';
  generatedFor: string; // studentId, classId, or subjectId
  data: any;
  generatedBy: string;
  generatedAt: string;
  format: 'pdf' | 'excel' | 'html';
  fileUrl?: string;
}

export interface Student {
  _id: string;
  studentId: string;
  userId: string;
  firstName: string;
  lastName: string;
  rollNumber: string;
  email?: string;
  currentGrade: string;
  currentSection?: string;
  status: string;
}

export interface Teacher {
  _id: string;
  teacherId: string;
  userId: string;
  firstName: string;
  lastName: string;
  email?: string;
  subjects: string[];
  grades: string[];
  status: string;
}

export interface ExamFilters {
  subject?: string;
  grade?: string;
  section?: string;
  examType?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  teacherId?: string;
  search?: string;
}

export interface ExamCreateRequest {
  title: string;
  description?: string;
  subject: string;
  grade: string;
  section?: string;
  examType: Exam['examType'];
  totalMarks: number;
  passingMarks: number;
  duration: number;
  date: string;
  startTime: string;
  endTime: string;
  venue?: string;
  instructions?: string;
  teacherId: string;
  studentIds?: string[];
  questions?: Omit<Question, '_id'>[];
  settings: ExamSettings;
}

export interface ExamUpdateRequest extends Partial<ExamCreateRequest> {
  status?: Exam['status'];
}

// API Response Types
export interface ExamListResponse {
  exams: Exam[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
  filters?: ExamFilters;
}

export interface ExamStatsResponse {
  totalExams: number;
  scheduledExams: number;
  completedExams: number;
  ongoingExams: number;
  upcomingExams: number;
  recentResults: ExamResult[];
  topPerformers: {
    studentId: string;
    studentName: string;
    averagePercentage: number;
    examCount: number;
  }[];
  subjectPerformance: {
    subject: string;
    averagePercentage: number;
    examCount: number;
    studentCount: number;
  }[];
}

// Form Types for React Hook Form
export interface ExamFormData {
  title: string;
  description: string;
  subject: string;
  grade: string;
  section: string;
  examType: Exam['examType'];
  totalMarks: number;
  passingMarks: number;
  duration: number;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  instructions: string;
  teacherId: string;
  studentIds: string[];
  settings: ExamSettings;
}

export interface QuestionFormData {
  type: Question['type'];
  question: string;
  options: string[];
  correctAnswer: string | string[];
  points: number;
  difficulty: Question['difficulty'];
  category: string;
  explanation: string;
}

export interface ResultFormData {
  studentId: string;
  totalScore: number;
  grade: string;
  feedback: string;
}