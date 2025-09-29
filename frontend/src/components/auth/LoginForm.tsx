'use client'

import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, GraduationCap, Mail, Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
})

type LoginFormData = z.infer<typeof loginSchema>

export function LoginForm() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    try {
      await login(data.email, data.password)
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (error) {
      toast.error('Invalid email or password')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-education-50/30 to-accent-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-r from-primary-400/20 via-education-400/15 to-accent-400/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-r from-accent-400/15 to-premium-400/10 rounded-full blur-3xl animate-float" style={{animationDelay: '2s'}}></div>
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-gradient-to-r from-education-300/10 to-highlight-300/10 rounded-full blur-2xl animate-pulse-gentle"></div>
      </div>

      <div className="max-w-md w-full space-y-8 relative z-10">
        {/* Header */}
        <div className="text-center">
          <Link to="/" className="flex justify-center group">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-primary-500 via-education-500 to-accent-500 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/25 animate-glow group-hover:scale-105 transition-transform duration-200">
                <GraduationCap className="h-7 w-7 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-primary-800 bg-clip-text text-transparent">
                EduManage
              </span>
            </div>
          </Link>
          <h2 className="mt-8 text-3xl md:text-4xl font-bold text-gray-900">
            Welcome Back
          </h2>
          <p className="mt-2 text-lg text-gray-600">
            Sign in to continue to your <span className="text-education-600 font-semibold">dashboard</span>
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-100 shadow-vibrant p-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-50/30 via-education-50/20 to-accent-50/30 opacity-50"></div>

          <div className="relative z-10">
            <div className="text-center mb-8">
              <h3 className="text-2xl font-semibold text-gray-900 mb-2">Sign In</h3>
              <p className="text-gray-600">Enter your credentials to access your account</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <Input
                  {...register('email')}
                  type="email"
                  label="Email Address"
                  placeholder="Enter your email"
                  error={errors.email?.message}
                  icon={<Mail className="h-4 w-4 text-gray-400" />}
                  autoComplete="email"
                  required
                  className="bg-white/70 backdrop-blur-sm border border-gray-200 focus:border-primary-500 focus:ring-primary-500/20 rounded-xl"
                />
              </div>

              <div className="relative">
                <Input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  label="Password"
                  placeholder="Enter your password"
                  error={errors.password?.message}
                  icon={<Lock className="h-4 w-4 text-gray-400" />}
                  autoComplete="current-password"
                  required
                  className="bg-white/70 backdrop-blur-sm border border-gray-200 focus:border-primary-500 focus:ring-primary-500/20 rounded-xl"
                />
                <button
                  type="button"
                  className="absolute right-3 top-8 text-gray-400 hover:text-gray-600 transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    {...register('rememberMe')}
                    id="remember-me"
                    type="checkbox"
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900 font-medium">
                    Remember me
                  </label>
                </div>

                <Link
                  to="/auth/forgot-password"
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-primary-600 via-education-500 to-accent-500 text-white py-3 rounded-xl text-lg font-semibold hover:shadow-vibrant transition-all duration-300 relative overflow-hidden group animate-glow"
                loading={isLoading}
                disabled={isLoading}
              >
                <span className="relative z-10">
                  {isLoading ? 'Signing in...' : 'Sign In'}
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-primary-500 via-education-400 to-accent-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Button>
            </form>

            <div className="mt-8">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500 font-medium">Don't have an account?</span>
                </div>
              </div>

              <div className="mt-6">
                <Link to="/auth/register">
                  <Button
                    variant="outline"
                    className="w-full border-2 border-gray-200 text-gray-700 hover:border-primary-300 hover:bg-primary-50/50 py-3 rounded-xl font-semibold transition-all duration-200"
                  >
                    Create New Account
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Help Text */}
        <div className="text-center">
          <p className="text-sm text-gray-600">
            Need help? Contact your school administrator or{' '}
            <Link to="/support" className="text-primary-600 hover:text-primary-700 font-medium transition-colors">
              visit our support center
            </Link>
          </p>
        </div>

        {/* Quick Login Info */}
        <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-gray-100 p-4 text-center">
          <p className="text-sm text-gray-700 font-medium mb-2">Demo Account</p>
          <p className="text-xs text-gray-600">
            Email: <span className="font-mono bg-gray-100 px-2 py-1 rounded">admin@school.com</span>
            <br />
            Password: <span className="font-mono bg-gray-100 px-2 py-1 rounded">admin123</span>
          </p>
        </div>
      </div>
    </div>
  )
}