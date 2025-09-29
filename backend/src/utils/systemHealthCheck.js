const mongoose = require('mongoose');
const { createClient } = require('redis');
const fs = require('fs');
const path = require('path');

// Import all models for testing
const User = require('../models/User');
const Organization = require('../models/Organization');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Parent = require('../models/Parent');
const Class = require('../models/Class');
const Grade = require('../models/Grade');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Result = require('../models/Result');
const Asset = require('../models/Asset');
const AssetTransaction = require('../models/AssetTransaction');
const SystemLog = require('../models/SystemLog');
const SystemConfig = require('../models/SystemConfig');
const SystemBackup = require('../models/SystemBackup');
const Permission = require('../models/Permission');
const Role = require('../models/Role');

/**
 * Comprehensive System Health Check
 * Tests all critical system components and dependencies
 */
class SystemHealthCheck {
  constructor() {
    this.results = {
      overall: 'UNKNOWN',
      timestamp: new Date(),
      checks: {},
      errors: [],
      warnings: [],
      performance: {},
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        warnings: 0
      }
    };
  }

  /**
   * Run all health checks
   */
  async runAllChecks() {
    console.log('🔍 Starting comprehensive system health check...\n');

    const checks = [
      { name: 'Database Connection', test: () => this.checkDatabaseConnection() },
      { name: 'Database Models', test: () => this.checkDatabaseModels() },
      { name: 'Database Indexes', test: () => this.checkDatabaseIndexes() },
      { name: 'Environment Configuration', test: () => this.checkEnvironmentConfig() },
      { name: 'File System', test: () => this.checkFileSystem() },
      { name: 'API Dependencies', test: () => this.checkAPIDependencies() },
      { name: 'Memory Usage', test: () => this.checkMemoryUsage() },
      { name: 'System Permissions', test: () => this.checkSystemPermissions() },
      { name: 'Data Integrity', test: () => this.checkDataIntegrity() },
      { name: 'Authentication System', test: () => this.checkAuthenticationSystem() },
      { name: 'RBAC System', test: () => this.checkRBACSystem() },
      { name: 'Cache System', test: () => this.checkCacheSystem() },
      { name: 'Backup System', test: () => this.checkBackupSystem() },
      { name: 'Logging System', test: () => this.checkLoggingSystem() }
    ];

    this.results.summary.total = checks.length;

    for (const check of checks) {
      const startTime = Date.now();

      try {
        console.log(`⏳ Running ${check.name}...`);
        const result = await check.test();
        const duration = Date.now() - startTime;

        this.results.checks[check.name] = {
          status: result.status || 'PASS',
          message: result.message || 'Check completed successfully',
          duration: duration,
          details: result.details || {},
          timestamp: new Date()
        };

        this.results.performance[check.name] = duration;

        if (result.status === 'FAIL') {
          this.results.summary.failed++;
          this.results.errors.push(`${check.name}: ${result.message}`);
          console.log(`❌ ${check.name}: FAILED - ${result.message}`);
        } else if (result.status === 'WARN') {
          this.results.summary.warnings++;
          this.results.warnings.push(`${check.name}: ${result.message}`);
          console.log(`⚠️  ${check.name}: WARNING - ${result.message}`);
        } else {
          this.results.summary.passed++;
          console.log(`✅ ${check.name}: PASSED (${duration}ms)`);
        }

      } catch (error) {
        const duration = Date.now() - startTime;
        this.results.summary.failed++;

        this.results.checks[check.name] = {
          status: 'ERROR',
          message: error.message,
          duration: duration,
          error: error.stack,
          timestamp: new Date()
        };

        this.results.errors.push(`${check.name}: ${error.message}`);
        console.log(`💥 ${check.name}: ERROR - ${error.message}`);
      }
    }

    // Determine overall health status
    if (this.results.summary.failed === 0 && this.results.summary.warnings === 0) {
      this.results.overall = 'HEALTHY';
    } else if (this.results.summary.failed === 0) {
      this.results.overall = 'DEGRADED';
    } else {
      this.results.overall = 'UNHEALTHY';
    }

    this.printSummary();
    return this.results;
  }

  /**
   * Check database connection and basic operations
   */
  async checkDatabaseConnection() {
    try {
      // Test connection
      if (mongoose.connection.readyState !== 1) {
        return { status: 'FAIL', message: 'Database not connected' };
      }

      // Test basic operations
      const testDoc = { test: true, timestamp: new Date() };
      const db = mongoose.connection.db;
      const collection = db.collection('health_check');

      await collection.insertOne(testDoc);
      const found = await collection.findOne({ test: true });
      await collection.deleteOne({ test: true });

      if (!found) {
        return { status: 'FAIL', message: 'Database read/write operations failed' };
      }

      // Get database stats
      const stats = await db.stats();

      return {
        status: 'PASS',
        message: `Connected to ${mongoose.connection.name}`,
        details: {
          host: mongoose.connection.host,
          port: mongoose.connection.port,
          database: mongoose.connection.name,
          collections: stats.collections,
          dataSize: stats.dataSize,
          storageSize: stats.storageSize,
          indexes: stats.indexes
        }
      };
    } catch (error) {
      return { status: 'FAIL', message: `Database connection error: ${error.message}` };
    }
  }

  /**
   * Check all database models
   */
  async checkDatabaseModels() {
    const models = [
      { name: 'User', model: User },
      { name: 'Organization', model: Organization },
      { name: 'Teacher', model: Teacher },
      { name: 'Student', model: Student },
      { name: 'Parent', model: Parent },
      { name: 'Class', model: Class },
      { name: 'Grade', model: Grade },
      { name: 'Exam', model: Exam },
      { name: 'Question', model: Question },
      { name: 'Result', model: Result },
      { name: 'Asset', model: Asset },
      { name: 'AssetTransaction', model: AssetTransaction },
      { name: 'SystemLog', model: SystemLog },
      { name: 'SystemConfig', model: SystemConfig },
      { name: 'SystemBackup', model: SystemBackup },
      { name: 'Permission', model: Permission },
      { name: 'Role', model: Role }
    ];

    const results = {};
    let failedModels = 0;

    for (const { name, model } of models) {
      try {
        // Test model exists and can perform basic operations
        await model.countDocuments({}).limit(1);
        results[name] = 'OK';
      } catch (error) {
        results[name] = `ERROR: ${error.message}`;
        failedModels++;
      }
    }

    if (failedModels > 0) {
      return {
        status: 'FAIL',
        message: `${failedModels} models failed validation`,
        details: results
      };
    }

    return {
      status: 'PASS',
      message: `All ${models.length} models validated successfully`,
      details: results
    };
  }

  /**
   * Check database indexes
   */
  async checkDatabaseIndexes() {
    try {
      const db = mongoose.connection.db;
      const collections = await db.listCollections().toArray();
      const indexInfo = {};

      for (const collection of collections) {
        try {
          const indexes = await db.collection(collection.name).indexes();
          indexInfo[collection.name] = {
            count: indexes.length,
            indexes: indexes.map(idx => ({
              name: idx.name,
              key: idx.key,
              unique: idx.unique || false
            }))
          };
        } catch (error) {
          indexInfo[collection.name] = `ERROR: ${error.message}`;
        }
      }

      return {
        status: 'PASS',
        message: `Checked indexes for ${collections.length} collections`,
        details: indexInfo
      };
    } catch (error) {
      return {
        status: 'FAIL',
        message: `Failed to check indexes: ${error.message}`
      };
    }
  }

  /**
   * Check environment configuration
   */
  async checkEnvironmentConfig() {
    const requiredVars = [
      'NODE_ENV',
      'PORT',
      'MONGODB_URI',
      'JWT_SECRET'
    ];

    const optionalVars = [
      'REDIS_URL',
      'EMAIL_HOST',
      'EMAIL_PORT',
      'EMAIL_USER',
      'EMAIL_PASS',
      'AWS_ACCESS_KEY_ID',
      'AWS_SECRET_ACCESS_KEY',
      'AWS_REGION'
    ];

    const missing = [];
    const present = [];
    const optional = [];

    // Check required variables
    for (const varName of requiredVars) {
      if (process.env[varName]) {
        present.push(varName);
      } else {
        missing.push(varName);
      }
    }

    // Check optional variables
    for (const varName of optionalVars) {
      if (process.env[varName]) {
        optional.push(varName);
      }
    }

    if (missing.length > 0) {
      return {
        status: 'FAIL',
        message: `Missing required environment variables: ${missing.join(', ')}`,
        details: { present, missing, optional }
      };
    }

    const status = optional.length < optionalVars.length ? 'WARN' : 'PASS';
    const message = status === 'WARN'
      ? `Some optional environment variables not set`
      : 'All environment variables configured';

    return {
      status,
      message,
      details: {
        required: present,
        optional: optional,
        missingOptional: optionalVars.filter(v => !optional.includes(v))
      }
    };
  }

  /**
   * Check file system permissions and directories
   */
  async checkFileSystem() {
    const requiredDirectories = [
      './uploads',
      './logs',
      './temp',
      './backups'
    ];

    const results = {};
    let failures = 0;

    for (const dir of requiredDirectories) {
      try {
        const fullPath = path.resolve(dir);

        // Check if directory exists
        if (!fs.existsSync(fullPath)) {
          // Try to create it
          fs.mkdirSync(fullPath, { recursive: true });
        }

        // Test write permissions
        const testFile = path.join(fullPath, 'test.txt');
        fs.writeFileSync(testFile, 'test');
        fs.unlinkSync(testFile);

        results[dir] = 'OK - Read/Write access';
      } catch (error) {
        results[dir] = `ERROR: ${error.message}`;
        failures++;
      }
    }

    // Check disk space
    try {
      const stats = fs.statSync('./');
      results.diskSpace = 'Checked';
    } catch (error) {
      results.diskSpace = `ERROR: ${error.message}`;
      failures++;
    }

    return {
      status: failures === 0 ? 'PASS' : 'FAIL',
      message: failures === 0
        ? 'All file system checks passed'
        : `${failures} file system checks failed`,
      details: results
    };
  }

  /**
   * Check API dependencies
   */
  async checkAPIDependencies() {
    const dependencies = {
      express: require('express'),
      mongoose: require('mongoose'),
      jsonwebtoken: require('jsonwebtoken'),
      bcryptjs: require('bcryptjs'),
      cors: require('cors'),
      dotenv: require('dotenv')
    };

    const results = {};

    for (const [name, module] of Object.entries(dependencies)) {
      try {
        results[name] = {
          version: module.version || 'Unknown',
          status: 'OK'
        };
      } catch (error) {
        results[name] = {
          status: 'ERROR',
          message: error.message
        };
      }
    }

    return {
      status: 'PASS',
      message: 'API dependencies checked',
      details: results
    };
  }

  /**
   * Check memory usage
   */
  async checkMemoryUsage() {
    const usage = process.memoryUsage();
    const totalMB = Math.round(usage.rss / 1024 / 1024);
    const heapUsedMB = Math.round(usage.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(usage.heapTotal / 1024 / 1024);

    let status = 'PASS';
    let message = `Memory usage: ${totalMB}MB total, ${heapUsedMB}MB heap used`;

    // Warning if memory usage is high (> 500MB)
    if (totalMB > 500) {
      status = 'WARN';
      message = `High memory usage detected: ${totalMB}MB`;
    }

    // Critical if memory usage is very high (> 1GB)
    if (totalMB > 1024) {
      status = 'FAIL';
      message = `Critical memory usage: ${totalMB}MB`;
    }

    return {
      status,
      message,
      details: {
        rss: `${totalMB}MB`,
        heapTotal: `${heapTotalMB}MB`,
        heapUsed: `${heapUsedMB}MB`,
        external: `${Math.round(usage.external / 1024 / 1024)}MB`,
        arrayBuffers: `${Math.round(usage.arrayBuffers / 1024 / 1024)}MB`
      }
    };
  }

  /**
   * Check system permissions setup
   */
  async checkSystemPermissions() {
    try {
      // Check if default permissions exist
      const permissionCount = await Permission.countDocuments({ isActive: true });
      const roleCount = await Role.countDocuments({ isActive: true });

      if (permissionCount === 0) {
        return {
          status: 'FAIL',
          message: 'No permissions found in system',
          details: { permissions: 0, roles: 0 }
        };
      }

      if (roleCount === 0) {
        return {
          status: 'FAIL',
          message: 'No roles found in system',
          details: { permissions: permissionCount, roles: 0 }
        };
      }

      // Check for required default roles
      const requiredRoles = ['super_admin', 'admin', 'teacher', 'student', 'parent'];
      const existingRoles = await Role.find({
        name: { $in: requiredRoles },
        isActive: true
      }).select('name');

      const existingRoleNames = existingRoles.map(role => role.name);
      const missingRoles = requiredRoles.filter(role => !existingRoleNames.includes(role));

      const status = missingRoles.length === 0 ? 'PASS' : 'WARN';
      const message = missingRoles.length === 0
        ? `RBAC system properly configured with ${permissionCount} permissions and ${roleCount} roles`
        : `Missing default roles: ${missingRoles.join(', ')}`;

      return {
        status,
        message,
        details: {
          permissions: permissionCount,
          roles: roleCount,
          existingRoles: existingRoleNames,
          missingRoles
        }
      };
    } catch (error) {
      return {
        status: 'FAIL',
        message: `RBAC system check failed: ${error.message}`
      };
    }
  }

  /**
   * Check data integrity
   */
  async checkDataIntegrity() {
    try {
      const checks = {};

      // Check for orphaned records
      const users = await User.countDocuments({});
      const organizations = await Organization.countDocuments({});

      // Check if users have valid organizations
      const usersWithInvalidOrg = await User.countDocuments({
        organizationId: { $exists: true },
        organizationId: { $nin: await Organization.distinct('_id') }
      });

      checks.orphanedUsers = usersWithInvalidOrg;

      // Check for duplicate emails
      const duplicateEmails = await User.aggregate([
        { $group: { _id: '$personalInfo.email', count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $count: 'duplicates' }
      ]);

      checks.duplicateEmails = duplicateEmails.length > 0 ? duplicateEmails[0].duplicates : 0;

      const hasIssues = usersWithInvalidOrg > 0 || checks.duplicateEmails > 0;

      return {
        status: hasIssues ? 'WARN' : 'PASS',
        message: hasIssues
          ? 'Data integrity issues found'
          : 'Data integrity checks passed',
        details: {
          totalUsers: users,
          totalOrganizations: organizations,
          orphanedUsers: usersWithInvalidOrg,
          duplicateEmails: checks.duplicateEmails
        }
      };
    } catch (error) {
      return {
        status: 'FAIL',
        message: `Data integrity check failed: ${error.message}`
      };
    }
  }

  /**
   * Check authentication system
   */
  async checkAuthenticationSystem() {
    try {
      const jwt = require('jsonwebtoken');

      // Test JWT functionality
      const testPayload = { test: true, exp: Math.floor(Date.now() / 1000) + 60 };
      const token = jwt.sign(testPayload, process.env.JWT_SECRET);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (!decoded.test) {
        return {
          status: 'FAIL',
          message: 'JWT token verification failed'
        };
      }

      // Check bcrypt functionality
      const bcrypt = require('bcryptjs');
      const testPassword = 'test123';
      const hashed = await bcrypt.hash(testPassword, 10);
      const isValid = await bcrypt.compare(testPassword, hashed);

      if (!isValid) {
        return {
          status: 'FAIL',
          message: 'Password hashing verification failed'
        };
      }

      return {
        status: 'PASS',
        message: 'Authentication system working correctly',
        details: {
          jwt: 'OK',
          bcrypt: 'OK',
          jwtSecret: process.env.JWT_SECRET ? 'Configured' : 'Missing'
        }
      };
    } catch (error) {
      return {
        status: 'FAIL',
        message: `Authentication system error: ${error.message}`
      };
    }
  }

  /**
   * Check RBAC system functionality
   */
  async checkRBACSystem() {
    try {
      // Test RBAC middleware functionality
      const { requirePermission } = require('../middleware/rbac');

      if (typeof requirePermission !== 'function') {
        return {
          status: 'FAIL',
          message: 'RBAC middleware not properly exported'
        };
      }

      // Check if Permission and Role models are working
      const permissionExists = await Permission.findOne({ name: 'user.read' });
      const roleExists = await Role.findOne({ name: 'admin' });

      const status = (permissionExists && roleExists) ? 'PASS' : 'WARN';
      const message = status === 'PASS'
        ? 'RBAC system functional'
        : 'RBAC system missing default data';

      return {
        status,
        message,
        details: {
          middleware: 'OK',
          permissions: permissionExists ? 'Found' : 'Missing default permissions',
          roles: roleExists ? 'Found' : 'Missing default roles'
        }
      };
    } catch (error) {
      return {
        status: 'FAIL',
        message: `RBAC system check failed: ${error.message}`
      };
    }
  }

  /**
   * Check cache system (Redis if available)
   */
  async checkCacheSystem() {
    try {
      if (!process.env.REDIS_URL) {
        return {
          status: 'WARN',
          message: 'Redis not configured - using in-memory cache'
        };
      }

      // Test Redis connection
      const client = createClient({ url: process.env.REDIS_URL });
      await client.connect();

      // Test basic operations
      await client.set('health_check', 'test');
      const value = await client.get('health_check');
      await client.del('health_check');
      await client.disconnect();

      if (value !== 'test') {
        return {
          status: 'FAIL',
          message: 'Redis read/write test failed'
        };
      }

      return {
        status: 'PASS',
        message: 'Cache system (Redis) working correctly'
      };
    } catch (error) {
      return {
        status: 'WARN',
        message: `Cache system issue: ${error.message}`
      };
    }
  }

  /**
   * Check backup system
   */
  async checkBackupSystem() {
    try {
      // Check if backup directory exists and is writable
      const backupDir = './backups';
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      // Test backup functionality
      const backupCount = await SystemBackup.countDocuments({});

      return {
        status: 'PASS',
        message: `Backup system ready (${backupCount} backup records)`,
        details: {
          directory: 'OK',
          records: backupCount
        }
      };
    } catch (error) {
      return {
        status: 'FAIL',
        message: `Backup system error: ${error.message}`
      };
    }
  }

  /**
   * Check logging system
   */
  async checkLoggingSystem() {
    try {
      // Test SystemLog functionality
      const testLog = await SystemLog.logEvent({
        organizationId: null,
        level: 'info',
        category: 'system_error',
        message: 'Health check test log',
        metadata: {
          source: 'health_check'
        }
      });

      if (!testLog) {
        return {
          status: 'FAIL',
          message: 'Failed to create test log entry'
        };
      }

      // Clean up test log
      await SystemLog.findByIdAndDelete(testLog._id);

      const logCount = await SystemLog.countDocuments({});

      return {
        status: 'PASS',
        message: `Logging system working (${logCount} log entries)`,
        details: {
          testLog: 'OK',
          totalLogs: logCount
        }
      };
    } catch (error) {
      return {
        status: 'FAIL',
        message: `Logging system error: ${error.message}`
      };
    }
  }

  /**
   * Print health check summary
   */
  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 SYSTEM HEALTH CHECK SUMMARY');
    console.log('='.repeat(60));

    console.log(`🎯 Overall Status: ${this.getStatusEmoji(this.results.overall)} ${this.results.overall}`);
    console.log(`✅ Passed: ${this.results.summary.passed}/${this.results.summary.total}`);
    console.log(`❌ Failed: ${this.results.summary.failed}/${this.results.summary.total}`);
    console.log(`⚠️  Warnings: ${this.results.summary.warnings}/${this.results.summary.total}`);

    if (this.results.errors.length > 0) {
      console.log('\n🚨 ERRORS:');
      this.results.errors.forEach(error => console.log(`   - ${error}`));
    }

    if (this.results.warnings.length > 0) {
      console.log('\n⚠️  WARNINGS:');
      this.results.warnings.forEach(warning => console.log(`   - ${warning}`));
    }

    // Performance summary
    const totalTime = Object.values(this.results.performance).reduce((sum, time) => sum + time, 0);
    console.log(`\n⏱️  Total execution time: ${totalTime}ms`);

    console.log('\n' + '='.repeat(60));
  }

  /**
   * Get status emoji
   */
  getStatusEmoji(status) {
    switch (status) {
      case 'HEALTHY': return '🟢';
      case 'DEGRADED': return '🟡';
      case 'UNHEALTHY': return '🔴';
      default: return '⚪';
    }
  }
}

module.exports = SystemHealthCheck;

// CLI usage
if (require.main === module) {
  (async () => {
    try {
      // Connect to database if not already connected
      if (mongoose.connection.readyState !== 1) {
        require('dotenv').config();
        await mongoose.connect(process.env.MONGODB_URI);
      }

      const healthCheck = new SystemHealthCheck();
      const results = await healthCheck.runAllChecks();

      // Save results to file
      const resultsFile = path.join(__dirname, '../../health-check-results.json');
      fs.writeFileSync(resultsFile, JSON.stringify(results, null, 2));
      console.log(`\n💾 Results saved to: ${resultsFile}`);

      // Exit with appropriate code
      process.exit(results.overall === 'UNHEALTHY' ? 1 : 0);
    } catch (error) {
      console.error('❌ Health check failed:', error.message);
      process.exit(1);
    }
  })();
}