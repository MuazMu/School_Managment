const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Import models
const Organization = require('../models/Organization');
const User = require('../models/User');
const Student = require('../models/Student');

class DatabaseInitializer {
  constructor() {
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) {
      console.log('Database already initialized');
      return;
    }

    try {
      console.log('Starting database initialization...');

      // Connect to MongoDB
      await this.connectToDatabase();

      // Create indexes
      await this.createIndexes();

      // Create default super admin if not exists
      await this.createDefaultSuperAdmin();

      // Create demo organization and accounts
      await this.createDemoData();

      this.isInitialized = true;
      console.log('Database initialization completed successfully');

    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }

  async connectToDatabase() {
    try {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';

      await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      console.log('Connected to MongoDB successfully');

      // Set up connection event listeners
      mongoose.connection.on('error', (error) => {
        console.error('MongoDB connection error:', error);
      });

      mongoose.connection.on('disconnected', () => {
        console.log('MongoDB disconnected');
      });

      mongoose.connection.on('reconnected', () => {
        console.log('MongoDB reconnected');
      });

    } catch (error) {
      console.error('Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  async createIndexes() {
    try {
      console.log('Creating database indexes...');

      // Organization indexes
      await Organization.collection.createIndex({ organizationId: 1 }, { unique: true });
      await Organization.collection.createIndex({ name: 1 });
      await Organization.collection.createIndex({ 'subscription.status': 1 });
      await Organization.collection.createIndex({ createdAt: -1 });

      // User indexes
      await User.collection.createIndex({ userId: 1 }, { unique: true });
      await User.collection.createIndex({ email: 1 }, { unique: true });
      await User.collection.createIndex({ organizationId: 1 });
      await User.collection.createIndex({ role: 1 });
      await User.collection.createIndex({ organizationId: 1, role: 1 });
      await User.collection.createIndex({ organizationId: 1, branchId: 1 });
      await User.collection.createIndex({ isActive: 1 });
      await User.collection.createIndex({ lastLogin: -1 });
      await User.collection.createIndex({ createdAt: -1 });

      // Student indexes
      await Student.collection.createIndex({ studentId: 1 }, { unique: true });
      await Student.collection.createIndex({ userId: 1 }, { unique: true });
      await Student.collection.createIndex({ organizationId: 1 });
      await Student.collection.createIndex({ organizationId: 1, branchId: 1 });
      await Student.collection.createIndex({ organizationId: 1, currentGrade: 1 });
      await Student.collection.createIndex({ organizationId: 1, currentGrade: 1, currentSection: 1 });
      await Student.collection.createIndex({ organizationId: 1, admissionDate: -1 });
      await Student.collection.createIndex({ organizationId: 1, status: 1 });
      await Student.collection.createIndex({ 'guardianInfo.primaryGuardian.email': 1 });
      await Student.collection.createIndex({ 'guardianInfo.primaryGuardian.phone': 1 });

      // Compound indexes for performance
      await Student.collection.createIndex({
        organizationId: 1,
        branchId: 1,
        currentGrade: 1,
        currentSection: 1
      });

      await User.collection.createIndex({
        organizationId: 1,
        role: 1,
        isActive: 1
      });

      console.log('Database indexes created successfully');

    } catch (error) {
      console.error('Failed to create indexes:', error);
      throw error;
    }
  }

  async createDefaultSuperAdmin() {
    try {
      console.log('Checking for default super admin...');

      const existingSuperAdmin = await User.findOne({ role: 'super_admin' });
      if (existingSuperAdmin) {
        console.log('Super admin already exists');
        return;
      }

      const superAdminId = uuidv4();
      const hashedPassword = await bcrypt.hash('SuperAdmin@123', 12);

      const superAdmin = new User({
        userId: superAdminId,
        organizationId: 'SYSTEM',
        email: 'superadmin@edumanage.com',
        password: hashedPassword,
        firstName: 'Super',
        lastName: 'Admin',
        role: 'super_admin',
        isActive: true,
        isEmailVerified: true,
        profile: {
          dateOfBirth: new Date('1980-01-01'),
          gender: 'other',
          phone: '+1234567890',
          address: {
            street: 'System Address',
            city: 'System City',
            state: 'System State',
            zipCode: '00000',
            country: 'System'
          }
        },
        permissions: {
          organizations: ['create', 'read', 'update', 'delete'],
          users: ['create', 'read', 'update', 'delete'],
          students: ['create', 'read', 'update', 'delete'],
          teachers: ['create', 'read', 'update', 'delete'],
          parents: ['create', 'read', 'update', 'delete'],
          staff: ['create', 'read', 'update', 'delete'],
          payments: ['create', 'read', 'update', 'delete'],
          reports: ['create', 'read', 'update', 'delete'],
          settings: ['create', 'read', 'update', 'delete']
        }
      });

      await superAdmin.save();
      console.log('Default super admin created successfully');

    } catch (error) {
      console.error('Failed to create default super admin:', error);
      throw error;
    }
  }

  async createDemoData() {
    try {
      console.log('Creating demo organization and accounts...');

      // Check if demo organization already exists
      const existingOrg = await Organization.findOne({ organizationId: 'DEMO-ORG-001' });
      if (existingOrg) {
        console.log('Demo organization already exists');
        return;
      }

      // Create demo organization
      const demoOrg = new Organization({
        organizationId: 'DEMO-ORG-001',
        name: 'Demo School District',
        email: 'admin@demo.com',
        phone: '+1-555-0123',
        website: 'https://demo.edumanage.com',
        address: {
          street: '123 Education Street',
          city: 'Learning City',
          state: 'Knowledge State',
          zipCode: '12345',
          country: 'Demo Country'
        },
        branches: [
          {
            branchId: 'BRANCH-001',
            name: 'Main Campus',
            address: {
              street: '123 Education Street',
              city: 'Learning City',
              state: 'Knowledge State',
              zipCode: '12345',
              country: 'Demo Country'
            },
            phone: '+1-555-0123',
            email: 'main@demo.com',
            isActive: true
          }
        ],
        settings: {
          theme: {
            primaryColor: '#3B82F6',
            secondaryColor: '#1D4ED8',
            accentColor: '#10B981'
          },
          timezone: 'America/New_York',
          currency: 'USD',
          language: 'en',
          dateFormat: 'MM/DD/YYYY',
          timeFormat: '12h'
        },
        subscription: {
          plan: 'premium',
          status: 'active',
          startDate: new Date(),
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
          limits: {
            students: 1000,
            teachers: 100,
            staff: 50,
            storage: 10000 // 10GB in MB
          }
        }
      });

      await demoOrg.save();

      // Create demo users
      const demoUsers = [
        {
          role: 'admin',
          email: 'admin@demo.com',
          password: 'Admin@123',
          firstName: 'Admin',
          lastName: 'User'
        },
        {
          role: 'teacher',
          email: 'teacher@demo.com',
          password: 'Teacher@123',
          firstName: 'Jane',
          lastName: 'Smith'
        },
        {
          role: 'student',
          email: 'student@demo.com',
          password: 'Student@123',
          firstName: 'John',
          lastName: 'Doe'
        },
        {
          role: 'parent',
          email: 'parent@demo.com',
          password: 'Parent@123',
          firstName: 'Robert',
          lastName: 'Johnson'
        }
      ];

      for (const userData of demoUsers) {
        const userId = uuidv4();
        const hashedPassword = await bcrypt.hash(userData.password, 12);

        const user = new User({
          userId: userId,
          organizationId: 'DEMO-ORG-001',
          email: userData.email,
          password: hashedPassword,
          firstName: userData.firstName,
          lastName: userData.lastName,
          role: userData.role,
          branchId: 'BRANCH-001',
          isActive: true,
          isEmailVerified: true,
          profile: {
            dateOfBirth: new Date('1990-01-01'),
            gender: 'other',
            phone: '+1-555-0100',
            address: {
              street: '456 Demo Street',
              city: 'Test City',
              state: 'Demo State',
              zipCode: '54321',
              country: 'Demo Country'
            }
          }
        });

        await user.save();

        // If user is a student, create student record
        if (userData.role === 'student') {
          const student = new Student({
            studentId: `STU-DEMO-001`,
            userId: user._id,
            organizationId: 'DEMO-ORG-001',
            branchId: 'BRANCH-001',
            currentGrade: 'Grade 10',
            currentSection: 'A',
            rollNumber: '001',
            admissionDate: new Date(),
            status: 'active',
            guardianInfo: {
              primaryGuardian: {
                name: 'Robert Johnson',
                relationship: 'father',
                email: 'parent@demo.com',
                phone: '+1-555-0100',
                address: {
                  street: '456 Demo Street',
                  city: 'Test City',
                  state: 'Demo State',
                  zipCode: '54321',
                  country: 'Demo Country'
                }
              }
            },
            academicHistory: [
              {
                year: '2023-2024',
                grade: 'Grade 9',
                section: 'A',
                subjects: [
                  { name: 'Mathematics', teacher: 'Jane Smith', grade: 'A' },
                  { name: 'Science', teacher: 'Jane Smith', grade: 'B+' },
                  { name: 'English', teacher: 'Jane Smith', grade: 'A-' }
                ],
                finalGrade: 'A-',
                percentage: 88.5,
                rank: 5,
                totalStudents: 45
              }
            ]
          });

          await student.save();
        }
      }

      console.log('Demo organization and accounts created successfully');

    } catch (error) {
      console.error('Failed to create demo data:', error);
      throw error;
    }
  }

  async createConstraints() {
    try {
      console.log('Creating database constraints...');

      // Add schema validation constraints
      await mongoose.connection.db.runCommand({
        collMod: 'organizations',
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['organizationId', 'name', 'email'],
            properties: {
              organizationId: {
                bsonType: 'string',
                pattern: '^[A-Z0-9-]+$',
                description: 'Must be a valid organization ID format'
              },
              email: {
                bsonType: 'string',
                pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
                description: 'Must be a valid email address'
              }
            }
          }
        }
      });

      await mongoose.connection.db.runCommand({
        collMod: 'users',
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ['userId', 'organizationId', 'email', 'role'],
            properties: {
              userId: {
                bsonType: 'string',
                description: 'Must be a valid user ID'
              },
              email: {
                bsonType: 'string',
                pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
                description: 'Must be a valid email address'
              },
              role: {
                bsonType: 'string',
                enum: ['super_admin', 'admin', 'teacher', 'student', 'parent', 'staff'],
                description: 'Must be a valid role'
              }
            }
          }
        }
      });

      console.log('Database constraints created successfully');

    } catch (error) {
      console.error('Failed to create constraints:', error);
      // Don't throw error for constraints as they might not be supported in all MongoDB versions
    }
  }

  async healthCheck() {
    try {
      await mongoose.connection.db.admin().ping();
      console.log('Database health check passed');
      return true;
    } catch (error) {
      console.error('Database health check failed:', error);
      return false;
    }
  }

  async cleanup() {
    try {
      console.log('Cleaning up database connections...');
      await mongoose.connection.close();
      console.log('Database connections closed');
    } catch (error) {
      console.error('Failed to cleanup database connections:', error);
    }
  }

  // Method to reset demo data (useful for testing)
  async resetDemoData() {
    try {
      console.log('Resetting demo data...');

      // Delete demo organization and all related data
      await Student.deleteMany({ organizationId: 'DEMO-ORG-001' });
      await User.deleteMany({ organizationId: 'DEMO-ORG-001' });
      await Organization.deleteOne({ organizationId: 'DEMO-ORG-001' });

      // Recreate demo data
      await this.createDemoData();

      console.log('Demo data reset successfully');

    } catch (error) {
      console.error('Failed to reset demo data:', error);
      throw error;
    }
  }
}

// Export singleton instance
const databaseInitializer = new DatabaseInitializer();

module.exports = {
  initialize: () => databaseInitializer.initialize(),
  healthCheck: () => databaseInitializer.healthCheck(),
  cleanup: () => databaseInitializer.cleanup(),
  resetDemoData: () => databaseInitializer.resetDemoData(),
  createIndexes: () => databaseInitializer.createIndexes(),
  createConstraints: () => databaseInitializer.createConstraints()
};