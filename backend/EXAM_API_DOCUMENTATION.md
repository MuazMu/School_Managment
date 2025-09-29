# Exam Management System API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints require JWT token authentication in the header:
```
Authorization: Bearer <token>
```

## API Endpoints Overview

### Exam Management APIs

#### 1. Create New Exam
**POST** `/api/exams`

**Request Body:**
```json
{
  "name": "Mid-Term Mathematics Exam",
  "description": "First semester mid-term exam",
  "type": "midterm", // midterm, final, quiz, assignment, practical, viva, project
  "academicYear": "2024-2025",
  "term": "first", // first, second, third, summer
  "class": "classId",
  "subject": "Mathematics",
  "totalMarks": 100,
  "passingMarks": 40,
  "weightage": 30,
  "examDate": "2024-10-15T00:00:00.000Z",
  "startTime": "09:00",
  "endTime": "12:00",
  "duration": 180,
  "venue": "Room 101",
  "instructions": "Calculators allowed"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Exam created successfully",
  "data": { /* exam object */ }
}
```

#### 2. Get All Exams
**GET** `/api/exams`

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 10)
- `sortBy` (default: examDate)
- `sortOrder` (asc/desc)
- `type` (exam type filter)
- `status` (scheduled/ongoing/completed/cancelled/postponed)
- `class` (class ID)
- `subject`
- `academicYear`
- `term`
- `fromDate`
- `toDate`
- `search`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [ /* array of exams */ ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "pages": 5
  }
}
```

#### 3. Get Exam Details
**GET** `/api/exams/:id`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": { /* exam details */ },
  "statistics": { /* exam statistics if results published */ }
}
```

#### 4. Update Exam
**PUT** `/api/exams/:id`

**Request Body:** Same as create exam (partial update supported)

**Response:** `200 OK`

#### 5. Delete Exam
**DELETE** `/api/exams/:id`

**Response:** `200 OK`

#### 6. Cancel Exam
**POST** `/api/exams/:id/cancel`

**Request Body:**
```json
{
  "reason": "Due to unforeseen circumstances"
}
```

#### 7. Postpone Exam
**POST** `/api/exams/:id/postpone`

**Request Body:**
```json
{
  "newDate": "2024-10-20T00:00:00.000Z",
  "reason": "Holiday declared"
}
```

#### 8. Get Upcoming Exams
**GET** `/api/exams/upcoming/list`

**Query Parameters:**
- `days` (default: 7) - Number of days to look ahead

#### 9. Publish Exam Results
**POST** `/api/exams/:id/publish-results`

### Question Bank APIs

#### 1. Create Question
**POST** `/api/questions`

**Request Body:**
```json
{
  "question": "What is 2+2?",
  "type": "multiple-choice", // multiple-choice, true-false, short-answer, essay, fill-blanks, matching, numerical
  "subject": "Mathematics",
  "topic": "Addition",
  "difficulty": "easy", // easy, medium, hard, expert
  "marks": 5,
  "options": [
    { "text": "3", "isCorrect": false },
    { "text": "4", "isCorrect": true },
    { "text": "5", "isCorrect": false }
  ],
  "correctAnswer": "4",
  "explanation": "Basic addition",
  "tags": ["arithmetic", "basics"],
  "bloomsLevel": "understand" // remember, understand, apply, analyze, evaluate, create
}
```

#### 2. Get Questions
**GET** `/api/questions`

**Query Parameters:**
- `page`, `limit`, `sortBy`, `sortOrder`
- `type`, `subject`, `topic`, `difficulty`
- `status` (draft/approved/rejected/archived)
- `class`, `tags`, `bloomsLevel`
- `search`

#### 3. Get Question by ID
**GET** `/api/questions/:id`

#### 4. Update Question
**PUT** `/api/questions/:id`

#### 5. Delete Question
**DELETE** `/api/questions/:id`

#### 6. Approve Question (Admin)
**POST** `/api/questions/:id/approve`

#### 7. Reject Question (Admin)
**POST** `/api/questions/:id/reject`

**Request Body:**
```json
{
  "reason": "Question is ambiguous"
}
```

#### 8. Archive Question
**POST** `/api/questions/:id/archive`

#### 9. Get Random Questions
**POST** `/api/questions/random`

**Request Body:**
```json
{
  "count": 10,
  "filters": {
    "subject": "Mathematics",
    "difficulty": "medium"
  },
  "distribution": {
    "easy": 3,
    "medium": 4,
    "hard": 3
  }
}
```

#### 10. Get Question Statistics
**GET** `/api/questions/:id/statistics`

#### 11. Bulk Import Questions
**POST** `/api/questions/bulk-import`

**Form Data:**
- `file`: CSV or Excel file

### Results Management APIs

#### 1. Add/Update Student Result
**POST** `/api/exams/:examId/results`

**Request Body:**
```json
{
  "student": "studentId",
  "obtainedMarks": 85,
  "attendanceStatus": "present", // present, absent, late
  "answers": [
    {
      "question": "questionId",
      "studentAnswer": "4",
      "isCorrect": true,
      "marksObtained": 5
    }
  ],
  "remarks": "Good performance",
  "teacherComments": "Keep it up"
}
```

#### 2. Get Exam Results
**GET** `/api/exams/:examId/results`

**Query Parameters:**
- `page`, `limit`, `sortBy`, `sortOrder`
- `status` (pass/fail/absent/disqualified/pending)
- `search`

**Response includes statistics:**
```json
{
  "success": true,
  "data": [ /* results */ ],
  "statistics": {
    "totalStudents": 50,
    "averageMarks": 72.5,
    "averagePercentage": 72.5,
    "highestMarks": 98,
    "lowestMarks": 35,
    "passCount": 42,
    "failCount": 8,
    "passPercentage": 84
  }
}
```

#### 3. Bulk Import Results
**POST** `/api/exams/:examId/results/bulk`

**Form Data:**
- `file`: CSV or Excel file with columns:
  - Roll Number / Email
  - Obtained Marks
  - Attendance (optional)
  - Remarks (optional)

#### 4. Get Exam Analytics
**GET** `/api/exams/:examId/analytics`

**Response:**
```json
{
  "success": true,
  "data": {
    "basicStatistics": { /* averages, counts */ },
    "gradeDistribution": {
      "A+": { "count": 5, "percentage": 10 },
      "A": { "count": 8, "percentage": 16 }
    },
    "percentiles": {
      "90th": 92,
      "75th": 85,
      "50th": 72,
      "25th": 58,
      "10th": 45
    },
    "standardDeviation": 12.5,
    "attendanceAnalysis": { /* performance by attendance */ },
    "topPerformers": [ /* top 10 students */ ],
    "bottomPerformers": [ /* students needing support */ ]
  }
}
```

#### 5. Verify Result (Admin)
**POST** `/api/results/:id/verify`

#### 6. Request Reevaluation (Student)
**POST** `/api/results/:id/request-reevaluation`

**Request Body:**
```json
{
  "reason": "I believe there was an error in marking"
}
```

#### 7. Process Reevaluation
**POST** `/api/results/:id/process-reevaluation`

**Request Body:**
```json
{
  "newMarks": 88,
  "remarks": "Corrected after review"
}
```

#### 8. Get Student's All Results
**GET** `/api/students/:studentId/results`

**Query Parameters:**
- `page`, `limit`
- `academicYear`, `term`, `subject`, `examType`

#### 9. Export Results
**GET** `/api/exams/:examId/results/export`

**Query Parameters:**
- `format` (csv/xlsx)

## Role-Based Access Control

### Admin
- Full access to all endpoints
- Can approve/reject questions
- Can verify results
- Can delete exams and questions

### Teacher
- Can create/update/cancel own exams
- Can manage results for own exams
- Can create questions (require approval)
- Can view analytics for own exams

### Student
- Can view published exam schedules
- Can view own results (when published)
- Can request reevaluation
- Cannot create/modify exams or questions

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [ /* validation errors */ ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Access denied"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error",
  "error": "Error details"
}
```

## Data Models

### Exam Model
- Comprehensive exam details with scheduling
- Grade ranges and calculation methods
- Status tracking and audit logs

### Question Model
- Multiple question types support
- Difficulty and Bloom's taxonomy levels
- Usage statistics and success rate tracking
- Approval workflow

### ExamResult Model
- Individual student performance
- Answer tracking and section-wise marks
- Reevaluation support
- Audit trail for all changes

### ExamSchedule Model
- Multi-class exam scheduling
- Conflict detection
- Notification management
- Holiday handling

## Features Implemented

1. **Security**
   - JWT authentication
   - Role-based access control
   - Input validation and sanitization
   - Audit logging

2. **Performance**
   - Pagination on all list endpoints
   - Indexed database queries
   - Caching support ready

3. **Analytics**
   - Grade distribution
   - Performance statistics
   - Percentile calculations
   - Trend analysis

4. **Bulk Operations**
   - CSV/Excel import for results
   - Bulk question import
   - Export functionality

5. **Workflow**
   - Question approval process
   - Result verification
   - Reevaluation requests
   - Exam status management

## Installation & Setup

1. Install dependencies:
```bash
cd backend
npm install
```

2. Set environment variables in `.env`:
```env
MONGODB_URI=mongodb://localhost:27017/school_management
JWT_SECRET=your-secret-key
PORT=5000
```

3. Run the server:
```bash
npm run dev
```

## Testing the APIs

Use tools like Postman or curl to test the endpoints. Example:

```bash
# Get health check
curl http://localhost:5000/api/health

# Create exam (with auth token)
curl -X POST http://localhost:5000/api/exams \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Exam",
    "type": "quiz",
    ...
  }'
```