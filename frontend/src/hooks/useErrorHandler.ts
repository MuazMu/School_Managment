import { useEffect } from 'react';
import { useError } from '@/contexts/ErrorContext';

export const useErrorHandler = () => {
  const { addError } = useError();

  useEffect(() => {
    // Global error handler for unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      addError(
        event.reason?.message || 'An unexpected error occurred',
        'error'
      );
    };

    // Global error handler for JavaScript errors
    const handleError = (event: ErrorEvent) => {
      console.error('Global error:', event.error);
      addError(
        event.error?.message || 'An unexpected error occurred',
        'error'
      );
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, [addError]);
};