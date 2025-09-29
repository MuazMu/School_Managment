import React from 'react';
import { cn } from '@/lib/utils';
import {
  GraduationCap,
  Users,
  BookOpen,
  Calendar,
  TrendingUp,
  Shield,
  Star,
  Sparkles,
  Award,
  CheckCircle,
  ArrowRight,
  LucideIcon
} from 'lucide-react';
import { HeroSection, HeroCard, StatsCard, FloatingAction } from './HeroSection';

interface EducationalHeroProps {
  variant?: 'landing' | 'dashboard' | 'feature';
  title: string;
  subtitle?: string;
  description: string;
  stats?: Array<{
    label: string;
    value: string;
    icon: LucideIcon;
    color?: 'blue' | 'purple' | 'green' | 'orange' | 'indigo';
  }>;
  features?: Array<{
    label: string;
    icon: LucideIcon;
  }>;
  actions?: Array<{
    label: string;
    icon: LucideIcon;
    onClick?: () => void;
    variant?: 'primary' | 'secondary';
  }>;
  className?: string;
}

interface DashboardWelcomeProps {
  userName?: string;
  branchName?: string;
  timeOfDay?: 'morning' | 'afternoon' | 'evening';
  stats?: Array<{
    label: string;
    value: string;
    change?: string;
    trend?: 'up' | 'down';
  }>;
  quickActions?: Array<{
    label: string;
    icon: LucideIcon;
    onClick?: () => void;
  }>;
  className?: string;
}

interface FeatureShowcaseProps {
  title: string;
  description: string;
  features: Array<{
    title: string;
    description: string;
    icon: LucideIcon;
    color?: 'blue' | 'purple' | 'green' | 'orange';
  }>;
  className?: string;
}

// Educational Landing Hero
export const EducationalLandingHero: React.FC<EducationalHeroProps> = ({
  title,
  subtitle = "✨ Next-Generation School Management Platform",
  description,
  stats = [
    { label: 'Active Students', value: '10,000+', icon: Users, color: 'blue' },
    { label: 'Schools Powered', value: '500+', icon: GraduationCap, color: 'purple' },
    { label: 'Uptime SLA', value: '99.9%', icon: Shield, color: 'green' }
  ],
  features = [
    { label: '30-day free trial', icon: CheckCircle },
    { label: 'No credit card required', icon: CheckCircle },
    { label: 'Setup support included', icon: CheckCircle }
  ],
  actions = [
    { label: 'Start Free Trial', icon: ArrowRight, variant: 'primary' },
    { label: 'Explore Features', icon: Sparkles, variant: 'secondary' }
  ],
  className
}) => {
  return (
    <HeroSection
      title={title}
      subtitle={subtitle}
      description={description}
      backgroundPattern="grid"
      variant="primary"
      className={className}
    >
      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-6 justify-center mb-12">
        {actions.map((action, index) => (
          <FloatingAction
            key={index}
            label={action.label}
            icon={action.icon}
            onClick={action.onClick}
            variant={action.variant}
            size="lg"
          />
        ))}
      </div>

      {/* Features List */}
      <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-600 mb-12">
        {features.map((feature, index) => (
          <div
            key={index}
            className="flex items-center space-x-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20 animate-fade-in-up"
            style={{ animationDelay: `${index * 200}ms` }}
          >
            <feature.icon className="h-4 w-4 text-green-500 animate-pulse" />
            <span>{feature.label}</span>
          </div>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="animate-fade-in-up"
            style={{ animationDelay: `${800 + index * 200}ms` }}
          >
            <StatsCard
              label={stat.label}
              value={stat.value}
              icon={stat.icon}
              color={stat.color}
              animated
            />
          </div>
        ))}
      </div>
    </HeroSection>
  );
};

// Dashboard Welcome Hero
export const DashboardWelcomeHero: React.FC<DashboardWelcomeProps> = ({
  userName = 'Admin',
  branchName = 'Main Campus',
  timeOfDay = 'morning',
  stats = [
    { label: 'New Today', value: '247', trend: 'up' },
    { label: 'Pending Tasks', value: '18', trend: 'down' },
    { label: 'Attendance', value: '95%', trend: 'up' },
    { label: 'Revenue', value: '$12.5K', trend: 'up' }
  ],
  quickActions = [
    { label: 'Add Student', icon: Users },
    { label: 'Take Attendance', icon: Calendar },
    { label: 'Schedule Exam', icon: Award },
    { label: 'Manage Payments', icon: TrendingUp }
  ],
  className
}) => {
  const getGreeting = () => {
    switch (timeOfDay) {
      case 'morning': return 'Good Morning';
      case 'afternoon': return 'Good Afternoon';
      case 'evening': return 'Good Evening';
      default: return 'Welcome';
    }
  };

  const getGreetingIcon = () => {
    switch (timeOfDay) {
      case 'morning': return '🌅';
      case 'afternoon': return '✨';
      case 'evening': return '🌙';
      default: return '👋';
    }
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* Welcome Card */}
      <HeroCard
        title={`${getGreeting()}, ${userName}!`}
        description="Welcome back to your command center"
        badge={`${getGreetingIcon()} Active Branch: ${branchName}`}
        glassLevel={2}
        className="animate-fade-in-up"
      >
        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="text-center p-3 bg-white/50 backdrop-blur-sm rounded-xl border border-white/20 hover:bg-white/70 transition-all duration-300"
            >
              <div className="flex items-center justify-center space-x-1 mb-1">
                <span className="text-lg font-bold text-education-primary">{stat.value}</span>
                {stat.trend === 'up' ? (
                  <TrendingUp className="h-3 w-3 text-green-500" />
                ) : (
                  <TrendingUp className="h-3 w-3 text-red-500 rotate-180" />
                )}
              </div>
              <div className="text-xs text-slate-600">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mt-8 pt-6 border-t border-white/20">
          <h4 className="text-sm font-semibold text-slate-700 mb-4">Quick Actions</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className="flex flex-col items-center p-3 rounded-xl bg-white/60 backdrop-blur-sm border border-white/20 hover:bg-white/80 hover:shadow-glow-blue/20 transition-all duration-300 group"
              >
                <action.icon className="h-5 w-5 text-education-primary group-hover:scale-110 transition-transform duration-200" />
                <span className="text-xs font-medium text-slate-700 mt-2">{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      </HeroCard>
    </div>
  );
};

// Feature Showcase Hero
export const FeatureShowcaseHero: React.FC<FeatureShowcaseProps> = ({
  title,
  description,
  features,
  className
}) => {
  return (
    <HeroSection
      title={title}
      description={description}
      backgroundPattern="dots"
      variant="secondary"
      className={className}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-16">
        {features.map((feature, index) => (
          <HeroCard
            key={index}
            title={feature.title}
            description={feature.description}
            icon={feature.icon}
            glassLevel={2}
            className={cn(
              'hover-lift animate-fade-in-up',
              feature.color === 'blue' && 'hover:shadow-glow-blue/20',
              feature.color === 'purple' && 'hover:shadow-glow-purple/20',
              feature.color === 'green' && 'hover:shadow-glow-green/20',
              feature.color === 'orange' && 'hover:shadow-glow-orange/20'
            )}
          />
        ))}
      </div>
    </HeroSection>
  );
};

// Testimonial Hero Section
interface TestimonialHeroProps {
  title: string;
  subtitle?: string;
  testimonials: Array<{
    quote: string;
    author: string;
    role: string;
    rating?: number;
    avatar?: string;
  }>;
  className?: string;
}

export const TestimonialHero: React.FC<TestimonialHeroProps> = ({
  title,
  subtitle = "Trusted by Educational Leaders",
  testimonials,
  className
}) => {
  return (
    <HeroSection
      title={title}
      subtitle={subtitle}
      description=""
      backgroundPattern="waves"
      variant="minimal"
      className={className}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
        {testimonials.map((testimonial, index) => (
          <HeroCard
            key={index}
            title=""
            glassLevel={1}
            className="animate-fade-in-up hover-lift"
          >
            {/* Rating Stars */}
            {testimonial.rating && (
              <div className="flex mb-4">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 text-yellow-400 fill-current" />
                ))}
              </div>
            )}

            {/* Quote */}
            <p className="text-slate-700 mb-6 italic leading-relaxed">
              "{testimonial.quote}"
            </p>

            {/* Author */}
            <div className="flex items-center">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-education-primary to-education-accent flex items-center justify-center text-white font-semibold text-lg mr-4 shadow-lg">
                {testimonial.author.split(' ').map(n => n[0]).join('')}
              </div>
              <div>
                <div className="font-semibold text-slate-900">{testimonial.author}</div>
                <div className="text-sm text-education-primary font-medium">{testimonial.role}</div>
              </div>
            </div>
          </HeroCard>
        ))}
      </div>
    </HeroSection>
  );
};

// CTA Hero Section
interface CTAHeroProps {
  title: string;
  description: string;
  primaryAction: {
    label: string;
    icon: LucideIcon;
    onClick?: () => void;
  };
  secondaryAction?: {
    label: string;
    icon: LucideIcon;
    onClick?: () => void;
  };
  features?: string[];
  className?: string;
}

export const CTAHero: React.FC<CTAHeroProps> = ({
  title,
  description,
  primaryAction,
  secondaryAction,
  features = ['30-day free trial', 'No setup fees', 'Cancel anytime'],
  className
}) => {
  return (
    <section className={cn(
      'bg-gradient-to-r from-education-primary via-education-accent to-education-secondary relative overflow-hidden py-20',
      className
    )}>
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-3xl animate-float" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-white/5 rounded-full blur-3xl animate-float-delay-1" />
      </div>

      <div className="relative max-w-4xl mx-auto text-center py-12 px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 animate-fade-in-up">
          {title}
        </h2>

        <p className="text-xl md:text-2xl text-white/90 mb-10 max-w-3xl mx-auto leading-relaxed animate-fade-in-up" style={{animationDelay: '200ms'}}>
          {description}
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-6 mb-8 animate-fade-in-up" style={{animationDelay: '400ms'}}>
          <FloatingAction
            label={primaryAction.label}
            icon={primaryAction.icon}
            onClick={primaryAction.onClick}
            variant="secondary"
            size="lg"
          />
          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="inline-flex items-center justify-center space-x-3 px-10 py-4 rounded-2xl text-lg font-semibold border-2 border-white/80 text-white hover:bg-white hover:text-education-primary backdrop-blur-sm transition-all duration-500 hover:scale-105"
            >
              <span>{secondaryAction.label}</span>
              <secondaryAction.icon className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap justify-center items-center gap-8 text-white/80 animate-fade-in-up" style={{animationDelay: '600ms'}}>
          {features.map((feature, index) => (
            <div key={index} className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-white" />
              <span>{feature}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export {
  EducationalLandingHero as default,
  DashboardWelcomeHero,
  FeatureShowcaseHero,
  TestimonialHero,
  CTAHero
};