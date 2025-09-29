const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/simple-server');

describe('School Management System - Integration Tests', () => {
  let authToken;
  let organizationId;
  let userId;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI_TEST || process.env.MONGODB_URI);
    }
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  describe('System Health Check', () => {
    test('Health endpoint should return system status', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('database');
    });
  });

  describe('Authentication System', () => {
    test('Should register a new user successfully', async () => {
      const userData = {
        firstName: 'Test',
        lastName: 'Admin',
        email: 'test.admin@school.edu',
        password: 'TestPassword123!',
        role: 'admin',
        organizationName: 'Test School'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('token');

      authToken = response.body.data.token;
      userId = response.body.data.user._id;
      organizationId = response.body.data.user.organizationId;
    });

    test('Should login with valid credentials', async () => {
      const loginData = {
        email: 'test.admin@school.edu',
        password: 'TestPassword123!'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
    });

    test('Should reject invalid credentials', async () => {
      const loginData = {
        email: 'test.admin@school.edu',
        password: 'wrongpassword'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('User Management System', () => {
    test('Should get current user profile', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toHaveProperty('email', 'test.admin@school.edu');
    });

    test('Should update user profile', async () => {
      const updateData = {
        firstName: 'Updated',
        lastName: 'Admin'
      };

      const response = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.firstName).toBe('Updated');
    });
  });

  describe('Dashboard System', () => {
    test('Should get dashboard statistics', async () => {
      const response = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('totalStudents');
      expect(response.body.data).toHaveProperty('totalTeachers');
      expect(response.body.data).toHaveProperty('totalClasses');
    });
  });

  describe('Teacher Management', () => {
    let teacherId;

    test('Should create a new teacher', async () => {
      const teacherData = {
        firstName: 'John',
        lastName: 'Teacher',
        email: 'john.teacher@school.edu',
        password: 'TeacherPass123!',
        subjects: ['Mathematics', 'Physics'],
        qualifications: ['MSc Mathematics'],
        experience: 5
      };

      const response = await request(app)
        .post('/api/teachers')
        .set('Authorization', `Bearer ${authToken}`)
        .send(teacherData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.teacher).toHaveProperty('email', teacherData.email);
      teacherId = response.body.data.teacher._id;
    });

    test('Should get all teachers', async () => {
      const response = await request(app)
        .get('/api/teachers')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.teachers)).toBe(true);
    });

    test('Should get teacher by ID', async () => {
      const response = await request(app)
        .get(`/api/teachers/${teacherId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.teacher._id).toBe(teacherId);
    });
  });

  describe('Class Management', () => {
    let classId;

    test('Should create a new class', async () => {
      const classData = {
        name: 'Class 10A',
        section: 'A',
        grade: {
          name: 'Grade 10',
          level: 10
        },
        academicYear: '2024-2025',
        capacity: 30
      };

      const response = await request(app)
        .post('/api/classes')
        .set('Authorization', `Bearer ${authToken}`)
        .send(classData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.class.name).toBe(classData.name);
      classId = response.body.data.class._id;
    });

    test('Should get all classes', async () => {
      const response = await request(app)
        .get('/api/classes')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.classes)).toBe(true);
    });
  });

  describe('Calendar Management', () => {
    let eventId;

    test('Should create a calendar event', async () => {
      const eventData = {
        title: 'Mathematics Exam',
        description: 'Final exam for Mathematics',
        startDate: new Date(Date.now() + 86400000), // Tomorrow
        endDate: new Date(Date.now() + 90000000), // Tomorrow + 1 hour
        eventType: 'exam',
        priority: 'high'
      };

      const response = await request(app)
        .post('/api/calendar/events')
        .set('Authorization', `Bearer ${authToken}`)
        .send(eventData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.event.title).toBe(eventData.title);
      eventId = response.body.data.event._id;
    });

    test('Should get all events', async () => {
      const response = await request(app)
        .get('/api/calendar/events')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.events)).toBe(true);
    });
  });

  describe('Inventory Management', () => {
    let assetId;

    test('Should create a new asset', async () => {
      const assetData = {
        name: 'Laptop HP EliteBook',
        category: 'electronics',
        serialNumber: 'HP123456789',
        purchaseInfo: {
          purchasePrice: 50000,
          purchaseDate: new Date(),
          vendor: 'HP Store'
        },
        condition: 'excellent',
        location: 'IT Department'
      };

      const response = await request(app)
        .post('/api/inventory')
        .set('Authorization', `Bearer ${authToken}`)
        .send(assetData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.asset.name).toBe(assetData.name);
      assetId = response.body.data.asset._id;
    });

    test('Should get all assets', async () => {
      const response = await request(app)
        .get('/api/inventory')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.assets)).toBe(true);
    });

    test('Should get asset by ID', async () => {
      const response = await request(app)
        .get(`/api/inventory/${assetId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.asset._id).toBe(assetId);
    });
  });

  describe('System Administration', () => {
    test('Should get system dashboard', async () => {
      const response = await request(app)
        .get('/api/system/dashboard')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('userStats');
      expect(response.body.data).toHaveProperty('systemHealth');
    });

    test('Should get system health', async () => {
      const response = await request(app)
        .get('/api/system/health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('status');
      expect(response.body.data).toHaveProperty('checks');
    });

    test('Should get system configurations', async () => {
      const response = await request(app)
        .get('/api/system/configurations')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.configurations)).toBe(true);
    });
  });

  describe('Role Management', () => {
    let roleId;

    test('Should create a new role', async () => {
      const roleData = {
        name: 'test_role',
        displayName: 'Test Role',
        description: 'A test role for integration testing',
        category: 'custom',
        level: 25,
        permissions: []
      };

      const response = await request(app)
        .post('/api/roles')
        .set('Authorization', `Bearer ${authToken}`)
        .send(roleData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.role.name).toBe(roleData.name);
      roleId = response.body.data.role._id;
    });

    test('Should get all roles', async () => {
      const response = await request(app)
        .get('/api/roles')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.roles)).toBe(true);
    });

    test('Should get available permissions', async () => {
      const response = await request(app)
        .get('/api/roles/permissions/available')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.permissions)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('Should handle 404 for non-existent routes', async () => {
      const response = await request(app)
        .get('/api/nonexistent')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    test('Should handle unauthorized requests', async () => {
      const response = await request(app)
        .get('/api/dashboard/stats')
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    test('Should handle invalid token', async () => {
      const response = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', 'Bearer invalid_token')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Performance Tests', () => {
    test('Should handle concurrent requests', async () => {
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          request(app)
            .get('/api/health')
            .expect(200)
        );
      }

      const responses = await Promise.all(promises);
      responses.forEach(response => {
        expect(response.body.status).toBe('ok');
      });
    });

    test('Should respond within acceptable time limits', async () => {
      const start = Date.now();
      await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      const end = Date.now();

      const responseTime = end - start;
      expect(responseTime).toBeLessThan(5000); // Should respond within 5 seconds
    });
  });
});