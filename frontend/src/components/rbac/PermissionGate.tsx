import React from 'react';
import { usePermissions } from '@/contexts/PermissionContext';
import { useAuth } from '@/contexts/AuthContext';

interface PermissionGateProps {
  permission?: string;
  permissions?: string[];
  role?: string;
  roles?: string[];
  requireAdmin?: boolean;
  requireAll?: boolean; // For multiple permissions, require all vs any
  children: React.ReactNode;
  fallback?: React.ReactNode;
  loading?: React.ReactNode;
  resourceType?: string;
  resourceId?: string;
  resourceAction?: string;
  context?: Record<string, any>;
  onAccessDenied?: () => void;
}

export const PermissionGate: React.FC<PermissionGateProps> = ({
  permission,
  permissions = [],
  role,
  roles = [],
  requireAdmin = false,
  requireAll = false,
  children,
  fallback = null,
  loading = null,
  resourceType,
  resourceId,
  resourceAction,
  context,
  onAccessDenied
}) => {
  const { user } = useAuth();
  const {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
    hasAnyRole,
    hasResourcePermission,
    permissionsLoading
  } = usePermissions();

  // Show loading state
  if (permissionsLoading && loading) {
    return <>{loading}</>;
  }

  // Must be authenticated
  if (!user) {
    onAccessDenied?.();
    return <>{fallback}</>;
  }

  // Check admin requirement
  if (requireAdmin && !hasAnyRole(['super_admin', 'admin'])) {
    onAccessDenied?.();
    return <>{fallback}</>;
  }

  // Check specific role requirement
  if (role && !hasRole(role)) {
    onAccessDenied?.();
    return <>{fallback}</>;
  }

  // Check multiple roles requirement
  if (roles.length > 0 && !hasAnyRole(roles)) {
    onAccessDenied?.();
    return <>{fallback}</>;
  }

  // Check resource-based permission
  if (resourceType && resourceAction) {
    if (!hasResourcePermission(resourceType, resourceAction, resourceId)) {
      onAccessDenied?.();
      return <>{fallback}</>;
    }
  }

  // Check single permission
  if (permission && !hasPermission(permission, context)) {
    onAccessDenied?.();
    return <>{fallback}</>;
  }

  // Check multiple permissions
  if (permissions.length > 0) {
    const hasAccess = requireAll
      ? hasAllPermissions(permissions, context)
      : hasAnyPermission(permissions, context);

    if (!hasAccess) {
      onAccessDenied?.();
      return <>{fallback}</>;
    }
  }

  return <>{children}</>;
};

// Higher-order component version
export const withPermissionGate = <P extends object>(
  Component: React.ComponentType<P>,
  gateProps: Omit<PermissionGateProps, 'children' | 'fallback'>
) => {
  return (props: P) => (
    <PermissionGate {...gateProps}>
      <Component {...props} />
    </PermissionGate>
  );
};

// Specialized permission gates for common use cases
export const AdminGate: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({
  children,
  fallback = null
}) => (
  <PermissionGate requireAdmin fallback={fallback}>
    {children}
  </PermissionGate>
);

export const TeacherGate: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({
  children,
  fallback = null
}) => (
  <PermissionGate roles={['teacher', 'admin', 'super_admin']} fallback={fallback}>
    {children}
  </PermissionGate>
);

export const StudentGate: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({
  children,
  fallback = null
}) => (
  <PermissionGate role="student" fallback={fallback}>
    {children}
  </PermissionGate>
);

export const ParentGate: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({
  children,
  fallback = null
}) => (
  <PermissionGate role="parent" fallback={fallback}>
    {children}
  </PermissionGate>
);

// Feature-specific gates
export const StudentManagementGate: React.FC<{
  action: 'create' | 'read' | 'update' | 'delete';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}> = ({ action, children, fallback = null }) => (
  <PermissionGate permission={`${action}_student`} fallback={fallback}>
    {children}
  </PermissionGate>
);

export const GradeManagementGate: React.FC<{
  action: 'create' | 'read' | 'update';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}> = ({ action, children, fallback = null }) => (
  <PermissionGate permission={`${action}_grade`} fallback={fallback}>
    {children}
  </PermissionGate>
);

export const ClassManagementGate: React.FC<{
  action: 'create' | 'read' | 'update';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}> = ({ action, children, fallback = null }) => (
  <PermissionGate permission={`${action}_class`} fallback={fallback}>
    {children}
  </PermissionGate>
);