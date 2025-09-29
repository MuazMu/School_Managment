import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';

export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  description: string;
  category: string;
  conditions?: Record<string, any>;
}

export interface RolePermissions {
  roleName: string;
  permissions: Permission[];
  inheritedFromRoles: string[];
  effectivePermissions: string[];
  lastUpdated: string;
}

export interface PermissionCache {
  userPermissions: string[];
  rolePermissions: RolePermissions;
  resourcePermissions: Record<string, string[]>;
  contextualPermissions: Record<string, any>;
  lastCacheUpdate: string;
  cacheExpiry: number;
}

export interface PermissionAudit {
  action: string;
  resource: string;
  permission: string;
  granted: boolean;
  reason?: string;
  timestamp: string;
  context?: Record<string, any>;
}

interface PermissionContextType {
  // Core permission checking
  hasPermission: (permission: string, context?: Record<string, any>) => boolean;
  hasAnyPermission: (permissions: string[], context?: Record<string, any>) => boolean;
  hasAllPermissions: (permissions: string[], context?: Record<string, any>) => boolean;

  // Resource-based permissions
  hasResourcePermission: (resource: string, action: string, resourceId?: string) => boolean;
  canAccessResource: (resourceType: string, resourceId: string, action: string) => Promise<boolean>;

  // Role-based checking
  hasRole: (role: string) => boolean;
  hasAnyRole: (roles: string[]) => boolean;
  isRoleHierarchyMet: (requiredLevel: number) => boolean;

  // Contextual permissions
  hasContextualPermission: (permission: string, context: Record<string, any>) => boolean;
  hasOrganizationPermission: (permission: string, organizationId?: string) => boolean;
  hasBranchPermission: (permission: string, branchId?: string) => boolean;

  // Time-based permissions
  hasTimeBasedPermission: (permission: string, timeRestrictions: any) => boolean;

  // Cache management
  refreshPermissions: () => Promise<void>;
  clearPermissionCache: () => void;
  getPermissionCache: () => PermissionCache | null;

  // Audit logging
  auditPermissionCheck: (audit: Omit<PermissionAudit, 'timestamp'>) => void;
  getPermissionAuditLog: () => PermissionAudit[];

  // Permission metadata
  getPermissionDetails: (permission: string) => Permission | null;
  getUserPermissions: () => string[];
  getRolePermissions: () => RolePermissions | null;

  // Loading states
  permissionsLoading: boolean;
  permissionsError: string | null;
}

const PermissionContext = createContext<PermissionContextType | undefined>(undefined);

// Role hierarchy mapping
const ROLE_HIERARCHY: Record<string, number> = {
  'super_admin': 1,
  'admin': 2,
  'school_admin': 3,
  'branch_admin': 4,
  'principal': 5,
  'vice_principal': 6,
  'teacher': 7,
  'staff': 8,
  'parent': 9,
  'student': 10
};

// Permission registry with detailed metadata
const PERMISSION_REGISTRY: Record<string, Permission> = {
  // Student Management
  'create_student': {
    id: 'create_student',
    name: 'create_student',
    resource: 'student',
    action: 'create',
    description: 'Create new student records',
    category: 'Student Management'
  },
  'read_student': {
    id: 'read_student',
    name: 'read_student',
    resource: 'student',
    action: 'read',
    description: 'View student information',
    category: 'Student Management'
  },
  'update_student': {
    id: 'update_student',
    name: 'update_student',
    resource: 'student',
    action: 'update',
    description: 'Update student records',
    category: 'Student Management'
  },
  'delete_student': {
    id: 'delete_student',
    name: 'delete_student',
    resource: 'student',
    action: 'delete',
    description: 'Delete student records',
    category: 'Student Management'
  },

  // Class Management
  'create_class': {
    id: 'create_class',
    name: 'create_class',
    resource: 'class',
    action: 'create',
    description: 'Create new classes',
    category: 'Class Management'
  },
  'read_class': {
    id: 'read_class',
    name: 'read_class',
    resource: 'class',
    action: 'read',
    description: 'View class information',
    category: 'Class Management'
  },
  'update_class': {
    id: 'update_class',
    name: 'update_class',
    resource: 'class',
    action: 'update',
    description: 'Update class information',
    category: 'Class Management'
  },

  // Academic Management
  'create_grade': {
    id: 'create_grade',
    name: 'create_grade',
    resource: 'grade',
    action: 'create',
    description: 'Create grade entries',
    category: 'Academic Management'
  },
  'read_grade': {
    id: 'read_grade',
    name: 'read_grade',
    resource: 'grade',
    action: 'read',
    description: 'View grades',
    category: 'Academic Management'
  },
  'update_grade': {
    id: 'update_grade',
    name: 'update_grade',
    resource: 'grade',
    action: 'update',
    description: 'Update grades',
    category: 'Academic Management'
  },

  // Attendance Management
  'create_attendance': {
    id: 'create_attendance',
    name: 'create_attendance',
    resource: 'attendance',
    action: 'create',
    description: 'Record attendance',
    category: 'Attendance Management'
  },
  'read_attendance': {
    id: 'read_attendance',
    name: 'read_attendance',
    resource: 'attendance',
    action: 'read',
    description: 'View attendance records',
    category: 'Attendance Management'
  },

  // System Administration
  'manage_users': {
    id: 'manage_users',
    name: 'manage_users',
    resource: 'user',
    action: 'manage',
    description: 'Manage user accounts',
    category: 'System Administration'
  },
  'manage_roles': {
    id: 'manage_roles',
    name: 'manage_roles',
    resource: 'role',
    action: 'manage',
    description: 'Manage user roles and permissions',
    category: 'System Administration'
  },
  'manage_organization': {
    id: 'manage_organization',
    name: 'manage_organization',
    resource: 'organization',
    action: 'manage',
    description: 'Manage organization settings',
    category: 'System Administration'
  },
  'view_analytics': {
    id: 'view_analytics',
    name: 'view_analytics',
    resource: 'analytics',
    action: 'view',
    description: 'Access analytics and reports',
    category: 'Analytics'
  },

  // Special permissions
  'read_own_profile': {
    id: 'read_own_profile',
    name: 'read_own_profile',
    resource: 'profile',
    action: 'read',
    description: 'View own profile',
    category: 'Personal',
    conditions: { self: true }
  },
  'read_own_grades': {
    id: 'read_own_grades',
    name: 'read_own_grades',
    resource: 'grade',
    action: 'read',
    description: 'View own grades',
    category: 'Personal',
    conditions: { self: true }
  }
};

export const PermissionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [permissionCache, setPermissionCache] = useState<PermissionCache | null>(null);
  const [auditLog, setAuditLog] = useState<PermissionAudit[]>([]);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [permissionsError, setPermissionsError] = useState<string | null>(null);

  // Cache expiry time (30 minutes)
  const CACHE_EXPIRY_TIME = 30 * 60 * 1000;

  // Load permissions when user changes
  useEffect(() => {
    if (user) {
      refreshPermissions();
    } else {
      clearPermissionCache();
    }
  }, [user]);

  const clearPermissionCache = useCallback(() => {
    setPermissionCache(null);
    setAuditLog([]);
  }, []);

  const refreshPermissions = useCallback(async () => {
    if (!user) return;

    setPermissionsLoading(true);
    setPermissionsError(null);

    try {
      // In a real implementation, this would fetch from the API
      // For now, simulate API call with role-based permissions
      const rolePermissions = await loadRolePermissions(user.role);
      const userPermissions = rolePermissions.effectivePermissions;

      const cache: PermissionCache = {
        userPermissions,
        rolePermissions,
        resourcePermissions: {},
        contextualPermissions: {
          organizationId: user.organizationId,
          branchId: user.branchId,
          userId: user.id
        },
        lastCacheUpdate: new Date().toISOString(),
        cacheExpiry: Date.now() + CACHE_EXPIRY_TIME
      };

      setPermissionCache(cache);
    } catch (error) {
      setPermissionsError(error instanceof Error ? error.message : 'Failed to load permissions');
    } finally {
      setPermissionsLoading(false);
    }
  }, [user]);

  const loadRolePermissions = async (roleName: string): Promise<RolePermissions> => {
    // Mock role-based permission loading
    const rolePermissionMap: Record<string, string[]> = {
      'super_admin': ['all'], // Special case - all permissions
      'admin': [
        'manage_users', 'manage_roles', 'manage_organization',
        'create_student', 'read_student', 'update_student', 'delete_student',
        'create_class', 'read_class', 'update_class',
        'create_grade', 'read_grade', 'update_grade',
        'create_attendance', 'read_attendance',
        'view_analytics'
      ],
      'school_admin': [
        'create_student', 'read_student', 'update_student',
        'create_class', 'read_class', 'update_class',
        'create_grade', 'read_grade', 'update_grade',
        'create_attendance', 'read_attendance',
        'view_analytics'
      ],
      'teacher': [
        'read_student', 'update_student',
        'read_class',
        'create_grade', 'read_grade', 'update_grade',
        'create_attendance', 'read_attendance'
      ],
      'student': [
        'read_own_profile', 'read_own_grades'
      ],
      'parent': [
        'read_student', 'read_grade'
      ]
    };

    const permissions = rolePermissionMap[roleName] || [];

    return {
      roleName,
      permissions: permissions.map(p => PERMISSION_REGISTRY[p]).filter(Boolean),
      inheritedFromRoles: [],
      effectivePermissions: permissions,
      lastUpdated: new Date().toISOString()
    };
  };

  const isCacheValid = useCallback(() => {
    return permissionCache && Date.now() < permissionCache.cacheExpiry;
  }, [permissionCache]);

  const auditPermissionCheck = useCallback((audit: Omit<PermissionAudit, 'timestamp'>) => {
    const auditEntry: PermissionAudit = {
      ...audit,
      timestamp: new Date().toISOString()
    };

    setAuditLog(prev => [...prev.slice(-99), auditEntry]); // Keep last 100 entries
  }, []);

  const hasPermission = useCallback((permission: string, context?: Record<string, any>) => {
    if (!user || !permissionCache || !isCacheValid()) {
      auditPermissionCheck({
        action: 'permission_check',
        resource: 'permission',
        permission,
        granted: false,
        reason: 'No valid permission cache'
      });
      return false;
    }

    // Super admin has all permissions
    if (permissionCache.userPermissions.includes('all')) {
      auditPermissionCheck({
        action: 'permission_check',
        resource: 'permission',
        permission,
        granted: true,
        reason: 'Super admin access'
      });
      return true;
    }

    // Check direct permission
    const hasDirectPermission = permissionCache.userPermissions.includes(permission);

    if (hasDirectPermission) {
      // Check contextual conditions if specified
      const permissionDetails = PERMISSION_REGISTRY[permission];
      if (permissionDetails?.conditions) {
        const contextValid = validatePermissionContext(permissionDetails.conditions, context, user);
        auditPermissionCheck({
          action: 'permission_check',
          resource: 'permission',
          permission,
          granted: contextValid,
          reason: contextValid ? 'Permission granted with valid context' : 'Context validation failed',
          context
        });
        return contextValid;
      }

      auditPermissionCheck({
        action: 'permission_check',
        resource: 'permission',
        permission,
        granted: true,
        reason: 'Direct permission granted'
      });
      return true;
    }

    auditPermissionCheck({
      action: 'permission_check',
      resource: 'permission',
      permission,
      granted: false,
      reason: 'Permission not found in user permissions'
    });
    return false;
  }, [user, permissionCache, isCacheValid, auditPermissionCheck]);

  const validatePermissionContext = (conditions: Record<string, any>, context?: Record<string, any>, user?: any) => {
    if (conditions.self && context) {
      // For self-access permissions, check if the resource belongs to the user
      return context.userId === user?.id || context.ownerId === user?.id;
    }

    if (conditions.organization && context && user) {
      return context.organizationId === user.organizationId;
    }

    if (conditions.branch && context && user) {
      return context.branchId === user.branchId;
    }

    return true; // Default to allowing if no specific conditions
  };

  const hasAnyPermission = useCallback((permissions: string[], context?: Record<string, any>) => {
    return permissions.some(permission => hasPermission(permission, context));
  }, [hasPermission]);

  const hasAllPermissions = useCallback((permissions: string[], context?: Record<string, any>) => {
    return permissions.every(permission => hasPermission(permission, context));
  }, [hasPermission]);

  const hasResourcePermission = useCallback((resource: string, action: string, resourceId?: string) => {
    const permission = `${action}_${resource}`;
    const context = resourceId ? { resourceId } : undefined;
    return hasPermission(permission, context);
  }, [hasPermission]);

  const canAccessResource = useCallback(async (resourceType: string, resourceId: string, action: string) => {
    // This would typically make an API call to check resource-specific permissions
    // For now, use the basic permission system
    return hasResourcePermission(resourceType, action, resourceId);
  }, [hasResourcePermission]);

  const hasRole = useCallback((role: string) => {
    return user?.role === role;
  }, [user]);

  const hasAnyRole = useCallback((roles: string[]) => {
    return user ? roles.includes(user.role) : false;
  }, [user]);

  const isRoleHierarchyMet = useCallback((requiredLevel: number) => {
    if (!user) return false;
    const userLevel = ROLE_HIERARCHY[user.role];
    return userLevel !== undefined && userLevel <= requiredLevel;
  }, [user]);

  const hasContextualPermission = useCallback((permission: string, context: Record<string, any>) => {
    return hasPermission(permission, context);
  }, [hasPermission]);

  const hasOrganizationPermission = useCallback((permission: string, organizationId?: string) => {
    const targetOrgId = organizationId || user?.organizationId;
    return hasPermission(permission, { organizationId: targetOrgId });
  }, [hasPermission, user]);

  const hasBranchPermission = useCallback((permission: string, branchId?: string) => {
    const targetBranchId = branchId || user?.branchId;
    return hasPermission(permission, { branchId: targetBranchId });
  }, [hasPermission, user]);

  const hasTimeBasedPermission = useCallback((permission: string, timeRestrictions: any) => {
    if (!hasPermission(permission)) return false;

    // Implement time-based checking logic
    const now = new Date();
    const currentHour = now.getHours();
    const currentDay = now.getDay();

    if (timeRestrictions.allowedHours) {
      const [startHour, endHour] = timeRestrictions.allowedHours;
      if (currentHour < startHour || currentHour > endHour) return false;
    }

    if (timeRestrictions.allowedDays) {
      if (!timeRestrictions.allowedDays.includes(currentDay)) return false;
    }

    return true;
  }, [hasPermission]);

  const getPermissionDetails = useCallback((permission: string) => {
    return PERMISSION_REGISTRY[permission] || null;
  }, []);

  const getUserPermissions = useCallback(() => {
    return permissionCache?.userPermissions || [];
  }, [permissionCache]);

  const getRolePermissions = useCallback(() => {
    return permissionCache?.rolePermissions || null;
  }, [permissionCache]);

  const getPermissionCache = useCallback(() => {
    return permissionCache;
  }, [permissionCache]);

  const getPermissionAuditLog = useCallback(() => {
    return auditLog;
  }, [auditLog]);

  const value: PermissionContextType = {
    // Core permission checking
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,

    // Resource-based permissions
    hasResourcePermission,
    canAccessResource,

    // Role-based checking
    hasRole,
    hasAnyRole,
    isRoleHierarchyMet,

    // Contextual permissions
    hasContextualPermission,
    hasOrganizationPermission,
    hasBranchPermission,

    // Time-based permissions
    hasTimeBasedPermission,

    // Cache management
    refreshPermissions,
    clearPermissionCache,
    getPermissionCache,

    // Audit logging
    auditPermissionCheck,
    getPermissionAuditLog,

    // Permission metadata
    getPermissionDetails,
    getUserPermissions,
    getRolePermissions,

    // Loading states
    permissionsLoading,
    permissionsError
  };

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
};

export const usePermissions = (): PermissionContextType => {
  const context = useContext(PermissionContext);
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionProvider');
  }
  return context;
};