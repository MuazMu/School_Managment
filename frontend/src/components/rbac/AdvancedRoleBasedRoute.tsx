import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { Navigate, useLocation } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface AdvancedRoleBasedRouteProps {
  children: React.ReactNode;
  // Basic access control
  permission?: string;
  permissions?: string[];
  role?: string;
  roles?: string[];
  requireAdmin?: boolean;

  // Resource-based access control
  resourceType?: 'student' | 'teacher' | 'class' | 'branch' | 'organization';
  resourceId?: string;
  resourceAction?: 'create' | 'read' | 'update' | 'delete';

  // Contextual access control
  branchRestricted?: boolean;
  organizationRestricted?: boolean;
  ownershipRequired?: boolean;

  // Advanced features
  timeBasedAccess?: {
    startTime?: string;
    endTime?: string;
    daysOfWeek?: number[];
  };

  // UI Customization
  fallbackComponent?: React.ComponentType;
  unauthorizedMessage?: string;
  showPermissionDetails?: boolean;
  allowTemporaryAccess?: boolean;
  temporaryAccessDuration?: number; // in minutes
}

interface AccessResult {
  allowed: boolean;
  reason?: string;
  details?: string;
  suggestions?: string[];
  temporaryAccess?: boolean;
  expiresAt?: Date;
}

export const AdvancedRoleBasedRoute: React.FC<AdvancedRoleBasedRouteProps> = ({
  children,
  permission,
  permissions = [],
  role,
  roles = [],
  requireAdmin = false,
  resourceType,
  resourceId,
  resourceAction,
  branchRestricted = false,
  organizationRestricted = false,
  ownershipRequired = false,
  timeBasedAccess,
  fallbackComponent: FallbackComponent,
  unauthorizedMessage,
  showPermissionDetails = false,
  allowTemporaryAccess = false,
  temporaryAccessDuration = 30
}) => {
  const { user } = useAuth();
  const roleAccess = useRoleAccess();
  const location = useLocation();
  const [isChecking, setIsChecking] = useState(true);
  const [accessResult, setAccessResult] = useState<AccessResult>({ allowed: false });
  const [temporaryAccessGranted, setTemporaryAccessGranted] = useState(false);

  // Enhanced access checking logic
  const checkAccess = async (): Promise<AccessResult> => {
    if (!user) {
      return {
        allowed: false,
        reason: 'Authentication required',
        details: 'Please log in to access this resource'
      };
    }

    // Check basic role requirements
    if (requireAdmin && !roleAccess.isAdminRole) {
      return {
        allowed: false,
        reason: 'Admin privileges required',
        details: 'This feature requires administrator access',
        suggestions: ['Contact your system administrator for access']
      };
    }

    // Check specific role requirements
    if (role && user.role !== role) {
      return {
        allowed: false,
        reason: `Role '${role}' required`,
        details: `Your current role '${user.role}' does not have access`,
        suggestions: ['Contact your administrator to request role change']
      };
    }

    if (roles.length > 0 && !roles.includes(user.role)) {
      return {
        allowed: false,
        reason: `One of roles [${roles.join(', ')}] required`,
        details: `Your current role '${user.role}' is not in the allowed list`,
        suggestions: ['Contact your administrator for appropriate role assignment']
      };
    }

    // Check permission requirements
    const allPermissions = [...(permission ? [permission] : []), ...permissions];

    for (const perm of allPermissions) {
      const hasPermission = await roleAccess.checkPermissionAsync(perm as any);
      if (!hasPermission) {
        return {
          allowed: false,
          reason: `Permission '${perm}' required`,
          details: 'You do not have the necessary permissions for this action',
          suggestions: [
            'Contact your administrator to request additional permissions',
            'Check if you are in the correct branch/organization context'
          ]
        };
      }
    }

    // Check resource-based access
    if (resourceType && resourceId && resourceAction) {
      const resourceAccess = await checkResourceAccess(resourceType, resourceId, resourceAction);
      if (!resourceAccess.allowed) {
        return resourceAccess;
      }
    }

    // Check contextual restrictions
    if (branchRestricted && !user.branchId) {
      return {
        allowed: false,
        reason: 'Branch context required',
        details: 'This resource requires branch-specific access',
        suggestions: ['Select a branch from the branch selector']
      };
    }

    if (organizationRestricted && !user.organizationId) {
      return {
        allowed: false,
        reason: 'Organization context required',
        details: 'This resource requires organization-specific access'
      };
    }

    // Check ownership requirements
    if (ownershipRequired) {
      const ownershipCheck = await checkOwnership();
      if (!ownershipCheck.allowed) {
        return ownershipCheck;
      }
    }

    // Check time-based access
    if (timeBasedAccess) {
      const timeCheck = checkTimeBasedAccess(timeBasedAccess);
      if (!timeCheck.allowed) {
        return timeCheck;
      }
    }

    return { allowed: true };
  };

  // Resource-based access control
  const checkResourceAccess = async (
    type: string,
    id: string,
    action: string
  ): Promise<AccessResult> => {
    try {
      // This would integrate with your backend API
      // For now, implementing basic checks

      if (type === 'student' && action === 'read') {
        // Students can only read their own data
        if (roleAccess.isStudent && user.id !== id) {
          return {
            allowed: false,
            reason: 'Resource access denied',
            details: 'You can only access your own student data'
          };
        }
      }

      if (type === 'branch' && !roleAccess.canAccessAllBranches) {
        // Branch-restricted users can only access their branch
        if (user.branchId !== id) {
          return {
            allowed: false,
            reason: 'Branch access restricted',
            details: 'You can only access data from your assigned branch'
          };
        }
      }

      return { allowed: true };
    } catch (error) {
      return {
        allowed: false,
        reason: 'Resource access check failed',
        details: 'Unable to verify resource access permissions'
      };
    }
  };

  // Ownership verification
  const checkOwnership = async (): Promise<AccessResult> => {
    // This would check if the user owns or is associated with the resource
    // Implementation depends on your data model
    return { allowed: true }; // Placeholder
  };

  // Time-based access control
  const checkTimeBasedAccess = (timeAccess: NonNullable<typeof timeBasedAccess>): AccessResult => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTime = currentHour * 60 + currentMinute;
    const currentDay = now.getDay();

    // Check days of week
    if (timeAccess.daysOfWeek && !timeAccess.daysOfWeek.includes(currentDay)) {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const allowedDays = timeAccess.daysOfWeek.map(day => dayNames[day]).join(', ');
      return {
        allowed: false,
        reason: 'Time-based access restriction',
        details: `Access is only allowed on: ${allowedDays}`,
        suggestions: ['Try accessing during allowed time periods']
      };
    }

    // Check time range
    if (timeAccess.startTime && timeAccess.endTime) {
      const [startHour, startMin] = timeAccess.startTime.split(':').map(Number);
      const [endHour, endMin] = timeAccess.endTime.split(':').map(Number);
      const startTime = startHour * 60 + startMin;
      const endTime = endHour * 60 + endMin;

      if (currentTime < startTime || currentTime > endTime) {
        return {
          allowed: false,
          reason: 'Outside allowed time window',
          details: `Access is only allowed between ${timeAccess.startTime} and ${timeAccess.endTime}`,
          suggestions: ['Try accessing during allowed time periods']
        };
      }
    }

    return { allowed: true };
  };

  // Grant temporary access
  const grantTemporaryAccess = () => {
    setTemporaryAccessGranted(true);
    const expiresAt = new Date(Date.now() + temporaryAccessDuration * 60 * 1000);
    setAccessResult({
      ...accessResult,
      allowed: true,
      temporaryAccess: true,
      expiresAt
    });

    // Auto-revoke after duration
    setTimeout(() => {
      setTemporaryAccessGranted(false);
      checkAccessAndUpdate();
    }, temporaryAccessDuration * 60 * 1000);
  };

  // Main access check
  const checkAccessAndUpdate = async () => {
    setIsChecking(true);
    try {
      const result = await checkAccess();
      setAccessResult(result);
    } catch (error) {
      setAccessResult({
        allowed: false,
        reason: 'Access check failed',
        details: 'An error occurred while checking permissions'
      });
    } finally {
      setIsChecking(false);
    }
  };

  // Initial access check
  useEffect(() => {
    checkAccessAndUpdate();
  }, [user, location.pathname, roleAccess.userPermissions]);

  // Loading state
  if (isChecking || roleAccess.permissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-6">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mr-3" />
            <span className="text-lg">Verifying access permissions...</span>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Access granted (including temporary)
  if (accessResult.allowed || temporaryAccessGranted) {
    return (
      <>
        {accessResult.temporaryAccess && (
          <Alert className="mb-4 border-orange-200 bg-orange-50">
            <ShieldAlert className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <strong>Temporary Access Granted</strong>
              {accessResult.expiresAt && (
                <span className="block text-sm mt-1">
                  Expires at: {accessResult.expiresAt.toLocaleString()}
                </span>
              )}
            </AlertDescription>
          </Alert>
        )}
        {children}
      </>
    );
  }

  // Custom fallback component
  if (FallbackComponent) {
    return <FallbackComponent />;
  }

  // Access denied - show detailed information
  return (
    <div className="flex items-center justify-center min-h-[400px] p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <ShieldAlert className="h-8 w-8 text-red-600" />
          </div>
          <CardTitle className="text-2xl text-red-600">Access Denied</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert className="border-red-200 bg-red-50">
            <AlertDescription className="text-red-800">
              <strong>{accessResult.reason}</strong>
              {accessResult.details && (
                <p className="mt-2 text-sm">{accessResult.details}</p>
              )}
            </AlertDescription>
          </Alert>

          {unauthorizedMessage && (
            <Alert>
              <AlertDescription>{unauthorizedMessage}</AlertDescription>
            </Alert>
          )}

          {showPermissionDetails && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Current Access Level:</h4>
              <div className="space-y-1 text-sm">
                <p><strong>Role:</strong> {user?.role || 'Not assigned'}</p>
                <p><strong>Organization:</strong> {user?.organizationName || 'Not assigned'}</p>
                <p><strong>Branch:</strong> {user?.branchName || 'Not assigned'}</p>
                {permission && <p><strong>Required Permission:</strong> {permission}</p>}
                {permissions.length > 0 && (
                  <p><strong>Required Permissions:</strong> {permissions.join(', ')}</p>
                )}
              </div>
            </div>
          )}

          {accessResult.suggestions && accessResult.suggestions.length > 0 && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2 text-blue-800">Suggestions:</h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-blue-700">
                {accessResult.suggestions.map((suggestion, index) => (
                  <li key={index}>{suggestion}</li>
                ))}
              </ul>
            </div>
          )}

          {allowTemporaryAccess && !temporaryAccessGranted && roleAccess.isAdminRole && (
            <div className="text-center">
              <Button
                onClick={grantTemporaryAccess}
                variant="outline"
                className="border-orange-500 text-orange-600 hover:bg-orange-50"
              >
                <ShieldCheck className="h-4 w-4 mr-2" />
                Grant Temporary Access ({temporaryAccessDuration} min)
              </Button>
            </div>
          )}

          <div className="flex justify-center space-x-4">
            <Button
              onClick={() => window.history.back()}
              variant="outline"
            >
              Go Back
            </Button>
            <Button
              onClick={() => window.location.href = '/dashboard'}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Go to Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// HOC for easy component wrapping
export const withRoleAccess = (
  Component: React.ComponentType<any>,
  accessConfig: Omit<AdvancedRoleBasedRouteProps, 'children'>
) => {
  return (props: any) => (
    <AdvancedRoleBasedRoute {...accessConfig}>
      <Component {...props} />
    </AdvancedRoleBasedRoute>
  );
};

// Permission wrapper component
export const PermissionGate: React.FC<{
  permission: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}> = ({ permission, children, fallback = null }) => {
  const roleAccess = useRoleAccess();

  if (roleAccess.hasPermission(permission as any)) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
};