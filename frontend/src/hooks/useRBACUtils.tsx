import { useCallback, useMemo } from 'react';
import { usePermissions } from '@/contexts/PermissionContext';
import { useAuth } from '@/contexts/AuthContext';

export interface RBACUtilities {
  // Permission checking utilities
  canCreate: (resource: string, context?: Record<string, any>) => boolean;
  canRead: (resource: string, context?: Record<string, any>) => boolean;
  canUpdate: (resource: string, context?: Record<string, any>) => boolean;
  canDelete: (resource: string, context?: Record<string, any>) => boolean;
  canManage: (resource: string, context?: Record<string, any>) => boolean;

  // Feature access utilities
  canAccessStudentManagement: () => boolean;
  canAccessClassManagement: () => boolean;
  canAccessGradeManagement: () => boolean;
  canAccessAttendanceManagement: () => boolean;
  canAccessReports: () => boolean;
  canAccessAdminPanel: () => boolean;
  canAccessSystemSettings: () => boolean;

  // Resource-specific utilities
  canViewStudentDetails: (studentId?: string) => boolean;
  canEditStudentData: (studentId?: string) => boolean;
  canCreateGrades: (classId?: string) => boolean;
  canViewAttendance: (classId?: string) => boolean;
  canGenerateReports: () => boolean;

  // UI state utilities
  getPermissionBasedMenuItems: () => MenuItem[];
  getAvailableActions: (resource: string, resourceId?: string) => ActionItem[];
  shouldShowFeature: (featureName: string) => boolean;

  // Role utilities
  isHigherRoleThan: (roleName: string) => boolean;
  canImpersonate: (targetUserId: string) => boolean;
  canAssignRole: (roleName: string) => boolean;

  // Contextual utilities
  canAccessOrganization: (organizationId: string) => boolean;
  canAccessBranch: (branchId: string) => boolean;
  canAccessClass: (classId: string) => boolean;

  // Bulk operations
  canPerformBulkOperations: (resource: string, action: string) => boolean;
  canExportData: (resource: string) => boolean;
  canImportData: (resource: string) => boolean;
}

export interface MenuItem {
  id: string;
  label: string;
  path: string;
  icon?: string;
  permission?: string;
  roles?: string[];
  children?: MenuItem[];
}

export interface ActionItem {
  id: string;
  label: string;
  permission: string;
  icon?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary';
  disabled?: boolean;
}

export const useRBACUtils = (): RBACUtilities => {
  const { user } = useAuth();
  const {
    hasPermission,
    hasAnyPermission,
    hasRole,
    hasAnyRole,
    hasResourcePermission,
    isRoleHierarchyMet
  } = usePermissions();

  // Permission checking utilities
  const canCreate = useCallback((resource: string, context?: Record<string, any>) => {
    return hasPermission(`create_${resource}`, context);
  }, [hasPermission]);

  const canRead = useCallback((resource: string, context?: Record<string, any>) => {
    return hasPermission(`read_${resource}`, context);
  }, [hasPermission]);

  const canUpdate = useCallback((resource: string, context?: Record<string, any>) => {
    return hasPermission(`update_${resource}`, context);
  }, [hasPermission]);

  const canDelete = useCallback((resource: string, context?: Record<string, any>) => {
    return hasPermission(`delete_${resource}`, context);
  }, [hasPermission]);

  const canManage = useCallback((resource: string, context?: Record<string, any>) => {
    return hasPermission(`manage_${resource}`, context);
  }, [hasPermission]);

  // Feature access utilities
  const canAccessStudentManagement = useCallback(() => {
    return hasAnyPermission(['read_student', 'create_student', 'update_student', 'delete_student']);
  }, [hasAnyPermission]);

  const canAccessClassManagement = useCallback(() => {
    return hasAnyPermission(['read_class', 'create_class', 'update_class']);
  }, [hasAnyPermission]);

  const canAccessGradeManagement = useCallback(() => {
    return hasAnyPermission(['read_grade', 'create_grade', 'update_grade']);
  }, [hasAnyPermission]);

  const canAccessAttendanceManagement = useCallback(() => {
    return hasAnyPermission(['read_attendance', 'create_attendance']);
  }, [hasAnyPermission]);

  const canAccessReports = useCallback(() => {
    return hasPermission('view_analytics') || hasAnyRole(['admin', 'super_admin', 'principal']);
  }, [hasPermission, hasAnyRole]);

  const canAccessAdminPanel = useCallback(() => {
    return hasAnyRole(['admin', 'super_admin']) || hasPermission('manage_organization');
  }, [hasAnyRole, hasPermission]);

  const canAccessSystemSettings = useCallback(() => {
    return hasAnyRole(['super_admin']) || hasPermission('manage_system');
  }, [hasAnyRole, hasPermission]);

  // Resource-specific utilities
  const canViewStudentDetails = useCallback((studentId?: string) => {
    const context = studentId ? { resourceId: studentId } : undefined;
    return hasPermission('read_student', context);
  }, [hasPermission]);

  const canEditStudentData = useCallback((studentId?: string) => {
    const context = studentId ? { resourceId: studentId } : undefined;
    return hasPermission('update_student', context);
  }, [hasPermission]);

  const canCreateGrades = useCallback((classId?: string) => {
    const context = classId ? { classId } : undefined;
    return hasPermission('create_grade', context);
  }, [hasPermission]);

  const canViewAttendance = useCallback((classId?: string) => {
    const context = classId ? { classId } : undefined;
    return hasPermission('read_attendance', context);
  }, [hasPermission]);

  const canGenerateReports = useCallback(() => {
    return hasPermission('view_analytics');
  }, [hasPermission]);

  // Menu items based on permissions
  const getPermissionBasedMenuItems = useCallback((): MenuItem[] => {
    const menuItems: MenuItem[] = [
      {
        id: 'dashboard',
        label: 'Dashboard',
        path: '/dashboard',
        icon: 'Home'
      }
    ];

    // Student Management
    if (canAccessStudentManagement()) {
      menuItems.push({
        id: 'students',
        label: 'Students',
        path: '/students',
        icon: 'Users',
        permission: 'read_student'
      });
    }

    // Class Management
    if (canAccessClassManagement()) {
      menuItems.push({
        id: 'classes',
        label: 'Classes',
        path: '/classes',
        icon: 'School',
        permission: 'read_class'
      });
    }

    // Teacher Management
    if (hasAnyRole(['admin', 'super_admin', 'principal'])) {
      menuItems.push({
        id: 'teachers',
        label: 'Teachers',
        path: '/teachers',
        icon: 'GraduationCap',
        roles: ['admin', 'super_admin', 'principal']
      });
    }

    // Grade Management
    if (canAccessGradeManagement()) {
      menuItems.push({
        id: 'grades',
        label: 'Grades',
        path: '/grade-levels',
        icon: 'Award',
        permission: 'read_grade'
      });
    }

    // Attendance
    if (canAccessAttendanceManagement()) {
      menuItems.push({
        id: 'attendance',
        label: 'Attendance',
        path: '/attendance',
        icon: 'Calendar',
        permission: 'read_attendance'
      });
    }

    // Exams
    if (hasAnyRole(['teacher', 'admin', 'super_admin'])) {
      menuItems.push({
        id: 'exams',
        label: 'Exams',
        path: '/exams',
        icon: 'FileText',
        roles: ['teacher', 'admin', 'super_admin']
      });
    }

    // Reports
    if (canAccessReports()) {
      menuItems.push({
        id: 'reports',
        label: 'Reports',
        path: '/reports',
        icon: 'BarChart',
        permission: 'view_analytics'
      });
    }

    // Admin Panel
    if (canAccessAdminPanel()) {
      menuItems.push({
        id: 'admin',
        label: 'Administration',
        path: '/admin',
        icon: 'Settings',
        roles: ['admin', 'super_admin']
      });
    }

    // Parent Portal (for parents)
    if (hasRole('parent')) {
      menuItems.push({
        id: 'parent-portal',
        label: 'Parent Portal',
        path: '/parent-portal',
        icon: 'Heart',
        roles: ['parent']
      });
    }

    return menuItems;
  }, [
    canAccessStudentManagement,
    canAccessClassManagement,
    canAccessGradeManagement,
    canAccessAttendanceManagement,
    canAccessReports,
    canAccessAdminPanel,
    hasAnyRole,
    hasRole
  ]);

  // Available actions for a resource
  const getAvailableActions = useCallback((resource: string, resourceId?: string): ActionItem[] => {
    const actions: ActionItem[] = [];
    const context = resourceId ? { resourceId } : undefined;

    if (canRead(resource, context)) {
      actions.push({
        id: 'view',
        label: 'View',
        permission: `read_${resource}`,
        icon: 'Eye'
      });
    }

    if (canUpdate(resource, context)) {
      actions.push({
        id: 'edit',
        label: 'Edit',
        permission: `update_${resource}`,
        icon: 'Edit'
      });
    }

    if (canDelete(resource, context)) {
      actions.push({
        id: 'delete',
        label: 'Delete',
        permission: `delete_${resource}`,
        icon: 'Trash',
        variant: 'destructive'
      });
    }

    if (canCreate(resource, context)) {
      actions.push({
        id: 'create',
        label: 'Create',
        permission: `create_${resource}`,
        icon: 'Plus'
      });
    }

    return actions;
  }, [canRead, canUpdate, canDelete, canCreate]);

  // Feature visibility
  const shouldShowFeature = useCallback((featureName: string): boolean => {
    const featurePermissionMap: Record<string, () => boolean> = {
      'student-management': canAccessStudentManagement,
      'class-management': canAccessClassManagement,
      'grade-management': canAccessGradeManagement,
      'attendance-management': canAccessAttendanceManagement,
      'reports': canAccessReports,
      'admin-panel': canAccessAdminPanel,
      'system-settings': canAccessSystemSettings
    };

    return featurePermissionMap[featureName]?.() || false;
  }, [
    canAccessStudentManagement,
    canAccessClassManagement,
    canAccessGradeManagement,
    canAccessAttendanceManagement,
    canAccessReports,
    canAccessAdminPanel,
    canAccessSystemSettings
  ]);

  // Role hierarchy utilities
  const isHigherRoleThan = useCallback((roleName: string): boolean => {
    if (!user) return false;

    const roleHierarchy: Record<string, number> = {
      'super_admin': 1,
      'admin': 2,
      'school_admin': 3,
      'principal': 4,
      'teacher': 5,
      'staff': 6,
      'parent': 7,
      'student': 8
    };

    const userLevel = roleHierarchy[user.role];
    const targetLevel = roleHierarchy[roleName];

    return userLevel !== undefined && targetLevel !== undefined && userLevel < targetLevel;
  }, [user]);

  const canImpersonate = useCallback((targetUserId: string): boolean => {
    return hasPermission('impersonate_user') && hasAnyRole(['super_admin', 'admin']);
  }, [hasPermission, hasAnyRole]);

  const canAssignRole = useCallback((roleName: string): boolean => {
    return hasPermission('manage_roles') && isHigherRoleThan(roleName);
  }, [hasPermission, isHigherRoleThan]);

  // Contextual access utilities
  const canAccessOrganization = useCallback((organizationId: string): boolean => {
    return user?.organizationId === organizationId || hasAnyRole(['super_admin']);
  }, [user, hasAnyRole]);

  const canAccessBranch = useCallback((branchId: string): boolean => {
    return user?.branchId === branchId || hasPermission('access_all_branches');
  }, [user, hasPermission]);

  const canAccessClass = useCallback((classId: string): boolean => {
    return hasPermission('read_class', { classId });
  }, [hasPermission]);

  // Bulk operations
  const canPerformBulkOperations = useCallback((resource: string, action: string): boolean => {
    const bulkPermission = `bulk_${action}_${resource}`;
    return hasPermission(bulkPermission) || (hasPermission(`${action}_${resource}`) && hasAnyRole(['admin', 'super_admin']));
  }, [hasPermission, hasAnyRole]);

  const canExportData = useCallback((resource: string): boolean => {
    return hasPermission(`export_${resource}`) || hasPermission('export_data');
  }, [hasPermission]);

  const canImportData = useCallback((resource: string): boolean => {
    return hasPermission(`import_${resource}`) || hasPermission('import_data');
  }, [hasPermission]);

  return useMemo(() => ({
    // Permission checking utilities
    canCreate,
    canRead,
    canUpdate,
    canDelete,
    canManage,

    // Feature access utilities
    canAccessStudentManagement,
    canAccessClassManagement,
    canAccessGradeManagement,
    canAccessAttendanceManagement,
    canAccessReports,
    canAccessAdminPanel,
    canAccessSystemSettings,

    // Resource-specific utilities
    canViewStudentDetails,
    canEditStudentData,
    canCreateGrades,
    canViewAttendance,
    canGenerateReports,

    // UI state utilities
    getPermissionBasedMenuItems,
    getAvailableActions,
    shouldShowFeature,

    // Role utilities
    isHigherRoleThan,
    canImpersonate,
    canAssignRole,

    // Contextual utilities
    canAccessOrganization,
    canAccessBranch,
    canAccessClass,

    // Bulk operations
    canPerformBulkOperations,
    canExportData,
    canImportData
  }), [
    canCreate, canRead, canUpdate, canDelete, canManage,
    canAccessStudentManagement, canAccessClassManagement, canAccessGradeManagement,
    canAccessAttendanceManagement, canAccessReports, canAccessAdminPanel, canAccessSystemSettings,
    canViewStudentDetails, canEditStudentData, canCreateGrades, canViewAttendance, canGenerateReports,
    getPermissionBasedMenuItems, getAvailableActions, shouldShowFeature,
    isHigherRoleThan, canImpersonate, canAssignRole,
    canAccessOrganization, canAccessBranch, canAccessClass,
    canPerformBulkOperations, canExportData, canImportData
  ]);
};

// Specialized hooks for specific features
export const useStudentPermissions = () => {
  const rbac = useRBACUtils();
  return {
    canCreateStudent: rbac.canCreate('student'),
    canViewStudent: rbac.canRead('student'),
    canUpdateStudent: rbac.canUpdate('student'),
    canDeleteStudent: rbac.canDelete('student'),
    canViewStudentDetails: rbac.canViewStudentDetails,
    canEditStudentData: rbac.canEditStudentData,
    canExportStudents: rbac.canExportData('student'),
    canImportStudents: rbac.canImportData('student')
  };
};

export const useClassPermissions = () => {
  const rbac = useRBACUtils();
  return {
    canCreateClass: rbac.canCreate('class'),
    canViewClass: rbac.canRead('class'),
    canUpdateClass: rbac.canUpdate('class'),
    canDeleteClass: rbac.canDelete('class'),
    canAccessClass: rbac.canAccessClass
  };
};

export const useGradePermissions = () => {
  const rbac = useRBACUtils();
  return {
    canCreateGrade: rbac.canCreate('grade'),
    canViewGrade: rbac.canRead('grade'),
    canUpdateGrade: rbac.canUpdate('grade'),
    canCreateGrades: rbac.canCreateGrades
  };
};

export const useAttendancePermissions = () => {
  const rbac = useRBACUtils();
  return {
    canCreateAttendance: rbac.canCreate('attendance'),
    canViewAttendance: rbac.canRead('attendance'),
    canViewAttendanceDetails: rbac.canViewAttendance
  };
};

export const useAdminPermissions = () => {
  const rbac = useRBACUtils();
  return {
    canAccessAdminPanel: rbac.canAccessAdminPanel,
    canAccessSystemSettings: rbac.canAccessSystemSettings,
    canManageUsers: rbac.canManage('users'),
    canManageRoles: rbac.canManage('roles'),
    canImpersonate: rbac.canImpersonate,
    canAssignRole: rbac.canAssignRole
  };
};