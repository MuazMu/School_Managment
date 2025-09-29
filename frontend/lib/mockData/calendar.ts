import { CalendarEvent, TimetableSlot, Holiday, AcademicMilestone } from '../../src/types';

// Demo organization ID (matching existing pattern)
const DEMO_ORG_ID = 'org_demo_001';
const DEMO_BRANCH_ID = 'branch_demo_001';

// Mock Events Data
export const mockEvents: CalendarEvent[] = [
  {
    id: 'event_001',
    title: 'Parent Teacher Meeting',
    description: 'Monthly parent teacher meeting for Grade 9-10',
    type: 'meeting',
    startDate: '2024-10-15',
    endDate: '2024-10-15',
    startTime: '09:00',
    endTime: '12:00',
    location: 'Main Auditorium',
    organizerId: 'teacher_001',
    attendees: ['teacher_001', 'teacher_002', 'parent_001'],
    isRecurring: true,
    recurrencePattern: {
      type: 'monthly',
      interval: 1,
      endDate: '2024-12-31'
    },
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z',
    allDay: false,
    color: '#3b82f6'
  },
  {
    id: 'event_002',
    title: 'Science Fair 2024',
    description: 'Annual science exhibition showcasing student projects',
    type: 'academic',
    startDate: '2024-10-25',
    endDate: '2024-10-27',
    startTime: '08:00',
    endTime: '17:00',
    location: 'Science Block',
    organizerId: 'teacher_003',
    attendees: ['student_001', 'student_002', 'teacher_003', 'teacher_004'],
    isRecurring: false,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-08-15T10:00:00Z',
    updatedAt: '2024-08-15T10:00:00Z',
    allDay: false,
    color: '#10b981'
  },
  {
    id: 'event_003',
    title: 'Sports Day',
    description: 'Annual sports competition for all grades',
    type: 'sports',
    startDate: '2024-11-10',
    endDate: '2024-11-10',
    startTime: '07:00',
    endTime: '16:00',
    location: 'Sports Complex',
    organizerId: 'teacher_005',
    attendees: ['student_001', 'student_002', 'student_003'],
    isRecurring: true,
    recurrencePattern: {
      type: 'yearly',
      interval: 1
    },
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z',
    allDay: false,
    color: '#f59e0b'
  },
  {
    id: 'event_004',
    title: 'Cultural Fest',
    description: 'Annual cultural celebration with performances and exhibitions',
    type: 'cultural',
    startDate: '2024-12-15',
    endDate: '2024-12-17',
    startTime: '09:00',
    endTime: '18:00',
    location: 'Main Campus',
    organizerId: 'teacher_006',
    attendees: ['student_001', 'student_002', 'teacher_001', 'teacher_006'],
    isRecurring: true,
    recurrencePattern: {
      type: 'yearly',
      interval: 1
    },
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z',
    allDay: false,
    color: '#8b5cf6'
  },
  {
    id: 'event_005',
    title: 'Final Exams - Grade 10',
    description: 'Final examinations for Grade 10 students',
    type: 'exam',
    startDate: '2024-11-25',
    endDate: '2024-12-05',
    startTime: '09:00',
    endTime: '12:00',
    location: 'Exam Halls 1-3',
    organizerId: 'admin_001',
    attendees: ['student_001', 'student_002'],
    isRecurring: false,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z',
    allDay: false,
    color: '#ef4444'
  }
];

// Mock Timetable Data
export const mockTimetableSlots: TimetableSlot[] = [
  // Monday
  {
    id: 'slot_001',
    classId: 'class_grade_10',
    sectionId: 'section_a',
    subjectId: 'subject_mathematics',
    teacherId: 'teacher_001',
    dayOfWeek: 1, // Monday
    startTime: '09:00',
    endTime: '10:00',
    room: 'Room 101',
    isActive: true,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z'
  },
  {
    id: 'slot_002',
    classId: 'class_grade_10',
    sectionId: 'section_a',
    subjectId: 'subject_physics',
    teacherId: 'teacher_002',
    dayOfWeek: 1, // Monday
    startTime: '10:15',
    endTime: '11:15',
    room: 'Physics Lab',
    isActive: true,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z'
  },
  {
    id: 'slot_003',
    classId: 'class_grade_10',
    sectionId: 'section_a',
    subjectId: 'subject_english',
    teacherId: 'teacher_003',
    dayOfWeek: 1, // Monday
    startTime: '11:30',
    endTime: '12:30',
    room: 'Room 102',
    isActive: true,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z'
  },
  // Tuesday
  {
    id: 'slot_004',
    classId: 'class_grade_10',
    sectionId: 'section_a',
    subjectId: 'subject_chemistry',
    teacherId: 'teacher_004',
    dayOfWeek: 2, // Tuesday
    startTime: '09:00',
    endTime: '10:00',
    room: 'Chemistry Lab',
    isActive: true,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z'
  },
  {
    id: 'slot_005',
    classId: 'class_grade_10',
    sectionId: 'section_a',
    subjectId: 'subject_mathematics',
    teacherId: 'teacher_001',
    dayOfWeek: 2, // Tuesday
    startTime: '10:15',
    endTime: '11:15',
    room: 'Room 101',
    isActive: true,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z'
  },
  // Wednesday
  {
    id: 'slot_006',
    classId: 'class_grade_10',
    sectionId: 'section_a',
    subjectId: 'subject_biology',
    teacherId: 'teacher_005',
    dayOfWeek: 3, // Wednesday
    startTime: '09:00',
    endTime: '10:00',
    room: 'Biology Lab',
    isActive: true,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z'
  },
  // Add more slots for different days and classes...
  {
    id: 'slot_007',
    classId: 'class_grade_9',
    sectionId: 'section_b',
    subjectId: 'subject_mathematics',
    teacherId: 'teacher_001',
    dayOfWeek: 1, // Monday
    startTime: '14:00',
    endTime: '15:00',
    room: 'Room 201',
    isActive: true,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z'
  }
];

// Mock Holidays Data
export const mockHolidays: Holiday[] = [
  {
    id: 'holiday_001',
    name: 'Independence Day',
    date: '2024-08-15',
    type: 'national',
    description: 'National holiday celebrating independence',
    isRecurring: true,
    recurrencePattern: {
      type: 'yearly',
      interval: 1
    },
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-08-01T10:00:00Z',
    updatedAt: '2024-08-01T10:00:00Z'
  },
  {
    id: 'holiday_002',
    name: 'Gandhi Jayanti',
    date: '2024-10-02',
    type: 'national',
    description: 'Birthday of Mahatma Gandhi',
    isRecurring: true,
    recurrencePattern: {
      type: 'yearly',
      interval: 1
    },
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-08-01T10:00:00Z',
    updatedAt: '2024-08-01T10:00:00Z'
  },
  {
    id: 'holiday_003',
    name: 'Diwali Vacation',
    date: '2024-11-01',
    type: 'school',
    description: 'School holiday for Diwali festival',
    isRecurring: false,
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-08-01T10:00:00Z',
    updatedAt: '2024-08-01T10:00:00Z'
  },
  {
    id: 'holiday_004',
    name: 'Winter Break',
    date: '2024-12-25',
    type: 'academic',
    description: 'Winter vacation for students',
    isRecurring: true,
    recurrencePattern: {
      type: 'yearly',
      interval: 1,
      endDate: '2025-01-02'
    },
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-08-01T10:00:00Z',
    updatedAt: '2024-08-01T10:00:00Z'
  },
  {
    id: 'holiday_005',
    name: 'Teachers Day',
    date: '2024-09-05',
    type: 'school',
    description: 'Special day to honor teachers',
    isRecurring: true,
    recurrencePattern: {
      type: 'yearly',
      interval: 1
    },
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-08-01T10:00:00Z',
    updatedAt: '2024-08-01T10:00:00Z'
  }
];

// Mock Academic Milestones Data
export const mockAcademicMilestones: AcademicMilestone[] = [
  {
    id: 'milestone_001',
    title: 'Academic Year Start',
    description: 'Beginning of the 2024-25 academic year',
    date: '2024-04-01',
    type: 'term_start',
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-03-01T10:00:00Z',
    updatedAt: '2024-03-01T10:00:00Z'
  },
  {
    id: 'milestone_002',
    title: 'First Term End',
    description: 'End of first academic term',
    date: '2024-09-30',
    type: 'term_end',
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-03-01T10:00:00Z',
    updatedAt: '2024-03-01T10:00:00Z'
  },
  {
    id: 'milestone_003',
    title: 'Second Term Start',
    description: 'Beginning of second academic term',
    date: '2024-10-01',
    type: 'term_start',
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-03-01T10:00:00Z',
    updatedAt: '2024-03-01T10:00:00Z'
  },
  {
    id: 'milestone_004',
    title: 'Mid-term Exam Period',
    description: 'Mid-term examinations for all grades',
    date: '2024-11-15',
    type: 'exam_period',
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-03-01T10:00:00Z',
    updatedAt: '2024-03-01T10:00:00Z'
  },
  {
    id: 'milestone_005',
    title: 'Registration for Next Year',
    description: 'Student registration period for next academic year',
    date: '2025-01-15',
    type: 'registration',
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-03-01T10:00:00Z',
    updatedAt: '2024-03-01T10:00:00Z'
  },
  {
    id: 'milestone_006',
    title: 'Final Results Publication',
    description: 'Publication of final exam results',
    date: '2025-03-15',
    type: 'results',
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-03-01T10:00:00Z',
    updatedAt: '2024-03-01T10:00:00Z'
  },
  {
    id: 'milestone_007',
    title: 'Summer Break',
    description: 'Summer vacation period',
    date: '2025-03-31',
    type: 'break',
    branchId: DEMO_BRANCH_ID,
    organizationId: DEMO_ORG_ID,
    isActive: true,
    createdAt: '2024-03-01T10:00:00Z',
    updatedAt: '2024-03-01T10:00:00Z'
  }
];

// Helper functions for mock data manipulation
export const getMockEvents = (filters?: { type?: string; date?: string }) => {
  let events = [...mockEvents];

  if (filters?.type) {
    events = events.filter(event => event.type === filters.type);
  }

  if (filters?.date) {
    events = events.filter(event =>
      event.startDate <= filters.date! && event.endDate >= filters.date!
    );
  }

  return events;
};

export const getMockTimetable = (filters?: { classId?: string; dayOfWeek?: number }) => {
  let slots = [...mockTimetableSlots];

  if (filters?.classId) {
    slots = slots.filter(slot => slot.classId === filters.classId);
  }

  if (filters?.dayOfWeek !== undefined) {
    slots = slots.filter(slot => slot.dayOfWeek === filters.dayOfWeek);
  }

  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
};

export const getMockHolidays = (filters?: { type?: string; year?: number }) => {
  let holidays = [...mockHolidays];

  if (filters?.type) {
    holidays = holidays.filter(holiday => holiday.type === filters.type);
  }

  if (filters?.year) {
    holidays = holidays.filter(holiday =>
      new Date(holiday.date).getFullYear() === filters.year
    );
  }

  return holidays.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

export const getMockMilestones = (filters?: { type?: string; year?: number }) => {
  let milestones = [...mockAcademicMilestones];

  if (filters?.type) {
    milestones = milestones.filter(milestone => milestone.type === filters.type);
  }

  if (filters?.year) {
    milestones = milestones.filter(milestone =>
      new Date(milestone.date).getFullYear() === filters.year
    );
  }

  return milestones.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};