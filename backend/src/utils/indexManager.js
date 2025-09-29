const mongoose = require('mongoose');
const logger = require('./logger');

class IndexManager {
  constructor() {
    this.indexes = {
      // User collection indexes
      users: [
        { fields: { userId: 1 }, options: { unique: true, background: true } },
        { fields: { uniqueId: 1 }, options: { unique: true, background: true } },
        { fields: { 'personalInfo.email': 1, organizationId: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, role: 1, status: 1 }, options: { background: true } },
        { fields: { organizationId: 1, branchIds: 1 }, options: { background: true } },
        { fields: { organizationId: 1, isActive: 1 }, options: { background: true } },
        { fields: { 'invitationInfo.inviteToken': 1 }, options: { sparse: true, background: true } },
        { fields: { lastLogin: -1 }, options: { background: true } },
        { fields: { createdAt: -1 }, options: { background: true } },
        // Text search index
        { fields: { '$**': 'text' }, options: { background: true, name: 'user_text_search' } },
        // Compound index for authentication
        { fields: { 'personalInfo.email': 1, 'credentials.password': 1 }, options: { background: true } }
      ],

      // Organization collection indexes
      organizations: [
        { fields: { organizationId: 1 }, options: { unique: true, background: true } },
        { fields: { 'branches.branchId': 1 }, options: { background: true } },
        { fields: { 'subscription.status': 1, 'subscription.expiryDate': 1 }, options: { background: true } },
        { fields: { createdBy: 1 }, options: { background: true } },
        { fields: { isActive: 1 }, options: { background: true } },
        { fields: { createdAt: -1 }, options: { background: true } },
        // Compound index for subscription queries
        { fields: { 'subscription.plan': 1, 'subscription.status': 1 }, options: { background: true } }
      ],

      // Student collection indexes
      students: [
        { fields: { studentId: 1 }, options: { unique: true, background: true } },
        { fields: { userId: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, currentGrade: 1, currentSection: 1 }, options: { background: true } },
        { fields: { organizationId: 1, branchId: 1 }, options: { background: true } },
        { fields: { organizationId: 1, status: 1 }, options: { background: true } },
        { fields: { organizationId: 1, admissionDate: -1 }, options: { background: true } },
        { fields: { 'guardianInfo.primaryGuardian.email': 1 }, options: { sparse: true, background: true } },
        { fields: { 'guardianInfo.primaryGuardian.phone': 1 }, options: { sparse: true, background: true } },
        // Compound index for class queries
        { fields: { organizationId: 1, branchId: 1, currentGrade: 1, currentSection: 1 }, options: { background: true } },
        // Text search for student data
        { fields: { '$**': 'text' }, options: { background: true, name: 'student_text_search' } }
      ],

      // Role collection indexes
      roles: [
        { fields: { organizationId: 1, name: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, category: 1, isActive: 1 }, options: { background: true } },
        { fields: { organizationId: 1, level: 1 }, options: { background: true } },
        { fields: { isDefault: 1, isActive: 1 }, options: { background: true } },
        { fields: { 'metadata.createdAt': -1 }, options: { background: true } }
      ],

      // Permission collection indexes
      permissions: [
        { fields: { name: 1 }, options: { unique: true, background: true } },
        { fields: { module: 1, resource: 1 }, options: { background: true } },
        { fields: { category: 1, isActive: 1 }, options: { background: true } },
        { fields: { isSystemLevel: 1 }, options: { background: true } }
      ],

      // Fee collection indexes
      fees: [
        { fields: { studentId: 1, organizationId: 1 }, options: { background: true } },
        { fields: { organizationId: 1, academicYear: 1, term: 1 }, options: { background: true } },
        { fields: { organizationId: 1, paymentStatus: 1 }, options: { background: true } },
        { fields: { organizationId: 1, dueDate: 1 }, options: { background: true } },
        { fields: { createdAt: -1 }, options: { background: true } }
      ],

      // Payment collection indexes
      payments: [
        { fields: { paymentId: 1 }, options: { unique: true, background: true } },
        { fields: { studentId: 1, organizationId: 1 }, options: { background: true } },
        { fields: { organizationId: 1, status: 1 }, options: { background: true } },
        { fields: { organizationId: 1, paymentDate: -1 }, options: { background: true } },
        { fields: { organizationId: 1, method: 1 }, options: { background: true } }
      ],

      // Attendance collection indexes
      attendances: [
        { fields: { studentId: 1, date: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, date: -1 }, options: { background: true } },
        { fields: { organizationId: 1, classId: 1, date: -1 }, options: { background: true } },
        { fields: { organizationId: 1, status: 1, date: -1 }, options: { background: true } }
      ],

      // Grade collection indexes
      grades: [
        { fields: { studentId: 1, subjectId: 1, examId: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, academicYear: 1, term: 1 }, options: { background: true } },
        { fields: { organizationId: 1, examId: 1 }, options: { background: true } },
        { fields: { studentId: 1, academicYear: 1 }, options: { background: true } }
      ],

      // Exam collection indexes
      exams: [
        { fields: { examId: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, academicYear: 1, term: 1 }, options: { background: true } },
        { fields: { organizationId: 1, gradeLevel: 1 }, options: { background: true } },
        { fields: { organizationId: 1, startDate: 1 }, options: { background: true } },
        { fields: { organizationId: 1, status: 1 }, options: { background: true } }
      ],

      // Teacher collection indexes
      teachers: [
        { fields: { teacherId: 1 }, options: { unique: true, background: true } },
        { fields: { userId: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, department: 1 }, options: { background: true } },
        { fields: { organizationId: 1, subjects: 1 }, options: { background: true } },
        { fields: { organizationId: 1, status: 1 }, options: { background: true } }
      ],

      // Class collection indexes
      classes: [
        { fields: { classId: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, gradeLevel: 1, section: 1 }, options: { unique: true, background: true } },
        { fields: { organizationId: 1, classTeacher: 1 }, options: { background: true } },
        { fields: { organizationId: 1, academicYear: 1 }, options: { background: true } }
      ],

      // Notification collection indexes
      notifications: [
        { fields: { userId: 1, createdAt: -1 }, options: { background: true } },
        { fields: { organizationId: 1, type: 1 }, options: { background: true } },
        { fields: { userId: 1, isRead: 1 }, options: { background: true } },
        { fields: { createdAt: 1 }, options: { expireAfterSeconds: 2592000, background: true } } // 30 days TTL
      ],

      // SystemLog collection indexes
      systemlogs: [
        { fields: { organizationId: 1, timestamp: -1 }, options: { background: true } },
        { fields: { level: 1, timestamp: -1 }, options: { background: true } },
        { fields: { userId: 1, timestamp: -1 }, options: { background: true } },
        { fields: { timestamp: 1 }, options: { expireAfterSeconds: 604800, background: true } } // 7 days TTL
      ]
    };

    this.indexStats = new Map();
  }

  // Create all indexes
  async createAllIndexes() {
    logger.info('Starting index creation for all collections...');
    const results = {};

    for (const [collectionName, indexes] of Object.entries(this.indexes)) {
      results[collectionName] = await this.createCollectionIndexes(collectionName, indexes);
    }

    logger.info('Index creation completed', results);
    return results;
  }

  // Create indexes for a specific collection
  async createCollectionIndexes(collectionName, indexes) {
    try {
      const collection = mongoose.connection.collection(collectionName);

      if (!collection) {
        logger.warn(`Collection ${collectionName} not found`);
        return { success: false, message: 'Collection not found' };
      }

      const created = [];
      const existing = [];
      const failed = [];

      // Get existing indexes
      const existingIndexes = await collection.indexes();
      const existingIndexMap = new Map(
        existingIndexes.map(idx => [JSON.stringify(idx.key), idx])
      );

      for (const index of indexes) {
        const indexKey = JSON.stringify(index.fields);

        // Check if index already exists
        if (existingIndexMap.has(indexKey)) {
          existing.push(index.options?.name || indexKey);
          continue;
        }

        try {
          // Create the index
          const indexName = await collection.createIndex(index.fields, {
            ...index.options,
            background: true // Always create in background
          });

          created.push(indexName);
          logger.info(`Index created: ${collectionName}.${indexName}`);

        } catch (error) {
          failed.push({
            index: index.options?.name || indexKey,
            error: error.message
          });
          logger.error(`Failed to create index on ${collectionName}:`, error);
        }
      }

      return {
        success: true,
        created: created.length,
        existing: existing.length,
        failed: failed.length,
        details: { created, existing, failed }
      };

    } catch (error) {
      logger.error(`Error creating indexes for ${collectionName}:`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Analyze index usage
  async analyzeIndexUsage(collectionName) {
    try {
      const collection = mongoose.connection.collection(collectionName);

      if (!collection) {
        return { error: 'Collection not found' };
      }

      // Get index statistics
      const stats = await collection.aggregate([
        { $indexStats: {} }
      ]).toArray();

      const indexUsage = stats.map(stat => ({
        name: stat.name,
        key: stat.key,
        operations: stat.accesses?.ops || 0,
        since: stat.accesses?.since || null,
        size: stat.storageSize || 0,
        usage: this.calculateIndexEfficiency(stat)
      }));

      // Sort by usage
      indexUsage.sort((a, b) => b.operations - a.operations);

      // Identify unused indexes
      const unusedIndexes = indexUsage.filter(idx => idx.operations === 0 && idx.name !== '_id_');

      return {
        total: indexUsage.length,
        used: indexUsage.filter(idx => idx.operations > 0).length,
        unused: unusedIndexes.length,
        indexes: indexUsage,
        recommendations: this.generateIndexRecommendations(indexUsage, collectionName)
      };

    } catch (error) {
      logger.error(`Error analyzing index usage for ${collectionName}:`, error);
      return { error: error.message };
    }
  }

  // Calculate index efficiency
  calculateIndexEfficiency(indexStat) {
    if (!indexStat.accesses) return 'unknown';

    const ops = indexStat.accesses.ops || 0;
    const since = indexStat.accesses.since;

    if (!since || ops === 0) return 'unused';

    const daysActive = (Date.now() - new Date(since)) / (1000 * 60 * 60 * 24);
    const opsPerDay = ops / daysActive;

    if (opsPerDay > 1000) return 'high';
    if (opsPerDay > 100) return 'medium';
    if (opsPerDay > 10) return 'low';
    return 'very_low';
  }

  // Generate index recommendations
  generateIndexRecommendations(indexUsage, collectionName) {
    const recommendations = [];

    // Check for unused indexes
    const unusedIndexes = indexUsage.filter(idx =>
      idx.operations === 0 &&
      idx.name !== '_id_' &&
      !idx.name.includes('unique')
    );

    if (unusedIndexes.length > 0) {
      recommendations.push({
        type: 'remove_unused',
        severity: 'low',
        message: `Found ${unusedIndexes.length} unused indexes that could be removed`,
        indexes: unusedIndexes.map(idx => idx.name)
      });
    }

    // Check for redundant indexes
    const redundantIndexes = this.findRedundantIndexes(indexUsage);
    if (redundantIndexes.length > 0) {
      recommendations.push({
        type: 'remove_redundant',
        severity: 'medium',
        message: 'Found redundant indexes that could be consolidated',
        indexes: redundantIndexes
      });
    }

    // Check for missing indexes based on collection
    const missingIndexes = this.checkMissingIndexes(collectionName, indexUsage);
    if (missingIndexes.length > 0) {
      recommendations.push({
        type: 'add_missing',
        severity: 'high',
        message: 'Recommended indexes are missing',
        indexes: missingIndexes
      });
    }

    return recommendations;
  }

  // Find redundant indexes
  findRedundantIndexes(indexUsage) {
    const redundant = [];
    const indexKeys = indexUsage.map(idx => ({
      name: idx.name,
      keys: Object.keys(idx.key || {})
    }));

    for (let i = 0; i < indexKeys.length; i++) {
      for (let j = i + 1; j < indexKeys.length; j++) {
        const keys1 = indexKeys[i].keys;
        const keys2 = indexKeys[j].keys;

        // Check if one index is a prefix of another
        if (this.isPrefixIndex(keys1, keys2)) {
          redundant.push({
            redundant: indexKeys[i].name,
            coveredBy: indexKeys[j].name
          });
        } else if (this.isPrefixIndex(keys2, keys1)) {
          redundant.push({
            redundant: indexKeys[j].name,
            coveredBy: indexKeys[i].name
          });
        }
      }
    }

    return redundant;
  }

  // Check if one index is a prefix of another
  isPrefixIndex(keys1, keys2) {
    if (keys1.length >= keys2.length) return false;

    for (let i = 0; i < keys1.length; i++) {
      if (keys1[i] !== keys2[i]) return false;
    }

    return true;
  }

  // Check for missing indexes
  checkMissingIndexes(collectionName, currentIndexes) {
    const recommendedIndexes = this.indexes[collectionName] || [];
    const currentIndexKeys = new Set(
      currentIndexes.map(idx => JSON.stringify(idx.key))
    );

    const missing = [];

    for (const recommended of recommendedIndexes) {
      const indexKey = JSON.stringify(recommended.fields);

      if (!currentIndexKeys.has(indexKey)) {
        missing.push({
          fields: recommended.fields,
          reason: recommended.options?.name || 'Performance optimization'
        });
      }
    }

    return missing;
  }

  // Rebuild indexes for a collection
  async rebuildIndexes(collectionName) {
    try {
      logger.info(`Rebuilding indexes for ${collectionName}...`);

      const collection = mongoose.connection.collection(collectionName);

      if (!collection) {
        return { success: false, error: 'Collection not found' };
      }

      // Drop all non-_id indexes
      const existingIndexes = await collection.indexes();

      for (const index of existingIndexes) {
        if (index.name !== '_id_') {
          try {
            await collection.dropIndex(index.name);
            logger.info(`Dropped index: ${collectionName}.${index.name}`);
          } catch (error) {
            logger.error(`Failed to drop index ${index.name}:`, error);
          }
        }
      }

      // Recreate indexes
      const result = await this.createCollectionIndexes(
        collectionName,
        this.indexes[collectionName] || []
      );

      logger.info(`Index rebuild completed for ${collectionName}`);
      return result;

    } catch (error) {
      logger.error(`Error rebuilding indexes for ${collectionName}:`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Validate all indexes
  async validateIndexes() {
    const results = {};

    for (const collectionName of Object.keys(this.indexes)) {
      try {
        const collection = mongoose.connection.collection(collectionName);

        if (!collection) {
          results[collectionName] = { valid: false, error: 'Collection not found' };
          continue;
        }

        // Validate indexes
        const validation = await collection.validate({ full: true });

        results[collectionName] = {
          valid: validation.valid,
          errors: validation.errors || [],
          warnings: validation.warnings || []
        };

      } catch (error) {
        results[collectionName] = {
          valid: false,
          error: error.message
        };
      }
    }

    return results;
  }

  // Get index statistics for all collections
  async getAllIndexStats() {
    const stats = {};

    for (const collectionName of Object.keys(this.indexes)) {
      stats[collectionName] = await this.getCollectionIndexStats(collectionName);
    }

    return stats;
  }

  // Get index statistics for a specific collection
  async getCollectionIndexStats(collectionName) {
    try {
      const collection = mongoose.connection.collection(collectionName);

      if (!collection) {
        return { error: 'Collection not found' };
      }

      // Get collection stats
      const collStats = await collection.stats();

      // Get index information
      const indexes = await collection.indexes();

      return {
        collection: collectionName,
        documentCount: collStats.count || 0,
        collectionSize: collStats.size || 0,
        totalIndexSize: collStats.totalIndexSize || 0,
        indexCount: indexes.length,
        indexes: indexes.map(idx => ({
          name: idx.name,
          key: idx.key,
          unique: idx.unique || false,
          sparse: idx.sparse || false,
          partial: idx.partialFilterExpression || null
        })),
        avgDocumentSize: collStats.avgObjSize || 0,
        storageSize: collStats.storageSize || 0
      };

    } catch (error) {
      logger.error(`Error getting index stats for ${collectionName}:`, error);
      return { error: error.message };
    }
  }

  // Monitor index performance
  async monitorIndexPerformance() {
    const performance = {};

    for (const collectionName of Object.keys(this.indexes)) {
      try {
        const collection = mongoose.connection.collection(collectionName);

        if (!collection) continue;

        // Sample query to test index performance
        const sampleQuery = this.getSampleQuery(collectionName);

        if (sampleQuery) {
          const startTime = Date.now();
          const explained = await collection.find(sampleQuery).explain('executionStats');
          const duration = Date.now() - startTime;

          performance[collectionName] = {
            queryTime: duration,
            indexUsed: explained.executionStats?.executionStages?.indexName || 'COLLSCAN',
            docsExamined: explained.executionStats?.totalDocsExamined || 0,
            docsReturned: explained.executionStats?.nReturned || 0,
            efficiency: explained.executionStats?.nReturned /
                       (explained.executionStats?.totalDocsExamined || 1)
          };
        }

      } catch (error) {
        performance[collectionName] = { error: error.message };
      }
    }

    return performance;
  }

  // Get sample query for testing
  getSampleQuery(collectionName) {
    const sampleQueries = {
      users: { organizationId: 'test', role: 'student' },
      students: { organizationId: 'test', currentGrade: 'Grade 10' },
      payments: { organizationId: 'test', status: 'completed' },
      attendances: { organizationId: 'test', date: new Date() }
    };

    return sampleQueries[collectionName] || null;
  }

  // Generate index report
  async generateIndexReport() {
    const report = {
      timestamp: new Date(),
      summary: {
        totalCollections: Object.keys(this.indexes).length,
        totalIndexes: 0,
        totalIndexSize: 0,
        recommendations: []
      },
      collections: {}
    };

    for (const collectionName of Object.keys(this.indexes)) {
      const stats = await this.getCollectionIndexStats(collectionName);
      const usage = await this.analyzeIndexUsage(collectionName);

      report.collections[collectionName] = {
        stats,
        usage,
        health: this.calculateIndexHealth(stats, usage)
      };

      // Update summary
      report.summary.totalIndexes += stats.indexCount || 0;
      report.summary.totalIndexSize += stats.totalIndexSize || 0;

      // Collect recommendations
      if (usage.recommendations) {
        report.summary.recommendations.push(...usage.recommendations);
      }
    }

    return report;
  }

  // Calculate index health score
  calculateIndexHealth(stats, usage) {
    let score = 100;
    const issues = [];

    // Check for too many indexes
    if (stats.indexCount > 10) {
      score -= 10;
      issues.push('Too many indexes');
    }

    // Check for unused indexes
    if (usage.unused > 2) {
      score -= usage.unused * 5;
      issues.push(`${usage.unused} unused indexes`);
    }

    // Check index size ratio
    const indexRatio = stats.totalIndexSize / (stats.collectionSize || 1);
    if (indexRatio > 0.5) {
      score -= 20;
      issues.push('Index size too large relative to collection');
    }

    return {
      score: Math.max(0, score),
      status: score >= 80 ? 'healthy' : score >= 60 ? 'warning' : 'critical',
      issues
    };
  }
}

// Export singleton instance
module.exports = new IndexManager();