import React from 'react';

type ToasterProps = {
  position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  theme?: 'light' | 'dark' | 'system';
}

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <div
      className="toaster group fixed top-4 right-4 z-50"
      {...props}
    >
      {/* Placeholder for Sonner toaster - will be implemented later */}
    </div>
  )
}

export { Toaster }