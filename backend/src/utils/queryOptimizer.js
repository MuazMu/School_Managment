const mongoose = require('mongoose');
const logger = require('./logger');
const cacheConfig = require('../config/cache.config');

class QueryOptimizer {
  constructor() {
    this.queryMetrics = new Map();
    this.slowQueryThreshold = parseInt(process.env.SLOW_QUERY_MS) || 100;
    this.indexSuggestions = new Map();
  }

  // Optimize query with caching and performance enhancements
  async optimizedFind(model, query, options = {}) {
    const startTime = Date.now();
    const queryHash = this.hashQuery(model.modelName, query, options);

    // Check cache first
    if (options.cache !== false) {
      const cacheKey = `query:${model.modelName}:${queryHash}`;
      const cached = await cacheConfig.get(cacheKey);

      if (cached) {
        logger.debug(`Query cache hit for ${model.modelName}`);
        return cached;
      }
    }

    // Build optimized query
    let optimizedQuery = model.find(query);

    // Apply lean() for better performance (unless virtuals needed)
    if (options.lean !== false && !options.virtuals) {
      optimizedQuery = optimizedQuery.lean();
    }

    // Apply field selection for projection optimization
    if (options.select) {
      optimizedQuery = optimizedQuery.select(options.select);
    } else if (options.exclude) {
      const excludeFields = options.exclude.split(' ').map(f => `-${f}`).join(' ');
      optimizedQuery = optimizedQuery.select(excludeFields);
    }

    // Apply sorting with index hints
    if (options.sort) {
      optimizedQuery = optimizedQuery.sort(options.sort);

      // Suggest compound index if sorting on multiple fields
      const sortFields = Object.keys(options.sort);
      if (sortFields.length > 1) {
        this.suggestIndex(model.modelName, sortFields, 'compound_sort');
      }
    }

    // Apply pagination efficiently
    if (options.page && options.limit) {
      const skip = (options.page - 1) * options.limit;
      optimizedQuery = optimizedQuery.skip(skip).limit(options.limit);

      // Use cursor for large datasets
      if (skip > 10000 && options.useCursor) {
        return this.cursorPagination(model, query, options);
      }
    } else if (options.limit) {
      optimizedQuery = optimizedQuery.limit(options.limit);
    }

    // Apply population with specific field selection
    if (options.populate) {
      const populateOptions = this.optimizePopulation(options.populate);
      populateOptions.forEach(pop => {
        optimizedQuery = optimizedQuery.populate(pop);
      });
    }

    // Add read preference for scaling
    if (options.readPreference) {
      optimizedQuery = optimizedQuery.read(options.readPreference);
    }

    // Apply query hints if indexes are known
    if (options.hint) {
      optimizedQuery = optimizedQuery.hint(options.hint);
    }

    // Execute query with timeout
    const timeout = options.timeout || 30000;
    optimizedQuery = optimizedQuery.maxTimeMS(timeout);

    try {
      const result = await optimizedQuery.exec();
      const duration = Date.now() - startTime;

      // Track query performance
      this.trackQueryPerformance(model.modelName, query, duration, result.length);

      // Cache result if query was slow but successful
      if (options.cache !== false && duration > 50) {
        const cacheTTL = options.cacheTTL || 300;
        const cacheKey = `query:${model.modelName}:${queryHash}`;
        await cacheConfig.set(cacheKey, result, cacheTTL);
      }

      // Log slow queries
      if (duration > this.slowQueryThreshold) {
        logger.warn('Slow query detected:', {
          model: model.modelName,
          duration: `${duration}ms`,
          query: JSON.stringify(query),
          resultCount: result.length
        });

        // Analyze slow query
        await this.analyzeSlowQuery(model, query, options);
      }

      return result;

    } catch (error) {
      logger.error('Query execution error:', {
        model: model.modelName,
        query: JSON.stringify(query),
        error: error.message
      });
      throw error;
    }
  }

  // Optimized aggregation pipeline
  async optimizedAggregate(model, pipeline, options = {}) {
    const startTime = Date.now();
    const pipelineHash = this.hashQuery(model.modelName, pipeline, options);

    // Check cache first
    if (options.cache !== false) {
      const cacheKey = `aggregate:${model.modelName}:${pipelineHash}`;
      const cached = await cacheConfig.get(cacheKey);

      if (cached) {
        logger.debug(`Aggregation cache hit for ${model.modelName}`);
        return cached;
      }
    }

    // Optimize pipeline stages
    const optimizedPipeline = this.optimizePipeline(pipeline);

    // Add allowDiskUse for large datasets
    const aggregateOptions = {
      allowDiskUse: true,
      maxTimeMS: options.timeout || 30000,
      readPreference: options.readPreference || 'secondaryPreferred',
      ...options
    };

    // Add cursor for large results
    if (options.cursor) {
      aggregateOptions.cursor = { batchSize: options.batchSize || 1000 };
    }

    try {
      const result = await model.aggregate(optimizedPipeline, aggregateOptions);
      const duration = Date.now() - startTime;

      // Track aggregation performance
      this.trackQueryPerformance(model.modelName, 'aggregation', duration, result.length);

      // Cache result if beneficial
      if (options.cache !== false && duration > 100) {
        const cacheTTL = options.cacheTTL || 600;
        const cacheKey = `aggregate:${model.modelName}:${pipelineHash}`;
        await cacheConfig.set(cacheKey, result, cacheTTL);
      }

      // Log slow aggregations
      if (duration > this.slowQueryThreshold * 2) {
        logger.warn('Slow aggregation detected:', {
          model: model.modelName,
          duration: `${duration}ms`,
          stages: optimizedPipeline.length,
          resultCount: result.length
        });
      }

      return result;

    } catch (error) {
      logger.error('Aggregation error:', {
        model: model.modelName,
        pipeline: JSON.stringify(pipeline),
        error: error.message
      });
      throw error;
    }
  }

  // Optimize aggregation pipeline
  optimizePipeline(pipeline) {
    const optimized = [];

    // Move $match stages to the beginning
    const matchStages = pipeline.filter(stage => stage.$match);
    const otherStages = pipeline.filter(stage => !stage.$match);

    // Add $match stages first for better index utilization
    optimized.push(...matchStages);

    // Optimize other stages
    for (const stage of otherStages) {
      // Optimize $lookup stages
      if (stage.$lookup) {
        const optimizedLookup = {
          $lookup: {
            ...stage.$lookup,
            pipeline: stage.$lookup.pipeline ?
              this.optimizePipeline(stage.$lookup.pipeline) : undefined
          }
        };
        optimized.push(optimizedLookup);
      }
      // Optimize $group stages
      else if (stage.$group) {
        // Add $sort before $group if needed for better performance
        if (stage.$group._id && typeof stage.$group._id === 'object') {
          const sortFields = {};
          Object.keys(stage.$group._id).forEach(key => {
            if (stage.$group._id[key] !== null) {
              sortFields[stage.$group._id[key]] = 1;
            }
          });
          if (Object.keys(sortFields).length > 0) {
            optimized.push({ $sort: sortFields });
          }
        }
        optimized.push(stage);
      }
      // Add $project early to reduce document size
      else if (stage.$project) {
        // Move $project closer to $match for better performance
        const lastMatch = optimized.findIndex(s => s.$match);
        if (lastMatch !== -1) {
          optimized.splice(lastMatch + 1, 0, stage);
        } else {
          optimized.push(stage);
        }
      }
      else {
        optimized.push(stage);
      }
    }

    // Add index hints for first $match stage
    if (optimized.length > 0 && optimized[0].$match) {
      const matchFields = Object.keys(optimized[0].$match);
      if (matchFields.length > 0) {
        this.suggestIndex('aggregation', matchFields, 'match_stage');
      }
    }

    return optimized;
  }

  // Optimize population options
  optimizePopulation(populate) {
    if (!populate) return [];

    const populateArray = Array.isArray(populate) ? populate : [populate];

    return populateArray.map(pop => {
      if (typeof pop === 'string') {
        // Simple population - optimize with field selection
        return {
          path: pop,
          select: '-__v -createdAt -updatedAt', // Exclude unnecessary fields
          options: { lean: true }
        };
      } else if (typeof pop === 'object') {
        // Complex population - add optimizations
        return {
          ...pop,
          select: pop.select || '-__v -createdAt -updatedAt',
          options: {
            lean: true,
            ...pop.options
          }
        };
      }
      return pop;
    });
  }

  // Cursor-based pagination for large datasets
  async cursorPagination(model, query, options) {
    const { lastId, limit = 20, sort = { _id: 1 } } = options;

    // Add cursor condition
    if (lastId) {
      const sortField = Object.keys(sort)[0];
      const sortOrder = sort[sortField];

      if (sortOrder === 1) {
        query[sortField] = { $gt: lastId };
      } else {
        query[sortField] = { $lt: lastId };
      }
    }

    const results = await model
      .find(query)
      .sort(sort)
      .limit(limit + 1)
      .lean()
      .exec();

    const hasMore = results.length > limit;
    const data = hasMore ? results.slice(0, -1) : results;
    const nextCursor = hasMore ? data[data.length - 1]._id : null;

    return {
      data,
      hasMore,
      nextCursor
    };
  }

  // Analyze slow queries and suggest optimizations
  async analyzeSlowQuery(model, query, options) {
    try {
      // Get query execution stats
      const explained = await model.find(query).explain('executionStats');

      const stats = {
        executionTimeMs: explained.executionStats?.executionTimeMillis,
        totalDocsExamined: explained.executionStats?.totalDocsExamined,
        totalDocsReturned: explained.executionStats?.nReturned,
        indexUsed: explained.executionStats?.executionStages?.indexName || 'COLLSCAN',
        stage: explained.executionStats?.executionStages?.stage
      };

      // Check if query is using collection scan
      if (stats.stage === 'COLLSCAN') {
        const queryFields = Object.keys(query);
        this.suggestIndex(model.modelName, queryFields, 'collscan');

        logger.warn('Collection scan detected:', {
          model: model.modelName,
          query: JSON.stringify(query),
          suggestion: `Create index on fields: ${queryFields.join(', ')}`
        });
      }

      // Check efficiency ratio
      if (stats.totalDocsExamined && stats.totalDocsReturned) {
        const efficiency = stats.totalDocsReturned / stats.totalDocsExamined;

        if (efficiency < 0.1) {
          logger.warn('Inefficient query detected:', {
            model: model.modelName,
            efficiency: `${(efficiency * 100).toFixed(2)}%`,
            docsExamined: stats.totalDocsExamined,
            docsReturned: stats.totalDocsReturned
          });
        }
      }

      return stats;

    } catch (error) {
      logger.error('Failed to analyze query:', error);
      return null;
    }
  }

  // Track query performance metrics
  trackQueryPerformance(model, query, duration, resultCount) {
    const key = `${model}:${typeof query === 'string' ? query : 'find'}`;

    if (!this.queryMetrics.has(key)) {
      this.queryMetrics.set(key, {
        count: 0,
        totalDuration: 0,
        avgDuration: 0,
        maxDuration: 0,
        minDuration: Infinity,
        totalResults: 0
      });
    }

    const metrics = this.queryMetrics.get(key);
    metrics.count++;
    metrics.totalDuration += duration;
    metrics.avgDuration = metrics.totalDuration / metrics.count;
    metrics.maxDuration = Math.max(metrics.maxDuration, duration);
    metrics.minDuration = Math.min(metrics.minDuration, duration);
    metrics.totalResults += resultCount || 0;

    // Alert if query performance is degrading
    if (metrics.count > 10 && metrics.avgDuration > this.slowQueryThreshold * 2) {
      logger.warn('Query performance degradation:', {
        model,
        avgDuration: `${metrics.avgDuration.toFixed(2)}ms`,
        queryCount: metrics.count
      });
    }
  }

  // Suggest indexes based on query patterns
  suggestIndex(model, fields, reason) {
    const key = `${model}:${fields.sort().join(',')}`;

    if (!this.indexSuggestions.has(key)) {
      this.indexSuggestions.set(key, {
        model,
        fields,
        reasons: new Set(),
        count: 0,
        firstSeen: new Date(),
        lastSeen: new Date()
      });
    }

    const suggestion = this.indexSuggestions.get(key);
    suggestion.reasons.add(reason);
    suggestion.count++;
    suggestion.lastSeen = new Date();

    // Log suggestion if it appears frequently
    if (suggestion.count % 10 === 0) {
      logger.info('Index suggestion:', {
        model,
        fields,
        reasons: Array.from(suggestion.reasons),
        occurrences: suggestion.count
      });
    }
  }

  // Get index suggestions report
  getIndexSuggestions() {
    const suggestions = [];

    for (const [key, suggestion] of this.indexSuggestions) {
      suggestions.push({
        ...suggestion,
        reasons: Array.from(suggestion.reasons),
        priority: this.calculateIndexPriority(suggestion)
      });
    }

    // Sort by priority
    suggestions.sort((a, b) => b.priority - a.priority);

    return suggestions;
  }

  // Calculate index priority based on usage patterns
  calculateIndexPriority(suggestion) {
    let priority = 0;

    // High priority for collection scans
    if (suggestion.reasons.has('collscan')) {
      priority += 100;
    }

    // Medium priority for sort operations
    if (suggestion.reasons.has('compound_sort')) {
      priority += 50;
    }

    // Add priority based on frequency
    priority += Math.min(suggestion.count, 50);

    // Recent suggestions get higher priority
    const daysSinceLastSeen = (Date.now() - suggestion.lastSeen) / (1000 * 60 * 60 * 24);
    if (daysSinceLastSeen < 1) {
      priority += 20;
    } else if (daysSinceLastSeen < 7) {
      priority += 10;
    }

    return priority;
  }

  // Create suggested indexes
  async createSuggestedIndexes(model, dryRun = true) {
    const suggestions = this.getIndexSuggestions().filter(s => s.model === model.modelName);

    for (const suggestion of suggestions) {
      if (suggestion.priority < 50) continue; // Skip low priority indexes

      const indexSpec = {};
      suggestion.fields.forEach(field => {
        indexSpec[field] = 1; // Default to ascending
      });

      const indexOptions = {
        background: true,
        name: `idx_${suggestion.fields.join('_')}`
      };

      if (dryRun) {
        logger.info('Would create index:', {
          model: model.modelName,
          index: indexSpec,
          options: indexOptions
        });
      } else {
        try {
          await model.collection.createIndex(indexSpec, indexOptions);
          logger.info('Index created:', {
            model: model.modelName,
            index: indexSpec
          });
        } catch (error) {
          logger.error('Failed to create index:', {
            model: model.modelName,
            index: indexSpec,
            error: error.message
          });
        }
      }
    }
  }

  // Get query performance report
  getPerformanceReport() {
    const report = {
      summary: {
        totalQueries: 0,
        avgDuration: 0,
        slowQueries: 0
      },
      queries: [],
      indexSuggestions: this.getIndexSuggestions()
    };

    for (const [key, metrics] of this.queryMetrics) {
      report.summary.totalQueries += metrics.count;

      if (metrics.avgDuration > this.slowQueryThreshold) {
        report.summary.slowQueries++;
      }

      report.queries.push({
        query: key,
        ...metrics
      });
    }

    // Calculate overall average
    if (report.queries.length > 0) {
      const totalDuration = report.queries.reduce((sum, q) => sum + q.totalDuration, 0);
      const totalCount = report.queries.reduce((sum, q) => sum + q.count, 0);
      report.summary.avgDuration = totalDuration / totalCount;
    }

    // Sort queries by average duration
    report.queries.sort((a, b) => b.avgDuration - a.avgDuration);

    return report;
  }

  // Hash query for caching
  hashQuery(model, query, options) {
    const crypto = require('crypto');
    const queryString = JSON.stringify({ model, query, options });
    return crypto.createHash('md5').update(queryString).digest('hex');
  }

  // Reset metrics
  resetMetrics() {
    this.queryMetrics.clear();
    this.indexSuggestions.clear();
    logger.info('Query optimizer metrics reset');
  }
}

// Export singleton instance
module.exports = new QueryOptimizer();