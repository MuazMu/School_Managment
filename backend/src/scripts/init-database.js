// MongoDB Database Initialization Script
// This script will be executed when the MongoDB container starts

print('Starting EduManage database initialization...');

// Switch to the school_management database
db = db.getSiblingDB('school_management');

// Create user with read/write permissions
db.createUser({
  user: 'edumanage_user',
  pwd: 'edumanage_pass123',
  roles: [
    {
      role: 'readWrite',
      db: 'school_management'
    }
  ]
});

print('Created database user: edumanage_user');

// Create collections with initial indexes
print('Creating collections and indexes...');

// Organizations collection
db.createCollection('organizations');
db.organizations.createIndex({ "organizationId": 1 }, { unique: true });
db.organizations.createIndex({ "name": 1 });
db.organizations.createIndex({ "status": 1 });
db.organizations.createIndex({ "subscription.plan": 1 });
db.organizations.createIndex({ "branches.branchId": 1 });

// Users collection
db.createCollection('users');
db.users.createIndex({ "userId": 1 }, { unique: true });
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "organizationId": 1 });
db.users.createIndex({ "role": 1 });
db.users.createIndex({ "status": 1 });
db.users.createIndex({ "organizationId": 1, "role": 1 });

// Students collection
db.createCollection('students');
db.students.createIndex({ "studentId": 1 }, { unique: true });
db.students.createIndex({ "userId": 1 }, { unique: true });
db.students.createIndex({ "organizationId": 1 });
db.students.createIndex({ "branchId": 1 });
db.students.createIndex({ "class": 1 });
db.students.createIndex({ "section": 1 });
db.students.createIndex({ "status": 1 });
db.students.createIndex({ "organizationId": 1, "class": 1, "section": 1 });

// Teachers collection
db.createCollection('teachers');
db.teachers.createIndex({ "teacherId": 1 }, { unique: true });
db.teachers.createIndex({ "userId": 1 }, { unique: true });
db.teachers.createIndex({ "organizationId": 1 });
db.teachers.createIndex({ "branchId": 1 });
db.teachers.createIndex({ "department": 1 });
db.teachers.createIndex({ "status": 1 });

// Classes collection
db.createCollection('classes');
db.classes.createIndex({ "classId": 1 }, { unique: true });
db.classes.createIndex({ "organizationId": 1 });
db.classes.createIndex({ "branchId": 1 });
db.classes.createIndex({ "academicYear": 1 });
db.classes.createIndex({ "organizationId": 1, "name": 1, "section": 1 }, { unique: true });

// Subjects collection
db.createCollection('subjects');
db.subjects.createIndex({ "subjectId": 1 }, { unique: true });
db.subjects.createIndex({ "organizationId": 1 });
db.subjects.createIndex({ "classId": 1 });
db.subjects.createIndex({ "teacherId": 1 });

// Attendance collection
db.createCollection('attendance');
db.attendance.createIndex({ "organizationId": 1 });
db.attendance.createIndex({ "studentId": 1 });
db.attendance.createIndex({ "date": 1 });
db.attendance.createIndex({ "classId": 1 });
db.attendance.createIndex({ "organizationId": 1, "date": 1 });
db.attendance.createIndex({ "studentId": 1, "date": 1 }, { unique: true });

// Fees collection
db.createCollection('fees');
db.fees.createIndex({ "feeId": 1 }, { unique: true });
db.fees.createIndex({ "organizationId": 1 });
db.fees.createIndex({ "studentId": 1 });
db.fees.createIndex({ "status": 1 });
db.fees.createIndex({ "dueDate": 1 });
db.fees.createIndex({ "paymentDate": 1 });

// Exams collection
db.createCollection('exams');
db.exams.createIndex({ "examId": 1 }, { unique: true });
db.exams.createIndex({ "organizationId": 1 });
db.exams.createIndex({ "classId": 1 });
db.exams.createIndex({ "subjectId": 1 });
db.exams.createIndex({ "examDate": 1 });

// Results collection
db.createCollection('results');
db.results.createIndex({ "resultId": 1 }, { unique: true });
db.results.createIndex({ "organizationId": 1 });
db.results.createIndex({ "studentId": 1 });
db.results.createIndex({ "examId": 1 });
db.results.createIndex({ "studentId": 1, "examId": 1 }, { unique: true });

// Notifications collection
db.createCollection('notifications');
db.notifications.createIndex({ "notificationId": 1 }, { unique: true });
db.notifications.createIndex({ "organizationId": 1 });
db.notifications.createIndex({ "recipientId": 1 });
db.notifications.createIndex({ "type": 1 });
db.notifications.createIndex({ "status": 1 });
db.notifications.createIndex({ "createdAt": 1 });
db.notifications.createIndex({ "scheduledAt": 1 });

// Events collection
db.createCollection('events');
db.events.createIndex({ "eventId": 1 }, { unique: true });
db.events.createIndex({ "organizationId": 1 });
db.events.createIndex({ "branchId": 1 });
db.events.createIndex({ "eventDate": 1 });
db.events.createIndex({ "type": 1 });
db.events.createIndex({ "status": 1 });

// Transport collection
db.createCollection('transport');
db.transport.createIndex({ "routeId": 1 }, { unique: true });
db.transport.createIndex({ "organizationId": 1 });
db.transport.createIndex({ "branchId": 1 });
db.transport.createIndex({ "driverName": 1 });
db.transport.createIndex({ "vehicleNumber": 1 });

// Library collection
db.createCollection('library');
db.library.createIndex({ "bookId": 1 }, { unique: true });
db.library.createIndex({ "organizationId": 1 });
db.library.createIndex({ "branchId": 1 });
db.library.createIndex({ "isbn": 1 });
db.library.createIndex({ "title": 1 });
db.library.createIndex({ "author": 1 });
db.library.createIndex({ "category": 1 });
db.library.createIndex({ "status": 1 });

// Book Issues collection
db.createCollection('bookissues');
db.bookissues.createIndex({ "issueId": 1 }, { unique: true });
db.bookissues.createIndex({ "organizationId": 1 });
db.bookissues.createIndex({ "bookId": 1 });
db.bookissues.createIndex({ "studentId": 1 });
db.bookissues.createIndex({ "issueDate": 1 });
db.bookissues.createIndex({ "returnDate": 1 });
db.bookissues.createIndex({ "status": 1 });

print('Collections and indexes created successfully!');

// Insert sample data for demo
print('Inserting sample data...');

// Demo Organization
const demoOrganizationId = 'demo_school_001';
const demoBranchId = 'demo_branch_001';

db.organizations.insertOne({
  organizationId: demoOrganizationId,
  name: 'Demo High School',
  description: 'A comprehensive demo school for EduManage platform',
  type: 'school',
  status: 'active',
  contactInfo: {
    email: 'admin@demo-school.edu',
    phone: '+1-555-0123',
    website: 'https://demo-school.edu',
    address: {
      street: '123 Education Street',
      city: 'Demo City',
      state: 'Demo State',
      zipCode: '12345',
      country: 'Demo Country'
    }
  },
  branches: [{
    branchId: demoBranchId,
    name: 'Main Campus',
    code: 'MAIN',
    isHeadquarters: true,
    address: {
      street: '123 Education Street',
      city: 'Demo City',
      state: 'Demo State',
      zipCode: '12345',
      country: 'Demo Country'
    },
    contactInfo: {
      phone: '+1-555-0123',
      email: 'main@demo-school.edu'
    },
    capacity: {
      students: 1000,
      teachers: 50,
      classrooms: 30
    },
    isActive: true
  }],
  subscription: {
    plan: 'premium',
    status: 'active',
    startDate: new Date(),
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
    limits: {
      maxStudents: 1000,
      maxTeachers: 100,
      maxBranches: 5,
      storageGB: 50
    }
  },
  settings: {
    theme: 'blue',
    timezone: 'America/New_York',
    dateFormat: 'MM/DD/YYYY',
    currency: 'USD',
    academicYear: {
      startMonth: 9, // September
      endMonth: 6    // June
    },
    grading: {
      system: 'percentage',
      passingGrade: 60
    },
    notifications: {
      email: true,
      sms: true,
      push: true
    }
  },
  createdAt: new Date(),
  updatedAt: new Date()
});

print('Demo organization created!');

// Demo Users
const adminUserId = 'admin_demo_001';
const teacherUserId = 'teacher_demo_001';
const studentUserId = 'student_demo_001';
const parentUserId = 'parent_demo_001';

// Demo Admin User
db.users.insertOne({
  userId: adminUserId,
  organizationId: demoOrganizationId,
  email: 'admin@demo-school.edu',
  password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBpXIG5zb8W8cO', // password: admin123
  role: 'admin',
  status: 'active',
  profile: {
    firstName: 'John',
    lastName: 'Administrator',
    phone: '+1-555-0123',
    avatar: null,
    timezone: 'America/New_York',
    language: 'en'
  },
  permissions: {
    branches: [demoBranchId],
    modules: ['users', 'students', 'teachers', 'academics', 'finance', 'reports', 'settings']
  },
  isEmailVerified: true,
  lastLogin: new Date(),
  createdAt: new Date(),
  updatedAt: new Date()
});

// Demo Teacher User
db.users.insertOne({
  userId: teacherUserId,
  organizationId: demoOrganizationId,
  email: 'teacher@demo-school.edu',
  password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBpXIG5zb8W8cO', // password: teacher123
  role: 'teacher',
  status: 'active',
  profile: {
    firstName: 'Jane',
    lastName: 'Teacher',
    phone: '+1-555-0124',
    avatar: null,
    timezone: 'America/New_York',
    language: 'en'
  },
  permissions: {
    branches: [demoBranchId],
    modules: ['students', 'academics', 'attendance', 'assignments']
  },
  isEmailVerified: true,
  lastLogin: new Date(),
  createdAt: new Date(),
  updatedAt: new Date()
});

// Demo Student User
db.users.insertOne({
  userId: studentUserId,
  organizationId: demoOrganizationId,
  email: 'student@demo-school.edu',
  password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBpXIG5zb8W8cO', // password: student123
  role: 'student',
  status: 'active',
  profile: {
    firstName: 'Alex',
    lastName: 'Student',
    phone: '+1-555-0125',
    avatar: null,
    timezone: 'America/New_York',
    language: 'en'
  },
  permissions: {
    branches: [demoBranchId],
    modules: ['academics', 'assignments', 'results', 'library']
  },
  isEmailVerified: true,
  lastLogin: new Date(),
  createdAt: new Date(),
  updatedAt: new Date()
});

// Demo Parent User
db.users.insertOne({
  userId: parentUserId,
  organizationId: demoOrganizationId,
  email: 'parent@demo-school.edu',
  password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBpXIG5zb8W8cO', // password: parent123
  role: 'parent',
  status: 'active',
  profile: {
    firstName: 'Robert',
    lastName: 'Parent',
    phone: '+1-555-0126',
    avatar: null,
    timezone: 'America/New_York',
    language: 'en'
  },
  permissions: {
    branches: [demoBranchId],
    modules: ['students', 'academics', 'results', 'fees', 'communication']
  },
  isEmailVerified: true,
  lastLogin: new Date(),
  createdAt: new Date(),
  updatedAt: new Date()
});

print('Demo users created!');

// Demo Student Record
const demoStudentId = 'STU_DEMO_001';

db.students.insertOne({
  studentId: demoStudentId,
  userId: studentUserId,
  organizationId: demoOrganizationId,
  branchId: demoBranchId,
  admissionInfo: {
    admissionNumber: 'ADM2024001',
    admissionDate: new Date('2024-01-15'),
    academicYear: '2024-2025',
    admissionClass: '10'
  },
  personalInfo: {
    firstName: 'Alex',
    lastName: 'Student',
    dateOfBirth: new Date('2008-03-15'),
    gender: 'other',
    bloodGroup: 'A+',
    nationality: 'American',
    religion: 'Other',
    category: 'General',
    aadharNumber: null,
    address: {
      current: {
        street: '456 Student Street',
        city: 'Demo City',
        state: 'Demo State',
        zipCode: '12346',
        country: 'Demo Country'
      },
      permanent: {
        street: '456 Student Street',
        city: 'Demo City',
        state: 'Demo State',
        zipCode: '12346',
        country: 'Demo Country'
      }
    },
    contactInfo: {
      email: 'student@demo-school.edu',
      phone: '+1-555-0125',
      emergencyContact: '+1-555-0126'
    }
  },
  academicInfo: {
    currentClass: '10',
    currentSection: 'A',
    rollNumber: '10A001',
    house: 'Blue',
    academicYear: '2024-2025'
  },
  guardianInfo: {
    father: {
      name: 'Robert Parent',
      occupation: 'Engineer',
      phone: '+1-555-0126',
      email: 'parent@demo-school.edu',
      income: 75000
    },
    mother: {
      name: 'Sarah Parent',
      occupation: 'Teacher',
      phone: '+1-555-0127',
      email: 'parent2@demo-school.edu',
      income: 50000
    },
    guardian: {
      name: 'Robert Parent',
      relation: 'Father',
      phone: '+1-555-0126',
      email: 'parent@demo-school.edu'
    }
  },
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
});

print('Demo student record created!');

// Demo Classes
const demoClassId = 'CLASS_10A_001';

db.classes.insertOne({
  classId: demoClassId,
  organizationId: demoOrganizationId,
  branchId: demoBranchId,
  name: '10',
  section: 'A',
  academicYear: '2024-2025',
  classTeacherId: teacherUserId,
  capacity: 40,
  currentStrength: 1,
  subjects: ['mathematics', 'physics', 'chemistry', 'biology', 'english', 'history'],
  timetable: [],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
});

print('Demo class created!');

print('Database initialization completed successfully!');
print('Demo credentials:');
print('Admin: admin@demo-school.edu / admin123');
print('Teacher: teacher@demo-school.edu / teacher123');
print('Student: student@demo-school.edu / student123');
print('Parent: parent@demo-school.edu / parent123');