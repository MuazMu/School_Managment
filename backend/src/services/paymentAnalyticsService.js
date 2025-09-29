const Payment = require('../models/Payment');
const PaymentTransaction = require('../models/PaymentTransaction');
const FeeCategory = require('../models/FeeCategory');
const Student = require('../models/Student');
const logger = require('../utils/logger');
const moment = require('moment');

class PaymentAnalyticsService {
  /**
   * Get comprehensive payment analytics
   */
  async getAnalytics(filters = {}) {
    try {
      const {
        organizationId,
        branchId,
        startDate,
        endDate,
        academicYear,
        groupBy = 'day'
      } = filters;

      // Build base query
      const baseQuery = {
        organizationId,
        paymentStatus: 'completed',
        isDeleted: false
      };

      if (branchId) baseQuery.branchId = branchId;
      if (academicYear) baseQuery.academicYear = academicYear;

      if (startDate || endDate) {
        baseQuery.paymentDate = {};
        if (startDate) baseQuery.paymentDate.$gte = new Date(startDate);
        if (endDate) baseQuery.paymentDate.$lte = new Date(endDate);
      }

      // Get all analytics data in parallel
      const [
        overview,
        trendData,
        categoryBreakdown,
        paymentMethodStats,
        branchComparison,
        topPayers,
        collectionRate,
        hourlyDistribution,
        dailyStats
      ] = await Promise.all([
        this.getOverviewStats(baseQuery),
        this.getTrendData(baseQuery, groupBy),
        this.getCategoryBreakdown(baseQuery),
        this.getPaymentMethodStats(baseQuery),
        this.getBranchComparison(organizationId, filters),
        this.getTopPayers(baseQuery),
        this.getCollectionRate(baseQuery),
        this.getHourlyDistribution(baseQuery),
        this.getDailyStats(baseQuery)
      ]);

      return {
        overview,
        trends: trendData,
        categoryBreakdown,
        paymentMethods: paymentMethodStats,
        branchComparison,
        topPayers,
        collectionRate,
        hourlyDistribution,
        dailyStats,
        filters: {
          dateRange: {
            start: startDate || 'all-time',
            end: endDate || 'current'
          },
          academicYear: academicYear || 'all',
          branch: branchId || 'all'
        }
      };
    } catch (error) {
      logger.error('Error generating payment analytics:', error);
      throw error;
    }
  }

  /**
   * Get overview statistics
   */
  async getOverviewStats(query) {
    const currentMonth = moment().startOf('month');
    const lastMonth = moment().subtract(1, 'month').startOf('month');

    const [currentStats, lastMonthStats, yearStats] = await Promise.all([
      // Current month stats
      Payment.aggregate([
        {
          $match: {
            ...query,
            paymentDate: {
              $gte: currentMonth.toDate(),
              $lte: moment().endOf('day').toDate()
            }
          }
        },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$netAmount' },
            totalTransactions: { $sum: 1 },
            avgTransaction: { $avg: '$netAmount' },
            totalDiscount: { $sum: '$totalDiscount' },
            totalFine: { $sum: '$totalFine' }
          }
        }
      ]),

      // Last month stats
      Payment.aggregate([
        {
          $match: {
            ...query,
            paymentDate: {
              $gte: lastMonth.toDate(),
              $lt: currentMonth.toDate()
            }
          }
        },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$netAmount' },
            totalTransactions: { $sum: 1 }
          }
        }
      ]),

      // Year to date stats
      Payment.aggregate([
        {
          $match: {
            ...query,
            paymentDate: {
              $gte: moment().startOf('year').toDate()
            }
          }
        },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$netAmount' },
            totalTransactions: { $sum: 1 }
          }
        }
      ])
    ]);

    const current = currentStats[0] || {
      totalAmount: 0,
      totalTransactions: 0,
      avgTransaction: 0,
      totalDiscount: 0,
      totalFine: 0
    };

    const lastMonthData = lastMonthStats[0] || {
      totalAmount: 0,
      totalTransactions: 0
    };

    const yearData = yearStats[0] || {
      totalAmount: 0,
      totalTransactions: 0
    };

    // Calculate growth percentages
    const amountGrowth = lastMonthData.totalAmount > 0
      ? ((current.totalAmount - lastMonthData.totalAmount) / lastMonthData.totalAmount) * 100
      : 0;

    const transactionGrowth = lastMonthData.totalTransactions > 0
      ? ((current.totalTransactions - lastMonthData.totalTransactions) / lastMonthData.totalTransactions) * 100
      : 0;

    return {
      currentMonth: {
        revenue: current.totalAmount,
        transactions: current.totalTransactions,
        avgTransaction: Math.round(current.avgTransaction || 0),
        totalDiscount: current.totalDiscount,
        totalFine: current.totalFine
      },
      lastMonth: {
        revenue: lastMonthData.totalAmount,
        transactions: lastMonthData.totalTransactions
      },
      yearToDate: {
        revenue: yearData.totalAmount,
        transactions: yearData.totalTransactions
      },
      growth: {
        revenue: Math.round(amountGrowth * 100) / 100,
        transactions: Math.round(transactionGrowth * 100) / 100
      }
    };
  }

  /**
   * Get payment trend data
   */
  async getTrendData(query, groupBy = 'day') {
    let dateFormat, groupInterval;

    switch (groupBy) {
      case 'hour':
        dateFormat = '%Y-%m-%d %H:00';
        groupInterval = 24; // Last 24 hours
        break;
      case 'day':
        dateFormat = '%Y-%m-%d';
        groupInterval = 30; // Last 30 days
        break;
      case 'week':
        dateFormat = '%Y-W%V';
        groupInterval = 12; // Last 12 weeks
        break;
      case 'month':
        dateFormat = '%Y-%m';
        groupInterval = 12; // Last 12 months
        break;
      case 'year':
        dateFormat = '%Y';
        groupInterval = 5; // Last 5 years
        break;
      default:
        dateFormat = '%Y-%m-%d';
        groupInterval = 30;
    }

    const trendData = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            $dateToString: {
              format: dateFormat,
              date: '$paymentDate'
            }
          },
          revenue: { $sum: '$netAmount' },
          transactions: { $sum: 1 },
          avgTransaction: { $avg: '$netAmount' },
          uniqueStudents: { $addToSet: '$studentId' }
        }
      },
      {
        $project: {
          _id: 0,
          date: '$_id',
          revenue: 1,
          transactions: 1,
          avgTransaction: { $round: ['$avgTransaction', 2] },
          uniqueStudents: { $size: '$uniqueStudents' }
        }
      },
      { $sort: { date: 1 } },
      { $limit: groupInterval }
    ]);

    return trendData;
  }

  /**
   * Get payment breakdown by category
   */
  async getCategoryBreakdown(query) {
    const categoryData = await Payment.aggregate([
      { $match: query },
      { $unwind: '$paymentDetails' },
      {
        $lookup: {
          from: 'feecategories',
          localField: 'paymentDetails.feeCategory',
          foreignField: '_id',
          as: 'categoryInfo'
        }
      },
      { $unwind: '$categoryInfo' },
      {
        $group: {
          _id: '$categoryInfo.category',
          categoryName: { $first: '$categoryInfo.category' },
          totalAmount: { $sum: '$paymentDetails.netAmount' },
          totalTransactions: { $sum: 1 },
          avgAmount: { $avg: '$paymentDetails.netAmount' },
          totalDiscount: { $sum: '$paymentDetails.discount' },
          totalFine: { $sum: '$paymentDetails.fine' }
        }
      },
      {
        $project: {
          _id: 0,
          category: '$categoryName',
          amount: '$totalAmount',
          transactions: '$totalTransactions',
          avgAmount: { $round: ['$avgAmount', 2] },
          discount: '$totalDiscount',
          fine: '$totalFine',
          percentage: {
            $multiply: [
              { $divide: ['$totalAmount', { $sum: '$$ROOT.totalAmount' }] },
              100
            ]
          }
        }
      },
      { $sort: { amount: -1 } }
    ]);

    // Calculate total for percentage calculation
    const total = categoryData.reduce((sum, cat) => sum + cat.amount, 0);
    categoryData.forEach(cat => {
      cat.percentage = Math.round((cat.amount / total) * 10000) / 100;
    });

    return categoryData;
  }

  /**
   * Get payment method statistics
   */
  async getPaymentMethodStats(query) {
    const methodStats = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$paymentMethod',
          totalAmount: { $sum: '$netAmount' },
          totalTransactions: { $sum: 1 },
          avgTransaction: { $avg: '$netAmount' },
          minTransaction: { $min: '$netAmount' },
          maxTransaction: { $max: '$netAmount' }
        }
      },
      {
        $project: {
          _id: 0,
          method: '$_id',
          amount: '$totalAmount',
          transactions: '$totalTransactions',
          avgTransaction: { $round: ['$avgTransaction', 2] },
          minTransaction: '$minTransaction',
          maxTransaction: '$maxTransaction'
        }
      },
      { $sort: { amount: -1 } }
    ]);

    // Calculate percentages
    const total = methodStats.reduce((sum, method) => sum + method.amount, 0);
    methodStats.forEach(method => {
      method.percentage = Math.round((method.amount / total) * 10000) / 100;
    });

    return methodStats;
  }

  /**
   * Get branch-wise comparison
   */
  async getBranchComparison(organizationId, filters) {
    const branchStats = await Payment.aggregate([
      {
        $match: {
          organizationId,
          paymentStatus: 'completed',
          isDeleted: false,
          ...(filters.startDate && { paymentDate: { $gte: new Date(filters.startDate) } }),
          ...(filters.endDate && { paymentDate: { $lte: new Date(filters.endDate) } })
        }
      },
      {
        $group: {
          _id: '$branchId',
          totalRevenue: { $sum: '$netAmount' },
          totalTransactions: { $sum: 1 },
          avgTransaction: { $avg: '$netAmount' },
          uniqueStudents: { $addToSet: '$studentId' }
        }
      },
      {
        $project: {
          _id: 0,
          branchId: '$_id',
          revenue: '$totalRevenue',
          transactions: '$totalTransactions',
          avgTransaction: { $round: ['$avgTransaction', 2] },
          uniqueStudents: { $size: '$uniqueStudents' }
        }
      },
      { $sort: { revenue: -1 } }
    ]);

    return branchStats;
  }

  /**
   * Get top paying students
   */
  async getTopPayers(query, limit = 10) {
    const topPayers = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$studentId',
          totalPaid: { $sum: '$netAmount' },
          totalTransactions: { $sum: 1 },
          lastPayment: { $max: '$paymentDate' }
        }
      },
      {
        $lookup: {
          from: 'students',
          localField: '_id',
          foreignField: '_id',
          as: 'studentInfo'
        }
      },
      { $unwind: '$studentInfo' },
      {
        $lookup: {
          from: 'users',
          localField: 'studentInfo.userId',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          _id: 0,
          studentId: '$studentInfo.studentId',
          studentName: {
            $concat: [
              '$userInfo.personalInfo.firstName',
              ' ',
              '$userInfo.personalInfo.lastName'
            ]
          },
          grade: '$studentInfo.currentGrade.gradeLevel',
          totalPaid: 1,
          totalTransactions: 1,
          lastPayment: 1
        }
      },
      { $sort: { totalPaid: -1 } },
      { $limit: limit }
    ]);

    return topPayers;
  }

  /**
   * Get collection rate and efficiency
   */
  async getCollectionRate(query) {
    // Get total expected fees
    const expectedFees = await this.calculateExpectedFees(query);

    // Get actual collections
    const actualCollections = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalCollected: { $sum: '$netAmount' },
          totalTransactions: { $sum: 1 }
        }
      }
    ]);

    const collected = actualCollections[0]?.totalCollected || 0;
    const transactions = actualCollections[0]?.totalTransactions || 0;

    // Get defaulter count
    const defaulterCount = await this.getDefaulterCount(query);

    // Calculate collection metrics
    const collectionRate = expectedFees > 0
      ? (collected / expectedFees) * 100
      : 0;

    return {
      expectedAmount: expectedFees,
      collectedAmount: collected,
      pendingAmount: Math.max(0, expectedFees - collected),
      collectionRate: Math.round(collectionRate * 100) / 100,
      totalTransactions: transactions,
      defaulterCount,
      efficiency: {
        avgDaysToCollect: await this.calculateAvgCollectionDays(query),
        onTimePaymentRate: await this.calculateOnTimePaymentRate(query)
      }
    };
  }

  /**
   * Calculate expected fees based on fee structure
   */
  async calculateExpectedFees(query) {
    // This is a simplified calculation
    // In reality, you'd need to calculate based on actual fee structure assignments
    const students = await Student.countDocuments({
      organizationId: query.organizationId,
      status: 'active'
    });

    const avgFeePerStudent = 50000; // This should come from actual fee structure
    return students * avgFeePerStudent;
  }

  /**
   * Get defaulter count
   */
  async getDefaulterCount(query) {
    const defaulters = await Payment.getDefaulters(
      query.organizationId,
      query.branchId,
      1000 // Minimum pending amount
    );

    return defaulters.length;
  }

  /**
   * Calculate average days to collect payment
   */
  async calculateAvgCollectionDays(query) {
    // This would need to compare due dates with actual payment dates
    // Simplified version
    return 15; // Average days
  }

  /**
   * Calculate on-time payment rate
   */
  async calculateOnTimePaymentRate(query) {
    // This would need to compare payment dates with due dates
    // Simplified version
    return 75; // Percentage
  }

  /**
   * Get hourly payment distribution
   */
  async getHourlyDistribution(query) {
    const hourlyData = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: { $hour: '$paymentDate' },
          totalAmount: { $sum: '$netAmount' },
          totalTransactions: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          hour: '$_id',
          amount: '$totalAmount',
          transactions: '$totalTransactions'
        }
      },
      { $sort: { hour: 1 } }
    ]);

    // Fill in missing hours with zeros
    const fullHourlyData = [];
    for (let i = 0; i < 24; i++) {
      const hourData = hourlyData.find(h => h.hour === i) || {
        hour: i,
        amount: 0,
        transactions: 0
      };
      fullHourlyData.push(hourData);
    }

    return fullHourlyData;
  }

  /**
   * Get daily statistics (day of week analysis)
   */
  async getDailyStats(query) {
    const dailyData = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: { $dayOfWeek: '$paymentDate' },
          totalAmount: { $sum: '$netAmount' },
          totalTransactions: { $sum: 1 },
          avgTransaction: { $avg: '$netAmount' }
        }
      },
      {
        $project: {
          _id: 0,
          dayOfWeek: '$_id',
          amount: '$totalAmount',
          transactions: '$totalTransactions',
          avgTransaction: { $round: ['$avgTransaction', 2] }
        }
      },
      { $sort: { dayOfWeek: 1 } }
    ]);

    // Map day numbers to day names
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    dailyData.forEach(day => {
      day.dayName = dayNames[day.dayOfWeek - 1];
    });

    return dailyData;
  }

  /**
   * Get payment forecasting
   */
  async getPaymentForecast(organizationId, months = 3) {
    try {
      // Get historical payment data for trend analysis
      const historicalData = await Payment.aggregate([
        {
          $match: {
            organizationId,
            paymentStatus: 'completed',
            paymentDate: {
              $gte: moment().subtract(12, 'months').toDate()
            }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$paymentDate' },
              month: { $month: '$paymentDate' }
            },
            totalAmount: { $sum: '$netAmount' },
            totalTransactions: { $sum: 1 }
          }
        },
        {
          $sort: {
            '_id.year': 1,
            '_id.month': 1
          }
        }
      ]);

      // Simple moving average forecast
      const forecast = [];
      const avgGrowthRate = this.calculateGrowthRate(historicalData);

      for (let i = 1; i <= months; i++) {
        const forecastMonth = moment().add(i, 'months');
        const lastMonthData = historicalData[historicalData.length - 1] || {
          totalAmount: 0,
          totalTransactions: 0
        };

        forecast.push({
          month: forecastMonth.format('YYYY-MM'),
          predictedRevenue: Math.round(lastMonthData.totalAmount * (1 + avgGrowthRate)),
          predictedTransactions: Math.round(lastMonthData.totalTransactions * (1 + avgGrowthRate)),
          confidence: 0.75 // Confidence level
        });
      }

      return forecast;
    } catch (error) {
      logger.error('Error generating payment forecast:', error);
      throw error;
    }
  }

  /**
   * Calculate average growth rate from historical data
   */
  calculateGrowthRate(historicalData) {
    if (historicalData.length < 2) return 0;

    let totalGrowth = 0;
    let growthCount = 0;

    for (let i = 1; i < historicalData.length; i++) {
      const currentMonth = historicalData[i].totalAmount;
      const previousMonth = historicalData[i - 1].totalAmount;

      if (previousMonth > 0) {
        const growth = (currentMonth - previousMonth) / previousMonth;
        totalGrowth += growth;
        growthCount++;
      }
    }

    return growthCount > 0 ? totalGrowth / growthCount : 0;
  }
}

module.exports = new PaymentAnalyticsService();