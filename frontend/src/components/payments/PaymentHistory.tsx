'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { apiClient } from '@/lib/api'
import { PaymentHistoryItem, PaymentMethod } from '@/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Badge } from '@/components/ui/Badge'
import { Table, TableColumn } from '@/components/ui/Table'

interface PaymentHistoryProps {
  studentId?: string
  limit?: number
  showFilters?: boolean
}

const STATUS_COLORS = {
  pending: 'warning',
  completed: 'success',
  failed: 'error',
  refunded: 'secondary',
  cancelled: 'error',
} as const

const METHOD_ICONS = {
  cash: '💵',
  cheque: '📋',
  bank_transfer: '🏦',
  online: '💳',
  card: '💳',
  demand_draft: '📄',
}

const EXPORT_OPTIONS = [
  { value: 'pdf', label: 'PDF Report', icon: '📄' },
  { value: 'excel', label: 'Excel File', icon: '📊' },
  { value: 'csv', label: 'CSV File', icon: '📈' },
]

export function PaymentHistory({ studentId, limit, showFilters = true }: PaymentHistoryProps) {
  const [payments, setPayments] = useState<PaymentHistoryItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | ''>('')
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({
    key: 'paidDate',
    direction: 'desc'
  })
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState<PaymentHistoryItem | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  // Fetch payments data
  const fetchPayments = async () => {
    setIsLoading(true)
    try {
      const params = {
        page: currentPage,
        limit: limit || 20,
        search: searchQuery,
        status: statusFilter,
        method: methodFilter,
        startDate: dateRange.start,
        endDate: dateRange.end,
        sortBy: sortConfig.key,
        sortOrder: sortConfig.direction,
      }

      const response = await apiClient.getPaymentHistory(studentId, params)
      setPayments(response.data || [])
      setTotalPages(response.pagination?.totalPages || 1)
    } catch (error) {
      console.error('Error fetching payment history:', error)
      setPayments([])
    } finally {
      setIsLoading(false)
    }
  }

  // Handle payment cancellation
  const handleCancelPayment = async () => {
    if (!selectedPayment) return

    try {
      await apiClient.cancelPayment(selectedPayment.id)
      setShowCancelModal(false)
      setSelectedPayment(null)
      await fetchPayments()
    } catch (error) {
      console.error('Error cancelling payment:', error)
    }
  }

  // Download receipt
  const downloadReceipt = async (receiptNumber: string) => {
    try {
      const blob = await apiClient.downloadReceipt(receiptNumber)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `receipt-${receiptNumber}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading receipt:', error)
    }
  }

  // Export data
  const handleExport = async (format: string) => {
    setIsExporting(true)
    try {
      const params = {
        format,
        search: searchQuery,
        status: statusFilter,
        method: methodFilter,
        startDate: dateRange.start,
        endDate: dateRange.end,
      }

      // This would be implemented in the backend
      // const blob = await apiClient.exportPayments(params)
      // const url = URL.createObjectURL(blob)
      // const a = document.createElement('a')
      // a.href = url
      // a.download = `payment-history.${format}`
      // a.click()
      // URL.revokeObjectURL(url)

      console.log('Export with params:', params)
    } catch (error) {
      console.error('Error exporting data:', error)
    } finally {
      setIsExporting(false)
    }
  }

  // Filter and sort payments
  const filteredAndSortedPayments = useMemo(() => {
    let filtered = [...payments]

    // Apply client-side search if needed
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(payment =>
        payment.studentName.toLowerCase().includes(query) ||
        payment.receiptNumber.toLowerCase().includes(query) ||
        payment.transactionId.toLowerCase().includes(query)
      )
    }

    return filtered
  }, [payments, searchQuery])

  // Table columns
  const columns: TableColumn<PaymentHistoryItem>[] = [
    {
      key: 'receiptNumber',
      label: 'Receipt #',
      sortable: true,
      render: (value, payment) => (
        <div className="space-y-1">
          <p className="font-mono text-sm font-medium text-primary-600">{value}</p>
          <p className="text-xs text-secondary-500">
            {new Date(payment.paidDate).toLocaleDateString()}
          </p>
        </div>
      )
    },
    ...(studentId ? [] : [{
      key: 'studentName' as keyof PaymentHistoryItem,
      label: 'Student',
      sortable: true,
      render: (value: any, payment: PaymentHistoryItem) => (
        <div className="space-y-1">
          <p className="font-medium text-secondary-900">{value}</p>
          <p className="text-xs text-secondary-500">{payment.className}</p>
        </div>
      )
    }]),
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (value) => (
        <div className="text-right">
          <p className="font-semibold text-lg text-secondary-900">${value}</p>
        </div>
      )
    },
    {
      key: 'method',
      label: 'Method',
      sortable: true,
      render: (value) => (
        <div className="flex items-center space-x-2">
          <span className="text-lg">{METHOD_ICONS[value as PaymentMethod]}</span>
          <span className="capitalize text-sm font-medium">{value.replace('_', ' ')}</span>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (value, payment) => (
        <div className="space-y-2">
          <Badge variant={STATUS_COLORS[value as keyof typeof STATUS_COLORS] || 'secondary'}>
            {value.charAt(0).toUpperCase() + value.slice(1)}
          </Badge>
          {payment.feeCategories.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {payment.feeCategories.slice(0, 2).map((category, index) => (
                <Badge key={index} variant="outline" size="sm">
                  {category}
                </Badge>
              ))}
              {payment.feeCategories.length > 2 && (
                <Badge variant="outline" size="sm">
                  +{payment.feeCategories.length - 2}
                </Badge>
              )}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id',
      label: 'Actions',
      render: (_, payment) => (
        <div className="flex items-center space-x-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadReceipt(payment.receiptNumber)}
            className="hover:shadow-gentle transition-all duration-200"
          >
            📄
          </Button>
          {payment.canCancel && payment.status === 'completed' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedPayment(payment)
                setShowCancelModal(true)
              }}
              className="text-error-600 hover:bg-error-50"
            >
              ✕
            </Button>
          )}
        </div>
      )
    }
  ]

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, statusFilter, methodFilter, dateRange])

  // Fetch data when dependencies change
  useEffect(() => {
    fetchPayments()
  }, [currentPage, sortConfig, searchQuery, statusFilter, methodFilter, dateRange])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-secondary-900">Payment History</h2>
          <p className="text-secondary-600">
            {payments.length} payment{payments.length !== 1 ? 's' : ''} found
          </p>
        </div>

        {showFilters && (
          <div className="flex items-center space-x-2">
            {EXPORT_OPTIONS.map((option) => (
              <Button
                key={option.value}
                variant="outline"
                size="sm"
                onClick={() => handleExport(option.value)}
                disabled={isExporting}
                className="hover:shadow-gentle transition-all duration-200"
              >
                {option.icon} {option.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      {showFilters && (
        <Card className="p-6 bg-gradient-to-r from-secondary-50 to-primary-50">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1">
                Search
              </label>
              <Input
                placeholder="Student, receipt, or transaction..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="animate-fade-in"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent animate-fade-in"
              >
                <option value="">All Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1">
                Payment Method
              </label>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as PaymentMethod | '')}
                className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent animate-fade-in"
              >
                <option value="">All Methods</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="online">Online Payment</option>
                <option value="card">Card</option>
                <option value="demand_draft">Demand Draft</option>
              </select>
            </div>

            <div className="flex space-x-2">
              <div className="flex-1">
                <label className="block text-sm font-medium text-secondary-700 mb-1">
                  From Date
                </label>
                <Input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                  className="animate-fade-in"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-secondary-700 mb-1">
                  To Date
                </label>
                <Input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                  className="animate-fade-in"
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Table */}
      <Card className="overflow-hidden">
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
                <p className="text-secondary-600">Loading payment history...</p>
              </div>
            </motion.div>
          ) : filteredAndSortedPayments.length > 0 ? (
            <motion.div
              key="table"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Table
                data={filteredAndSortedPayments}
                columns={columns}
                loading={isLoading}
                onSort={(key, direction) => setSortConfig({ key: key as string, direction })}
                pagination={{
                  page: currentPage,
                  limit: limit || 20,
                  total: totalPages * (limit || 20),
                  onPageChange: setCurrentPage
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="text-center py-12"
            >
              <div className="text-6xl mb-4 animate-bounce-gentle">📊</div>
              <h3 className="text-lg font-semibold text-secondary-900 mb-2">
                No Payment Records Found
              </h3>
              <p className="text-secondary-600 mb-6">
                {searchQuery || statusFilter || methodFilter
                  ? 'Try adjusting your filters to see more results.'
                  : 'No payments have been recorded yet.'}
              </p>
              {(searchQuery || statusFilter || methodFilter || dateRange.start || dateRange.end) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery('')
                    setStatusFilter('')
                    setMethodFilter('')
                    setDateRange({ start: '', end: '' })
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* Cancel Payment Modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Payment"
        size="md"
      >
        <div className="space-y-6">
          <div className="text-center">
            <div className="text-6xl mb-4 animate-bounce-gentle">⚠️</div>
            <h3 className="text-lg font-semibold text-secondary-900 mb-2">
              Are you sure you want to cancel this payment?
            </h3>
            <p className="text-secondary-600">
              This action cannot be undone. The payment will be marked as cancelled and a refund may be issued.
            </p>
          </div>

          {selectedPayment && (
            <Card className="p-4 bg-error-50 border-error-200">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Receipt #:</span>
                  <span className="font-mono">{selectedPayment.receiptNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Amount:</span>
                  <span className="font-semibold">${selectedPayment.amount}</span>
                </div>
                <div className="flex justify-between">
                  <span>Student:</span>
                  <span>{selectedPayment.studentName}</span>
                </div>
              </div>
            </Card>
          )}

          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              onClick={() => setShowCancelModal(false)}
            >
              Keep Payment
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelPayment}
              className="bg-error-500 hover:bg-error-600"
            >
              Cancel Payment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}