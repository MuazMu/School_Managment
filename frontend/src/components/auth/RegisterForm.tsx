'use client'

import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, GraduationCap, Mail, Lock, User, Building } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { apiClient } from '@/lib/api'
import toast from 'react-hot-toast'

const registerSchema = z.object({
  adminFirstName: z.string().min(2, 'First name must be at least 2 characters'),
  adminLastName: z.string().min(2, 'Last name must be at least 2 characters'),
  adminEmail: z.string().email('Please enter a valid email address'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/(?=.*[a-z])/, 'Password must contain at least one lowercase letter')
    .regex(/(?=.*[A-Z])/, 'Password must contain at least one uppercase letter')
    .regex(/(?=.*\d)/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
  organizationName: z.string().min(2, 'Organization name must be at least 2 characters'),
  branchName: z.string().min(2, 'Branch name must be at least 2 characters'),
  branchCity: z.string().min(2, 'City is required'),
  branchCountry: z.string().min(2, 'Country is required'),
  phone: z.string().optional(),
  terms: z.boolean().refine(val => val === true, 'You must accept the terms and conditions'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

type RegisterFormData = z.infer<typeof registerSchema>

export function RegisterForm() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true)
    try {
      await apiClient.register({
        organizationName: data.organizationName,
        adminFirstName: data.adminFirstName,
        adminLastName: data.adminLastName,
        adminEmail: data.adminEmail,
        password: data.password,
        branchName: data.branchName,
        branchAddress: {
          city: data.branchCity,
          country: data.branchCountry,
        },
        ...(data.phone && { branchContact: { phone: data.phone } }),
      })
      toast.success('Organization created successfully! Please sign in with your credentials.')
      navigate('/auth/login?message=Organization created successfully')
    } catch (error: any) {
      toast.error(error.message || 'Failed to create organization')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center">
            <div className="flex items-center">
              <GraduationCap className="h-10 w-10 text-primary-600" />
              <span className="ml-2 text-2xl font-bold text-gray-900">EduManage</span>
            </div>
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Start your free trial and transform your school management
          </p>
        </div>

        {/* Register Form */}
        <Card className="shadow-lg">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Sign up</CardTitle>
            <CardDescription className="text-center">
              Fill in your details to create your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  {...register('adminFirstName')}
                  type="text"
                  label="First name"
                  placeholder="John"
                  error={errors.adminFirstName?.message}
                  icon={<User className="h-4 w-4 text-gray-400" />}
                  autoComplete="given-name"
                  required
                />
                <Input
                  {...register('adminLastName')}
                  type="text"
                  label="Last name"
                  placeholder="Doe"
                  error={errors.adminLastName?.message}
                  icon={<User className="h-4 w-4 text-gray-400" />}
                  autoComplete="family-name"
                  required
                />
              </div>

              <Input
                {...register('adminEmail')}
                type="email"
                label="Email address"
                placeholder="john@school.edu"
                error={errors.adminEmail?.message}
                icon={<Mail className="h-4 w-4 text-gray-400" />}
                autoComplete="email"
                required
              />

              <Input
                {...register('organizationName')}
                type="text"
                label="School/Organization name"
                placeholder="Sunrise Elementary School"
                error={errors.organizationName?.message}
                icon={<Building className="h-4 w-4 text-gray-400" />}
                autoComplete="organization"
                required
              />

              <Input
                {...register('branchName')}
                type="text"
                label="Branch/Campus name"
                placeholder="Main Campus"
                error={errors.branchName?.message}
                icon={<Building className="h-4 w-4 text-gray-400" />}
                required
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  {...register('branchCity')}
                  type="text"
                  label="City"
                  placeholder="New York"
                  error={errors.branchCity?.message}
                  required
                />
                <Input
                  {...register('branchCountry')}
                  type="text"
                  label="Country"
                  placeholder="USA"
                  error={errors.branchCountry?.message}
                  required
                />
              </div>

              <Input
                {...register('phone')}
                type="tel"
                label="Phone number (optional)"
                placeholder="+1 (555) 123-4567"
                error={errors.phone?.message}
                autoComplete="tel"
              />

              <div className="relative">
                <Input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  label="Password"
                  placeholder="Create a strong password"
                  error={errors.password?.message}
                  icon={<Lock className="h-4 w-4 text-gray-400" />}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-8 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="relative">
                <Input
                  {...register('confirmPassword')}
                  type={showConfirmPassword ? 'text' : 'password'}
                  label="Confirm password"
                  placeholder="Confirm your password"
                  error={errors.confirmPassword?.message}
                  icon={<Lock className="h-4 w-4 text-gray-400" />}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-8 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    {...register('terms')}
                    id="terms"
                    type="checkbox"
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="terms" className="text-gray-700">
                    I agree to the{' '}
                    <Link to="/terms" className="text-primary-600 hover:text-primary-500">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="text-primary-600 hover:text-primary-500">
                      Privacy Policy
                    </Link>
                  </label>
                  {errors.terms && (
                    <p className="text-sm text-error-600 mt-1">{errors.terms.message}</p>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={isLoading}
                disabled={isLoading}
              >
                Create account
              </Button>
            </form>

            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Already have an account?</span>
                </div>
              </div>

              <div className="mt-6">
                <Link to="/auth/login">
                  <Button variant="outline" className="w-full">
                    Sign in instead
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Password Requirements */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-900 mb-2">Password requirements:</h4>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• At least 8 characters long</li>
            <li>• Contains uppercase and lowercase letters</li>
            <li>• Contains at least one number</li>
          </ul>
        </div>

        {/* Help Text */}
        <div className="text-center">
          <p className="text-xs text-gray-500">
            Need help? {' '}
            <Link to="/support" className="text-primary-600 hover:text-primary-500">
              Contact our support team
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}