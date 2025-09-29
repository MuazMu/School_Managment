// Enhanced Payment Management Types

// Base types
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'cheque' | 'online' | 'upi'

export interface Payment {
  id: string
  studentId: string
  amount: number
  paidAmount: number
  status: 'pending' | 'paid' | 'partial' | 'overdue' | 'cancelled' | 'refunded'
  dueDate: string
  paidDate?: string
  paymentMethod?: PaymentMethod
  transactionId?: string
  categoryIds: string[]
  receiptNumber?: string
  remarks?: string
  organizationId: string
  branchId?: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface PaymentFormData {
  studentId: string
  categoryIds: string[]
  amount: number
  paymentMethod: PaymentMethod
  transactionId?: string
  remarks?: string
  dueDate?: string
}

export interface PaymentDashboardStats {
  totalCollection: number
  todayCollection: number
  monthlyCollection: number
  pendingAmount: number
  overdueAmount: number
  totalStudents: number
  paidStudents: number
  pendingStudents: number
  overdueStudents: number
  collectionRate: number
  recentPayments: Payment[]
}

// Chart types (moved up for use in other interfaces)
export interface ChartDataPoint {
  date: string
  value: number
  label?: string
  category?: string
}

export interface ChartOptions {
  showLegend: boolean
  showTooltips: boolean
  responsive: boolean
  colors: string[]
  gridLines: boolean
  animations: boolean
}

export interface PaymentChart {
  type: 'line' | 'bar' | 'pie' | 'doughnut' | 'area'
  title: string
  data: ChartDataPoint[]
  options: ChartOptions
}

export interface PaymentReportData {
  summary: {
    totalAmount: number
    totalPaid: number
    totalPending: number
    totalOverdue: number
  }
  payments: Payment[]
  charts: PaymentChart[]
}

export interface PaymentReportFilters {
  dateRange: {
    startDate: string
    endDate: string
  }
  studentIds?: string[]
  categoryIds?: string[]
  statuses?: Payment['status'][]
  paymentMethods?: PaymentMethod[]
  classIds?: string[]
}

export interface PaymentReceipt {
  id: string
  paymentId: string
  receiptNumber: string
  studentName: string
  className: string
  amount: number
  paymentMethod: PaymentMethod
  paidDate: string
  categoryNames: string[]
  organizationName: string
  qrCode?: string
  downloadUrl: string
}

export interface BulkImportPaymentResult {
  totalRows: number
  successfulRows: number
  failedRows: number
  warnings: number
  errors: Array<{
    row: number
    error: string
  }>
  successfulPayments: Payment[]
}

export interface PaymentCategory {
  id: string
  name: string
  description?: string
  baseAmount: number
  type: 'tuition' | 'transportation' | 'meals' | 'activities' | 'library' | 'lab' | 'sports' | 'registration' | 'examination' | 'other'
  frequency: 'monthly' | 'quarterly' | 'semester' | 'yearly' | 'one-time'
  dueDay?: number // Day of month for recurring payments
  isActive: boolean
  gradeSpecific: boolean
  gradeAmounts?: GradeAmount[]
  lateFeeConfig?: LateFeeConfig
  discountConfig?: DiscountConfig
  organizationId: string
  branchId?: string
  createdAt: string
  updatedAt: string
}

export interface GradeAmount {
  gradeId: string
  gradeName: string
  amount: number
}

export interface LateFeeConfig {
  enabled: boolean
  gracePeriodDays: number
  type: 'fixed' | 'percentage'
  amount: number
  maxAmount?: number
}

export interface DiscountConfig {
  enabled: boolean
  type: 'sibling' | 'early_payment' | 'scholarship' | 'staff' | 'other'
  percentage?: number
  amount?: number
  criteria: string
}

export interface InstallmentPlan {
  id: string
  name: string
  numberOfInstallments: number
  frequency: 'monthly' | 'quarterly'
  startMonth: number
  isActive: boolean
}

export interface PaymentAdvanced extends Payment {
  studentName: string
  studentId: string
  className: string
  sectionName: string
  categoryNames: string[]
  parentName: string
  parentPhone: string
  installmentDetails?: InstallmentDetails
  lateFeeApplied: number
  discountApplied: number
  originalAmount: number
  netAmount: number
  canEdit: boolean
  canCancel: boolean
  canRefund: boolean
  receiptUrl?: string
}

export interface InstallmentDetails {
  planId: string
  installmentNumber: number
  totalInstallments: number
  nextDueDate?: string
  remainingAmount: number
}

export interface PaymentFormAdvanced extends PaymentFormData {
  applyLateFee: boolean
  applyDiscount: boolean
  discountType?: 'amount' | 'percentage'
  discountValue?: number
  discountReason?: string
  installmentPlanId?: string
  parentNotification: boolean
  generateReceipt: boolean
  sendSMS: boolean
  sendEmail: boolean
}

export interface PaymentDashboardAdvanced extends PaymentDashboardStats {
  categoryWiseCollection: CategoryCollection[]
  paymentMethodTrends: PaymentMethodTrend[]
  overdueDetails: OverdueDetails
  topPayingStudents: TopPayingStudent[]
  defaulters: Defaulter[]
  monthlyTargets: MonthlyTarget[]
  alerts: PaymentAlert[]
}

export interface CategoryCollection {
  categoryId: string
  categoryName: string
  totalAmount: number
  totalPayments: number
  percentage: number
  trend: 'up' | 'down' | 'neutral'
  trendPercentage: number
}

export interface PaymentMethodTrend {
  method: PaymentMethod
  amount: number
  count: number
  percentage: number
  monthlyData: Array<{
    month: string
    amount: number
    count: number
  }>
}

export interface OverdueDetails {
  totalAmount: number
  totalStudents: number
  averageDaysOverdue: number
  categoryBreakdown: Array<{
    categoryName: string
    amount: number
    studentCount: number
  }>
}

export interface TopPayingStudent {
  studentId: string
  studentName: string
  className: string
  totalAmount: number
  paymentCount: number
  lastPaymentDate: string
}

export interface Defaulter {
  studentId: string
  studentName: string
  className: string
  parentName: string
  parentPhone: string
  overdueAmount: number
  daysOverdue: number
  lastContactDate?: string
}

export interface MonthlyTarget {
  month: string
  target: number
  achieved: number
  percentage: number
  variance: number
}

export interface PaymentAlert {
  id: string
  type: 'overdue' | 'bulk_due' | 'payment_failed' | 'high_amount' | 'category_target'
  title: string
  message: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  count: number
  actionRequired: boolean
  createdAt: string
}

export interface PaymentReportAdvanced extends PaymentReportData {
  executiveSummary: ExecutiveSummary
  performanceMetrics: PerformanceMetrics
  forecasting: ForecastData
  recommendations: Recommendation[]
}

export interface ExecutiveSummary {
  totalRevenue: number
  revenueGrowth: number
  collectionEfficiency: number
  averagePaymentTime: number
  topPerformingCategory: string
  concernAreas: string[]
}

export interface PerformanceMetrics {
  kpis: Array<{
    name: string
    value: number
    target: number
    variance: number
    trend: 'up' | 'down' | 'neutral'
  }>
  benchmarks: Array<{
    metric: string
    ourValue: number
    industryAverage: number
    percentile: number
  }>
}

export interface ForecastData {
  nextMonthProjection: number
  quarterProjection: number
  riskFactors: string[]
  opportunities: string[]
  confidenceLevel: number
}

export interface Recommendation {
  category: 'collection' | 'pricing' | 'process' | 'communication'
  title: string
  description: string
  impact: 'high' | 'medium' | 'low'
  effort: 'high' | 'medium' | 'low'
  timeline: string
}

export interface BulkPaymentImport {
  file: File
  mapping: {
    studentId: string
    categoryId: string
    amount: string
    paymentMethod: string
    transactionId: string
    paidDate: string
    remarks: string
  }
  preview: BulkPaymentPreview[]
  validation: BulkImportValidation
}

export interface BulkPaymentPreview {
  row: number
  studentId: string
  studentName?: string
  categoryName?: string
  amount: number
  paymentMethod: PaymentMethod
  status: 'valid' | 'warning' | 'error'
  issues: string[]
}

export interface BulkImportValidation {
  totalRows: number
  validRows: number
  errorRows: number
  warningRows: number
  errors: Array<{
    row: number
    field: string
    message: string
  }>
  duplicates: number[]
}

export interface PaymentReconciliation {
  id: string
  date: string
  bankAmount: number
  systemAmount: number
  variance: number
  status: 'matched' | 'variance' | 'unmatched'
  bankReference: string
  systemPayments: string[]
  notes?: string
  reconciledBy?: string
  reconciledAt?: string
}

export interface PaymentAuditLog {
  id: string
  paymentId: string
  action: 'created' | 'updated' | 'cancelled' | 'refunded' | 'verified'
  oldValues?: Partial<Payment>
  newValues?: Partial<Payment>
  userId: string
  userName: string
  reason?: string
  timestamp: string
  ipAddress?: string
}

export interface PaymentSettings {
  organization: {
    autoReceiptGeneration: boolean
    defaultPaymentMethod: PaymentMethod
    requireApprovalAbove: number
    allowPartialPayments: boolean
    enableInstallments: boolean
    smsNotifications: boolean
    emailNotifications: boolean
  }
  lateFees: {
    enableGlobalLateFees: boolean
    globalGracePeriod: number
    globalLateFeeType: 'fixed' | 'percentage'
    globalLateFeeAmount: number
  }
  receipts: {
    template: 'standard' | 'detailed' | 'minimal'
    includeQRCode: boolean
    includeBranding: boolean
    autoDownload: boolean
  }
  notifications: {
    paymentReminders: boolean
    reminderDaysBefore: number[]
    overdueNotifications: boolean
    parentNotifications: boolean
    teacherNotifications: boolean
  }
}

export interface PaymentFilter {
  dateRange: {
    startDate: string
    endDate: string
  }
  students: string[]
  categories: string[]
  paymentMethods: PaymentMethod[]
  statuses: Payment['status'][]
  amountRange: {
    min: number
    max: number
  }
  classes: string[]
  sections: string[]
  searchQuery: string
  overdueOnly: boolean
  pendingOnly: boolean
}

export interface PaymentExport {
  format: 'pdf' | 'excel' | 'csv'
  fields: string[]
  filters: PaymentFilter
  groupBy?: 'category' | 'class' | 'month' | 'paymentMethod'
  includeCharts: boolean
  includeImages: boolean
  orientation: 'portrait' | 'landscape'
}

export interface PaymentNotification {
  id: string
  type: 'payment_due' | 'payment_received' | 'payment_overdue' | 'payment_reminder'
  recipientType: 'student' | 'parent' | 'teacher' | 'admin'
  recipientId: string
  message: string
  channels: ('sms' | 'email' | 'push' | 'in-app')[]
  paymentId?: string
  studentId: string
  scheduledAt?: string
  sentAt?: string
  status: 'pending' | 'sent' | 'delivered' | 'failed'
  retryCount: number
  createdAt: string
}

// API Service Types
export interface PaymentService {
  // Dashboard
  getDashboardStats(): Promise<PaymentDashboardAdvanced>

  // Payments CRUD
  getPayments(filters: Partial<PaymentFilter>): Promise<PaymentAdvanced[]>
  createPayment(data: PaymentFormAdvanced): Promise<PaymentAdvanced>
  updatePayment(id: string, data: Partial<PaymentFormAdvanced>): Promise<PaymentAdvanced>
  cancelPayment(id: string, reason: string): Promise<void>
  refundPayment(id: string, amount: number, reason: string): Promise<PaymentAdvanced>

  // Categories
  getCategories(): Promise<PaymentCategory[]>
  createCategory(data: Omit<PaymentCategory, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentCategory>
  updateCategory(id: string, data: Partial<PaymentCategory>): Promise<PaymentCategory>
  deleteCategory(id: string): Promise<void>

  // Reports
  generateReport(filters: PaymentReportFilters): Promise<PaymentReportAdvanced>
  exportReport(exportConfig: PaymentExport): Promise<Blob>

  // Bulk operations
  bulkImport(data: BulkPaymentImport): Promise<BulkImportPaymentResult>
  bulkUpdate(paymentIds: string[], updates: Partial<Payment>): Promise<void>

  // Receipts
  generateReceipt(paymentId: string): Promise<PaymentReceipt>
  downloadReceipt(receiptNumber: string): Promise<Blob>
  emailReceipt(paymentId: string, email: string): Promise<void>

  // Notifications
  sendPaymentReminder(studentIds: string[]): Promise<void>
  scheduleNotification(notification: Omit<PaymentNotification, 'id' | 'createdAt'>): Promise<PaymentNotification>

  // Analytics
  getAnalytics(period: 'week' | 'month' | 'quarter' | 'year'): Promise<PaymentChart[]>
  getAuditLog(paymentId: string): Promise<PaymentAuditLog[]>

  // Settings
  getSettings(): Promise<PaymentSettings>
  updateSettings(settings: Partial<PaymentSettings>): Promise<PaymentSettings>
}