'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { apiClient } from '@/lib/api'
import { PaymentReportAdvanced, PaymentReportFilters, PaymentMethod, PaymentFilter, PaymentExport } from '../../types/payment'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Badge } from '@/components/ui/Badge'

interface PaymentReportsProps {
  className?: string
}

interface ChartData {
  labels: string[]
  values: number[]
  colors: string[]
}

const PieChart = ({ data, title }: { data: ChartData; title: string }) => {
  const total = data.values.reduce((sum, val) => sum + val, 0)
  let currentAngle = 0

  const segments = data.values.map((value, index) => {
    const percentage = (value / total) * 100
    const angle = (value / total) * 360
    const startAngle = currentAngle
    const endAngle = currentAngle + angle
    currentAngle += angle

    const largeArcFlag = angle > 180 ? 1 : 0
    const x1 = 50 + 45 * Math.cos((startAngle - 90) * (Math.PI / 180))
    const y1 = 50 + 45 * Math.sin((startAngle - 90) * (Math.PI / 180))
    const x2 = 50 + 45 * Math.cos((endAngle - 90) * (Math.PI / 180))
    const y2 = 50 + 45 * Math.sin((endAngle - 90) * (Math.PI / 180))

    const pathData = `M 50,50 L ${x1},${y1} A 45,45 0 ${largeArcFlag},1 ${x2},${y2} z`

    return {
      pathData,
      color: data.colors[index],
      label: data.labels[index],
      value,
      percentage
    }
  })

  return (
    <div className="space-y-4">
      <h4 className="font-semibold text-secondary-900 text-center">{title}</h4>
      <div className="flex items-center justify-center">
        <div className="relative">
          <svg width="200" height="200" viewBox="0 0 100 100" className="transform -rotate-90">
            {segments.map((segment, index) => (
              <motion.path
                key={index}
                d={segment.pathData}
                fill={segment.color}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className="hover:opacity-80 cursor-pointer"
              />
            ))}
          </svg>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {segments.map((segment, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-center space-x-2"
          >
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: segment.color }}
            />
            <div className="flex-1">
              <p className="text-xs font-medium text-secondary-900">{segment.label}</p>
              <p className="text-xs text-secondary-600">{segment.percentage.toFixed(1)}%</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

const BarChart = ({ data, title }: { data: ChartData; title: string }) => {
  const maxValue = Math.max(...data.values)

  return (
    <div className="space-y-4">
      <h4 className="font-semibold text-secondary-900 text-center">{title}</h4>
      <div className="space-y-3">
        {data.labels.map((label, index) => {
          const value = data.values[index]
          const percentage = (value / maxValue) * 100

          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="space-y-1"
            >
              <div className="flex justify-between text-sm">
                <span className="text-secondary-700">{label}</span>
                <span className="font-medium">${value.toLocaleString()}</span>
              </div>
              <div className="w-full bg-secondary-200 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ delay: index * 0.1 + 0.3, duration: 0.8 }}
                  className="rounded-full h-2"
                  style={{ backgroundColor: data.colors[index] }}
                />
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

const LineChart = ({ data, title }: { data: { date: string; amount: number }[]; title: string }) => {
  const maxValue = Math.max(...data.map(item => item.amount))
  const minValue = Math.min(...data.map(item => item.amount))
  const range = maxValue - minValue

  const points = data.map((item, index) => {
    const x = (index / (data.length - 1)) * 300
    const y = 100 - ((item.amount - minValue) / range) * 80
    return { x, y, amount: item.amount, date: item.date }
  })

  return (
    <div className="space-y-4">
      <h4 className="font-semibold text-secondary-900 text-center">{title}</h4>
      <div className="flex justify-center">
        <svg width="320" height="120" viewBox="0 0 320 120" className="border border-secondary-200 rounded-lg bg-white p-2">
          {/* Grid lines */}
          {[0, 20, 40, 60, 80, 100].map(y => (
            <line
              key={y}
              x1="10"
              y1={10 + y}
              x2="310"
              y2={10 + y}
              stroke="#e5e7eb"
              strokeWidth="0.5"
            />
          ))}

          {/* Line */}
          <motion.polyline
            points={points.map(p => `${10 + p.x},${10 + p.y}`).join(' ')}
            fill="none"
            stroke="url(#gradient)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, ease: "easeInOut" }}
          />

          {/* Points */}
          {points.map((point, index) => (
            <motion.circle
              key={index}
              cx={10 + point.x}
              cy={10 + point.y}
              r="4"
              fill="#3b82f6"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className="hover:r-6 cursor-pointer"
            />
          ))}

          {/* Gradient definition */}
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#14b8a6" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  )
}

export function PaymentReports({ className = '' }: PaymentReportsProps) {
  const [reportData, setReportData] = useState<PaymentReportAdvanced | null>(null)
  const [executiveView, setExecutiveView] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'quarter' | 'year'>('month')
  const [exportConfig, setExportConfig] = useState<Partial<PaymentExport>>({ format: 'pdf', includeCharts: true })
  const [isLoading, setIsLoading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [filters, setFilters] = useState<PaymentReportFilters>({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    classId: '',
    paymentMethod: '',
    status: ''
  })

  const generateReport = async () => {
    setIsLoading(true)
    try {
      // Mock advanced report data
      const mockData: PaymentReportAdvanced = {
        summary: {
          totalAmount: 125000,
          totalPayments: 485,
          averageAmount: 257.73,
          collectionByMethod: {
            cash: 45000,
            card: 35000,
            bank_transfer: 25000,
            online: 15000,
            cheque: 5000
          },
          collectionByStatus: {
            completed: 120000,
            pending: 3000,
            failed: 1500,
            cancelled: 500
          }
        },
        payments: [],
        chartData: {
          dailyCollection: Array.from({ length: 30 }, (_, i) => ({
            date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            amount: Math.floor(Math.random() * 5000) + 1000
          })),
          methodDistribution: [
            { method: 'cash', amount: 45000 },
            { method: 'card', amount: 35000 },
            { method: 'bank_transfer', amount: 25000 },
            { method: 'online', amount: 15000 },
            { method: 'cheque', amount: 5000 }
          ],
          statusDistribution: [
            { status: 'completed', count: 460 },
            { status: 'pending', count: 15 },
            { status: 'failed', count: 8 },
            { status: 'cancelled', count: 2 }
          ]
        },
        executiveSummary: {
          totalRevenue: 125000,
          revenueGrowth: 12.5,
          collectionEfficiency: 96.2,
          averagePaymentTime: 2.3,
          topPerformingCategory: 'Tuition Fee',
          concernAreas: ['Late payments increasing', 'Card payment failures']
        },
        performanceMetrics: {
          kpis: [
            { name: 'Collection Rate', value: 96.2, target: 95, variance: 1.2, trend: 'up' },
            { name: 'Average Payment Time', value: 2.3, target: 3, variance: -0.7, trend: 'up' },
            { name: 'Payment Success Rate', value: 94.8, target: 95, variance: -0.2, trend: 'down' },
            { name: 'Student Satisfaction', value: 4.2, target: 4.0, variance: 0.2, trend: 'up' }
          ],
          benchmarks: [
            { metric: 'Collection Efficiency', ourValue: 96.2, industryAverage: 92.5, percentile: 85 },
            { metric: 'Digital Payment Adoption', ourValue: 60, industryAverage: 55, percentile: 70 },
            { metric: 'Payment Processing Time', ourValue: 2.3, industryAverage: 3.1, percentile: 80 }
          ]
        },
        forecasting: {
          nextMonthProjection: 135000,
          quarterProjection: 400000,
          riskFactors: ['Seasonal enrollment dip', 'Economic uncertainty'],
          opportunities: ['Digital payment incentives', 'Installment plan expansion'],
          confidenceLevel: 85
        },
        recommendations: [
          {
            category: 'collection',
            title: 'Implement Auto-reminder System',
            description: 'Set up automated payment reminders to reduce late payments',
            impact: 'high',
            effort: 'medium',
            timeline: '2-4 weeks'
          },
          {
            category: 'pricing',
            title: 'Early Payment Discounts',
            description: 'Offer 2% discount for payments made 10 days early',
            impact: 'medium',
            effort: 'low',
            timeline: '1-2 weeks'
          }
        ]
      }

      await new Promise(resolve => setTimeout(resolve, 1500))
      setReportData(mockData)
    } catch (error) {
      console.error('Error generating payment report:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const exportReport = async (format: 'pdf' | 'excel' | 'csv') => {
    setIsGenerating(true)
    try {
      const exportData: PaymentExport = {
        format,
        fields: ['student', 'amount', 'method', 'date', 'status', 'category'],
        filters: {
          dateRange: { startDate: filters.startDate, endDate: filters.endDate },
          students: [],
          categories: [],
          paymentMethods: filters.paymentMethod ? [filters.paymentMethod] : [],
          statuses: filters.status ? [filters.status] : [],
          amountRange: { min: 0, max: Number.MAX_SAFE_INTEGER },
          classes: filters.classId ? [filters.classId] : [],
          sections: [],
          searchQuery: '',
          overdueOnly: false,
          pendingOnly: false
        },
        groupBy: format === 'excel' ? 'category' : undefined,
        includeCharts: exportConfig.includeCharts || false,
        includeImages: false,
        orientation: 'landscape'
      }

      // Mock download
      const blob = new Blob(['Mock export data'], { type: 'application/octet-stream' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `payment-report-${new Date().toISOString().split('T')[0]}.${format}`
      a.click()
      URL.revokeObjectURL(url)

      console.log('Exporting report with config:', exportData)
    } catch (error) {
      console.error('Error exporting report:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  useEffect(() => {
    generateReport()
  }, [])

  const methodChartData: ChartData = reportData ? {
    labels: Object.keys(reportData.summary.collectionByMethod),
    values: Object.values(reportData.summary.collectionByMethod),
    colors: ['#3b82f6', '#14b8a6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']
  } : { labels: [], values: [], colors: [] }

  const statusChartData: ChartData = reportData ? {
    labels: Object.keys(reportData.summary.collectionByStatus),
    values: Object.values(reportData.summary.collectionByStatus),
    colors: ['#22c55e', '#f59e0b', '#ef4444', '#6b7280', '#8b5cf6']
  } : { labels: [], values: [], colors: [] }

  return (
    <div className={`space-y-8 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900">Payment Reports</h1>
          <p className="text-secondary-600">
            Generate comprehensive payment analytics and reports
          </p>
        </div>

        {reportData && (
          <div className="flex items-center space-x-2">
            <Button
              onClick={() => setExecutiveView(!executiveView)}
              variant={executiveView ? 'default' : 'outline'}
              size="sm"
            >
              📊 {executiveView ? 'Detailed' : 'Executive'} View
            </Button>
            <div className="border-l border-secondary-300 pl-2 ml-2">
              <Button
                onClick={() => exportReport('pdf')}
                disabled={isGenerating}
                variant="outline"
                size="sm"
              >
                📄 PDF
              </Button>
              <Button
                onClick={() => exportReport('excel')}
                disabled={isGenerating}
                variant="outline"
                size="sm"
                className="ml-1"
              >
                📊 Excel
              </Button>
              <Button
                onClick={() => exportReport('csv')}
                disabled={isGenerating}
                variant="outline"
                size="sm"
                className="ml-1"
              >
                📈 CSV
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <Card className="p-6 bg-gradient-to-r from-secondary-50 to-primary-50">
        <h3 className="font-semibold text-secondary-900 mb-4">Report Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1">
              Start Date
            </label>
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1">
              End Date
            </label>
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1">
              Class
            </label>
            <select
              value={filters.classId || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, classId: e.target.value }))}
              className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Classes</option>
              <option value="class1">Class 1</option>
              <option value="class2">Class 2</option>
              <option value="class3">Class 3</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1">
              Payment Method
            </label>
            <select
              value={filters.paymentMethod || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))}
              className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Methods</option>
              <option value="cash">Cash</option>
              <option value="cheque">Cheque</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="online">Online</option>
              <option value="card">Card</option>
            </select>
          </div>

          <div className="flex items-end">
            <Button
              onClick={generateReport}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-primary-500 to-accent-500"
            >
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  Generating...
                </>
              ) : (
                '📊 Generate Report'
              )}
            </Button>
          </div>
        </div>
      </Card>

      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center py-12"
          >
            <div className="text-center space-y-4">
              <LoadingSpinner size="lg" />
              <p className="text-secondary-600">Generating payment report...</p>
            </div>
          </motion.div>
        ) : reportData ? (
          <motion.div
            key="report"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Card className="p-6 bg-gradient-to-r from-success-500 to-education-500 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-90">Total Collection</p>
                      <p className="text-2xl font-bold">
                        ${reportData.summary.totalAmount.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-3xl opacity-80">💰</div>
                  </div>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="p-6 bg-gradient-to-r from-primary-500 to-accent-500 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-90">Total Payments</p>
                      <p className="text-2xl font-bold">
                        {reportData.summary.totalPayments}
                      </p>
                    </div>
                    <div className="text-3xl opacity-80">📋</div>
                  </div>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <Card className="p-6 bg-gradient-to-r from-purple-500 to-premium-500 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-90">Average Amount</p>
                      <p className="text-2xl font-bold">
                        ${reportData.summary.averageAmount.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-3xl opacity-80">📊</div>
                  </div>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <Card className="p-6 bg-gradient-to-r from-orange-500 to-highlight-500 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-90">Date Range</p>
                      <p className="text-lg font-bold">
                        {Math.ceil((new Date(filters.endDate).getTime() - new Date(filters.startDate).getTime()) / (1000 * 60 * 60 * 24))} days
                      </p>
                    </div>
                    <div className="text-3xl opacity-80">📅</div>
                  </div>
                </Card>
              </motion.div>
            </div>

            {/* Executive Summary */}
            {executiveView && reportData.executiveSummary && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className="p-6 bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200">
                  <h3 className="text-xl font-bold text-secondary-900 mb-4 flex items-center">
                    📊 Executive Summary
                  </h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-secondary-600">Revenue Growth:</span>
                        <Badge variant="success" className="text-lg">
                          +{reportData.executiveSummary.revenueGrowth}%
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-secondary-600">Collection Efficiency:</span>
                        <Badge variant="info" className="text-lg">
                          {reportData.executiveSummary.collectionEfficiency}%
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-secondary-600">Avg Payment Time:</span>
                        <Badge variant="outline" className="text-lg">
                          {reportData.executiveSummary.averagePaymentTime} days
                        </Badge>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <span className="text-secondary-600 block mb-2">Top Category:</span>
                        <Badge variant="primary" className="text-lg">
                          {reportData.executiveSummary.topPerformingCategory}
                        </Badge>
                      </div>
                      <div>
                        <span className="text-secondary-600 block mb-2">Concern Areas:</span>
                        <div className="space-y-1">
                          {reportData.executiveSummary.concernAreas.map((concern, i) => (
                            <Badge key={i} variant="warning" size="sm">
                              {concern}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* KPIs */}
                <Card className="p-6">
                  <h4 className="font-semibold text-secondary-900 mb-4">Key Performance Indicators</h4>
                  <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {reportData.performanceMetrics.kpis.map((kpi, index) => (
                      <motion.div
                        key={kpi.name}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.1 }}
                        className="text-center p-4 bg-secondary-50 rounded-lg"
                      >
                        <div className="text-2xl font-bold text-primary-600">
                          {kpi.value}{kpi.name.includes('Rate') || kpi.name.includes('Satisfaction') ? '' : kpi.name.includes('Time') ? 'd' : '%'}
                        </div>
                        <div className="text-sm text-secondary-600 mb-2">{kpi.name}</div>
                        <div className="flex items-center justify-center space-x-1">
                          <span className={`text-xs ${
                            kpi.trend === 'up' ? 'text-success-600' : 'text-error-600'
                          }`}>
                            {kpi.trend === 'up' ? '↗️' : '↘️'} {Math.abs(kpi.variance)}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </Card>

                {/* Recommendations */}
                <Card className="p-6">
                  <h4 className="font-semibold text-secondary-900 mb-4">Strategic Recommendations</h4>
                  <div className="space-y-4">
                    {reportData.recommendations.map((rec, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="border border-secondary-200 rounded-lg p-4 hover:shadow-gentle transition-shadow"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h5 className="font-medium text-secondary-900">{rec.title}</h5>
                          <div className="flex space-x-1">
                            <Badge variant={rec.impact === 'high' ? 'success' : rec.impact === 'medium' ? 'warning' : 'secondary'} size="sm">
                              {rec.impact} impact
                            </Badge>
                            <Badge variant="outline" size="sm">{rec.timeline}</Badge>
                          </div>
                        </div>
                        <p className="text-sm text-secondary-600">{rec.description}</p>
                      </motion.div>
                    ))}
                  </div>
                </Card>
              </motion.div>
            )}

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Payment Method Distribution */}
              <Card className="p-6">
                <PieChart
                  data={methodChartData}
                  title="Payment Methods"
                />
              </Card>

              {/* Payment Status Distribution */}
              <Card className="p-6">
                <BarChart
                  data={statusChartData}
                  title="Payment Status"
                />
              </Card>

              {/* Daily Collection Trend */}
              <Card className="p-6">
                <LineChart
                  data={reportData.chartData.dailyCollection}
                  title="Collection Trend"
                />
              </Card>
            </div>

            {/* Detailed Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Payment Methods Breakdown */}
              <Card className="p-6">
                <h4 className="font-semibold text-secondary-900 mb-4">
                  Payment Methods Analysis
                </h4>
                <div className="space-y-3">
                  {reportData.chartData.methodDistribution.map((item, index) => (
                    <motion.div
                      key={item.method}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg"
                    >
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline" className="capitalize">
                          {item.method.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="font-semibold">
                        ${item.amount.toLocaleString()}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </Card>

              {/* Payment Status Summary */}
              <Card className="p-6">
                <h4 className="font-semibold text-secondary-900 mb-4">
                  Payment Status Summary
                </h4>
                <div className="space-y-3">
                  {reportData.chartData.statusDistribution.map((item, index) => (
                    <motion.div
                      key={item.status}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg"
                    >
                      <div className="flex items-center space-x-2">
                        <Badge
                          variant={
                            item.status === 'completed' ? 'success' :
                            item.status === 'pending' ? 'warning' :
                            item.status === 'failed' ? 'error' : 'secondary'
                          }
                          className="capitalize"
                        >
                          {item.status}
                        </Badge>
                      </div>
                      <div className="font-semibold">
                        {item.count} payment{item.count !== 1 ? 's' : ''}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Export Actions */}
            <Card className="p-6 bg-gradient-to-r from-secondary-50 to-primary-50">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-secondary-900">Export Report</h4>
                  <p className="text-sm text-secondary-600">
                    Download this report in various formats
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Button
                      onClick={() => exportReport('pdf')}
                      disabled={isGenerating}
                      variant="outline"
                    >
                      📄 Export PDF
                    </Button>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Button
                      onClick={() => exportReport('excel')}
                      disabled={isGenerating}
                      className="bg-gradient-to-r from-success-500 to-education-500"
                    >
                      📊 Export Excel
                    </Button>
                  </motion.div>
                </div>
              </div>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="text-center py-12"
          >
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-secondary-900 mb-2">
              No Report Data Available
            </h3>
            <p className="text-secondary-600 mb-6">
              Generate your first payment report to see analytics and insights.
            </p>
            <Button onClick={generateReport}>
              Generate Report
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}