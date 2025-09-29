const mongoose = require('mongoose');
const path = require('path');

// Import models
const FeeCategory = require('../models/FeeCategory');
const FeeStructure = require('../models/FeeStructure');
const StudentFee = require('../models/StudentFee');
const Payment = require('../models/Payment');
const PaymentDetail = require('../models/PaymentDetail');
const BulkImportJob = require('../models/BulkImportJob');

// Utility functions
const generateObjectId = () => new mongoose.Types.ObjectId();

/**
 * Payment System Migration Script
 * Sets up comprehensive payment database schema and seeds initial data
 */
class PaymentSystemMigration {
  constructor() {
    this.organizationId = 'ORG-DEMO-001';
    this.branchId = 'BR-MAIN-001';
    this.academicYear = '2024-2025';
    this.adminUserId = generateObjectId();
  }

  /**
   * Run the complete migration
   */
  async run() {
    try {
      console.log('🚀 Starting Payment System Migration...');

      // Check database connection
      await this.checkConnection();

      // Create collections and indexes
      await this.createIndexes();

      // Seed initial data
      await this.seedFeeCategories();
      await this.seedSampleFeeStructures();
      await this.seedSampleStudentFees();
      await this.seedSamplePayments();

      // Generate reports
      await this.generateMigrationReport();

      console.log('✅ Payment System Migration completed successfully!');

    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }

  /**
   * Check database connection
   */
  async checkConnection() {
    console.log('🔍 Checking database connection...');

    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database is not connected');
    }

    console.log('✅ Database connection verified');
  }

  /**
   * Create database indexes for performance
   */
  async createIndexes() {
    console.log('📝 Creating database indexes...');

    try {
      // FeeCategory indexes
      await FeeCategory.createIndexes();

      // FeeStructure indexes
      await FeeStructure.createIndexes();

      // StudentFee indexes
      await StudentFee.createIndexes();

      // Payment indexes
      await Payment.createIndexes();

      // PaymentDetail indexes
      await PaymentDetail.createIndexes();

      // BulkImportJob indexes
      await BulkImportJob.createIndexes();

      console.log('✅ All indexes created successfully');

    } catch (error) {
      console.error('❌ Error creating indexes:', error);
      throw error;
    }
  }

  /**
   * Seed fee categories
   */
  async seedFeeCategories() {
    console.log('💰 Seeding fee categories...');

    const categories = [
      {
        organizationId: this.organizationId,
        branchId: this.branchId,
        name: 'Tuition Fee',
        description: 'Monthly tuition fee for academic instruction',
        category: 'academic',
        code: 'TUITION',
        glCode: 'ACC-4001',
        taxApplicable: false,
        isRefundable: true,
        displayOrder: 1,
        metadata: { color: '#3B82F6', icon: 'book' },
        createdBy: this.adminUserId
      },
      {
        organizationId: this.organizationId,
        branchId: this.branchId,
        name: 'Transport Fee',
        description: 'Monthly transport fee for school bus service',
        category: 'transport',
        code: 'TRANS',
        glCode: 'ACC-4002',
        taxApplicable: true,
        taxPercentage: 18,
        isRefundable: true,
        displayOrder: 2,
        metadata: { color: '#10B981', icon: 'bus' },
        createdBy: this.adminUserId
      },
      {
        organizationId: this.organizationId,
        branchId: this.branchId,
        name: 'Library Fee',
        description: 'Annual library fee for book access and maintenance',
        category: 'library',
        code: 'LIBRARY',
        glCode: 'ACC-4003',
        taxApplicable: false,
        isRefundable: false,
        displayOrder: 3,
        metadata: { color: '#8B5CF6', icon: 'library' },
        createdBy: this.adminUserId
      },
      {
        organizationId: this.organizationId,
        branchId: this.branchId,
        name: 'Laboratory Fee',
        description: 'Laboratory fee for science and computer labs',
        category: 'laboratory',
        code: 'LAB',
        glCode: 'ACC-4004',
        taxApplicable: true,
        taxPercentage: 12,
        isRefundable: true,
        displayOrder: 4,
        metadata: { color: '#F59E0B', icon: 'flask' },
        createdBy: this.adminUserId
      },
      {
        organizationId: this.organizationId,
        branchId: this.branchId,
        name: 'Sports Fee',
        description: 'Annual sports fee for facilities and equipment',
        category: 'sports',
        code: 'SPORTS',
        glCode: 'ACC-4005',
        taxApplicable: false,
        isRefundable: true,
        displayOrder: 5,
        metadata: { color: '#EF4444', icon: 'sports' },
        createdBy: this.adminUserId
      },
      {
        organizationId: this.organizationId,
        branchId: this.branchId,
        name: 'Examination Fee',
        description: 'Fee for conducting examinations and evaluations',
        category: 'examination',
        code: 'EXAM',
        glCode: 'ACC-4006',
        taxApplicable: false,
        isRefundable: false,
        displayOrder: 6,
        metadata: { color: '#6B7280', icon: 'clipboard' },
        createdBy: this.adminUserId
      },
      {
        organizationId: this.organizationId,
        branchId: this.branchId,
        name: 'Development Fee',
        description: 'Infrastructure development and maintenance fee',
        category: 'development',
        code: 'DEVELOP',
        glCode: 'ACC-4007',
        taxApplicable: true,
        taxPercentage: 18,
        isRefundable: false,
        displayOrder: 7,
        metadata: { color: '#14B8A6', icon: 'hammer' },
        createdBy: this.adminUserId
      },
      {
        organizationId: this.organizationId,
        branchId: this.branchId,
        name: 'Activity Fee',
        description: 'Fee for extracurricular activities and events',
        category: 'activities',
        code: 'ACTIVITY',
        glCode: 'ACC-4008',
        taxApplicable: false,
        isRefundable: true,
        displayOrder: 8,
        metadata: { color: '#EC4899', icon: 'music' },
        createdBy: this.adminUserId
      }
    ];

    try {
      // Clear existing categories for this organization
      await FeeCategory.deleteMany({ organizationId: this.organizationId });

      // Insert new categories
      const insertedCategories = await FeeCategory.insertMany(categories);

      console.log(`✅ Seeded ${insertedCategories.length} fee categories`);
      return insertedCategories;

    } catch (error) {
      console.error('❌ Error seeding fee categories:', error);
      throw error;
    }
  }

  /**
   * Seed sample fee structures
   */
  async seedSampleFeeStructures() {
    console.log('🏗️ Seeding sample fee structures...');

    try {
      // Get fee categories
      const categories = await FeeCategory.find({ organizationId: this.organizationId });
      const categoryMap = categories.reduce((map, cat) => {
        map[cat.code] = cat._id;
        return map;
      }, {});

      // Generate sample class IDs (in real scenario, these would come from Class model)
      const sampleClassIds = [
        generateObjectId(), // Grade 1
        generateObjectId(), // Grade 2
        generateObjectId(), // Grade 5
        generateObjectId()  // Grade 10
      ];

      const feeStructures = [
        {
          organizationId: this.organizationId,
          branchId: this.branchId,
          name: 'Grade 1-2 Fee Structure 2024-25',
          academicYear: this.academicYear,
          applicableFor: {
            grades: ['1', '2'],
            sections: ['A', 'B', 'C'],
            studentTypes: ['new', 'existing'],
            admissionTypes: ['regular']
          },
          feeComponents: [
            {
              feeCategory: categoryMap.TUITION,
              amount: 5000,
              isMandatory: true,
              installmentOptions: [
                { installmentNumber: 1, percentage: 50, dueDate: new Date('2024-04-15') },
                { installmentNumber: 2, percentage: 50, dueDate: new Date('2024-08-15') }
              ],
              earlyPaymentDiscount: { enabled: true, percentage: 5, validUntil: new Date('2024-03-31') },
              latePaymentFine: { enabled: true, type: 'percentage', percentage: 2, gracePeriodDays: 15, maxFine: 500 }
            },
            {
              feeCategory: categoryMap.TRANS,
              amount: 1200,
              isMandatory: false,
              latePaymentFine: { enabled: true, type: 'fixed', amount: 100, gracePeriodDays: 10 }
            },
            {
              feeCategory: categoryMap.LIBRARY,
              amount: 500,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.SPORTS,
              amount: 800,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.ACTIVITY,
              amount: 600,
              isMandatory: false
            }
          ],
          paymentSchedule: {
            type: 'installments',
            installments: [
              { installmentNumber: 1, name: 'First Term', percentage: 60, dueDate: new Date('2024-04-15') },
              { installmentNumber: 2, name: 'Second Term', percentage: 40, dueDate: new Date('2024-08-15') }
            ]
          },
          discountSchemes: [
            { name: 'Sibling Discount', type: 'sibling', discountType: 'percentage', value: 10, autoApply: true },
            { name: 'Early Bird', type: 'early_bird', discountType: 'percentage', value: 5, validTo: new Date('2024-03-31') }
          ],
          effectiveFrom: new Date('2024-04-01'),
          effectiveTo: new Date('2025-03-31'),
          isActive: true,
          approvalStatus: 'approved',
          approvedBy: this.adminUserId,
          approvedAt: new Date(),
          createdBy: this.adminUserId
        },
        {
          organizationId: this.organizationId,
          branchId: this.branchId,
          name: 'Grade 5-6 Fee Structure 2024-25',
          academicYear: this.academicYear,
          applicableFor: {
            grades: ['5', '6'],
            sections: ['A', 'B'],
            studentTypes: ['new', 'existing'],
            admissionTypes: ['regular']
          },
          feeComponents: [
            {
              feeCategory: categoryMap.TUITION,
              amount: 8000,
              isMandatory: true,
              earlyPaymentDiscount: { enabled: true, percentage: 3, validUntil: new Date('2024-03-31') },
              latePaymentFine: { enabled: true, type: 'percentage', percentage: 2, gracePeriodDays: 15, maxFine: 800 }
            },
            {
              feeCategory: categoryMap.TRANS,
              amount: 1500,
              isMandatory: false
            },
            {
              feeCategory: categoryMap.LIBRARY,
              amount: 800,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.LAB,
              amount: 1200,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.SPORTS,
              amount: 1000,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.EXAM,
              amount: 600,
              isMandatory: true
            }
          ],
          paymentSchedule: {
            type: 'quarterly',
            installments: [
              { installmentNumber: 1, name: 'Q1', percentage: 30, dueDate: new Date('2024-04-15') },
              { installmentNumber: 2, name: 'Q2', percentage: 25, dueDate: new Date('2024-07-15') },
              { installmentNumber: 3, name: 'Q3', percentage: 25, dueDate: new Date('2024-10-15') },
              { installmentNumber: 4, name: 'Q4', percentage: 20, dueDate: new Date('2025-01-15') }
            ]
          },
          discountSchemes: [
            { name: 'Merit Scholarship', type: 'merit', discountType: 'percentage', value: 25, maxDiscount: 2000 },
            { name: 'Staff Discount', type: 'staff', discountType: 'percentage', value: 20, autoApply: false }
          ],
          effectiveFrom: new Date('2024-04-01'),
          effectiveTo: new Date('2025-03-31'),
          isActive: true,
          approvalStatus: 'approved',
          approvedBy: this.adminUserId,
          approvedAt: new Date(),
          createdBy: this.adminUserId
        },
        {
          organizationId: this.organizationId,
          branchId: this.branchId,
          name: 'Grade 9-10 Fee Structure 2024-25',
          academicYear: this.academicYear,
          applicableFor: {
            grades: ['9', '10'],
            sections: ['A', 'B', 'C'],
            studentTypes: ['new', 'existing'],
            admissionTypes: ['regular', 'management']
          },
          feeComponents: [
            {
              feeCategory: categoryMap.TUITION,
              amount: 12000,
              isMandatory: true,
              latePaymentFine: { enabled: true, type: 'percentage', percentage: 3, gracePeriodDays: 10, maxFine: 1500 }
            },
            {
              feeCategory: categoryMap.TRANS,
              amount: 2000,
              isMandatory: false
            },
            {
              feeCategory: categoryMap.LIBRARY,
              amount: 1000,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.LAB,
              amount: 2000,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.SPORTS,
              amount: 1200,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.EXAM,
              amount: 1500,
              isMandatory: true
            },
            {
              feeCategory: categoryMap.DEVELOP,
              amount: 3000,
              isMandatory: true
            }
          ],
          paymentSchedule: {
            type: 'installments',
            installments: [
              { installmentNumber: 1, name: 'Admission Fee', percentage: 40, dueDate: new Date('2024-04-01') },
              { installmentNumber: 2, name: 'Mid-Year', percentage: 35, dueDate: new Date('2024-08-15') },
              { installmentNumber: 3, name: 'Final', percentage: 25, dueDate: new Date('2024-12-15') }
            ]
          },
          discountSchemes: [
            { name: 'Academic Excellence', type: 'merit', discountType: 'percentage', value: 30, maxDiscount: 5000 },
            { name: 'Financial Aid', type: 'need_based', discountType: 'percentage', value: 50, maxDiscount: 10000 }
          ],
          effectiveFrom: new Date('2024-04-01'),
          effectiveTo: new Date('2025-03-31'),
          isActive: true,
          approvalStatus: 'approved',
          approvedBy: this.adminUserId,
          approvedAt: new Date(),
          createdBy: this.adminUserId
        }
      ];

      // Clear existing fee structures
      await FeeStructure.deleteMany({ organizationId: this.organizationId });

      // Insert new fee structures
      const insertedStructures = await FeeStructure.insertMany(feeStructures);

      console.log(`✅ Seeded ${insertedStructures.length} fee structures`);
      return insertedStructures;

    } catch (error) {
      console.error('❌ Error seeding fee structures:', error);
      throw error;
    }
  }

  /**
   * Seed sample student fees
   */
  async seedSampleStudentFees() {
    console.log('👥 Seeding sample student fees...');

    try {
      // Get fee categories and structures
      const categories = await FeeCategory.find({ organizationId: this.organizationId });
      const structures = await FeeStructure.find({ organizationId: this.organizationId });

      // Generate sample student IDs
      const sampleStudentIds = [
        generateObjectId(),
        generateObjectId(),
        generateObjectId(),
        generateObjectId(),
        generateObjectId()
      ];

      const studentFees = [];

      // Create student fees for each structure
      structures.forEach(structure => {
        sampleStudentIds.slice(0, 2).forEach((studentId, index) => {
          const categoryMap = categories.reduce((map, cat) => {
            map[cat._id.toString()] = cat;
            return map;
          }, {});

          const assignedFees = structure.feeComponents.map(component => {
            const category = categoryMap[component.feeCategory.toString()];
            const dueDate = structure.paymentSchedule.installments[0]?.dueDate || new Date('2024-04-30');

            // Apply some random discounts for demo
            let discountAmount = 0;
            let scholarshipAmount = 0;

            if (index === 0 && component.feeCategory.toString() === categories.find(c => c.code === 'TUITION')._id.toString()) {
              // First student gets merit scholarship on tuition
              scholarshipAmount = component.amount * 0.1; // 10% scholarship
            }

            if (index === 1 && Math.random() > 0.7) {
              // Second student gets some random discounts
              discountAmount = component.amount * 0.05; // 5% discount
            }

            return {
              categoryId: component.feeCategory,
              amount: component.amount,
              dueDate: dueDate,
              frequency: structure.paymentSchedule.type === 'one-time' ? 'annually' : 'quarterly',
              discount: discountAmount > 0 ? {
                type: 'percentage',
                value: 5,
                reason: 'Early payment discount',
                appliedBy: this.adminUserId,
                appliedAt: new Date()
              } : undefined,
              discountAmount: discountAmount,
              scholarshipAmount: scholarshipAmount,
              scholarshipDetails: scholarshipAmount > 0 ? {
                name: 'Merit Scholarship',
                percentage: 10,
                appliedBy: this.adminUserId,
                appliedAt: new Date()
              } : undefined,
              finalAmount: component.amount - discountAmount - scholarshipAmount,
              paidAmount: 0,
              balanceAmount: component.amount - discountAmount - scholarshipAmount,
              status: 'pending'
            };
          });

          studentFees.push({
            organizationId: this.organizationId,
            branchId: this.branchId,
            studentId: studentId,
            classId: generateObjectId(), // Would be real class ID
            feeStructureId: structure._id,
            academicYear: this.academicYear,
            assignedFees: assignedFees,
            assignedBy: this.adminUserId
          });
        });
      });

      // Clear existing student fees
      await StudentFee.deleteMany({ organizationId: this.organizationId });

      // Insert new student fees
      const insertedStudentFees = await StudentFee.insertMany(studentFees);

      console.log(`✅ Seeded ${insertedStudentFees.length} student fee assignments`);
      return insertedStudentFees;

    } catch (error) {
      console.error('❌ Error seeding student fees:', error);
      throw error;
    }
  }

  /**
   * Seed sample payments
   */
  async seedSamplePayments() {
    console.log('💳 Seeding sample payments...');

    try {
      // Get some student fees to create payments for
      const studentFees = await StudentFee.find({ organizationId: this.organizationId }).limit(3);
      const categories = await FeeCategory.find({ organizationId: this.organizationId });

      const payments = [];
      const paymentDetails = [];

      studentFees.forEach((studentFee, index) => {
        // Create 1-2 payments per student
        const numPayments = Math.floor(Math.random() * 2) + 1;

        for (let i = 0; i < numPayments; i++) {
          const paymentDate = new Date(2024, 3 + i * 2, 15 + Math.floor(Math.random() * 15)); // April, June, etc.
          const paymentMethods = ['cash', 'cheque', 'bank_transfer', 'online', 'card'];
          const selectedMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)];

          // Select some fees to pay
          const feesToPay = studentFee.assignedFees.slice(0, 2 + i);
          const totalAmount = feesToPay.reduce((sum, fee) => sum + fee.finalAmount * 0.5, 0); // Pay 50% of each

          const paymentId = generateObjectId();

          // Create payment record
          const payment = {
            _id: paymentId,
            organizationId: this.organizationId,
            branchId: this.branchId,
            studentId: studentFee.studentId,
            studentFeeId: studentFee._id,
            academicYear: this.academicYear,
            paymentDate: paymentDate,
            paymentMethod: selectedMethod,
            paymentDetails: selectedMethod === 'cheque' ? {
              chequeNumber: 'CHQ' + Math.floor(Math.random() * 100000),
              chequeDate: paymentDate,
              bankName: 'Sample Bank',
              branchName: 'Main Branch'
            } : selectedMethod === 'online' ? {
              transactionId: 'TXN' + Math.floor(Math.random() * 1000000),
              onlineGateway: 'RazorPay'
            } : {},
            amounts: {
              subtotal: totalAmount,
              discountAmount: 0,
              lateFeeAmount: 0,
              totalAmount: totalAmount,
              paidAmount: totalAmount,
              changeAmount: 0
            },
            currency: 'USD',
            feeCategories: feesToPay.map(fee => {
              const category = categories.find(c => c._id.toString() === fee.categoryId.toString());
              return {
                categoryId: fee.categoryId,
                categoryName: category?.name || 'Unknown',
                amount: fee.finalAmount * 0.5,
                discount: 0,
                finalAmount: fee.finalAmount * 0.5
              };
            }),
            receivedBy: {
              userId: this.adminUserId,
              name: 'Admin User',
              role: 'Admin'
            },
            status: 'completed',
            receipt: {
              generated: true,
              generatedAt: paymentDate
            },
            metadata: {
              source: 'manual'
            }
          };

          payments.push(payment);

          // Create payment details
          feesToPay.forEach((fee, feeIndex) => {
            const category = categories.find(c => c._id.toString() === fee.categoryId.toString());
            const paidAmount = fee.finalAmount * 0.5;

            paymentDetails.push({
              paymentId: paymentId,
              organizationId: this.organizationId,
              branchId: this.branchId,
              studentId: studentFee.studentId,
              studentFeeId: studentFee._id,
              categoryId: fee.categoryId,
              academicYear: this.academicYear,
              feeDetails: {
                categoryName: category?.name || 'Unknown',
                categoryCode: category?.code || 'UNK',
                originalAmount: fee.amount,
                dueDate: fee.dueDate,
                frequency: fee.frequency
              },
              amounts: {
                paidAmount: paidAmount,
                discountAmount: 0,
                scholarshipAmount: 0,
                lateFeeAmount: 0,
                finalAmount: paidAmount
              },
              allocation: {
                allocationMethod: 'full-payment',
                allocationDate: paymentDate,
                isFullyPaid: paidAmount >= fee.finalAmount
              },
              status: 'active',
              audit: {
                createdBy: this.adminUserId,
                version: 1
              },
              metadata: {
                source: 'manual'
              }
            });
          });
        }
      });

      // Clear existing data
      await Payment.deleteMany({ organizationId: this.organizationId });
      await PaymentDetail.deleteMany({ organizationId: this.organizationId });

      // Insert payments and payment details
      if (payments.length > 0) {
        const insertedPayments = await Payment.insertMany(payments);
        console.log(`✅ Seeded ${insertedPayments.length} payments`);
      }

      if (paymentDetails.length > 0) {
        const insertedPaymentDetails = await PaymentDetail.insertMany(paymentDetails);
        console.log(`✅ Seeded ${insertedPaymentDetails.length} payment details`);
      }

    } catch (error) {
      console.error('❌ Error seeding payments:', error);
      throw error;
    }
  }

  /**
   * Generate migration report
   */
  async generateMigrationReport() {
    console.log('📊 Generating migration report...');

    try {
      const report = {
        migrationDate: new Date(),
        organizationId: this.organizationId,
        branchId: this.branchId,
        academicYear: this.academicYear,
        collections: {
          feeCategories: await FeeCategory.countDocuments({ organizationId: this.organizationId }),
          feeStructures: await FeeStructure.countDocuments({ organizationId: this.organizationId }),
          studentFees: await StudentFee.countDocuments({ organizationId: this.organizationId }),
          payments: await Payment.countDocuments({ organizationId: this.organizationId }),
          paymentDetails: await PaymentDetail.countDocuments({ organizationId: this.organizationId })
        },
        summary: {
          totalFeeCategories: await FeeCategory.countDocuments({ organizationId: this.organizationId }),
          totalFeeAmount: await StudentFee.aggregate([
            { $match: { organizationId: this.organizationId } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
          ]).then(result => result[0]?.total || 0),
          totalPaidAmount: await Payment.aggregate([
            { $match: { organizationId: this.organizationId, status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$amounts.totalAmount' } } }
          ]).then(result => result[0]?.total || 0)
        }
      };

      console.log('📋 Migration Report:');
      console.log(JSON.stringify(report, null, 2));

      return report;

    } catch (error) {
      console.error('❌ Error generating report:', error);
      throw error;
    }
  }

  /**
   * Rollback migration (for testing)
   */
  async rollback() {
    console.log('🔄 Rolling back migration...');

    try {
      await Payment.deleteMany({ organizationId: this.organizationId });
      await PaymentDetail.deleteMany({ organizationId: this.organizationId });
      await StudentFee.deleteMany({ organizationId: this.organizationId });
      await FeeStructure.deleteMany({ organizationId: this.organizationId });
      await FeeCategory.deleteMany({ organizationId: this.organizationId });
      await BulkImportJob.deleteMany({ organizationId: this.organizationId });

      console.log('✅ Migration rolled back successfully');

    } catch (error) {
      console.error('❌ Error rolling back migration:', error);
      throw error;
    }
  }
}

// CLI execution
if (require.main === module) {
  const migration = new PaymentSystemMigration();

  const command = process.argv[2];

  switch (command) {
    case 'run':
      migration.run().then(() => process.exit(0)).catch(err => {
        console.error(err);
        process.exit(1);
      });
      break;

    case 'rollback':
      migration.rollback().then(() => process.exit(0)).catch(err => {
        console.error(err);
        process.exit(1);
      });
      break;

    default:
      console.log('Usage: node payment-system-migration.js [run|rollback]');
      process.exit(1);
  }
}

module.exports = PaymentSystemMigration;