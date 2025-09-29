import * as React from 'react'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'

// Form Context
interface FormContextValue {
  errors: Record<string, string>
  setError: (field: string, message: string) => void
  clearError: (field: string) => void
  clearAllErrors: () => void
}

const FormContext = React.createContext<FormContextValue | undefined>(undefined)

export function useFormContext() {
  const context = React.useContext(FormContext)
  if (!context) {
    throw new Error('useFormContext must be used within a Form')
  }
  return context
}

// Form Provider
interface FormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  children: React.ReactNode
}

export function Form({ children, className, ...props }: FormProps) {
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const setError = React.useCallback((field: string, message: string) => {
    setErrors(prev => ({ ...prev, [field]: message }))
  }, [])

  const clearError = React.useCallback((field: string) => {
    setErrors(prev => {
      const newErrors = { ...prev }
      delete newErrors[field]
      return newErrors
    })
  }, [])

  const clearAllErrors = React.useCallback(() => {
    setErrors({})
  }, [])

  const contextValue = React.useMemo(
    () => ({ errors, setError, clearError, clearAllErrors }),
    [errors, setError, clearError, clearAllErrors]
  )

  return (
    <FormContext.Provider value={contextValue}>
      <form className={cn('space-y-6', className)} {...props}>
        {children}
      </form>
    </FormContext.Provider>
  )
}

// Form Item
interface FormItemProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

export function FormItem({ children, className, ...props }: FormItemProps) {
  return (
    <div className={cn('space-y-2', className)} {...props}>
      {children}
    </div>
  )
}

// Form Label
interface FormLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  children: React.ReactNode
  required?: boolean
}

export function FormLabel({ children, className, required, ...props }: FormLabelProps) {
  return (
    <Label className={cn('text-sm font-medium text-gray-700', className)} {...props}>
      {children}
      {required && <span className="text-red-500 ml-1">*</span>}
    </Label>
  )
}

// Form Control
interface FormControlProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

export function FormControl({ children, className, ...props }: FormControlProps) {
  return (
    <div className={cn('relative', className)} {...props}>
      {children}
    </div>
  )
}

// Form Description
interface FormDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  children: React.ReactNode
}

export function FormDescription({ children, className, ...props }: FormDescriptionProps) {
  return (
    <p className={cn('text-sm text-gray-500', className)} {...props}>
      {children}
    </p>
  )
}

// Form Message
interface FormMessageProps extends React.HTMLAttributes<HTMLParagraphElement> {
  field?: string
  children?: React.ReactNode
}

export function FormMessage({ field, children, className, ...props }: FormMessageProps) {
  const { errors } = useFormContext()
  const message = field ? errors[field] : children

  if (!message) return null

  return (
    <p className={cn('text-sm text-red-600', className)} {...props}>
      {message}
    </p>
  )
}

// Form Field Helper
interface FormFieldProps {
  name: string
  label?: string
  description?: string
  required?: boolean
  children: React.ReactNode
  className?: string
}

export function FormField({
  name,
  label,
  description,
  required,
  children,
  className
}: FormFieldProps) {
  return (
    <FormItem className={className}>
      {label && (
        <FormLabel htmlFor={name} required={required}>
          {label}
        </FormLabel>
      )}
      <FormControl>
        {children}
      </FormControl>
      {description && <FormDescription>{description}</FormDescription>}
      <FormMessage field={name} />
    </FormItem>
  )
}

// Hook for form validation
export function useFormValidation() {
  const { setError, clearError, clearAllErrors } = useFormContext()

  const validateField = React.useCallback(
    (field: string, value: any, rules: ValidationRule[]) => {
      clearError(field)

      for (const rule of rules) {
        const result = rule.validate(value)
        if (!result.isValid) {
          setError(field, result.message)
          return false
        }
      }
      return true
    },
    [setError, clearError]
  )

  const validateForm = React.useCallback(
    (formData: Record<string, any>, validationRules: Record<string, ValidationRule[]>) => {
      clearAllErrors()
      let isValid = true

      Object.entries(validationRules).forEach(([field, rules]) => {
        const fieldValid = validateField(field, formData[field], rules)
        if (!fieldValid) {
          isValid = false
        }
      })

      return isValid
    },
    [validateField, clearAllErrors]
  )

  return { validateField, validateForm }
}

// Validation types
export interface ValidationResult {
  isValid: boolean
  message: string
}

export interface ValidationRule {
  validate: (value: any) => ValidationResult
}

// Common validation rules
export const validationRules = {
  required: (message = 'This field is required'): ValidationRule => ({
    validate: (value) => ({
      isValid: value !== undefined && value !== null && value !== '',
      message
    })
  }),

  email: (message = 'Please enter a valid email address'): ValidationRule => ({
    validate: (value) => {
      if (!value) return { isValid: true, message: '' }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      return {
        isValid: emailRegex.test(value),
        message
      }
    }
  }),

  minLength: (min: number, message?: string): ValidationRule => ({
    validate: (value) => {
      if (!value) return { isValid: true, message: '' }
      return {
        isValid: value.length >= min,
        message: message || `Must be at least ${min} characters`
      }
    }
  }),

  maxLength: (max: number, message?: string): ValidationRule => ({
    validate: (value) => {
      if (!value) return { isValid: true, message: '' }
      return {
        isValid: value.length <= max,
        message: message || `Must be no more than ${max} characters`
      }
    }
  }),

  pattern: (regex: RegExp, message: string): ValidationRule => ({
    validate: (value) => {
      if (!value) return { isValid: true, message: '' }
      return {
        isValid: regex.test(value),
        message
      }
    }
  })
}