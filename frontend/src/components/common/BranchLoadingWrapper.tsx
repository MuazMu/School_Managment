import React, { ReactNode } from 'react';
import { useBranch } from '@/contexts/BranchContext';
import { Loader2 } from 'lucide-react';

interface BranchLoadingWrapperProps {
  children: ReactNode;
  loadingMessage?: string;
}

export function BranchLoadingWrapper({
  children,
  loadingMessage = "Loading..."
}: BranchLoadingWrapperProps) {
  const { selectedBranch } = useBranch();

  if (!selectedBranch || selectedBranch === '') {
    return (
      <div className="flex items-center justify-center min-h-[400px] bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 rounded-lg">
        <div className="flex flex-col items-center space-y-4 p-8">
          <div className="relative">
            <div className="h-16 w-16 rounded-full border-4 border-blue-200 dark:border-blue-800"></div>
            <div className="absolute top-0 left-0 h-16 w-16 rounded-full border-4 border-blue-500 dark:border-blue-400 border-t-transparent animate-spin"></div>
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">
              {loadingMessage}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Please wait while we prepare your data
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}