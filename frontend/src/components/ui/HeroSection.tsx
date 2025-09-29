import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface FloatingElementProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  position: {
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
  };
  colors: string[];
  animation?: 'float' | 'breathe' | 'pulse' | 'rotate';
  delay?: string;
}

interface HeroSectionProps {
  title: string;
  subtitle?: string;
  description: string;
  children?: React.ReactNode;
  backgroundPattern?: 'grid' | 'dots' | 'waves' | 'none';
  variant?: 'primary' | 'secondary' | 'minimal';
  className?: string;
}

interface HeroCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  badge?: string;
  children?: React.ReactNode;
  glassLevel?: 1 | 2 | 3;
  className?: string;
}

interface StatsCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  color?: 'blue' | 'purple' | 'green' | 'orange' | 'indigo';
  animated?: boolean;
}

// Floating Background Element Component
export const FloatingElement: React.FC<FloatingElementProps> = ({
  size = 'md',
  position,
  colors,
  animation = 'float',
  delay = '0s'
}) => {
  const sizeClasses = {
    sm: 'w-32 h-32',
    md: 'w-48 h-48',
    lg: 'w-64 h-64',
    xl: 'w-80 h-80'
  };

  const animationClasses = {
    float: 'animate-float',
    breathe: 'animate-breathe',
    pulse: 'animate-pulse-glow',
    rotate: 'animate-rotate-slow'
  };

  const gradientColors = colors.join(' via-');

  return (
    <div
      className={cn(
        'absolute rounded-full blur-3xl opacity-20',
        sizeClasses[size],
        animationClasses[animation]
      )}
      style={{
        ...position,
        background: `linear-gradient(135deg, ${gradientColors})`,
        animationDelay: delay
      }}
    />
  );
};

// Background Pattern Component
export const BackgroundPattern: React.FC<{ pattern: 'grid' | 'dots' | 'waves' }> = ({ pattern }) => {
  if (pattern === 'grid') {
    return (
      <div className="absolute inset-0 opacity-[0.02]">
        <svg width="100%" height="100%" className="animate-pulse-premium">
          <defs>
            <pattern id="hero-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-grid)" />
        </svg>
      </div>
    );
  }

  if (pattern === 'dots') {
    return (
      <div className="absolute inset-0 opacity-[0.03]">
        <svg width="100%" height="100%">
          <defs>
            <pattern id="hero-dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="1.5" fill="currentColor"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-dots)" />
        </svg>
      </div>
    );
  }

  return null;
};

// Main Hero Section Component
export const HeroSection: React.FC<HeroSectionProps> = ({
  title,
  subtitle,
  description,
  children,
  backgroundPattern = 'grid',
  variant = 'primary',
  className
}) => {
  const variantClasses = {
    primary: 'bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20',
    secondary: 'bg-gradient-to-br from-purple-50 via-pink-50/30 to-rose-50/20',
    minimal: 'bg-gradient-to-br from-gray-50 via-slate-50/30 to-zinc-50/20'
  };

  return (
    <section className={cn(
      'relative overflow-hidden py-20 min-h-[80vh] flex items-center',
      variantClasses[variant],
      className
    )}>
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Floating Elements */}
        <FloatingElement
          size="xl"
          position={{ top: '-10rem', right: '-10rem' }}
          colors={['hsl(var(--education-primary))', 'hsl(var(--education-accent))']}
          animation="float"
        />
        <FloatingElement
          size="lg"
          position={{ bottom: '-8rem', left: '-8rem' }}
          colors={['hsl(var(--education-accent))', 'hsl(var(--education-secondary))']}
          animation="float"
          delay="1s"
        />
        <FloatingElement
          size="md"
          position={{ top: '30%', left: '20%' }}
          colors={['hsl(var(--education-secondary))', 'hsl(var(--education-primary))']}
          animation="breathe"
          delay="2s"
        />

        {/* Background Pattern */}
        {backgroundPattern !== 'none' && <BackgroundPattern pattern={backgroundPattern} />}

        {/* Glass Morphism Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5 backdrop-blur-[1px]" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          {subtitle && (
            <div className="inline-flex items-center px-6 py-3 rounded-full bg-gradient-to-r from-education-primary/10 to-education-accent/10 backdrop-blur-sm border border-white/20 mb-8 animate-fade-in">
              <span className="w-2 h-2 bg-education-primary rounded-full mr-3 animate-pulse"></span>
              <span className="text-sm font-medium text-education-primary">{subtitle}</span>
            </div>
          )}

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-slate-900 mb-6 animate-fade-in-up">
            {title}
          </h1>

          <p className="text-xl md:text-2xl text-slate-600 mb-8 max-w-4xl mx-auto leading-relaxed animate-fade-in-up" style={{animationDelay: '200ms'}}>
            {description}
          </p>

          {children && (
            <div className="animate-fade-in-up" style={{animationDelay: '400ms'}}>
              {children}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

// Hero Card Component
export const HeroCard: React.FC<HeroCardProps> = ({
  title,
  description,
  icon: Icon,
  badge,
  children,
  glassLevel = 1,
  className
}) => {
  const glassClasses = {
    1: 'glass-morphism-1',
    2: 'glass-morphism-2',
    3: 'glass-morphism-3'
  };

  return (
    <div className={cn(
      'relative rounded-3xl p-8 hover:shadow-glow-blue/20 transition-all duration-500 animate-fade-in-up',
      glassClasses[glassLevel],
      className
    )}>
      <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-education-primary/5 rounded-3xl" />

      <div className="relative z-10">
        {badge && (
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-gradient-to-r from-education-primary/10 to-education-accent/10 backdrop-blur-sm border border-white/20 mb-4">
            <span className="text-sm font-medium text-education-primary">{badge}</span>
          </div>
        )}

        <div className="flex items-center space-x-4 mb-4">
          {Icon && (
            <div className="w-12 h-12 bg-gradient-to-r from-education-primary to-education-accent rounded-2xl flex items-center justify-center shadow-glow-blue animate-glow-pulse">
              <Icon className="h-6 w-6 text-white" />
            </div>
          )}
          <h3 className="text-2xl font-bold text-slate-900">{title}</h3>
        </div>

        {description && (
          <p className="text-slate-600 mb-6 leading-relaxed">{description}</p>
        )}

        {children}
      </div>
    </div>
  );
};

// Stats Card Component
export const StatsCard: React.FC<StatsCardProps> = ({
  label,
  value,
  icon: Icon,
  color = 'blue',
  animated = true
}) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600 shadow-glow-blue',
    purple: 'from-purple-500 to-purple-600 shadow-glow-purple',
    green: 'from-green-500 to-green-600 shadow-glow-green',
    orange: 'from-orange-500 to-orange-600 shadow-glow-orange',
    indigo: 'from-indigo-500 to-indigo-600 shadow-glow-blue'
  };

  return (
    <div className={cn(
      'bg-white/70 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6 text-center transition-all duration-500 group',
      animated && 'hover:shadow-card-hover hover:scale-105'
    )}>
      <div className={cn(
        'w-12 h-12 bg-gradient-to-r rounded-xl flex items-center justify-center mx-auto mb-4 transition-transform duration-300',
        colorClasses[color],
        animated && 'group-hover:scale-110'
      )}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <div className={cn(
        'text-2xl font-bold text-slate-900 mb-1',
        animated && 'animate-fade-in-up'
      )}>
        {value}
      </div>
      <div className="text-sm text-slate-600">{label}</div>
    </div>
  );
};

// Floating Action Buttons Component
interface FloatingActionProps {
  label: string;
  icon: LucideIcon;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
}

export const FloatingAction: React.FC<FloatingActionProps> = ({
  label,
  icon: Icon,
  onClick,
  variant = 'primary',
  size = 'md'
}) => {
  const variantClasses = {
    primary: 'bg-gradient-to-r from-education-primary via-education-accent to-education-secondary text-white hover:shadow-glow-blue',
    secondary: 'bg-white/80 backdrop-blur-glass text-education-primary border-2 border-education-primary/20 hover:bg-white/90 hover:shadow-premium'
  };

  const sizeClasses = {
    sm: 'px-6 py-3 text-sm',
    md: 'px-8 py-4 text-base',
    lg: 'px-10 py-5 text-lg'
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center justify-center space-x-3 rounded-2xl font-semibold transition-all duration-500 hover:scale-105 hover:-translate-y-1 animate-glow-pulse',
        variantClasses[variant],
        sizeClasses[size]
      )}
    >
      <span>{label}</span>
      <Icon className="h-5 w-5" />
    </button>
  );
};

export default HeroSection;