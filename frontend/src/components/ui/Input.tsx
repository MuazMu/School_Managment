import * as React from 'react'
import { cn } from '@/lib/utils'

// Custom hook for stable IDs
function useId(prefix: string = 'id'): string {
  const [id] = React.useState(() => {
    // Only generate ID on client side to avoid hydration mismatch
    if (typeof window === 'undefined') {
      return ''
    }
    return `${prefix}-${Math.random().toString(36).substr(2, 9)}`
  })

  // Use React's built-in useId if available (React 18+), otherwise use our generated ID
  const reactId = (React as any).useId?.()
  return reactId || id
}

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string
  label?: string
  description?: string
  icon?: React.ReactNode
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, label, description, icon, id, ...props }, ref) => {
    const generatedId = useId('input')
    const inputId = id || generatedId

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            {label}
            {props.required && <span className="text-error-500 ml-1">*</span>}
          </label>
        )}
        {description && (
          <p className="text-sm text-gray-500 mb-1">{description}</p>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              {icon}
            </div>
          )}
          <input
            type={type}
            className={cn(
              'flex h-10 w-full rounded-md border border-gray-300 bg-background py-2 text-sm ring-offset-background',
              'file:border-0 file:bg-transparent file:text-sm file:font-medium',
              'placeholder:text-gray-400',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:border-primary-500',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error && 'border-error-500 focus-visible:ring-error-500 focus-visible:border-error-500',
              icon ? 'pl-10 pr-3' : 'px-3',
              className
            )}
            ref={ref}
            id={inputId}
            {...props}
          />
        </div>
        {error && (
          <p className="text-sm text-error-600 mt-1">{error}</p>
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'

export { Input }