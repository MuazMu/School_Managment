'use client'

import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Users, GraduationCap, Calendar, BarChart3, Shield, Smartphone, Globe, CheckCircle, Star, Menu, X, DollarSign, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed w-full bg-white/95 backdrop-blur-md border-b border-primary-100/50 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 via-education-500 to-accent-500 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/25 animate-glow">
                <GraduationCap className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">
                EduManage
              </span>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-8">
              <a to="#features" className="text-gray-600 hover:text-primary-600 transition-colors duration-200 font-medium px-3 py-2 rounded-lg hover:bg-primary-50/50">Features</a>
              <a href="#pricing" className="text-gray-600 hover:text-primary-600 transition-colors duration-200 font-medium px-3 py-2 rounded-lg hover:bg-primary-50/50">Pricing</a>
              <a href="#about" className="text-gray-600 hover:text-primary-600 transition-colors duration-200 font-medium px-3 py-2 rounded-lg hover:bg-primary-50/50">About</a>
              <a to="#contact" className="text-gray-600 hover:text-primary-600 transition-colors duration-200 font-medium px-3 py-2 rounded-lg hover:bg-primary-50/50">Contact</a>
              <Link to="/auth/login">
                <Button variant="ghost" className="text-blue-600 hover:text-blue-700 font-semibold px-4 py-2 rounded-lg hover:bg-blue-50 border border-blue-200 hover:border-blue-300 transition-all duration-200">
                  Sign In
                </Button>
              </Link>
              <Link to="/auth/register">
                <Button className="bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500 text-white px-6 py-2 rounded-xl hover:shadow-lg hover:shadow-blue-200 transition-all duration-200 font-semibold">
                  Get Started
                </Button>
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="text-gray-600 hover:text-gray-900"
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <div className={`md:hidden bg-white/95 backdrop-blur-md border-t border-primary-100 overflow-hidden transition-all duration-300 ${mobileMenuOpen ? 'opacity-100 max-h-96' : 'opacity-0 max-h-0'}`}>
          <div className="px-4 py-6 space-y-4">
            <a to="#features" className="block text-gray-600 hover:text-primary-600 font-medium">Features</a>
            <a href="#pricing" className="block text-gray-600 hover:text-primary-600 font-medium">Pricing</a>
            <a href="#about" className="block text-gray-600 hover:text-primary-600 font-medium">About</a>
            <a to="#contact" className="block text-gray-600 hover:text-primary-600 font-medium">Contact</a>
            <div className="pt-4 space-y-2">
              <Link to="/auth/login" className="block">
                <Button variant="ghost" className="w-full justify-start text-blue-600 border border-blue-200">Sign In</Button>
              </Link>
              <Link to="/auth/register" className="block">
                <Button className="w-full bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500 text-white">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-24 pb-20 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 relative overflow-hidden min-h-screen flex items-center" style={{width: '100vw', marginLeft: 'calc(-50vw + 50%)'}}>
        {/* Enhanced Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Floating Glass Orbs */}
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-r from-education-primary/20 via-education-accent/15 to-education-secondary/20 rounded-full blur-3xl animate-float backdrop-blur-sm"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-r from-education-accent/15 via-education-primary/10 to-education-secondary/15 rounded-full blur-3xl animate-float-delay-1 backdrop-blur-sm"></div>
          <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-gradient-to-r from-education-secondary/10 to-education-accent/10 rounded-full blur-2xl animate-float-delay-2"></div>
          <div className="absolute bottom-1/4 right-1/3 w-48 h-48 bg-gradient-to-r from-education-primary/15 to-education-accent/12 rounded-full blur-xl animate-breathe"></div>

          {/* Animated Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.02]">
            <svg width="100%" height="100%" className="animate-pulse-premium">
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
          </div>

          {/* Glass Morphism Overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5 backdrop-blur-[1px]"></div>
        </div>

        <div className="w-full px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Premium Glass Hero Card */}
          <div className="relative bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-8 sm:p-12 mb-16 animate-fade-in-up max-w-7xl mx-auto">
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-education-primary/5 rounded-3xl"></div>
            <div className="text-center relative z-10">
              <div className="inline-flex items-center px-6 py-3 rounded-full bg-gradient-to-r from-education-primary/10 to-education-accent/10 backdrop-blur-sm border border-white/20 mb-8 animate-fade-in">
                <span className="w-2 h-2 bg-education-primary rounded-full mr-3 animate-pulse"></span>
                <span className="text-sm font-medium text-education-primary">✨ Next-Generation School Management Platform</span>
              </div>

              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-slate-900 mb-6 relative z-10 animate-fade-in-up" style={{animationDelay: '200ms'}}>
                Transform Your
                <span className="bg-gradient-to-r from-education-primary via-education-accent to-education-secondary bg-clip-text text-transparent block animate-gradient-shift mt-2">
                  Educational Excellence
                </span>
                {/* Floating Elements */}
                <div className="absolute -top-4 -right-4 w-6 h-6 bg-gradient-to-r from-education-accent to-education-primary rounded-full opacity-75 animate-float"></div>
                <div className="absolute top-1/2 -left-6 w-4 h-4 bg-gradient-to-r from-education-secondary to-education-accent rounded-full opacity-60 animate-float-delay-1"></div>
                <div className="absolute -bottom-2 right-1/4 w-3 h-3 bg-gradient-to-r from-education-primary to-education-secondary rounded-full opacity-50 animate-float-delay-2"></div>
              </h1>

              <p className="text-xl md:text-2xl text-slate-600 mb-8 max-w-4xl mx-auto leading-relaxed relative z-10 animate-fade-in-up" style={{animationDelay: '400ms'}}>
                Comprehensive <span className="text-education-primary font-semibold bg-gradient-to-r from-education-primary to-education-accent bg-clip-text text-transparent">multi-tenant platform</span> for educational institutions.
                Manage students, teachers, fees, and academics across multiple branches with <span className="text-education-accent font-semibold bg-gradient-to-r from-education-accent to-education-secondary bg-clip-text text-transparent">ease and security</span>.
              </p>

              <div className="flex flex-col sm:flex-row gap-6 justify-center mb-12 animate-fade-in-up" style={{animationDelay: '600ms'}}>
                <Link to="/auth/register">
                  <Button className="bg-gradient-to-r from-education-primary via-education-accent to-education-secondary text-white px-10 py-4 rounded-2xl text-lg font-semibold hover:shadow-glow-blue transition-all duration-500 flex items-center justify-center space-x-3 relative overflow-hidden group animate-glow-pulse transform hover:scale-105 hover:-translate-y-1">
                    <span className="relative z-10">Start Free Trial</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-education-accent via-education-secondary to-education-primary opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <ArrowRight className="h-5 w-5 relative z-10 group-hover:translate-x-2 transition-transform duration-300" />
                    {/* Premium glow effect */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-education-primary to-education-accent blur-xl opacity-30 group-hover:opacity-60 transition-opacity duration-500 animate-pulse"></div>
                  </Button>
                </Link>
                <Link to="#features">
                  <Button
                    variant="outline"
                    className="border-2 border-education-primary/20 bg-white/80 backdrop-blur-glass text-education-primary px-10 py-4 rounded-2xl text-lg font-semibold hover:bg-white/90 hover:shadow-premium hover:border-education-primary/40 transition-all duration-500 relative overflow-hidden group transform hover:scale-105 hover:-translate-y-1"
                  >
                    <span className="relative z-10">Explore Features</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-education-primary/5 to-education-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"></div>
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-education-primary/10 to-education-accent/10 blur-xl opacity-0 group-hover:opacity-40 transition-opacity duration-500"></div>
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-600 animate-fade-in-up" style={{animationDelay: '800ms'}}>
                <div className="flex items-center space-x-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20">
                  <CheckCircle className="h-4 w-4 text-green-500 animate-pulse" />
                  <span>30-day free trial</span>
                </div>
                <div className="flex items-center space-x-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20">
                  <CheckCircle className="h-4 w-4 text-green-500 animate-pulse" style={{animationDelay: '0.5s'}} />
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center space-x-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20">
                  <CheckCircle className="h-4 w-4 text-green-500 animate-pulse" style={{animationDelay: '1s'}} />
                  <span>Setup support included</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Preview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up" style={{animationDelay: '1000ms'}}>
            <div className="bg-white/70 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6 text-center hover:shadow-glow-blue/20 transition-all duration-500 group">
              <div className="w-12 h-12 bg-gradient-to-r from-education-primary to-education-accent rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <Users className="h-6 w-6 text-white" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mb-1">10,000+</div>
              <div className="text-sm text-slate-600">Active Students</div>
            </div>
            <div className="bg-white/70 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6 text-center hover:shadow-glow-purple/20 transition-all duration-500 group">
              <div className="w-12 h-12 bg-gradient-to-r from-education-accent to-education-secondary rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <GraduationCap className="h-6 w-6 text-white" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mb-1">500+</div>
              <div className="text-sm text-slate-600">Schools Powered</div>
            </div>
            <div className="bg-white/70 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6 text-center hover:shadow-glow-green/20 transition-all duration-500 group">
              <div className="w-12 h-12 bg-gradient-to-r from-education-secondary to-education-primary rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mb-1">99.9%</div>
              <div className="text-sm text-slate-600">Uptime SLA</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gradient-to-b from-white via-education-50/20 to-accent-50/30 relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 right-20 w-32 h-32 bg-gradient-to-r from-premium-200/20 to-highlight-200/20 rounded-full blur-2xl animate-pulse-gentle"></div>
          <div className="absolute bottom-20 left-20 w-40 h-40 bg-gradient-to-r from-accent-200/15 to-education-200/15 rounded-full blur-3xl animate-float"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4 relative z-10">
              Everything You Need to
              <span className="bg-gradient-to-r from-education-600 via-accent-600 to-primary-600 bg-clip-text text-transparent">
                Manage Your School
              </span>
            </h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed relative z-10">
              <span className="text-primary-700 font-semibold">Powerful features</span> designed specifically for educational institutions,
              built with <span className="text-accent-600 font-semibold">modern technology</span> and security best practices.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 via-education-50/30 to-accent-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 relative z-10 group-hover:scale-110 transition-transform duration-300 bg-gradient-to-r from-primary-100 to-primary-200 group-hover:shadow-primary-300/50">
                <Users className="h-7 w-7 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3 relative z-10 group-hover:text-primary-800 transition-colors duration-300">Multi-Tenant Architecture</h3>
              <p className="text-gray-600 relative z-10 group-hover:text-gray-700 transition-colors duration-300 leading-relaxed">
                Complete isolation for multiple schools with branch management capabilities
              </p>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 via-education-50/30 to-accent-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 relative z-10 group-hover:scale-110 transition-transform duration-300 bg-gradient-to-r from-education-100 to-education-200 group-hover:shadow-education-300/50">
                <GraduationCap className="h-7 w-7 text-education-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3 relative z-10 group-hover:text-primary-800 transition-colors duration-300">Student Management</h3>
              <p className="text-gray-600 relative z-10 group-hover:text-gray-700 transition-colors duration-300 leading-relaxed">
                Comprehensive student profiles, enrollment, and academic tracking
              </p>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 via-education-50/30 to-accent-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 relative z-10 group-hover:scale-110 transition-transform duration-300 bg-gradient-to-r from-accent-100 to-accent-200 group-hover:shadow-accent-300/50">
                <DollarSign className="h-7 w-7 text-accent-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3 relative z-10 group-hover:text-primary-800 transition-colors duration-300">Fee Management</h3>
              <p className="text-gray-600 relative z-10 group-hover:text-gray-700 transition-colors duration-300 leading-relaxed">
                Automated fee collection, payment tracking, and financial reporting
              </p>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 via-education-50/30 to-accent-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 relative z-10 group-hover:scale-110 transition-transform duration-300 bg-gradient-to-r from-premium-100 to-premium-200 group-hover:shadow-premium-300/50">
                <BookOpen className="h-7 w-7 text-premium-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3 relative z-10 group-hover:text-primary-800 transition-colors duration-300">Academic Management</h3>
              <p className="text-gray-600 relative z-10 group-hover:text-gray-700 transition-colors duration-300 leading-relaxed">
                Grade management, exam scheduling, and performance analytics
              </p>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 via-education-50/30 to-accent-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 relative z-10 group-hover:scale-110 transition-transform duration-300 bg-gradient-to-r from-highlight-100 to-highlight-200 group-hover:shadow-highlight-300/50">
                <BarChart3 className="h-7 w-7 text-highlight-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3 relative z-10 group-hover:text-primary-800 transition-colors duration-300">Advanced Analytics</h3>
              <p className="text-gray-600 relative z-10 group-hover:text-gray-700 transition-colors duration-300 leading-relaxed">
                Real-time reports and insights for informed decision making
              </p>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 via-education-50/30 to-accent-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 relative z-10 group-hover:scale-110 transition-transform duration-300 bg-gradient-to-r from-primary-100 to-education-200 group-hover:shadow-primary-300/50">
                <Shield className="h-7 w-7 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3 relative z-10 group-hover:text-primary-800 transition-colors duration-300">Security First</h3>
              <p className="text-gray-600 relative z-10 group-hover:text-gray-700 transition-colors duration-300 leading-relaxed">
                Bank-level security with role-based access control
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gradient-to-br from-education-50/30 via-white to-accent-50/20 relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-10 left-1/4 w-24 h-24 bg-gradient-to-r from-premium-300/10 to-highlight-300/10 rounded-full blur-xl animate-float"></div>
          <div className="absolute bottom-10 right-1/4 w-32 h-32 bg-gradient-to-r from-accent-300/15 to-education-300/10 rounded-full blur-2xl animate-pulse-gentle"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4 relative z-10">
              Trusted by
              <span className="bg-gradient-to-r from-primary-600 via-education-600 to-accent-600 bg-clip-text text-transparent">
                Educational Leaders
              </span>
            </h2>
            <p className="text-xl text-gray-600 relative z-10">
              See what <span className="text-education-600 font-semibold">school administrators</span> are saying about our platform
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/30 via-education-50/20 to-accent-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="flex mb-6 relative z-10">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="h-5 w-5 text-highlight-400 fill-current" />
                ))}
              </div>
              <p className="text-gray-700 mb-6 text-lg leading-relaxed relative z-10 italic">
                "This platform transformed how we manage our 3 branches. The multi-tenant architecture is exactly what we needed."
              </p>
              <div className="flex items-center relative z-10">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-education-500 flex items-center justify-center text-white font-semibold text-lg mr-4 shadow-lg">
                  SJ
                </div>
                <div>
                  <div className="font-semibold text-gray-900 text-lg">Sarah Johnson</div>
                  <div className="text-sm text-primary-600 font-medium">Principal, Greenwood Academy</div>
                </div>
              </div>
            </Card>

            <Card className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/30 via-education-50/20 to-accent-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="flex mb-6 relative z-10">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="h-5 w-5 text-highlight-400 fill-current" />
                ))}
              </div>
              <p className="text-gray-700 mb-6 text-lg leading-relaxed relative z-10 italic">
                "The fee management system saved us countless hours. Parents love the transparency and ease of payment."
              </p>
              <div className="flex items-center relative z-10">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-education-500 flex items-center justify-center text-white font-semibold text-lg mr-4 shadow-lg">
                  MC
                </div>
                <div>
                  <div className="font-semibold text-gray-900 text-lg">Michael Chen</div>
                  <div className="text-sm text-primary-600 font-medium">Director, City International School</div>
                </div>
              </div>
            </Card>

            <Card className="bg-white/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-100 hover:border-primary-200 hover:shadow-vibrant transition-all duration-500 group relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-50/30 via-education-50/20 to-accent-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="flex mb-6 relative z-10">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="h-5 w-5 text-highlight-400 fill-current" />
                ))}
              </div>
              <p className="text-gray-700 mb-6 text-lg leading-relaxed relative z-10 italic">
                "Student information management has never been easier. The bulk operations save us so much time during enrollment."
              </p>
              <div className="flex items-center relative z-10">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-education-500 flex items-center justify-center text-white font-semibold text-lg mr-4 shadow-lg">
                  EP
                </div>
                <div>
                  <div className="font-semibold text-gray-900 text-lg">Emily Parker</div>
                  <div className="text-sm text-primary-600 font-medium">Administrator, Riverside High School</div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500 relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-blue-600/90 via-blue-500/90 to-indigo-500/90"></div>
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
        </div>

        <div className="relative max-w-5xl mx-auto text-center py-12 px-4 sm:py-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-4">
            Ready to Transform Your School?
            <span className="block mt-2">Start Your Journey Today</span>
          </h2>
          <p className="text-lg md:text-xl text-white/90 mb-8 max-w-3xl mx-auto leading-relaxed">
            Join thousands of educational institutions already using <span className="font-semibold">EduManage</span> to streamline operations and improve student outcomes.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-6 mb-8">
            <Link to="/auth/register">
              <Button className="bg-white text-blue-700 hover:bg-gray-100 px-10 py-4 rounded-xl text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 flex items-center justify-center space-x-2">
                <span>Start Free Trial</span>
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link to="#contact">
              <Button
                variant="outline"
                className="border-2 border-white/80 text-white hover:bg-white hover:text-blue-700 px-10 py-4 rounded-xl text-lg font-semibold backdrop-blur-sm transition-all duration-300"
              >
                Schedule Demo
              </Button>
            </Link>
          </div>

          <div className="flex flex-wrap justify-center items-center gap-8 text-white/80">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-white" />
              <span>30-day free trial</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-white" />
              <span>No setup fees</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-white" />
              <span>Cancel anytime</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand Section */}
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 via-education-500 to-accent-500 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/25">
                  <GraduationCap className="h-6 w-6 text-white" />
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                  EduManage
                </span>
              </div>
              <p className="text-gray-300 leading-relaxed mb-6 max-w-md">
                Transform your educational institution with our comprehensive school management platform.
                Designed for modern schools, trusted by thousands worldwide.
              </p>
              <div className="flex items-center text-gray-400">
                <Globe className="h-5 w-5 mr-2" />
                <span className="text-sm">Global Education Platform</span>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="text-lg font-semibold mb-4 text-white">Quick Links</h3>
              <ul className="space-y-3">
                <li><a to="#features" className="text-gray-300 hover:text-white transition-colors">Features</a></li>
                <li><a href="#pricing" className="text-gray-300 hover:text-white transition-colors">Pricing</a></li>
                <li><a href="#about" className="text-gray-300 hover:text-white transition-colors">About Us</a></li>
                <li><a to="#contact" className="text-gray-300 hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>

            {/* Support */}
            <div>
              <h3 className="text-lg font-semibold mb-4 text-white">Support</h3>
              <ul className="space-y-3">
                <li><a href="/help" className="text-gray-300 hover:text-white transition-colors">Help Center</a></li>
                <li><a href="/docs" className="text-gray-300 hover:text-white transition-colors">Documentation</a></li>
                <li><a href="/privacy" className="text-gray-300 hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="/terms" className="text-gray-300 hover:text-white transition-colors">Terms of Service</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 text-sm">
              &copy; 2024 EduManage. All rights reserved.
            </p>
            <div className="mt-4 md:mt-0 flex space-x-6">
              <span className="text-gray-400 text-sm">Made with ❤️ for education</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}