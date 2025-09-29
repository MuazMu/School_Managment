const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const Organization = require('../models/Organization');
const User = require('../models/User');
const Student = require('../models/Student');

// Test data configuration
const TEST_USERS = [
  {
    email: 'admin@test.com',
    password: 'Admin@123',
    firstName: 'Admin',
    lastName: 'User',
    role: 'super_admin'
  },
  {
    email: 'teacher@test.com',
    password: 'Teacher@123',
    firstName: 'Teacher',
    lastName: 'User',
    role: 'teacher'
  },
  {
    email: 'staff@test.com',
    password: 'Staff@123',
    firstName: 'Staff',
    lastName: 'User',
    role: 'staff'
  },
  {
    email: 'student@test.com',
    password: 'Student@123',
    firstName: 'Student',
    lastName: 'User',
    role: 'student'
  },
  {
    email: 'parent@test.com',
    password: 'Parent@123',
    firstName: 'Parent',
    lastName: 'User',
    role: 'parent'
  }
];

async function connectDB() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✓ Connected to MongoDB');
  } catch (error) {
    console.error('✗ MongoDB connection failed:', error);
    process.exit(1);
  }
}

async function seedTestUsers() {
  try {
    console.log('\n🌱 Starting test user seeding...\n');

    // Check if test organization exists
    let organization = await Organization.findOne({ organizationId: 'TEST_ORG_001' });

    if (!organization) {
      console.log('Creating test organization...');

      // First, create a temporary admin user to satisfy the createdBy requirement
      let tempAdmin = await User.findOne({ 'personalInfo.email': 'admin@test.com' });

      if (!tempAdmin) {
        tempAdmin = new User({
          userId: 'TEMP_ADMIN_001',
          organizationId: 'TEST_ORG_001',
          branchIds: [],
          role: 'super_admin',
          personalInfo: {
            firstName: 'Admin',
            lastName: 'User',
            email: 'admin@test.com'
          },
          uniqueId: 'TEST-SA-2024-0001',
          credentials: {
            password: 'Admin@123'
          },
          status: 'active',
          permissions: ['*']
        });
        await tempAdmin.save();
      }

      // Create test organization with the admin user as creator
      organization = new Organization({
        organizationId: 'TEST_ORG_001',
        name: 'Test School Organization',
        branches: [],
        subscription: {
          plan: 'premium',
          status: 'active',
          expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
          maxStudents: 10000,
          maxTeachers: 500,
          maxBranches: 10
        },
        settings: {
          academicYear: {
            startMonth: 4,
            endMonth: 3
          },
          preferences: {
            currency: 'USD',
            dateFormat: 'MM/DD/YYYY',
            allowOnlinePayments: true,
            enableNotifications: true,
            requireApprovalForEnrollment: false
          },
          timezone: 'America/New_York'
        },
        createdBy: tempAdmin._id
      });

      // Add a default branch
      const branch = organization.addBranch({
        name: 'Main Campus',
        address: {
          street: '123 Education Street',
          city: 'Learning City',
          state: 'Education State',
          zipCode: '12345',
          country: 'USA'
        },
        contact: {
          phone: '555-0100',
          email: 'main@testschool.com'
        }
      });

      await organization.save();
      console.log('✓ Test organization created');
      console.log(`  Organization ID: ${organization.organizationId}`);
      console.log(`  Branch ID: ${branch.branchId}`);
    } else {
      console.log('✓ Test organization already exists');
      console.log(`  Organization ID: ${organization.organizationId}`);
    }

    const branchId = organization.branches[0]?.branchId;

    if (!branchId) {
      throw new Error('No branch found in organization');
    }

    // Create or update test users
    for (const userData of TEST_USERS) {
      try {
        // Check if user exists
        let user = await User.findOne({
          'personalInfo.email': userData.email,
          organizationId: 'TEST_ORG_001'
        });

        if (user) {
          // Update existing user's password
          user.credentials.password = userData.password;
          user.status = 'active';
          user.isActive = true;
          user.credentials.loginAttempts = 0;
          user.credentials.lockedUntil = undefined;
          await user.save();
          console.log(`✓ Updated user: ${userData.email}`);
        } else {
          // Create new user
          const userId = `TEST_${userData.role.toUpperCase()}_${Date.now()}`;
          const uniqueId = `TEST-${userData.role.substring(0, 2).toUpperCase()}-2024-${Math.floor(Math.random() * 9999).toString().padStart(4, '0')}`;

          user = new User({
            userId,
            organizationId: 'TEST_ORG_001',
            branchIds: [branchId],
            role: userData.role,
            personalInfo: {
              firstName: userData.firstName,
              lastName: userData.lastName,
              email: userData.email,
              phone: '555-0123',
              gender: 'other',
              address: {
                street: '123 Test Street',
                city: 'Test City',
                state: 'TS',
                zipCode: '12345',
                country: 'USA'
              }
            },
            uniqueId,
            credentials: {
              password: userData.password
            },
            status: 'active',
            isActive: true,
            permissions: userData.role === 'super_admin' ? ['*'] : [],
            preferences: {
              language: 'en',
              notifications: {
                email: true,
                sms: false,
                push: true
              },
              theme: 'light'
            }
          });

          await user.save();
          console.log(`✓ Created user: ${userData.email}`);

          // If student role, create student record
          if (userData.role === 'student') {
            const existingStudent = await Student.findOne({
              userId: user._id,
              organizationId: 'TEST_ORG_001'
            });

            if (!existingStudent) {
              const student = new Student({
                studentId: `STU-${Date.now()}`,
                userId: user._id,
                organizationId: 'TEST_ORG_001',
                branchId,
                admissionInfo: {
                  admissionNumber: `ADM-${Date.now()}`,
                  admissionDate: new Date(),
                  academicYear: '2024-2025'
                },
                currentGrade: {
                  gradeLevel: '10',
                  section: 'A',
                  academicYear: '2024-2025'
                },
                guardianInfo: [{
                  name: 'Test Guardian',
                  relationship: 'Parent',
                  phone: '555-9999',
                  email: 'guardian@test.com'
                }],
                feeRecords: [{
                  academicYear: '2024-2025',
                  feeStructure: {
                    tuition: 5000,
                    transportation: 500,
                    meals: 300,
                    activities: 200,
                    library: 100,
                    laboratory: 150,
                    other: 0,
                    total: 6250
                  },
                  payments: [],
                  balance: 6250
                }],
                status: 'active',
                enrollmentStatus: 'enrolled'
              });

              await student.save();
              console.log(`  → Created student record for ${userData.email}`);
            }
          }
        }

        console.log(`  Password: ${userData.password}`);

      } catch (error) {
        console.error(`✗ Failed to process ${userData.email}:`, error.message);
      }
    }

    // Display login instructions
    console.log('\n' + '='.repeat(60));
    console.log('📝 TEST ACCOUNTS READY');
    console.log('='.repeat(60));
    console.log('\nYou can now login with these accounts:\n');

    TEST_USERS.forEach(user => {
      console.log(`Role: ${user.role.toUpperCase()}`);
      console.log(`  Email: ${user.email}`);
      console.log(`  Password: ${user.password}`);
      console.log(`  Organization ID: TEST_ORG_001\n`);
    });

    console.log('='.repeat(60));
    console.log('\n💡 TIP: Use the admin@test.com account for full access');
    console.log('💡 The organization subscription is valid for 1 year');
    console.log('💡 All accounts are active and unlocked');

  } catch (error) {
    console.error('\n✗ Seeding failed:', error);
    throw error;
  }
}

async function main() {
  try {
    await connectDB();
    await seedTestUsers();
    console.log('\n✅ Test user seeding completed successfully!\n');
  } catch (error) {
    console.error('✗ Error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('✓ Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = { seedTestUsers };