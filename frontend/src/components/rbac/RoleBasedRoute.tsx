import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';

interface RoleBasedRouteProps {
  children: React.ReactNode;
  permission?: string;
  role?: string;
  requireAdmin?: boolean;
}

export const RoleBasedRoute: React.FC<RoleBasedRouteProps> = ({
  children,
  permission,
  role,
  requireAdmin = false,
}) => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Check for admin requirement
  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  // Check for specific role
  if (role && user.role !== role) {
    return <Navigate to="/dashboard" replace />;
  }

  // For now, allow all permissions (TODO: implement proper RBAC)
  if (permission) {
    // In a real implementation, you would check user permissions here
    // For now, we'll allow all authenticated users
  }

  return <>{children}</>;
};