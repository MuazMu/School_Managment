# MongoDB Schema Design for Multi-Tenant School Management Platform

## Overview
This document outlines the MongoDB database schema design for a multi-tenant school management platform with organization-level isolation and support for multiple branches per school.

## Core Design Principles

### 1. Multi-Tenancy Strategy
- **Organization-level isolation**: All collections include `organizationId` field
- **Data segregation**: Queries filtered by `organizationId` to ensure tenant isolation
- **Scalability**: Horizontal scaling supported through sharding on `organizationId`

### 2. Document Structure Patterns
- **Embedded documents**: For tightly coupled data (e.g., address within user profile)
- **References**: For loosely coupled data and many-to-many relationships
- **Hybrid approach**: Denormalization for frequently accessed data

## Collection Schema Design

### 1. Organizations Collection
```javascript
{
  _id: ObjectId,
  name: String, // School/Institution name
  code: String, // Unique organization code
  type: String, // "school", "university", "college"
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  contact: {
    phone: String,
    email: String,
    website: String
  },
  settings: {
    academicYearStart: Date,
    academicYearEnd: Date,
    currency: String,
    timezone: String,
    locale: String
  },
  subscription: {
    plan: String, // "basic", "premium", "enterprise"
    status: String, // "active", "suspended", "expired"
    expiresAt: Date,
    features: [String]
  },
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 2. Branches Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId, // Reference to Organizations
  name: String,
  code: String, // Branch code
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  contact: {
    phone: String,
    email: String
  },
  principalId: ObjectId, // Reference to Users (teacher/admin)
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 3. Users Collection (Teachers, Admins, Parents)
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId, // Reference to Branches
  employeeId: String, // Unique employee identifier
  firstName: String,
  lastName: String,
  email: String,
  phone: String,
  dateOfBirth: Date,
  gender: String, // "male", "female", "other"
  role: String, // "admin", "teacher", "parent", "staff"
  permissions: [String], // Array of permission strings
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String
  },
  qualification: {
    degree: String,
    specialization: String,
    experience: Number, // Years of experience
    certifications: [String]
  },
  employment: {
    joinDate: Date,
    salary: Number,
    department: String,
    designation: String,
    status: String // "active", "inactive", "terminated"
  },
  profilePicture: String, // URL to profile image
  emergencyContact: {
    name: String,
    relationship: String,
    phone: String
  },
  isActive: Boolean,
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 4. Students Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId,
  studentId: String, // Auto-generated unique student ID
  firstName: String,
  lastName: String,
  email: String,
  phone: String,
  dateOfBirth: Date,
  gender: String,
  bloodGroup: String,
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String
  },
  parents: [{
    userId: ObjectId, // Reference to Users (parent)
    relationship: String, // "father", "mother", "guardian"
    isPrimary: Boolean
  }],
  currentClass: {
    classId: ObjectId, // Reference to Classes
    section: String,
    rollNumber: String,
    academicYear: String
  },
  previousEducation: [{
    institution: String,
    grade: String,
    yearCompleted: Number,
    percentage: Number
  }],
  medical: {
    allergies: [String],
    medications: [String],
    conditions: [String],
    doctorContact: String
  },
  admissionDate: Date,
  profilePicture: String,
  status: String, // "active", "inactive", "graduated", "transferred"
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 5. Classes Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId,
  name: String, // "Grade 1", "Class X", etc.
  grade: Number, // 1-12 or equivalent
  section: String, // "A", "B", "C"
  academicYear: String, // "2023-2024"
  classTeacherId: ObjectId, // Reference to Users (teacher)
  subjects: [{
    subjectId: ObjectId, // Reference to Subjects
    teacherId: ObjectId, // Reference to Users (teacher)
    isCore: Boolean // Core or elective subject
  }],
  capacity: Number, // Maximum students
  currentStrength: Number, // Current number of students
  schedule: {
    startTime: String, // "08:00"
    endTime: String, // "14:00"
    daysOfWeek: [Number] // [1,2,3,4,5] for Mon-Fri
  },
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 6. Subjects Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  name: String,
  code: String, // Subject code
  description: String,
  grade: Number, // Applicable grade level
  type: String, // "core", "elective", "extracurricular"
  credits: Number,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 7. Grades Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId,
  studentId: ObjectId, // Reference to Students
  classId: ObjectId, // Reference to Classes
  subjectId: ObjectId, // Reference to Subjects
  teacherId: ObjectId, // Reference to Users (teacher)
  examId: ObjectId, // Reference to Exams
  academicYear: String,
  term: String, // "1st Term", "2nd Term", "Final"
  gradeType: String, // "assignment", "quiz", "midterm", "final"
  marks: {
    obtained: Number,
    total: Number,
    percentage: Number,
    grade: String, // "A+", "A", "B+", etc.
    gpa: Number
  },
  submission: {
    submittedAt: Date,
    isLate: Boolean,
    comments: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

### 8. Exams Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId,
  name: String,
  type: String, // "midterm", "final", "quiz", "assignment"
  subjectId: ObjectId, // Reference to Subjects
  classId: ObjectId, // Reference to Classes
  teacherId: ObjectId, // Reference to Users (teacher)
  academicYear: String,
  term: String,
  schedule: {
    date: Date,
    startTime: String,
    endTime: String,
    duration: Number // in minutes
  },
  totalMarks: Number,
  passingMarks: Number,
  instructions: String,
  venue: String,
  status: String, // "scheduled", "ongoing", "completed", "cancelled"
  results: {
    published: Boolean,
    publishedAt: Date,
    statistics: {
      averageMarks: Number,
      highestMarks: Number,
      lowestMarks: Number,
      passRate: Number
    }
  },
  createdAt: Date,
  updatedAt: Date
}
```

### 9. Payments Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId,
  studentId: ObjectId, // Reference to Students
  payerId: ObjectId, // Reference to Users (parent/guardian)
  type: String, // "tuition", "transport", "meals", "books", "misc"
  description: String,
  amount: {
    due: Number,
    paid: Number,
    balance: Number,
    currency: String
  },
  dueDate: Date,
  paidDate: Date,
  academicYear: String,
  term: String, // "1st Term", "2nd Term", etc.
  paymentMethod: String, // "cash", "card", "bank_transfer", "online"
  transactionId: String,
  receipt: {
    number: String,
    url: String // Link to receipt document
  },
  status: String, // "pending", "paid", "overdue", "cancelled"
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

### 10. Notifications Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId,
  title: String,
  message: String,
  type: String, // "announcement", "reminder", "alert", "exam", "payment"
  priority: String, // "low", "medium", "high", "urgent"
  sender: {
    userId: ObjectId, // Reference to Users
    role: String
  },
  recipients: {
    type: String, // "all", "class", "grade", "role", "specific"
    targets: [ObjectId], // User IDs, Class IDs, etc.
    filters: {
      roles: [String], // Filter by user roles
      grades: [Number], // Filter by grade levels
      classes: [ObjectId] // Filter by specific classes
    }
  },
  delivery: {
    channels: [String], // "app", "email", "sms"
    scheduledAt: Date,
    sentAt: Date
  },
  attachments: [{
    name: String,
    url: String,
    size: Number,
    type: String
  }],
  readBy: [{
    userId: ObjectId,
    readAt: Date
  }],
  isActive: Boolean,
  expiresAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 11. Attendance Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId,
  studentId: ObjectId, // Reference to Students
  classId: ObjectId, // Reference to Classes
  subjectId: ObjectId, // Reference to Subjects (optional)
  teacherId: ObjectId, // Reference to Users (teacher)
  date: Date,
  academicYear: String,
  status: String, // "present", "absent", "late", "excused"
  timeIn: Date,
  timeOut: Date,
  remarks: String,
  markedBy: ObjectId, // Reference to Users (teacher/admin)
  markedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 12. Timetables Collection
```javascript
{
  _id: ObjectId,
  organizationId: ObjectId,
  branchId: ObjectId,
  classId: ObjectId, // Reference to Classes
  academicYear: String,
  term: String,
  schedule: [{
    dayOfWeek: Number, // 1-7 (Monday-Sunday)
    periods: [{
      periodNumber: Number,
      startTime: String, // "08:00"
      endTime: String, // "08:45"
      subjectId: ObjectId, // Reference to Subjects
      teacherId: ObjectId, // Reference to Users
      room: String,
      type: String // "regular", "lab", "sports", "break"
    }]
  }],
  isActive: Boolean,
  effectiveFrom: Date,
  effectiveTo: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Indexing Strategy

### Primary Indexes
1. **organizationId**: Compound index on all collections for tenant isolation
2. **Compound Indexes**:
   - `{organizationId: 1, branchId: 1}` on all branch-specific collections
   - `{organizationId: 1, studentId: 1}` on student-related collections
   - `{organizationId: 1, classId: 1, date: 1}` on attendance
   - `{organizationId: 1, studentId: 1, academicYear: 1}` on grades

### Performance Indexes
1. **Email indexes**: Unique sparse index on email fields
2. **Date ranges**: Index on date fields for time-based queries
3. **Status fields**: Index on frequently queried status fields
4. **Text search**: Text indexes on searchable fields (names, descriptions)

### Sharding Strategy
- **Shard Key**: `{organizationId: 1}` for horizontal scaling
- **Distribution**: Even distribution across shards based on organization

## Data Relationships

### One-to-Many Relationships
- Organization → Branches
- Organization → Users
- Class → Students
- Student → Grades
- Student → Attendance

### Many-to-Many Relationships
- Students ↔ Classes (through enrollment)
- Teachers ↔ Subjects
- Users ↔ Notifications (through recipients)

### Reference vs Embedding Strategy
- **References**: Used for entities that can exist independently
- **Embedding**: Used for tightly coupled data that doesn't change frequently
- **Denormalization**: Applied for frequently accessed lookup data

## Security Considerations

### Data Isolation
- All queries must include `organizationId` filter
- Application-level middleware enforces tenant isolation
- Database views can provide additional security layer

### Sensitive Data
- Passwords hashed using bcrypt
- Personal information encrypted at application level
- Audit trails for sensitive operations

### Access Control
- Role-based permissions stored in user documents
- Fine-grained permissions for different operations
- Regular permission audits and updates

## Performance Optimization

### Query Optimization
- Compound indexes for common query patterns
- Projection to limit returned fields
- Aggregation pipelines for complex reporting

### Connection Management
- Connection pooling for database connections
- Read replicas for read-heavy operations
- Caching layer for frequently accessed data

### Monitoring
- Query performance monitoring
- Index usage statistics
- Resource utilization tracking

This schema design provides a robust foundation for a multi-tenant school management platform with proper data isolation, performance optimization, and scalability considerations.