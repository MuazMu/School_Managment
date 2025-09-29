const mongoose = require('mongoose');
const Asset = require('../models/Asset');
const Supply = require('../models/Supply');
const Maintenance = require('../models/Maintenance');
const InventoryRequest = require('../models/InventoryRequest');
const AssetTransaction = require('../models/AssetTransaction');

class InventoryAnalytics {
  /**
   * Get comprehensive inventory analytics
   */
  static async getAnalytics(organizationId, branchId, startDate, endDate) {
    try {
      const filter = {
        organizationId: mongoose.Types.ObjectId(organizationId),
        'metadata.isDeleted': false
      };

      if (branchId) {
        filter.branchId = mongoose.Types.ObjectId(branchId);
      }

      // Set default date range (last 30 days if not specified)
      if (!endDate) {
        endDate = new Date();
      }
      if (!startDate) {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
      }

      const [
        assetMetrics,
        supplyMetrics,
        maintenanceMetrics,
        requestMetrics,
        costAnalysis,
        trends
      ] = await Promise.all([
        this.getAssetMetrics(filter),
        this.getSupplyMetrics(filter),
        this.getMaintenanceMetrics(filter, startDate, endDate),
        this.getRequestMetrics(filter, startDate, endDate),
        this.getCostMetrics(filter, startDate, endDate),
        this.getTrendAnalysis(filter, startDate, endDate)
      ]);

      return {
        summary: {
          generatedAt: new Date(),
          organizationId,
          branchId,
          period: {
            start: startDate,
            end: endDate
          }
        },
        assets: assetMetrics,
        supplies: supplyMetrics,
        maintenance: maintenanceMetrics,
        requests: requestMetrics,
        costs: costAnalysis,
        trends
      };
    } catch (error) {
      throw new Error(`Analytics generation failed: ${error.message}`);
    }
  }

  /**
   * Get asset metrics
   */
  static async getAssetMetrics(filter) {
    const pipeline = [
      { $match: filter },
      {
        $facet: {
          byStatus: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalValue: { $sum: '$depreciation.currentValue' }
              }
            }
          ],
          byCategory: [
            {
              $group: {
                _id: '$category',
                count: { $sum: 1 },
                totalValue: { $sum: '$depreciation.currentValue' }
              }
            }
          ],
          byCondition: [
            {
              $group: {
                _id: '$condition',
                count: { $sum: 1 },
                totalValue: { $sum: '$depreciation.currentValue' }
              }
            }
          ],
          byLocation: [
            {
              $group: {
                _id: '$location.department',
                count: { $sum: 1 },
                totalValue: { $sum: '$depreciation.currentValue' }
              }
            },
            { $limit: 10 }
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalAssets: { $sum: 1 },
                totalValue: { $sum: '$depreciation.currentValue' },
                averageValue: { $avg: '$depreciation.currentValue' },
                totalPurchaseValue: { $sum: '$purchaseInfo.purchasePrice' },
                averageAge: {
                  $avg: {
                    $divide: [
                      { $subtract: [new Date(), '$purchaseInfo.purchaseDate'] },
                      365 * 24 * 60 * 60 * 1000
                    ]
                  }
                }
              }
            }
          ]
        }
      }
    ];

    const results = await Asset.aggregate(pipeline);
    const data = results[0];

    return {
      summary: data.summary[0] || {},
      distribution: {
        byStatus: data.byStatus,
        byCategory: data.byCategory,
        byCondition: data.byCondition,
        byLocation: data.byLocation
      },
      utilization: await this.calculateAssetUtilization(filter)
    };
  }

  /**
   * Calculate asset utilization
   */
  static async calculateAssetUtilization(filter) {
    const assets = await Asset.find(filter).lean();

    const total = assets.length;
    const inUse = assets.filter(a => ['assigned', 'in_use'].includes(a.status)).length;
    const available = assets.filter(a => a.status === 'available').length;
    const underMaintenance = assets.filter(a => a.status === 'under_maintenance').length;
    const damaged = assets.filter(a => ['damaged', 'lost', 'stolen'].includes(a.status)).length;

    return {
      total,
      utilizationRate: total > 0 ? (inUse / total) * 100 : 0,
      availabilityRate: total > 0 ? (available / total) * 100 : 0,
      maintenanceRate: total > 0 ? (underMaintenance / total) * 100 : 0,
      damageRate: total > 0 ? (damaged / total) * 100 : 0,
      breakdown: {
        inUse,
        available,
        underMaintenance,
        damaged,
        other: total - inUse - available - underMaintenance - damaged
      }
    };
  }

  /**
   * Get supply metrics
   */
  static async getSupplyMetrics(filter) {
    const pipeline = [
      { $match: filter },
      {
        $facet: {
          byCategory: [
            {
              $group: {
                _id: '$category',
                count: { $sum: 1 },
                totalValue: { $sum: '$financial.totalValue' },
                totalStock: { $sum: '$inventory.currentStock' }
              }
            }
          ],
          stockStatus: [
            {
              $group: {
                _id: null,
                outOfStock: {
                  $sum: {
                    $cond: [{ $eq: ['$inventory.currentStock', 0] }, 1, 0]
                  }
                },
                lowStock: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $gt: ['$inventory.currentStock', 0] },
                          { $lte: ['$inventory.currentStock', '$inventory.minimumStock'] }
                        ]
                      },
                      1,
                      0
                    ]
                  }
                },
                optimal: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $gt: ['$inventory.currentStock', '$inventory.minimumStock'] },
                          { $lte: ['$inventory.currentStock', '$inventory.maximumStock'] }
                        ]
                      },
                      1,
                      0
                    ]
                  }
                },
                overstocked: {
                  $sum: {
                    $cond: [
                      { $gt: ['$inventory.currentStock', '$inventory.maximumStock'] },
                      1,
                      0
                    ]
                  }
                }
              }
            }
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalItems: { $sum: 1 },
                totalValue: { $sum: '$financial.totalValue' },
                totalStock: { $sum: '$inventory.currentStock' },
                averageUnitCost: { $avg: '$financial.unitCost' },
                totalCategories: { $addToSet: '$category' }
              }
            }
          ],
          topConsuming: [
            { $sort: { 'usage.averageMonthlyConsumption': -1 } },
            { $limit: 10 },
            {
              $project: {
                name: 1,
                category: 1,
                consumption: '$usage.averageMonthlyConsumption',
                currentStock: '$inventory.currentStock'
              }
            }
          ],
          expiring: [
            { $unwind: '$expiryTracking.batches' },
            {
              $match: {
                'expiryTracking.batches.expiryDate': {
                  $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                }
              }
            },
            {
              $group: {
                _id: '$_id',
                name: { $first: '$name' },
                expiringBatches: { $sum: 1 },
                expiringQuantity: { $sum: '$expiryTracking.batches.quantity' }
              }
            },
            { $limit: 10 }
          ]
        }
      }
    ];

    const results = await Supply.aggregate(pipeline);
    const data = results[0];

    const summary = data.summary[0] || {};
    summary.totalCategories = summary.totalCategories ? summary.totalCategories.length : 0;

    return {
      summary,
      stockStatus: data.stockStatus[0] || {},
      distribution: {
        byCategory: data.byCategory
      },
      topConsuming: data.topConsuming,
      expiringItems: data.expiring,
      efficiency: await this.calculateSupplyEfficiencyMetrics(filter)
    };
  }

  /**
   * Calculate supply efficiency metrics
   */
  static async calculateSupplyEfficiencyMetrics(filter) {
    const supplies = await Supply.find(filter).lean();

    let stockTurnover = 0;
    let stockoutRate = 0;
    let excessStockRate = 0;
    let optimalStockRate = 0;

    if (supplies.length > 0) {
      const outOfStock = supplies.filter(s => s.inventory.currentStock === 0).length;
      const excessStock = supplies.filter(s =>
        s.inventory.currentStock > s.inventory.maximumStock
      ).length;
      const optimalStock = supplies.filter(s =>
        s.inventory.currentStock >= s.inventory.minimumStock &&
        s.inventory.currentStock <= s.inventory.maximumStock
      ).length;

      stockoutRate = (outOfStock / supplies.length) * 100;
      excessStockRate = (excessStock / supplies.length) * 100;
      optimalStockRate = (optimalStock / supplies.length) * 100;

      // Calculate average stock turnover
      const turnovers = supplies.map(s => {
        if (s.inventory.currentStock > 0 && s.usage.averageMonthlyConsumption > 0) {
          return (s.usage.averageMonthlyConsumption * 12) / s.inventory.currentStock;
        }
        return 0;
      });
      stockTurnover = turnovers.reduce((a, b) => a + b, 0) / turnovers.length;
    }

    return {
      stockTurnoverRate: stockTurnover,
      stockoutRate,
      excessStockRate,
      optimalStockRate,
      averageLeadTime: 7, // Default, should be calculated from actual data
      fillRate: 100 - stockoutRate
    };
  }

  /**
   * Get maintenance metrics
   */
  static async getMaintenanceMetrics(filter, startDate, endDate) {
    const dateFilter = {
      ...filter,
      'schedule.scheduledDate': {
        $gte: startDate,
        $lte: endDate
      }
    };

    const pipeline = [
      { $match: dateFilter },
      {
        $facet: {
          byStatus: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalCost: { $sum: '$cost.actual.total' }
              }
            }
          ],
          byType: [
            {
              $group: {
                _id: '$maintenanceType',
                count: { $sum: 1 },
                totalCost: { $sum: '$cost.actual.total' },
                averageDuration: { $avg: '$execution.actualDuration.value' }
              }
            }
          ],
          byPriority: [
            {
              $group: {
                _id: '$priority',
                count: { $sum: 1 },
                averageResponseTime: {
                  $avg: {
                    $subtract: ['$execution.startDate', '$createdAt']
                  }
                }
              }
            }
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalMaintenance: { $sum: 1 },
                completed: {
                  $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
                },
                overdue: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$status', 'completed'] },
                          { $lt: ['$schedule.scheduledDate', new Date()] }
                        ]
                      },
                      1,
                      0
                    ]
                  }
                },
                totalEstimatedCost: { $sum: '$cost.estimated.total' },
                totalActualCost: { $sum: '$cost.actual.total' },
                averageDowntime: { $avg: '$execution.downtime.value' }
              }
            }
          ]
        }
      }
    ];

    const results = await Maintenance.aggregate(pipeline);
    const data = results[0];

    const summary = data.summary[0] || {};
    const performance = {
      completionRate: summary.totalMaintenance > 0
        ? (summary.completed / summary.totalMaintenance) * 100
        : 0,
      overdueRate: summary.totalMaintenance > 0
        ? (summary.overdue / summary.totalMaintenance) * 100
        : 0,
      costVariance: summary.totalActualCost - summary.totalEstimatedCost,
      costVariancePercentage: summary.totalEstimatedCost > 0
        ? ((summary.totalActualCost - summary.totalEstimatedCost) / summary.totalEstimatedCost) * 100
        : 0
    };

    return {
      summary,
      performance,
      distribution: {
        byStatus: data.byStatus,
        byType: data.byType,
        byPriority: data.byPriority
      }
    };
  }

  /**
   * Get request metrics
   */
  static async getRequestMetrics(filter, startDate, endDate) {
    const dateFilter = {
      ...filter,
      createdAt: {
        $gte: startDate,
        $lte: endDate
      }
    };

    const pipeline = [
      { $match: dateFilter },
      {
        $facet: {
          byStatus: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalValue: { $sum: '$budget.estimatedTotal' }
              }
            }
          ],
          byType: [
            {
              $group: {
                _id: '$requestType',
                count: { $sum: 1 },
                totalValue: { $sum: '$budget.estimatedTotal' },
                averageProcessingTime: {
                  $avg: {
                    $cond: [
                      { $ne: ['$audit.completedAt', null] },
                      { $subtract: ['$audit.completedAt', '$createdAt'] },
                      null
                    ]
                  }
                }
              }
            }
          ],
          byPriority: [
            {
              $group: {
                _id: '$priority',
                count: { $sum: 1 }
              }
            }
          ],
          byUrgency: [
            {
              $group: {
                _id: '$urgency',
                count: { $sum: 1 }
              }
            }
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalRequests: { $sum: 1 },
                approved: {
                  $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
                },
                rejected: {
                  $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
                },
                pending: {
                  $sum: {
                    $cond: [
                      { $in: ['$status', ['submitted', 'under_review', 'pending_approval']] },
                      1,
                      0
                    ]
                  }
                },
                fulfilled: {
                  $sum: { $cond: [{ $eq: ['$status', 'fulfilled'] }, 1, 0] }
                },
                totalEstimatedValue: { $sum: '$budget.estimatedTotal' },
                totalActualValue: { $sum: '$budget.actualTotal' }
              }
            }
          ],
          topRequesters: [
            {
              $group: {
                _id: '$requester.userId',
                name: { $first: '$requester.name' },
                department: { $first: '$requester.department' },
                requestCount: { $sum: 1 },
                totalValue: { $sum: '$budget.estimatedTotal' }
              }
            },
            { $sort: { requestCount: -1 } },
            { $limit: 10 }
          ]
        }
      }
    ];

    const results = await InventoryRequest.aggregate(pipeline);
    const data = results[0];

    const summary = data.summary[0] || {};
    const performance = {
      approvalRate: summary.totalRequests > 0
        ? (summary.approved / summary.totalRequests) * 100
        : 0,
      rejectionRate: summary.totalRequests > 0
        ? (summary.rejected / summary.totalRequests) * 100
        : 0,
      fulfillmentRate: summary.approved > 0
        ? (summary.fulfilled / summary.approved) * 100
        : 0,
      pendingRate: summary.totalRequests > 0
        ? (summary.pending / summary.totalRequests) * 100
        : 0
    };

    return {
      summary,
      performance,
      distribution: {
        byStatus: data.byStatus,
        byType: data.byType,
        byPriority: data.byPriority,
        byUrgency: data.byUrgency
      },
      topRequesters: data.topRequesters
    };
  }

  /**
   * Get cost metrics
   */
  static async getCostMetrics(filter, startDate, endDate) {
    const [assetCosts, supplyCosts, maintenanceCosts, requestCosts] = await Promise.all([
      this.getAssetCosts(filter),
      this.getSupplyCosts(filter),
      this.getMaintenanceCosts(filter, startDate, endDate),
      this.getRequestCosts(filter, startDate, endDate)
    ]);

    const totalValue = assetCosts.totalCurrentValue + supplyCosts.totalValue;
    const totalExpenses = maintenanceCosts.total + requestCosts.actualSpent;
    const totalBudgeted = requestCosts.estimated;

    return {
      assets: assetCosts,
      supplies: supplyCosts,
      maintenance: maintenanceCosts,
      requests: requestCosts,
      summary: {
        totalAssetValue: totalValue,
        totalExpenses,
        totalBudgeted,
        budgetUtilization: totalBudgeted > 0
          ? (totalExpenses / totalBudgeted) * 100
          : 0,
        roi: totalValue > 0 ? ((totalValue - totalExpenses) / totalValue) * 100 : 0
      }
    };
  }

  /**
   * Get asset costs
   */
  static async getAssetCosts(filter) {
    const assets = await Asset.find(filter).lean();

    const totalPurchaseValue = assets.reduce((sum, asset) =>
      sum + (asset.purchaseInfo?.purchasePrice || 0), 0
    );
    const totalCurrentValue = assets.reduce((sum, asset) =>
      sum + (asset.depreciation?.currentValue || 0), 0
    );
    const totalDepreciation = totalPurchaseValue - totalCurrentValue;

    return {
      totalPurchaseValue,
      totalCurrentValue,
      totalDepreciation,
      averageDepreciationRate: totalPurchaseValue > 0
        ? (totalDepreciation / totalPurchaseValue) * 100
        : 0
    };
  }

  /**
   * Get supply costs
   */
  static async getSupplyCosts(filter) {
    const supplies = await Supply.find(filter).lean();

    const totalValue = supplies.reduce((sum, supply) =>
      sum + (supply.financial?.totalValue || 0), 0
    );
    const totalStock = supplies.reduce((sum, supply) =>
      sum + (supply.inventory?.currentStock || 0), 0
    );

    return {
      totalValue,
      totalStock,
      averageUnitCost: supplies.length > 0
        ? totalValue / totalStock
        : 0
    };
  }

  /**
   * Get maintenance costs
   */
  static async getMaintenanceCosts(filter, startDate, endDate) {
    const dateFilter = {
      ...filter,
      'schedule.scheduledDate': {
        $gte: startDate,
        $lte: endDate
      }
    };

    const maintenances = await Maintenance.find(dateFilter).lean();

    const estimated = maintenances.reduce((sum, m) =>
      sum + (m.cost?.estimated?.total || 0), 0
    );
    const actual = maintenances.reduce((sum, m) =>
      sum + (m.cost?.actual?.total || 0), 0
    );

    return {
      estimated,
      actual,
      total: actual,
      variance: actual - estimated,
      variancePercentage: estimated > 0 ? ((actual - estimated) / estimated) * 100 : 0
    };
  }

  /**
   * Get request costs
   */
  static async getRequestCosts(filter, startDate, endDate) {
    const dateFilter = {
      ...filter,
      createdAt: {
        $gte: startDate,
        $lte: endDate
      }
    };

    const requests = await InventoryRequest.find(dateFilter).lean();

    const estimated = requests.reduce((sum, r) =>
      sum + (r.budget?.estimatedTotal || 0), 0
    );
    const actualSpent = requests.reduce((sum, r) =>
      sum + (r.budget?.actualTotal || 0), 0
    );

    return {
      estimated,
      actualSpent,
      variance: actualSpent - estimated,
      variancePercentage: estimated > 0 ? ((actualSpent - estimated) / estimated) * 100 : 0
    };
  }

  /**
   * Get trend analysis
   */
  static async getTrendAnalysis(filter, startDate, endDate) {
    const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    let groupBy, dateFormat;

    if (daysDiff <= 31) {
      groupBy = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
      dateFormat = 'daily';
    } else if (daysDiff <= 365) {
      groupBy = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };
      dateFormat = 'monthly';
    } else {
      groupBy = { $year: '$createdAt' };
      dateFormat = 'yearly';
    }

    const [assetTrends, requestTrends, maintenanceTrends] = await Promise.all([
      this.getAssetTrends(filter, groupBy, startDate, endDate),
      this.getRequestTrends(filter, groupBy, startDate, endDate),
      this.getMaintenanceTrends(filter, groupBy, startDate, endDate)
    ]);

    return {
      period: dateFormat,
      assets: assetTrends,
      requests: requestTrends,
      maintenance: maintenanceTrends
    };
  }

  /**
   * Get asset trends
   */
  static async getAssetTrends(filter, groupBy, startDate, endDate) {
    const dateFilter = {
      ...filter,
      'metadata.createdAt': {
        $gte: startDate,
        $lte: endDate
      }
    };

    const pipeline = [
      { $match: dateFilter },
      {
        $group: {
          _id: groupBy,
          newAssets: { $sum: 1 },
          totalValue: { $sum: '$purchaseInfo.purchasePrice' }
        }
      },
      { $sort: { _id: 1 } }
    ];

    return Asset.aggregate(pipeline);
  }

  /**
   * Get request trends
   */
  static async getRequestTrends(filter, groupBy, startDate, endDate) {
    const dateFilter = {
      ...filter,
      createdAt: {
        $gte: startDate,
        $lte: endDate
      }
    };

    const pipeline = [
      { $match: dateFilter },
      {
        $group: {
          _id: groupBy,
          totalRequests: { $sum: 1 },
          approved: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
          },
          totalValue: { $sum: '$budget.estimatedTotal' }
        }
      },
      { $sort: { _id: 1 } }
    ];

    return InventoryRequest.aggregate(pipeline);
  }

  /**
   * Get maintenance trends
   */
  static async getMaintenanceTrends(filter, groupBy, startDate, endDate) {
    const dateFilter = {
      ...filter,
      'schedule.scheduledDate': {
        $gte: startDate,
        $lte: endDate
      }
    };

    const pipeline = [
      { $match: dateFilter },
      {
        $group: {
          _id: groupBy,
          totalMaintenance: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          totalCost: { $sum: '$cost.actual.total' }
        }
      },
      { $sort: { _id: 1 } }
    ];

    return Maintenance.aggregate(pipeline);
  }

  /**
   * Get asset utilization over time
   */
  static async getAssetUtilization(organizationId, branchId, period = 'monthly') {
    const filter = {
      organizationId: mongoose.Types.ObjectId(organizationId),
      'metadata.isDeleted': false
    };

    if (branchId) {
      filter.branchId = mongoose.Types.ObjectId(branchId);
    }

    // Implementation depends on transaction history
    // This is a simplified version
    const assets = await Asset.find(filter).lean();

    const utilization = {
      period,
      data: [],
      summary: {
        averageUtilization: 0,
        peakUtilization: 0,
        lowestUtilization: 100
      }
    };

    // Would need transaction history to calculate actual utilization over time
    // This is placeholder data structure
    return utilization;
  }

  /**
   * Get supply efficiency over time
   */
  static async getSupplyEfficiency(organizationId, branchId, period = 'monthly') {
    const filter = {
      organizationId: mongoose.Types.ObjectId(organizationId),
      'metadata.isDeleted': false
    };

    if (branchId) {
      filter.branchId = mongoose.Types.ObjectId(branchId);
    }

    const supplies = await Supply.find(filter).lean();

    const efficiency = {
      period,
      stockTurnover: [],
      stockoutIncidents: [],
      orderAccuracy: [],
      summary: await this.calculateSupplyEfficiencyMetrics(filter)
    };

    return efficiency;
  }

  /**
   * Get maintenance performance metrics
   */
  static async getMaintenancePerformance(organizationId, branchId, startDate, endDate) {
    const filter = {
      organizationId: mongoose.Types.ObjectId(organizationId),
      'metadata.isDeleted': false
    };

    if (branchId) {
      filter.branchId = mongoose.Types.ObjectId(branchId);
    }

    if (!endDate) {
      endDate = new Date();
    }
    if (!startDate) {
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 3);
    }

    const dateFilter = {
      ...filter,
      'schedule.scheduledDate': {
        $gte: startDate,
        $lte: endDate
      }
    };

    const maintenances = await Maintenance.find(dateFilter).lean();

    const completed = maintenances.filter(m => m.status === 'completed');
    const overdue = maintenances.filter(m =>
      m.status !== 'completed' &&
      m.schedule.scheduledDate < new Date()
    );

    const mtbf = this.calculateMTBF(completed); // Mean Time Between Failures
    const mttr = this.calculateMTTR(completed); // Mean Time To Repair

    return {
      totalScheduled: maintenances.length,
      completed: completed.length,
      overdue: overdue.length,
      completionRate: maintenances.length > 0
        ? (completed.length / maintenances.length) * 100
        : 0,
      overdueRate: maintenances.length > 0
        ? (overdue.length / maintenances.length) * 100
        : 0,
      mtbf,
      mttr,
      availability: mtbf > 0 ? mtbf / (mtbf + mttr) * 100 : 0,
      costPerformance: {
        totalEstimated: maintenances.reduce((sum, m) => sum + (m.cost?.estimated?.total || 0), 0),
        totalActual: maintenances.reduce((sum, m) => sum + (m.cost?.actual?.total || 0), 0)
      }
    };
  }

  /**
   * Calculate Mean Time Between Failures
   */
  static calculateMTBF(maintenances) {
    if (maintenances.length < 2) return 0;

    const sorted = maintenances.sort((a, b) =>
      new Date(a.schedule.scheduledDate) - new Date(b.schedule.scheduledDate)
    );

    let totalTime = 0;
    for (let i = 1; i < sorted.length; i++) {
      const timeDiff = new Date(sorted[i].schedule.scheduledDate) -
                      new Date(sorted[i-1].schedule.scheduledDate);
      totalTime += timeDiff;
    }

    return totalTime / (sorted.length - 1) / (1000 * 60 * 60); // Convert to hours
  }

  /**
   * Calculate Mean Time To Repair
   */
  static calculateMTTR(maintenances) {
    const completed = maintenances.filter(m =>
      m.execution?.startDate && m.execution?.completedDate
    );

    if (completed.length === 0) return 0;

    const totalRepairTime = completed.reduce((sum, m) => {
      const repairTime = new Date(m.execution.completedDate) -
                        new Date(m.execution.startDate);
      return sum + repairTime;
    }, 0);

    return totalRepairTime / completed.length / (1000 * 60 * 60); // Convert to hours
  }
}

module.exports = InventoryAnalytics;