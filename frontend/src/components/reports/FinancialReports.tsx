import React from 'react'
import {
  DollarSign,
  CreditCard,
  TrendingUp,
  AlertCircle,
  Download,
  PieChart
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/progress'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts'

interface FinancialReportsProps {
  selectedPeriod: string
  selectedClass: string
}

export const FinancialReports: React.FC<FinancialReportsProps> = ({
  selectedPeriod,
  selectedClass
}) => {
  // Mock data for financial reports
  const monthlyRevenue = [
    { month: 'Jan', tuition: 125000, fees: 15000, other: 8000 },
    { month: 'Feb', tuition: 128000, fees: 16000, other: 7500 },
    { month: 'Mar', tuition: 132000, fees: 18000, other: 9200 },
    { month: 'Apr', tuition: 135000, fees: 17500, other: 8800 },
    { month: 'May', tuition: 138000, fees: 19000, other: 9500 },
    { month: 'Jun', tuition: 142000, fees: 20000, other: 10200 }
  ]

  const paymentStatus = [
    { status: 'Paid in Full', amount: 567000, percentage: 72 },
    { status: 'Partial Payment', amount: 145000, percentage: 18 },
    { status: 'Overdue', amount: 58000, percentage: 7 },
    { status: 'Pending', amount: 18000, percentage: 3 }
  ]

  const feeCategories = [
    { category: 'Tuition Fees', budgeted: 1200000, collected: 987000, rate: 82.3 },
    { category: 'Activity Fees', budgeted: 150000, collected: 138000, rate: 92.0 },
    { category: 'Transport Fees', budgeted: 200000, collected: 178000, rate: 89.0 },
    { category: 'Meal Fees', budgeted: 180000, collected: 165000, rate: 91.7 },
    { category: 'Uniform Fees', budgeted: 80000, collected: 75000, rate: 93.8 }
  ]

  const overdueAccounts = [
    { student: 'Sarah Wilson', grade: 'Grade 4', amount: 2500, days: 45 },
    { student: 'Michael Brown', grade: 'Grade 3', amount: 1800, days: 32 },
    { student: 'Emma Davis', grade: 'Grade 5', amount: 3200, days: 67 },
    { student: 'James Johnson', grade: 'Grade 2', amount: 1500, days: 28 },
    { student: 'Olivia Martinez', grade: 'Grade 4', amount: 2100, days: 41 }
  ]

  const scholarships = [
    { type: 'Academic Merit', recipients: 45, amount: 125000, percentage: 35 },
    { type: 'Need-based', recipients: 32, amount: 98000, percentage: 28 },
    { type: 'Sports Excellence', recipients: 28, amount: 87000, percentage: 25 },
    { type: 'Arts & Culture', recipients: 15, amount: 42000, percentage: 12 }
  ]

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

  return (
    <div className="space-y-6">
      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$172.2K</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+8.5%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Collection Rate</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">89.5%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 font-medium">+2.1%</span> improvement
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Outstanding Amount</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$76K</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-red-600 font-medium">5.2%</span> of total fees
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scholarships</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$352K</div>
            <p className="text-xs text-muted-foreground">
              120 students benefited
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="h-5 w-5 mr-2" />
            Monthly Revenue Breakdown
          </CardTitle>
          <CardDescription>
            Revenue trends by category over time
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => [`$${value.toLocaleString()}`, '']} />
              <Legend />
              <Area
                type="monotone"
                dataKey="tuition"
                stackId="1"
                stroke="#3b82f6"
                fill="#3b82f6"
                name="Tuition Fees"
              />
              <Area
                type="monotone"
                dataKey="fees"
                stackId="1"
                stroke="#10b981"
                fill="#10b981"
                name="Other Fees"
              />
              <Area
                type="monotone"
                dataKey="other"
                stackId="1"
                stroke="#f59e0b"
                fill="#f59e0b"
                name="Miscellaneous"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Status */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Status Overview</CardTitle>
            <CardDescription>
              Current payment status distribution
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsPieChart>
                <Pie
                  data={paymentStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ status, percentage }) => `${status}: ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="amount"
                >
                  {paymentStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`$${value.toLocaleString()}`, '']} />
              </RechartsPieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Scholarship Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Scholarship Distribution</CardTitle>
            <CardDescription>
              Financial aid by category
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={scholarships}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="amount" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Fee Collection by Category */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <PieChart className="h-5 w-5 mr-2" />
            Fee Collection by Category
          </CardTitle>
          <CardDescription>
            Collection rates for different fee categories
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {feeCategories.map((category) => (
              <div key={category.category} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">{category.category}</h4>
                  <div className="flex items-center space-x-4 text-sm">
                    <span className="text-muted-foreground">
                      ${category.collected.toLocaleString()} / ${category.budgeted.toLocaleString()}
                    </span>
                    <span className="font-medium">
                      {category.rate}%
                    </span>
                  </div>
                </div>
                <Progress value={category.rate} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Overdue Accounts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertCircle className="h-5 w-5 mr-2" />
            Overdue Accounts
          </CardTitle>
          <CardDescription>
            Students with outstanding payment obligations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {overdueAccounts.map((account) => (
              <div key={account.student} className="flex items-center justify-between p-4 rounded-lg border border-red-200 bg-red-50">
                <div>
                  <h4 className="font-medium">{account.student}</h4>
                  <p className="text-sm text-muted-foreground">{account.grade}</p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-red-600">${account.amount.toLocaleString()}</div>
                  <p className="text-sm text-muted-foreground">{account.days} days overdue</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Scholarship Recipients */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="h-5 w-5 mr-2" />
            Scholarship Recipients Summary
          </CardTitle>
          <CardDescription>
            Financial aid distribution and impact
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {scholarships.map((scholarship) => (
              <div key={scholarship.type} className="p-4 rounded-lg border">
                <h4 className="font-medium mb-2">{scholarship.type}</h4>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl font-bold">${scholarship.amount.toLocaleString()}</span>
                  <span className="text-sm text-muted-foreground">
                    {scholarship.recipients} students
                  </span>
                </div>
                <div className="text-sm text-blue-600">
                  {scholarship.percentage}% of total aid
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Financial Reports</CardTitle>
          <CardDescription>
            Generate detailed financial reports and statements
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Revenue Report
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Collection Summary
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Overdue Accounts
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Scholarship Report
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}