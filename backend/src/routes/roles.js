const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { requirePermission, requireResourceAccess } = require('../middleware/rbac');
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const User = require('../models/User');
const SystemLog = require('../models/SystemLog');

// Get all roles
router.get('/', [
  authMiddleware,
  requirePermission('role.read')
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { category, isActive, search, includeStats } = req.query;

    let filter = { organizationId };

    if (category) {
      filter.category = category;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { displayName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    let query = Role.find(filter)
      .populate('permissions.permission', 'name displayName category actions')
      .populate('inheritsFrom', 'name displayName level')
      .populate('metadata.createdBy metadata.lastUpdatedBy', 'firstName lastName email')
      .sort({ level: -1, name: 1 });

    const roles = await query;

    // Add user statistics if requested
    if (includeStats === 'true') {
      for (const role of roles) {
        const userCount = await User.countDocuments({ role: role._id, organizationId });
        const activeUserCount = await User.countDocuments({
          role: role._id,
          organizationId,
          isActive: true
        });
        role.statistics.userCount = userCount;
        role.statistics.activeUserCount = activeUserCount;
      }
    }

    res.json({
      success: true,
      data: { roles }
    });
  } catch (error) {
    console.error('Get roles error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch roles'
    });
  }
});

// Get role by ID
router.get('/:id', [
  authMiddleware,
  requirePermission('role.read'),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { id } = req.params;

    const role = await Role.findOne({ _id: id, organizationId })
      .populate('permissions.permission', 'name displayName description category actions resourceType')
      .populate('inheritsFrom', 'name displayName level category')
      .populate('childRoles', 'name displayName level category')
      .populate('metadata.createdBy metadata.lastUpdatedBy', 'firstName lastName email');

    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    // Get user statistics
    const userCount = await User.countDocuments({ role: role._id, organizationId });
    const activeUserCount = await User.countDocuments({
      role: role._id,
      organizationId,
      isActive: true
    });

    role.statistics.userCount = userCount;
    role.statistics.activeUserCount = activeUserCount;

    // Get all available permissions
    const allPermissions = await role.getAllPermissions();

    res.json({
      success: true,
      data: {
        role,
        effectivePermissions: Array.from(allPermissions.values())
      }
    });
  } catch (error) {
    console.error('Get role error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch role'
    });
  }
});

// Create new role
router.post('/', [
  authMiddleware,
  requirePermission('role.create'),
  body('name').notEmpty().trim().isLength({ min: 1, max: 50 }),
  body('displayName').notEmpty().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('category').isIn(['system', 'academic', 'administrative', 'parent', 'student', 'custom']),
  body('level').isInt({ min: 1, max: 100 }),
  body('permissions').optional().isArray(),
  body('inheritsFrom').optional().isArray(),
  body('settings').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const organizationId = req.user.organizationId;
    const {
      name,
      displayName,
      description,
      category,
      level,
      permissions = [],
      inheritsFrom = [],
      resourceConstraints = [],
      accessSchedule = [],
      settings = {},
      expiresAt,
      maxUsers
    } = req.body;

    // Check if role name already exists
    const existingRole = await Role.findOne({ name, organizationId });
    if (existingRole) {
      return res.status(400).json({
        success: false,
        message: 'Role name already exists'
      });
    }

    // Validate permissions
    if (permissions.length > 0) {
      const permissionIds = permissions.map(p => p.permission || p);
      const validPermissions = await Permission.find({ _id: { $in: permissionIds } });
      if (validPermissions.length !== permissionIds.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid permission IDs provided'
        });
      }
    }

    // Validate parent roles
    if (inheritsFrom.length > 0) {
      const validParentRoles = await Role.find({
        _id: { $in: inheritsFrom },
        organizationId
      });
      if (validParentRoles.length !== inheritsFrom.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parent role IDs provided'
        });
      }
    }

    const role = new Role({
      name,
      displayName,
      description,
      organizationId,
      category,
      level,
      permissions,
      inheritsFrom,
      resourceConstraints,
      accessSchedule,
      settings,
      expiresAt,
      maxUsers,
      metadata: {
        createdBy: req.user.id
      }
    });

    await role.save();

    await role.populate([
      { path: 'permissions.permission', select: 'name displayName category' },
      { path: 'inheritsFrom', select: 'name displayName level' },
      { path: 'metadata.createdBy', select: 'firstName lastName email' }
    ]);

    // Log the creation
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'security',
      message: `Role '${displayName}' created`,
      userId: req.user.id,
      action: 'create',
      resource: 'role',
      resourceId: role._id,
      metadata: {
        roleName: name,
        category,
        level,
        permissionCount: permissions.length
      }
    });

    res.status(201).json({
      success: true,
      message: 'Role created successfully',
      data: { role }
    });
  } catch (error) {
    console.error('Create role error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create role'
    });
  }
});

// Update role
router.put('/:id', [
  authMiddleware,
  requirePermission('role.update'),
  param('id').isMongoId(),
  body('displayName').optional().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('category').optional().isIn(['system', 'academic', 'administrative', 'parent', 'student', 'custom']),
  body('level').optional().isInt({ min: 1, max: 100 }),
  body('permissions').optional().isArray(),
  body('inheritsFrom').optional().isArray(),
  body('settings').optional().isObject(),
  body('isActive').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const organizationId = req.user.organizationId;
    const { id } = req.params;
    const updates = req.body;

    const role = await Role.findOne({ _id: id, organizationId });
    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    // Prevent modification of system roles
    if (role.isSystemRole && req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot modify system role'
      });
    }

    // Validate permissions if provided
    if (updates.permissions) {
      const permissionIds = updates.permissions.map(p => p.permission || p);
      const validPermissions = await Permission.find({ _id: { $in: permissionIds } });
      if (validPermissions.length !== permissionIds.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid permission IDs provided'
        });
      }
    }

    // Validate parent roles if provided
    if (updates.inheritsFrom) {
      const validParentRoles = await Role.find({
        _id: { $in: updates.inheritsFrom },
        organizationId
      });
      if (validParentRoles.length !== updates.inheritsFrom.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parent role IDs provided'
        });
      }
    }

    // Update fields
    Object.keys(updates).forEach(key => {
      if (key !== 'name' && key !== 'isSystemRole') { // Prevent changing name and system role flag
        role[key] = updates[key];
      }
    });

    role.metadata.lastUpdatedBy = req.user.id;
    role.metadata.updatedAt = new Date();

    await role.save();

    await role.populate([
      { path: 'permissions.permission', select: 'name displayName category' },
      { path: 'inheritsFrom', select: 'name displayName level' },
      { path: 'metadata.createdBy metadata.lastUpdatedBy', select: 'firstName lastName email' }
    ]);

    // Log the update
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'security',
      message: `Role '${role.displayName}' updated`,
      userId: req.user.id,
      action: 'update',
      resource: 'role',
      resourceId: role._id,
      metadata: {
        roleName: role.name,
        updatedFields: Object.keys(updates)
      }
    });

    res.json({
      success: true,
      message: 'Role updated successfully',
      data: { role }
    });
  } catch (error) {
    console.error('Update role error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update role'
    });
  }
});

// Delete role
router.delete('/:id', [
  authMiddleware,
  requirePermission('role.delete'),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { id } = req.params;

    const role = await Role.findOne({ _id: id, organizationId });
    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    // Prevent deletion of system or default roles
    if (role.isSystemRole || role.isDefault) {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete system or default role'
      });
    }

    // Check if role is currently assigned to users
    const userCount = await User.countDocuments({ role: id, organizationId });
    if (userCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete role. ${userCount} users are currently assigned this role.`
      });
    }

    // Remove role from child roles' inheritance
    await Role.updateMany(
      { inheritsFrom: id, organizationId },
      { $pull: { inheritsFrom: id } }
    );

    await Role.findByIdAndDelete(id);

    // Log the deletion
    await SystemLog.logEvent({
      organizationId,
      level: 'warning',
      category: 'security',
      message: `Role '${role.displayName}' deleted`,
      userId: req.user.id,
      action: 'delete',
      resource: 'role',
      resourceId: id,
      metadata: {
        roleName: role.name,
        category: role.category
      }
    });

    res.json({
      success: true,
      message: 'Role deleted successfully'
    });
  } catch (error) {
    console.error('Delete role error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete role'
    });
  }
});

// Get all permissions
router.get('/permissions/available', [
  authMiddleware,
  requirePermission('role.read')
], async (req, res) => {
  try {
    const { module, category } = req.query;

    let filter = { isActive: true };

    if (module) {
      filter.module = module;
    }

    if (category) {
      filter.category = category;
    }

    const permissions = await Permission.find(filter)
      .sort({ module: 1, category: 1, name: 1 });

    // Group permissions by module and category
    const groupedPermissions = permissions.reduce((acc, permission) => {
      if (!acc[permission.module]) {
        acc[permission.module] = {};
      }
      if (!acc[permission.module][permission.category]) {
        acc[permission.module][permission.category] = [];
      }
      acc[permission.module][permission.category].push(permission);
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        permissions,
        groupedPermissions
      }
    });
  } catch (error) {
    console.error('Get permissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch permissions'
    });
  }
});

// Clone role
router.post('/:id/clone', [
  authMiddleware,
  requirePermission('role.create'),
  param('id').isMongoId(),
  body('name').notEmpty().trim().isLength({ min: 1, max: 50 }),
  body('displayName').notEmpty().trim().isLength({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const organizationId = req.user.organizationId;
    const { id } = req.params;
    const { name, displayName } = req.body;

    const sourceRole = await Role.findOne({ _id: id, organizationId });
    if (!sourceRole) {
      return res.status(404).json({
        success: false,
        message: 'Source role not found'
      });
    }

    // Check if new role name already exists
    const existingRole = await Role.findOne({ name, organizationId });
    if (existingRole) {
      return res.status(400).json({
        success: false,
        message: 'Role name already exists'
      });
    }

    // Create new role with cloned data
    const clonedRole = new Role({
      name,
      displayName,
      description: `Cloned from ${sourceRole.displayName}`,
      organizationId,
      category: 'custom', // Always set cloned roles as custom
      level: sourceRole.level,
      permissions: sourceRole.permissions,
      resourceConstraints: sourceRole.resourceConstraints,
      accessSchedule: sourceRole.accessSchedule,
      settings: sourceRole.settings,
      isDefault: false,
      isSystemRole: false,
      metadata: {
        createdBy: req.user.id
      }
    });

    await clonedRole.save();

    await clonedRole.populate([
      { path: 'permissions.permission', select: 'name displayName category' },
      { path: 'metadata.createdBy', select: 'firstName lastName email' }
    ]);

    // Log the cloning
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'security',
      message: `Role '${displayName}' cloned from '${sourceRole.displayName}'`,
      userId: req.user.id,
      action: 'clone',
      resource: 'role',
      resourceId: clonedRole._id,
      metadata: {
        sourceRoleId: id,
        sourceRoleName: sourceRole.name,
        newRoleName: name
      }
    });

    res.status(201).json({
      success: true,
      message: 'Role cloned successfully',
      data: { role: clonedRole }
    });
  } catch (error) {
    console.error('Clone role error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clone role'
    });
  }
});

// Initialize default roles for organization
router.post('/initialize-defaults', [
  authMiddleware,
  requirePermission('role.create')
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;

    const roles = await Role.createDefaultRoles(organizationId);

    // Log the initialization
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'security',
      message: `Default roles initialized (${roles.length} roles created)`,
      userId: req.user.id,
      action: 'initialize',
      resource: 'role',
      metadata: {
        roleCount: roles.length,
        roleNames: roles.map(r => r.name)
      }
    });

    res.json({
      success: true,
      message: `${roles.length} default roles initialized successfully`,
      data: { roles }
    });
  } catch (error) {
    console.error('Initialize default roles error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize default roles'
    });
  }
});

// Test user permissions
router.post('/test-permissions', [
  authMiddleware,
  requirePermission('role.read'),
  body('userId').isMongoId(),
  body('permissions').isArray().notEmpty()
], async (req, res) => {
  try {
    const { userId, permissions } = req.body;
    const organizationId = req.user.organizationId;

    const user = await User.findOne({ _id: userId, organizationId })
      .populate({
        path: 'role',
        populate: {
          path: 'permissions.permission'
        }
      });

    if (!user || !user.role) {
      return res.status(404).json({
        success: false,
        message: 'User or role not found'
      });
    }

    const results = [];

    for (const permissionName of permissions) {
      const hasPermission = user.role.hasPermission(permissionName);
      results.push({
        permission: permissionName,
        granted: hasPermission
      });
    }

    res.json({
      success: true,
      data: {
        userId,
        roleName: user.role.name,
        results
      }
    });
  } catch (error) {
    console.error('Test permissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to test permissions'
    });
  }
});

module.exports = router;