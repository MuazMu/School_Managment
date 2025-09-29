'use client'

import { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { AnimatePresence, motion } from 'framer-motion'
import { apiClient } from '@/lib/api'
import { PaymentFormData, PaymentFeeCategory, PaymentMethod, Student, PaymentTransactionDetails } from '@/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Badge } from '@/components/ui/Badge'

interface PaymentFormProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

interface FormStep {
  id: number
  title: string
  description: string
}

const FORM_STEPS: FormStep[] = [
  { id: 1, title: 'Student Selection', description: 'Search and select student' },
  { id: 2, title: 'Fee Categories', description: 'Select fees to pay' },
  { id: 3, title: 'Payment Details', description: 'Enter payment information' },
  { id: 4, title: 'Confirmation', description: 'Review and confirm payment' },
]

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: string }[] = [
  { value: 'cash', label: 'Cash', icon: '💵' },
  { value: 'cheque', label: 'Cheque', icon: '📋' },
  { value: 'bank_transfer', label: 'Bank Transfer', icon: '🏦' },
  { value: 'online', label: 'Online Payment', icon: '💳' },
  { value: 'card', label: 'Credit/Debit Card', icon: '💳' },
  { value: 'demand_draft', label: 'Demand Draft', icon: '📄' },
]

export function PaymentForm({ isOpen, onClose, onSuccess }: PaymentFormProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [students, setStudents] = useState<Student[]>([])
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [feeCategories, setFeeCategories] = useState<PaymentFeeCategory[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const [receiptData, setReceiptData] = useState<any>(null)

  const { control, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<PaymentFormData>({
    defaultValues: {
      studentId: '',
      feeCategories: [],
      paymentMethod: 'cash',
      amount: 0,
      remarks: '',
      transactionDetails: {}
    }
  })

  const watchedValues = watch()

  // Search students
  const searchStudents = async (query: string) => {
    if (query.length < 2) {
      setStudents([])
      return
    }

    setIsLoading(true)
    try {
      const response = await apiClient.getStudents({ search: query, limit: 10 })
      setStudents(response.data || [])
    } catch (error) {
      console.error('Error searching students:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Load fee categories for selected student
  const loadFeeCategories = async (studentId: string) => {
    setIsLoading(true)
    try {
      const response = await apiClient.getFees({ studentId })
      const categories: PaymentFeeCategory[] = response.data.map((fee: any) => ({
        id: fee.id,
        name: fee.feeStructure?.name || 'General Fee',
        amount: fee.amount,
        selected: false
      }))
      setFeeCategories(categories)
    } catch (error) {
      console.error('Error loading fee categories:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Handle student selection
  const handleStudentSelect = async (student: Student) => {
    setSelectedStudent(student)
    setValue('studentId', student.id)
    setSearchQuery(`${student.firstName} ${student.lastName} - ${student.studentId}`)
    await loadFeeCategories(student.id)
    setCurrentStep(2)
  }

  // Handle fee category selection
  const handleFeeCategoryToggle = (categoryId: string) => {
    const updatedCategories = feeCategories.map(cat =>
      cat.id === categoryId ? { ...cat, selected: !cat.selected } : cat
    )
    setFeeCategories(updatedCategories)
    setValue('feeCategories', updatedCategories.filter(cat => cat.selected))

    // Calculate total amount
    const totalAmount = updatedCategories
      .filter(cat => cat.selected)
      .reduce((sum, cat) => sum + cat.amount, 0)
    setValue('amount', totalAmount)
  }

  // Handle form submission
  const onSubmit = async (data: PaymentFormData) => {
    setIsSubmitting(true)
    try {
      const response = await apiClient.createPayment(data)
      setReceiptData(response.data)
      setShowReceipt(true)
      onSuccess()
    } catch (error) {
      console.error('Error creating payment:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Download receipt
  const downloadReceipt = async () => {
    if (!receiptData?.receiptNumber) return
    try {
      const blob = await apiClient.downloadReceipt(receiptData.receiptNumber)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `receipt-${receiptData.receiptNumber}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading receipt:', error)
    }
  }

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(1)
      setSelectedStudent(null)
      setFeeCategories([])
      setSearchQuery('')
      setShowReceipt(false)
      setReceiptData(null)
      reset()
    }
  }, [isOpen, reset])

  // Auto-search students
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery && !selectedStudent) {
        searchStudents(searchQuery)
      }
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, FORM_STEPS.length))
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1))

  const selectedCategories = feeCategories.filter(cat => cat.selected)
  const totalAmount = selectedCategories.reduce((sum, cat) => sum + cat.amount, 0)

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Record Payment" size="xl">
        <div className="space-y-6">
          {/* Progress Steps */}
          <div className="flex items-center justify-between">
            {FORM_STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-300 ${
                    currentStep === step.id
                      ? 'bg-gradient-to-r from-primary-500 to-accent-500 text-white animate-pulse-glow'
                      : currentStep > step.id
                      ? 'bg-success-500 text-white'
                      : 'bg-secondary-200 text-secondary-500'
                  }`}
                >
                  {currentStep > step.id ? '✓' : step.id}
                </div>
                {index < FORM_STEPS.length - 1 && (
                  <div
                    className={`w-20 h-0.5 mx-2 transition-all duration-300 ${
                      currentStep > step.id ? 'bg-success-500' : 'bg-secondary-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="text-center">
            <h3 className="text-lg font-semibold text-secondary-900">
              {FORM_STEPS[currentStep - 1].title}
            </h3>
            <p className="text-secondary-600">{FORM_STEPS[currentStep - 1].description}</p>
          </div>

          <AnimatePresence mode="wait">
            {/* Step 1: Student Selection */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div className="relative">
                  <Input
                    placeholder="Search student by name or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                    🔍
                  </div>
                </div>

                {isLoading && (
                  <div className="text-center py-4">
                    <LoadingSpinner size="sm" />
                  </div>
                )}

                {students.length > 0 && (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {students.map((student) => (
                      <Card
                        key={student.id}
                        className="p-3 cursor-pointer hover:bg-primary-50 transition-all duration-200 hover:shadow-gentle"
                        onClick={() => handleStudentSelect(student)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-secondary-900">
                              {student.firstName} {student.lastName}
                            </p>
                            <p className="text-sm text-secondary-600">
                              ID: {student.studentId} • Class: {student.classId}
                            </p>
                          </div>
                          <div className="text-primary-500">
                            →
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}

                {selectedStudent && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-center"
                  >
                    <Button onClick={nextStep} className="animate-bounce-gentle">
                      Continue with {selectedStudent.firstName} {selectedStudent.lastName}
                    </Button>
                  </motion.div>
                )}
              </motion.div>
            )}

            {/* Step 2: Fee Categories */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                {selectedStudent && (
                  <Card className="p-4 bg-gradient-to-r from-primary-50 to-accent-50 border-primary-200">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-primary-500 rounded-full flex items-center justify-center text-white font-bold">
                        {selectedStudent.firstName[0]}{selectedStudent.lastName[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-secondary-900">
                          {selectedStudent.firstName} {selectedStudent.lastName}
                        </p>
                        <p className="text-sm text-secondary-600">
                          ID: {selectedStudent.studentId}
                        </p>
                      </div>
                    </div>
                  </Card>
                )}

                <div className="space-y-3">
                  <h4 className="font-medium text-secondary-900">Select Fee Categories</h4>
                  {isLoading ? (
                    <div className="text-center py-8">
                      <LoadingSpinner />
                    </div>
                  ) : feeCategories.length > 0 ? (
                    feeCategories.map((category) => (
                      <Card
                        key={category.id}
                        className={`p-4 cursor-pointer transition-all duration-200 ${
                          category.selected
                            ? 'bg-gradient-to-r from-success-50 to-education-50 border-success-300 shadow-education'
                            : 'hover:shadow-gentle'
                        }`}
                        onClick={() => handleFeeCategoryToggle(category.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div
                              className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-200 ${
                                category.selected
                                  ? 'bg-success-500 border-success-500'
                                  : 'border-secondary-300'
                              }`}
                            >
                              {category.selected && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="text-white text-xs"
                                >
                                  ✓
                                </motion.div>
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-secondary-900">{category.name}</p>
                            </div>
                          </div>
                          <Badge variant={category.selected ? 'success' : 'secondary'}>
                            ${category.amount}
                          </Badge>
                        </div>
                      </Card>
                    ))
                  ) : (
                    <div className="text-center py-8 text-secondary-600">
                      No pending fees found for this student
                    </div>
                  )}
                </div>

                {selectedCategories.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-r from-primary-500 to-accent-500 text-white p-4 rounded-lg"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Total Amount:</span>
                      <span className="text-xl font-bold">${totalAmount}</span>
                    </div>
                  </motion.div>
                )}

                <div className="flex justify-between">
                  <Button variant="outline" onClick={prevStep}>
                    Previous
                  </Button>
                  <Button
                    onClick={nextStep}
                    disabled={selectedCategories.length === 0}
                    className="animate-pulse-gentle"
                  >
                    Continue to Payment
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Payment Details */}
            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Payment Method Selection */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-secondary-900">Payment Method</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {PAYMENT_METHODS.map((method) => (
                        <Card
                          key={method.value}
                          className={`p-3 cursor-pointer text-center transition-all duration-200 ${
                            watchedValues.paymentMethod === method.value
                              ? 'bg-gradient-to-r from-primary-500 to-accent-500 text-white shadow-vibrant'
                              : 'hover:shadow-gentle'
                          }`}
                          onClick={() => setValue('paymentMethod', method.value)}
                        >
                          <div className="text-2xl mb-1">{method.icon}</div>
                          <p className="text-sm font-medium">{method.label}</p>
                        </Card>
                      ))}
                    </div>
                  </div>

                  {/* Transaction Details */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-secondary-900">Transaction Details</h4>

                    {watchedValues.paymentMethod === 'cheque' && (
                      <div className="space-y-3">
                        <Controller
                          name="transactionDetails.chequeNumber"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              placeholder="Cheque Number"
                              className="animate-fade-in"
                            />
                          )}
                        />
                        <Controller
                          name="transactionDetails.chequeDate"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              type="date"
                              placeholder="Cheque Date"
                              className="animate-fade-in"
                            />
                          )}
                        />
                        <Controller
                          name="transactionDetails.bankName"
                          control={control}
                          render={({ field }) => (
                            <Input
                              {...field}
                              placeholder="Bank Name"
                              className="animate-fade-in"
                            />
                          )}
                        />
                      </div>
                    )}

                    {(watchedValues.paymentMethod === 'bank_transfer' || watchedValues.paymentMethod === 'online') && (
                      <Controller
                        name="transactionDetails.transactionId"
                        control={control}
                        render={({ field }) => (
                          <Input
                            {...field}
                            placeholder="Transaction ID / Reference Number"
                            className="animate-fade-in"
                          />
                        )}
                      />
                    )}

                    <Controller
                      name="remarks"
                      control={control}
                      render={({ field }) => (
                        <textarea
                          {...field}
                          placeholder="Additional remarks (optional)"
                          className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                          rows={3}
                        />
                      )}
                    />
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="outline" onClick={prevStep}>
                    Previous
                  </Button>
                  <Button onClick={nextStep} className="animate-pulse-gentle">
                    Review Payment
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Step 4: Confirmation */}
            {currentStep === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-gradient-to-r from-primary-50 to-accent-50 p-6 rounded-xl">
                  <h4 className="font-semibold text-secondary-900 mb-4">Payment Summary</h4>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Student:</span>
                      <span className="font-medium">
                        {selectedStudent?.firstName} {selectedStudent?.lastName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Payment Method:</span>
                      <span className="font-medium">
                        {PAYMENT_METHODS.find(m => m.value === watchedValues.paymentMethod)?.label}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <span>Fee Categories:</span>
                      <div className="ml-4">
                        {selectedCategories.map((category) => (
                          <div key={category.id} className="flex justify-between text-sm">
                            <span>{category.name}</span>
                            <span>${category.amount}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="border-t pt-3 flex justify-between text-lg font-semibold">
                      <span>Total Amount:</span>
                      <span className="text-primary-600">${totalAmount}</span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="outline" onClick={prevStep}>
                    Previous
                  </Button>
                  <Button
                    onClick={handleSubmit(onSubmit)}
                    disabled={isSubmitting}
                    className="bg-gradient-to-r from-success-500 to-education-500 hover:from-success-600 hover:to-education-600 animate-glow-pulse"
                  >
                    {isSubmitting ? (
                      <>
                        <LoadingSpinner size="sm" className="mr-2" />
                        Processing...
                      </>
                    ) : (
                      'Confirm Payment'
                    )}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Modal>

      {/* Receipt Success Modal */}
      <Modal
        isOpen={showReceipt}
        onClose={() => {
          setShowReceipt(false)
          onClose()
        }}
        title="Payment Successful!"
        size="md"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-6"
        >
          <div className="text-6xl animate-bounce-gentle">✅</div>

          <div>
            <h3 className="text-xl font-semibold text-success-600 mb-2">
              Payment Recorded Successfully!
            </h3>
            <p className="text-secondary-600">
              Receipt #{receiptData?.receiptNumber}
            </p>
          </div>

          <Card className="p-4 bg-gradient-to-r from-success-50 to-education-50">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Amount Paid:</span>
                <span className="font-semibold">${receiptData?.amount}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment Date:</span>
                <span>{new Date().toLocaleDateString()}</span>
              </div>
            </div>
          </Card>

          <div className="flex space-x-3">
            <Button
              variant="outline"
              onClick={downloadReceipt}
              className="flex-1"
            >
              📄 Download Receipt
            </Button>
            <Button
              onClick={() => {
                setShowReceipt(false)
                onClose()
              }}
              className="flex-1"
            >
              Close
            </Button>
          </div>
        </motion.div>
      </Modal>
    </>
  )
}