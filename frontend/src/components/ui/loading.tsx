import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2, Sparkles, GraduationCap } from 'lucide-react';

interface LoadingProps {
  message?: string;
  size?: 'small' | 'medium' | 'large';
  variant?: 'default' | 'premium' | 'minimal';
  className?: string;
}

interface WidgetLoadingProps {
  count?: number;
  className?: string;
}

// Premium Page Loading Component
export const PageLoading: React.FC<LoadingProps> = ({
  message = "Loading...",
  size = 'large',
  variant = 'premium',
  className
}) => {
  const sizeClasses = {
    small: 'h-6 w-6',
    medium: 'h-12 w-12',
    large: 'h-16 w-16'
  };

  const containerClasses = {
    small: 'min-h-[200px] p-4',
    medium: 'min-h-[300px] p-6',
    large: 'min-h-[400px] p-8'
  };

  if (variant === 'premium') {
    return (
      <div className={cn(
        "flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 rounded-2xl",
        containerClasses[size],
        className
      )}>
        <div className="relative flex flex-col items-center space-y-6">
          {/* Premium animated background */}
          <div className="absolute inset-0 -inset-8">
            <div className="absolute top-0 left-1/4 w-24 h-24 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-full blur-xl animate-float"></div>
            <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-gradient-to-r from-purple-400/15 to-pink-400/15 rounded-full blur-xl animate-float-delay-1"></div>
          </div>

          {/* Premium spinner with gradient */}
          <div className="relative">
            <div className={cn(
              "rounded-full border-4 border-slate-200/50",
              sizeClasses[size]
            )}></div>
            <div className={cn(
              "absolute top-0 left-0 rounded-full border-4 border-transparent bg-gradient-to-r from-blue-500 to-purple-600 border-t-blue-500 animate-spin",
              sizeClasses[size]
            )} style={{ borderTopColor: 'transparent' }}></div>

            {/* Center glow effect */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
              <div className="h-3 w-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full animate-pulse-glow"></div>
            </div>
          </div>

          {/* Premium text with gradient */}
          <div className="text-center space-y-2 relative z-10">
            <div className="flex items-center justify-center space-x-2 mb-3">
              <Sparkles className="h-5 w-5 text-blue-500 animate-pulse" />
              <h3 className="text-xl font-bold bg-gradient-to-r from-slate-800 via-blue-700 to-purple-700 bg-clip-text text-transparent">
                {message}
              </h3>
              <Sparkles className="h-5 w-5 text-purple-500 animate-pulse" />
            </div>
            <p className="text-sm text-slate-600 font-medium">
              Please wait while we prepare your experience
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Minimal variant
  return (
    <div className={cn(
      "flex items-center justify-center",
      containerClasses[size],
      className
    )}>
      <div className="flex flex-col items-center space-y-3">
        <Loader2 className={cn("animate-spin text-blue-600", sizeClasses[size])} />
        <p className="text-sm text-slate-600 font-medium">{message}</p>
      </div>
    </div>
  );
};

// Content Loading Component
export const ContentLoading: React.FC<LoadingProps> = ({
  message = "Loading content...",
  size = 'medium',
  className
}) => {
  return (
    <div className={cn(
      "flex items-center justify-center bg-white/80 backdrop-blur-glass border border-white/20 rounded-2xl shadow-premium",
      "min-h-[200px] p-6",
      className
    )}>
      <div className="flex flex-col items-center space-y-4">
        <div className="relative">
          <div className="h-10 w-10 rounded-full border-3 border-blue-200"></div>
          <div className="absolute top-0 left-0 h-10 w-10 rounded-full border-3 border-blue-500 border-t-transparent animate-spin"></div>
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-slate-700">{message}</p>
        </div>
      </div>
    </div>
  );
};

// Table Loading Component
export const TableLoading: React.FC<{ rows?: number; className?: string }> = ({
  rows = 5,
  className
}) => {
  return (
    <div className={cn("space-y-3", className)}>
      {/* Header skeleton */}
      <div className="flex space-x-4 p-4 bg-slate-100 rounded-lg">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-4 bg-slate-200 rounded flex-1 animate-pulse"></div>
        ))}
      </div>

      {/* Row skeletons */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex space-x-4 p-4 bg-white border border-slate-200 rounded-lg">
          {[1, 2, 3, 4].map((j) => (
            <div key={j} className="h-4 bg-slate-100 rounded flex-1 animate-pulse"
                 style={{ animationDelay: `${(i * 4 + j) * 100}ms` }}></div>
          ))}
        </div>
      ))}
    </div>
  );
};

// Widget Loading Component
export const WidgetLoading: React.FC<WidgetLoadingProps> = ({
  count = 4,
  className
}) => {
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white/80 backdrop-blur-glass border border-white/20 rounded-2xl p-6 shadow-premium animate-pulse"
             style={{ animationDelay: `${i * 200}ms` }}>
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 bg-slate-200 rounded-lg"></div>
              <div className="h-4 w-24 bg-slate-200 rounded"></div>
            </div>
            <div className="h-4 w-4 bg-slate-200 rounded"></div>
          </div>

          {/* Content */}
          <div className="space-y-3">
            <div className="h-8 w-16 bg-slate-200 rounded"></div>
            <div className="h-3 w-full bg-slate-100 rounded"></div>
            <div className="h-3 w-3/4 bg-slate-100 rounded"></div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Inline Loading Component
export const InlineLoading: React.FC<{ message?: string; className?: string }> = ({
  message,
  className
}) => {
  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
      {message && <span className="text-sm text-slate-600">{message}</span>}
    </div>
  );
};

// Button Loading Component
export const ButtonLoading: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <Loader2 className={cn("h-4 w-4 animate-spin", className)} />
  );
};