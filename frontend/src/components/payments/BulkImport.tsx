'use client'

import { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { apiClient } from '@/lib/api'
import { BulkImportPaymentResult } from '@/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Badge } from '@/components/ui/Badge'

interface BulkImportProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

interface UploadState {
  status: 'idle' | 'uploading' | 'processing' | 'completed' | 'error'
  progress: number
  file: File | null
  result: BulkImportPaymentResult | null
  error: string | null
}

const TEMPLATE_COLUMNS = [
  'Student ID',
  'Student Name',
  'Fee Categories',
  'Amount',
  'Payment Method',
  'Transaction Details',
  'Payment Date',
  'Remarks'
]

const SAMPLE_DATA = [
  ['STD001', 'John Doe', 'Tuition,Library', '500', 'cash', '', '2024-01-15', 'Monthly fees'],
  ['STD002', 'Jane Smith', 'Tuition,Transport', '750', 'cheque', 'CHQ123456', '2024-01-16', 'All fees paid'],
  ['STD003', 'Bob Johnson', 'Tuition', '400', 'bank_transfer', 'TXN789012', '2024-01-17', ''],
]

export function BulkImport({ isOpen, onClose, onSuccess }: BulkImportProps) {
  const [uploadState, setUploadState] = useState<UploadState>({
    status: 'idle',
    progress: 0,
    file: null,
    result: null,
    error: null
  })
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Handle file selection
  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return

    const file = files[0]
    const allowedTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]

    if (!allowedTypes.includes(file.type)) {
      setUploadState(prev => ({
        ...prev,
        status: 'error',
        error: 'Please select a CSV or Excel file'
      }))
      return
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      setUploadState(prev => ({
        ...prev,
        status: 'error',
        error: 'File size must be less than 10MB'
      }))
      return
    }

    setUploadState(prev => ({
      ...prev,
      file,
      status: 'idle',
      error: null
    }))
  }, [])

  // Handle drag and drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    handleFileSelect(e.dataTransfer.files)
  }, [handleFileSelect])

  // Upload and process file
  const handleUpload = async () => {
    if (!uploadState.file) return

    setUploadState(prev => ({ ...prev, status: 'uploading', progress: 0 }))

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadState(prev => {
          if (prev.progress >= 90) {
            clearInterval(progressInterval)
            return { ...prev, status: 'processing', progress: 90 }
          }
          return { ...prev, progress: prev.progress + 10 }
        })
      }, 200)

      const result = await apiClient.bulkImportPayments(uploadState.file)

      clearInterval(progressInterval)
      setUploadState(prev => ({
        ...prev,
        status: 'completed',
        progress: 100,
        result: result.data
      }))

      if (result.data.successful > 0) {
        onSuccess()
      }
    } catch (error: any) {
      setUploadState(prev => ({
        ...prev,
        status: 'error',
        error: error.message || 'Upload failed'
      }))
    }
  }

  // Download template
  const downloadTemplate = () => {
    const csvContent = [
      TEMPLATE_COLUMNS.join(','),
      ...SAMPLE_DATA.map(row => row.join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'payment-import-template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  // Reset upload state
  const resetUpload = () => {
    setUploadState({
      status: 'idle',
      progress: 0,
      file: null,
      result: null,
      error: null
    })
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Handle modal close
  const handleClose = () => {
    resetUpload()
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Bulk Import Payments" size="xl">
      <div className="space-y-6">
        <AnimatePresence mode="wait">
          {uploadState.status === 'idle' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Instructions */}
              <div className="bg-gradient-to-r from-primary-50 to-accent-50 p-6 rounded-xl">
                <h3 className="font-semibold text-secondary-900 mb-3">
                  📋 Import Instructions
                </h3>
                <div className="space-y-2 text-sm text-secondary-700">
                  <p>• Download the template file and fill in payment details</p>
                  <p>• Ensure all student IDs exist in the system</p>
                  <p>• Use comma-separated fee categories (e.g., "Tuition,Library")</p>
                  <p>• Payment methods: cash, cheque, bank_transfer, online, card, demand_draft</p>
                  <p>• Date format: YYYY-MM-DD</p>
                </div>
              </div>

              {/* Template Download */}
              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-secondary-900">Download Template</h4>
                    <p className="text-sm text-secondary-600">
                      Get the CSV template with sample data and proper formatting
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={downloadTemplate}
                    className="hover:shadow-gentle transition-all duration-200"
                  >
                    📥 Download Template
                  </Button>
                </div>
              </Card>

              {/* File Upload Area */}
              <Card
                className={`p-8 border-2 border-dashed transition-all duration-300 cursor-pointer ${
                  uploadState.error
                    ? 'border-error-300 bg-error-50'
                    : 'border-primary-300 bg-primary-50 hover:border-primary-400 hover:bg-primary-100'
                }`}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => handleFileSelect(e.target.files)}
                  className="hidden"
                />

                <div className="text-center space-y-4">
                  <motion.div
                    animate={{
                      scale: uploadState.file ? 1.1 : 1,
                      rotate: uploadState.file ? [0, -5, 5, 0] : 0
                    }}
                    transition={{ duration: 0.3 }}
                    className="text-6xl"
                  >
                    {uploadState.error ? '❌' : uploadState.file ? '📊' : '📁'}
                  </motion.div>

                  {uploadState.file ? (
                    <div className="space-y-2">
                      <p className="font-medium text-secondary-900">
                        {uploadState.file.name}
                      </p>
                      <p className="text-sm text-secondary-600">
                        {(uploadState.file.size / 1024).toFixed(1)} KB
                      </p>
                      <Badge variant="success" className="animate-bounce-gentle">
                        Ready to Upload
                      </Badge>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="font-medium text-secondary-900">
                        {uploadState.error || 'Drop your CSV/Excel file here'}
                      </p>
                      <p className="text-sm text-secondary-600">
                        or click to browse files
                      </p>
                    </div>
                  )}
                </div>
              </Card>

              {/* Action Buttons */}
              <div className="flex justify-between">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <div className="flex space-x-3">
                  {uploadState.file && (
                    <Button variant="outline" onClick={resetUpload}>
                      Clear File
                    </Button>
                  )}
                  <Button
                    onClick={handleUpload}
                    disabled={!uploadState.file}
                    className="bg-gradient-to-r from-primary-500 to-accent-500 hover:from-primary-600 hover:to-accent-600 animate-pulse-gentle"
                  >
                    🚀 Start Import
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {(uploadState.status === 'uploading' || uploadState.status === 'processing') && (
            <motion.div
              key="progress"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="space-y-6"
            >
              <div className="text-center space-y-4">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="text-6xl"
                >
                  ⚡
                </motion.div>

                <div>
                  <h3 className="text-xl font-semibold text-secondary-900">
                    {uploadState.status === 'uploading' ? 'Uploading File...' : 'Processing Payments...'}
                  </h3>
                  <p className="text-secondary-600">
                    {uploadState.status === 'uploading'
                      ? 'Please wait while we upload your file'
                      : 'Validating and importing payment records'
                    }
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progress</span>
                  <span>{uploadState.progress}%</span>
                </div>
                <div className="w-full bg-secondary-200 rounded-full h-3 overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadState.progress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </div>

              {uploadState.file && (
                <Card className="p-4 bg-secondary-50">
                  <div className="flex items-center justify-between text-sm">
                    <span>File: {uploadState.file.name}</span>
                    <span>{(uploadState.file.size / 1024).toFixed(1)} KB</span>
                  </div>
                </Card>
              )}
            </motion.div>
          )}

          {uploadState.status === 'completed' && uploadState.result && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="text-6xl"
                >
                  ✅
                </motion.div>

                <div>
                  <h3 className="text-xl font-semibold text-success-600">
                    Import Completed!
                  </h3>
                  <p className="text-secondary-600">
                    Your payment data has been processed
                  </p>
                </div>
              </div>

              {/* Results Summary */}
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="p-4 bg-gradient-to-r from-success-50 to-education-50 border-success-200">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-success-600">
                      {uploadState.result.successful}
                    </div>
                    <div className="text-sm text-success-700">Successful</div>
                  </div>
                </Card>

                <Card className="p-4 bg-gradient-to-r from-warning-50 to-highlight-50 border-warning-200">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-warning-600">
                      {uploadState.result.failed}
                    </div>
                    <div className="text-sm text-warning-700">Failed</div>
                  </div>
                </Card>

                <Card className="p-4 bg-gradient-to-r from-secondary-50 to-primary-50 border-secondary-200">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-secondary-600">
                      {uploadState.result.total}
                    </div>
                    <div className="text-sm text-secondary-700">Total Records</div>
                  </div>
                </Card>
              </div>

              {/* Detailed Results */}
              {uploadState.result.duplicates > 0 && (
                <Card className="p-4 bg-warning-50 border-warning-200">
                  <div className="flex items-center space-x-2">
                    <span className="text-warning-500">⚠️</span>
                    <span className="font-medium text-warning-700">
                      {uploadState.result.duplicates} duplicate record(s) were skipped
                    </span>
                  </div>
                </Card>
              )}

              {uploadState.result.invalidStudents.length > 0 && (
                <Card className="p-4 bg-error-50 border-error-200">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-error-500">❌</span>
                      <span className="font-medium text-error-700">
                        Invalid Student IDs Found
                      </span>
                    </div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {uploadState.result.invalidStudents.map((invalid, index) => (
                        <div key={index} className="text-sm text-error-600">
                          Row {invalid.row}: {invalid.studentId} - {invalid.error}
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              )}

              {uploadState.result.errors.length > 0 && (
                <Card className="p-4 bg-error-50 border-error-200">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-error-500">❌</span>
                      <span className="font-medium text-error-700">
                        Import Errors
                      </span>
                    </div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {uploadState.result.errors.map((error, index) => (
                        <div key={index} className="text-sm text-error-600">
                          Row {error.row}: {error.errors.join(', ')}
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              )}

              <div className="flex justify-between">
                <Button variant="outline" onClick={resetUpload}>
                  Import More Files
                </Button>
                <Button onClick={handleClose} className="bg-gradient-to-r from-success-500 to-education-500">
                  Done
                </Button>
              </div>
            </motion.div>
          )}

          {uploadState.status === 'error' && (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="space-y-6"
            >
              <div className="text-center space-y-4">
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="text-6xl"
                >
                  ❌
                </motion.div>

                <div>
                  <h3 className="text-xl font-semibold text-error-600">
                    Import Failed
                  </h3>
                  <p className="text-secondary-600">
                    {uploadState.error || 'An error occurred during import'}
                  </p>
                </div>
              </div>

              <Card className="p-4 bg-error-50 border-error-200">
                <div className="text-sm text-error-700">
                  <p className="font-medium mb-2">Troubleshooting Tips:</p>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>Check that all student IDs exist in the system</li>
                    <li>Ensure date format is YYYY-MM-DD</li>
                    <li>Verify payment methods are valid</li>
                    <li>Make sure file size is under 10MB</li>
                    <li>Use the provided template format</li>
                  </ul>
                </div>
              </Card>

              <div className="flex justify-between">
                <Button variant="outline" onClick={resetUpload}>
                  Try Again
                </Button>
                <Button onClick={handleClose}>
                  Close
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  )
}