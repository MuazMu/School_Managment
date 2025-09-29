'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm, Controller } from 'react-hook-form'
import { PaymentCategory, GradeAmount, LateFeeConfig, DiscountConfig } from '../../types/payment'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Badge } from '@/components/ui/Badge'
import { toast } from 'react-hot-toast'

interface PaymentCategoriesProps {
  onCategoryChange?: () => void
}

const CATEGORY_TYPES = [
  { value: 'tuition', label: 'Tuition Fee', icon: '📚' },
  { value: 'transportation', label: 'Transportation', icon: '🚌' },
  { value: 'meals', label: 'Meals & Cafeteria', icon: '🍽️' },
  { value: 'activities', label: 'Extra Activities', icon: '🎨' },
  { value: 'library', label: 'Library Fee', icon: '📖' },
  { value: 'lab', label: 'Laboratory Fee', icon: '🔬' },
  { value: 'sports', label: 'Sports Fee', icon: '⚽' },
  { value: 'registration', label: 'Registration Fee', icon: '📝' },
  { value: 'examination', label: 'Examination Fee', icon: '📊' },
  { value: 'other', label: 'Other Fee', icon: '💼' },
] as const

const FREQUENCIES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'semester', label: 'Semester' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'one-time', label: 'One Time' },
] as const

export function PaymentCategories({ onCategoryChange }: PaymentCategoriesProps) {
  const [categories, setCategories] = useState<PaymentCategory[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<PaymentCategory | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [showInactive, setShowInactive] = useState(false)

  const { control, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<PaymentCategory>({
    defaultValues: {
      name: '',
      description: '',
      baseAmount: 0,
      type: 'tuition',
      frequency: 'monthly',
      isActive: true,
      gradeSpecific: false,
      gradeAmounts: [],
      lateFeeConfig: {
        enabled: false,
        gracePeriodDays: 7,
        type: 'fixed',
        amount: 0
      },
      discountConfig: {
        enabled: false,
        type: 'sibling',
        percentage: 0,
        criteria: ''
      }
    }
  })

  const watchGradeSpecific = watch('gradeSpecific')
  const watchLateFeeEnabled = watch('lateFeeConfig.enabled')
  const watchDiscountEnabled = watch('discountConfig.enabled')

  // Mock data for grades (in real app, fetch from API)
  const grades = [
    { id: '1', name: 'Nursery' },
    { id: '2', name: 'KG-1' },
    { id: '3', name: 'KG-2' },
    { id: '4', name: 'Grade 1' },
    { id: '5', name: 'Grade 2' },
    { id: '6', name: 'Grade 3' },
    { id: '7', name: 'Grade 4' },
    { id: '8', name: 'Grade 5' },
  ]

  // Mock fetch categories
  const fetchCategories = async () => {
    setIsLoading(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))

      const mockCategories: PaymentCategory[] = [
        {
          id: '1',
          name: 'Monthly Tuition Fee',
          description: 'Regular monthly tuition fee for all grades',
          baseAmount: 500,
          type: 'tuition',
          frequency: 'monthly',
          dueDay: 5,
          isActive: true,
          gradeSpecific: true,
          gradeAmounts: [
            { gradeId: '1', gradeName: 'Nursery', amount: 300 },
            { gradeId: '2', gradeName: 'KG-1', amount: 350 },
            { gradeId: '3', gradeName: 'KG-2', amount: 400 },
            { gradeId: '4', gradeName: 'Grade 1', amount: 450 },
            { gradeId: '5', gradeName: 'Grade 2', amount: 500 },
          ],
          lateFeeConfig: {
            enabled: true,
            gracePeriodDays: 7,
            type: 'fixed',
            amount: 50,
            maxAmount: 200
          },
          discountConfig: {
            enabled: true,
            type: 'sibling',
            percentage: 10,
            criteria: 'Second child onwards gets 10% discount'
          },
          organizationId: 'org1',
          branchId: 'branch1',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z'
        },
        {
          id: '2',
          name: 'Transportation Fee',
          description: 'Monthly bus transportation fee',
          baseAmount: 150,
          type: 'transportation',
          frequency: 'monthly',
          dueDay: 1,
          isActive: true,
          gradeSpecific: false,
          lateFeeConfig: {
            enabled: true,
            gracePeriodDays: 5,
            type: 'percentage',
            amount: 5
          },
          discountConfig: {
            enabled: false,
            type: 'other',
            criteria: ''
          },
          organizationId: 'org1',
          branchId: 'branch1',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z'
        },
        {
          id: '3',
          name: 'Annual Sports Fee',
          description: 'Yearly sports and activities fee',
          baseAmount: 200,
          type: 'sports',
          frequency: 'yearly',
          isActive: true,
          gradeSpecific: false,
          lateFeeConfig: {
            enabled: false,
            gracePeriodDays: 0,
            type: 'fixed',
            amount: 0
          },
          discountConfig: {
            enabled: true,
            type: 'scholarship',
            percentage: 50,
            criteria: 'Merit scholarship students get 50% off'
          },
          organizationId: 'org1',
          branchId: 'branch1',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z'
        }
      ]

      setCategories(mockCategories)
    } catch (error) {
      console.error('Error fetching categories:', error)
      toast.error('Failed to load payment categories')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  const openModal = (category?: PaymentCategory) => {
    setEditingCategory(category || null)
    if (category) {
      reset(category)
    } else {
      reset({
        name: '',
        description: '',
        baseAmount: 0,
        type: 'tuition',
        frequency: 'monthly',
        isActive: true,
        gradeSpecific: false,
        gradeAmounts: [],
        lateFeeConfig: {
          enabled: false,
          gracePeriodDays: 7,
          type: 'fixed',
          amount: 0
        },
        discountConfig: {
          enabled: false,
          type: 'sibling',
          percentage: 0,
          criteria: ''
        }
      })
    }
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingCategory(null)
  }

  const onSubmit = async (data: PaymentCategory) => {
    setIsSubmitting(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))

      if (editingCategory) {
        // Update existing category
        setCategories(prev => prev.map(cat =>
          cat.id === editingCategory.id ? { ...data, id: editingCategory.id } : cat
        ))
        toast.success('Category updated successfully!')
      } else {
        // Create new category
        const newCategory: PaymentCategory = {
          ...data,
          id: Date.now().toString(),
          organizationId: 'org1',
          branchId: 'branch1',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
        setCategories(prev => [newCategory, ...prev])
        toast.success('Category created successfully!')
      }

      closeModal()
      onCategoryChange?.()
    } catch (error) {
      console.error('Error saving category:', error)
      toast.error('Failed to save category')
    } finally {
      setIsSubmitting(false)
    }
  }

  const toggleCategoryStatus = async (categoryId: string) => {
    try {
      setCategories(prev => prev.map(cat =>
        cat.id === categoryId ? { ...cat, isActive: !cat.isActive } : cat
      ))
      toast.success('Category status updated!')
      onCategoryChange?.()
    } catch (error) {
      console.error('Error updating category status:', error)
      toast.error('Failed to update category status')
    }
  }

  const deleteCategory = async (categoryId: string) => {
    if (!window.confirm('Are you sure you want to delete this category? This action cannot be undone.')) {
      return
    }

    try {
      setCategories(prev => prev.filter(cat => cat.id !== categoryId))
      toast.success('Category deleted successfully!')
      onCategoryChange?.()
    } catch (error) {
      console.error('Error deleting category:', error)
      toast.error('Failed to delete category')
    }
  }

  const addGradeAmount = () => {
    const currentGradeAmounts = watch('gradeAmounts') || []
    setValue('gradeAmounts', [
      ...currentGradeAmounts,
      { gradeId: '', gradeName: '', amount: 0 }
    ])
  }

  const removeGradeAmount = (index: number) => {
    const currentGradeAmounts = watch('gradeAmounts') || []
    setValue('gradeAmounts', currentGradeAmounts.filter((_, i) => i !== index))
  }

  const filteredCategories = categories.filter(category => {
    const matchesSearch = category.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         category.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesType = filterType === 'all' || category.type === filterType
    const matchesActive = showInactive || category.isActive

    return matchesSearch && matchesType && matchesActive
  })

  const getCategoryIcon = (type: string) => {
    return CATEGORY_TYPES.find(t => t.value === type)?.icon || '💼'
  }

  const getCategoryTypeLabel = (type: string) => {
    return CATEGORY_TYPES.find(t => t.value === type)?.label || type
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <LoadingSpinner size="lg" />
          <p className="text-secondary-600">Loading payment categories...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-secondary-900">Fee Categories</h2>
          <p className="text-secondary-600">
            Manage fee structures and payment categories
          </p>
        </div>
        <Button
          onClick={() => openModal()}
          className="bg-gradient-to-r from-primary-500 to-accent-500 hover:from-primary-600 hover:to-accent-600 shadow-vibrant"
        >
          <span className="mr-2">➕</span>
          Add New Category
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">
              Search Categories
            </label>
            <div className="relative">
              <Input
                placeholder="Search by name or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400">
                🔍
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">
              Filter by Type
            </label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">All Types</option>
              {CATEGORY_TYPES.map(type => (
                <option key={type.value} value={type.value}>
                  {type.icon} {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">
              Status Filter
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="showInactive"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
              />
              <label htmlFor="showInactive" className="text-sm text-secondary-700">
                Show inactive categories
              </label>
            </div>
          </div>

          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={fetchCategories}
              className="w-full"
            >
              🔄 Refresh
            </Button>
          </div>
        </div>
      </Card>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredCategories.map((category, index) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`p-6 hover:shadow-vibrant transition-all duration-300 ${
                category.isActive
                  ? 'border-l-4 border-l-success-500'
                  : 'border-l-4 border-l-secondary-400 opacity-60'
              }`}>
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl">
                        {getCategoryIcon(category.type)}
                      </div>
                      <div>
                        <h3 className="font-semibold text-secondary-900">{category.name}</h3>
                        <p className="text-sm text-secondary-600">
                          {getCategoryTypeLabel(category.type)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={category.isActive ? 'success' : 'secondary'}>
                        {category.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </div>

                  {/* Description */}
                  {category.description && (
                    <p className="text-sm text-secondary-600 line-clamp-2">
                      {category.description}
                    </p>
                  )}

                  {/* Amount Info */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-secondary-600">Base Amount:</span>
                      <span className="font-semibold text-primary-600">
                        ${category.baseAmount}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-secondary-600">Frequency:</span>
                      <Badge variant="outline">
                        {category.frequency}
                      </Badge>
                    </div>
                    {category.dueDay && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-secondary-600">Due Day:</span>
                        <span className="text-sm font-medium">
                          {category.dueDay}th of month
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Features */}
                  <div className="flex flex-wrap gap-2">
                    {category.gradeSpecific && (
                      <Badge variant="info" size="sm">
                        📊 Grade Specific
                      </Badge>
                    )}
                    {category.lateFeeConfig?.enabled && (
                      <Badge variant="warning" size="sm">
                        ⏰ Late Fee
                      </Badge>
                    )}
                    {category.discountConfig?.enabled && (
                      <Badge variant="success" size="sm">
                        💰 Discount
                      </Badge>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openModal(category)}
                      className="flex-1"
                    >
                      ✏️ Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleCategoryStatus(category.id)}
                      className={category.isActive ? 'text-warning-600' : 'text-success-600'}
                    >
                      {category.isActive ? '⏸️' : '▶️'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteCategory(category.id)}
                      className="text-error-600 hover:bg-error-50"
                    >
                      🗑️
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredCategories.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📋</div>
          <h3 className="text-lg font-semibold text-secondary-900 mb-2">
            No Categories Found
          </h3>
          <p className="text-secondary-600 mb-6">
            {searchQuery || filterType !== 'all'
              ? 'Try adjusting your filters to see more categories.'
              : 'Create your first payment category to get started.'
            }
          </p>
          {!searchQuery && filterType === 'all' && (
            <Button onClick={() => openModal()}>
              Add First Category
            </Button>
          )}
        </div>
      )}

      {/* Category Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingCategory ? 'Edit Category' : 'Add New Category'}
        size="xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Category Name *
              </label>
              <Controller
                name="name"
                control={control}
                rules={{ required: 'Category name is required' }}
                render={({ field }) => (
                  <Input
                    {...field}
                    placeholder="e.g., Monthly Tuition Fee"
                    error={errors.name?.message}
                  />
                )}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Category Type *
              </label>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <select
                    {...field}
                    className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    {CATEGORY_TYPES.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </option>
                    ))}
                  </select>
                )}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-2">
              Description
            </label>
            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <textarea
                  {...field}
                  placeholder="Brief description of this fee category"
                  className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  rows={3}
                />
              )}
            />
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Base Amount *
              </label>
              <Controller
                name="baseAmount"
                control={control}
                rules={{
                  required: 'Base amount is required',
                  min: { value: 0, message: 'Amount must be positive' }
                }}
                render={({ field }) => (
                  <Input
                    {...field}
                    type="number"
                    placeholder="0.00"
                    error={errors.baseAmount?.message}
                  />
                )}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Frequency *
              </label>
              <Controller
                name="frequency"
                control={control}
                render={({ field }) => (
                  <select
                    {...field}
                    className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    {FREQUENCIES.map(freq => (
                      <option key={freq.value} value={freq.value}>
                        {freq.label}
                      </option>
                    ))}
                  </select>
                )}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Due Day (for recurring)
              </label>
              <Controller
                name="dueDay"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    type="number"
                    min="1"
                    max="31"
                    placeholder="5"
                  />
                )}
              />
            </div>
          </div>

          {/* Grade-Specific Pricing */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Controller
                name="gradeSpecific"
                control={control}
                render={({ field }) => (
                  <input
                    type="checkbox"
                    {...field}
                    checked={field.value}
                    className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                  />
                )}
              />
              <label className="text-sm font-medium text-secondary-700">
                Different amounts for different grades
              </label>
            </div>

            {watchGradeSpecific && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-secondary-900">Grade-wise Amounts</h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addGradeAmount}
                  >
                    ➕ Add Grade
                  </Button>
                </div>

                <Controller
                  name="gradeAmounts"
                  control={control}
                  render={({ field }) => (
                    <div className="space-y-2">
                      {(field.value || []).map((gradeAmount, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <select
                            value={gradeAmount.gradeId}
                            onChange={(e) => {
                              const selectedGrade = grades.find(g => g.id === e.target.value)
                              const newGradeAmounts = [...(field.value || [])]
                              newGradeAmounts[index] = {
                                ...gradeAmount,
                                gradeId: e.target.value,
                                gradeName: selectedGrade?.name || ''
                              }
                              field.onChange(newGradeAmounts)
                            }}
                            className="flex-1 px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          >
                            <option value="">Select Grade</option>
                            {grades.map(grade => (
                              <option key={grade.id} value={grade.id}>
                                {grade.name}
                              </option>
                            ))}
                          </select>
                          <Input
                            type="number"
                            placeholder="Amount"
                            value={gradeAmount.amount}
                            onChange={(e) => {
                              const newGradeAmounts = [...(field.value || [])]
                              newGradeAmounts[index] = {
                                ...gradeAmount,
                                amount: parseFloat(e.target.value) || 0
                              }
                              field.onChange(newGradeAmounts)
                            }}
                            className="w-32"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeGradeAmount(index)}
                            className="text-error-600"
                          >
                            🗑️
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                />
              </motion.div>
            )}
          </div>

          {/* Late Fee Configuration */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Controller
                name="lateFeeConfig.enabled"
                control={control}
                render={({ field }) => (
                  <input
                    type="checkbox"
                    {...field}
                    checked={field.value}
                    className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                  />
                )}
              />
              <label className="text-sm font-medium text-secondary-700">
                Enable late fee for this category
              </label>
            </div>

            {watchLateFeeEnabled && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="grid md:grid-cols-3 gap-4 p-4 bg-warning-50 rounded-lg"
              >
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Grace Period (days)
                  </label>
                  <Controller
                    name="lateFeeConfig.gracePeriodDays"
                    control={control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        placeholder="7"
                      />
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Late Fee Type
                  </label>
                  <Controller
                    name="lateFeeConfig.type"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      >
                        <option value="fixed">Fixed Amount</option>
                        <option value="percentage">Percentage</option>
                      </select>
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Late Fee Amount
                  </label>
                  <Controller
                    name="lateFeeConfig.amount"
                    control={control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        type="number"
                        min="0"
                        placeholder="50"
                      />
                    )}
                  />
                </div>
              </motion.div>
            )}
          </div>

          {/* Discount Configuration */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Controller
                name="discountConfig.enabled"
                control={control}
                render={({ field }) => (
                  <input
                    type="checkbox"
                    {...field}
                    checked={field.value}
                    className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                  />
                )}
              />
              <label className="text-sm font-medium text-secondary-700">
                Enable discount for this category
              </label>
            </div>

            {watchDiscountEnabled && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4 p-4 bg-success-50 rounded-lg"
              >
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Discount Type
                    </label>
                    <Controller
                      name="discountConfig.type"
                      control={control}
                      render={({ field }) => (
                        <select
                          {...field}
                          className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        >
                          <option value="sibling">Sibling Discount</option>
                          <option value="early_payment">Early Payment</option>
                          <option value="scholarship">Scholarship</option>
                          <option value="staff">Staff Discount</option>
                          <option value="other">Other</option>
                        </select>
                      )}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Discount Percentage
                    </label>
                    <Controller
                      name="discountConfig.percentage"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          type="number"
                          min="0"
                          max="100"
                          placeholder="10"
                        />
                      )}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Discount Criteria
                  </label>
                  <Controller
                    name="discountConfig.criteria"
                    control={control}
                    render={({ field }) => (
                      <textarea
                        {...field}
                        placeholder="Describe when this discount applies"
                        className="w-full px-3 py-2 border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                        rows={2}
                      />
                    )}
                  />
                </div>
              </motion.div>
            )}
          </div>

          {/* Status */}
          <div className="flex items-center space-x-2">
            <Controller
              name="isActive"
              control={control}
              render={({ field }) => (
                <input
                  type="checkbox"
                  {...field}
                  checked={field.value}
                  className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                />
              )}
            />
            <label className="text-sm font-medium text-secondary-700">
              Active (students can be charged this fee)
            </label>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={closeModal}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-primary-500 to-accent-500 hover:from-primary-600 hover:to-accent-600"
            >
              {isSubmitting ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  {editingCategory ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                <>
                  {editingCategory ? '💾 Update Category' : '➕ Create Category'}
                </>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}