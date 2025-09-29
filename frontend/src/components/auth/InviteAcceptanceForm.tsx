'use client'

import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, GraduationCap, Mail, Lock, User, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { apiClient } from '@/lib/api'
import toast from 'react-hot-toast'

const inviteAcceptanceSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/(?=.*[a-z])/, 'Password must contain at least one lowercase letter')
    .regex(/(?=.*[A-Z])/, 'Password must contain at least one uppercase letter')
    .regex(/(?=.*\d)/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
  phone: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

type InviteAcceptanceFormData = z.infer<typeof inviteAcceptanceSchema>

interface InviteData {
  email: string
  role: string
  organizationName: string
  branchName?: string
  inviterName: string
  expiresAt: string
}

interface InviteAcceptanceFormProps {
  token: string
}

export function InviteAcceptanceForm({ token }: InviteAcceptanceFormProps) {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingInvite, setIsLoadingInvite] = useState(true)
  const [inviteData, setInviteData] = useState<InviteData | null>(null)
  const [inviteError, setInviteError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InviteAcceptanceFormData>({
    resolver: zodResolver(inviteAcceptanceSchema),
  })

  // Fetch invite details
  useEffect(() => {
    const fetchInviteDetails = async () => {
      try {
        // TODO: Replace with actual API call
        const response = await fetch(`/api/auth/invite/${token}`)
        if (!response.ok) {
          throw new Error('Invalid or expired invite')
        }
        const data = await response.json()
        setInviteData(data)
      } catch (error: any) {
        setInviteError(error.message || 'Failed to load invite details')
      } finally {
        setIsLoadingInvite(false)
      }
    }

    fetchInviteDetails()
  }, [token])

  const onSubmit = async (data: InviteAcceptanceFormData) => {
    setIsLoading(true)
    try {
      await apiClient.acceptInvite(token, data)
      toast.success('Account created successfully! Welcome to the team!')
      navigate('/auth/login?message=Account created successfully. Please sign in.')
    } catch (error: any) {
      toast.error(error.message || 'Failed to accept invite')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoadingInvite) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Loading invite details...</p>
        </div>
      </div>
    )
  }

  if (inviteError || !inviteData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full text-center">
          <div className="flex justify-center">
            <div className="flex items-center">
              <GraduationCap className="h-10 w-10 text-primary-600" />
              <span className="ml-2 text-2xl font-bold text-gray-900">SchoolHub</span>
            </div>
          </div>
          <Card className="mt-8">
            <CardContent className="p-6">
              <div className="text-center">
                <UserCheck className="h-12 w-12 text-error-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Invalid or Expired Invite
                </h3>
                <p className="text-gray-600 mb-4">
                  {inviteError || 'This invite link is no longer valid.'}
                </p>
                <Link to="/">
                  <Button>Return to Home</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const isExpired = new Date(inviteData.expiresAt) < new Date()

  if (isExpired) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full text-center">
          <div className="flex justify-center">
            <div className="flex items-center">
              <GraduationCap className="h-10 w-10 text-primary-600" />
              <span className="ml-2 text-2xl font-bold text-gray-900">SchoolHub</span>
            </div>
          </div>
          <Card className="mt-8">
            <CardContent className="p-6">
              <div className="text-center">
                <UserCheck className="h-12 w-12 text-warning-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Invite Expired
                </h3>
                <p className="text-gray-600 mb-4">
                  This invite has expired. Please contact your administrator for a new invite.
                </p>
                <Link to="/">
                  <Button>Return to Home</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center">
            <div className="flex items-center">
              <GraduationCap className="h-10 w-10 text-primary-600" />
              <span className="ml-2 text-2xl font-bold text-gray-900">SchoolHub</span>
            </div>
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            You're invited!
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Complete your profile to join the team
          </p>
        </div>

        {/* Invite Details */}
        <Card className="bg-primary-50 border-primary-200">
          <CardContent className="p-4">
            <div className="text-center">
              <UserCheck className="h-8 w-8 text-primary-600 mx-auto mb-2" />
              <h3 className="font-medium text-gray-900">
                You've been invited to join
              </h3>
              <p className="text-lg font-semibold text-primary-700 mt-1">
                {inviteData.organizationName}
              </p>
              {inviteData.branchName && (
                <p className="text-sm text-gray-600">
                  Branch: {inviteData.branchName}
                </p>
              )}
              <div className="flex items-center justify-center mt-2 space-x-2">
                <Badge variant="default">{inviteData.role}</Badge>
                <span className="text-xs text-gray-500">•</span>
                <span className="text-xs text-gray-500">
                  Invited by {inviteData.inviterName}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Email: {inviteData.email}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Accept Invite Form */}
        <Card className="shadow-lg">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Complete your profile</CardTitle>
            <CardDescription className="text-center">
              Fill in your details to accept the invitation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  {...register('firstName')}
                  type="text"
                  label="First name"
                  placeholder="John"
                  error={errors.firstName?.message}
                  icon={<User className="h-4 w-4 text-gray-400" />}
                  autoComplete="given-name"
                  required
                />
                <Input
                  {...register('lastName')}
                  type="text"
                  label="Last name"
                  placeholder="Doe"
                  error={errors.lastName?.message}
                  icon={<User className="h-4 w-4 text-gray-400" />}
                  autoComplete="family-name"
                  required
                />
              </div>

              <Input
                type="email"
                label="Email address"
                value={inviteData.email}
                disabled
                icon={<Mail className="h-4 w-4 text-gray-400" />}
              />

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

              <div className="flex space-x-4">
                <Link to="/" className="flex-1">
                  <Button type="button" variant="outline" className="w-full">
                    Decline
                  </Button>
                </Link>
                <Button
                  type="submit"
                  className="flex-1"
                  loading={isLoading}
                  disabled={isLoading}
                >
                  Accept & Join
                </Button>
              </div>
            </form>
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
      </div>
    </div>
  )
}