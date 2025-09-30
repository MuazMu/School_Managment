const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const SystemHealth = require('../models/SystemHealth');
const SecuritySettings = require('../models/SecuritySettings');
const Branch = require('../models/Branch');
const SystemBackup = require('../models/SystemBackup');
const SystemConfiguration = require('../models/SystemConfiguration');
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const User = require('../models/User');
const Organization = require('../models/Organization');
const { authenticate, authorize } = require('../middleware/adminAuth');
const archiver = require('archiver');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');

// ========================= SYSTEM OVERVIEW =========================

// Get system health and statistics
router.get('/system/health', authenticate, authorize('system', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;

    // Get system metrics
    const cpuUsage = process.cpuUsage();
    const memUsage = process.memoryUsage();
    const uptime = process.uptime();

    // Get database statistics
    const dbStats = await mongoose.connection.db.stats();

    // Get user statistics
    const userStats = await User.aggregate([
      { $match: { organizationId: mongoose.Types.ObjectId(organizationId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get branch statistics
    const branchStats = await Branch.aggregate([
      { $match: { organizationId: mongoose.Types.ObjectId(organizationId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Create or update system health record
    const healthData = {
      organizationId,
      metrics: {
        cpu: {
          usage: cpuUsage.user + cpuUsage.system,
          cores: os.cpus().length,
          loadAverage: os.loadavg()
        },
        memory: {
          total: os.totalmem(),
          used: os.totalmem() - os.freemem(),
          free: os.freemem(),
          percentage: ((os.totalmem() - os.freemem()) / os.totalmem()) * 100
        },
        disk: {
          total: 0, // Would need additional library for disk stats
          used: 0,
          free: 0,
          percentage: 0
        }
      },
      database: {
        status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        connections: {
          active: mongoose.connection.client.topology.s.sessionPool?.sessions?.length || 0,
          total: dbStats.collections
        },
        size: dbStats.dataSize,
        collections: dbStats.collections
      },
      application: {
        status: 'healthy',
        uptime,
        version: process.env.APP_VERSION || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        activeUsers: userStats.find(s => s._id === 'active')?.count || 0,
        requestsPerMinute: 0 // Would need request tracking
      },
      usage: {
        totalUsers: await User.countDocuments({ organizationId }),
        totalStudents: await mongoose.model('Student').countDocuments({ organizationId }),
        totalTeachers: await mongoose.model('Teacher').countDocuments({ organizationId }),
        totalClasses: await mongoose.model('Class').countDocuments({ organizationId })
      }
    };

    const health = await SystemHealth.create(healthData);

    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    console.error('System health error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch system health'
    });
  }
});

// Get system statistics over time
router.get('/system/statistics', authenticate, authorize('system', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;
    const { period = '24h' } = req.query;

    const timeMap = {
      '1h': 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000
    };

    const since = new Date(Date.now() - (timeMap[period] || timeMap['24h']));

    const healthRecords = await SystemHealth.find({
      organizationId,
      timestamp: { $gte: since }
    }).sort({ timestamp: 1 });

    res.json({
      success: true,
      data: healthRecords
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics'
    });
  }
});

// ========================= ROLE MANAGEMENT =========================

// Get all roles with permissions
router.get('/roles', authenticate, authorize('roles', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;

    const roles = await Role.find({ organizationId })
      .populate('permissions.permission')
      .populate('metadata.createdBy', 'name email')
      .sort({ level: -1 });

    res.json({
      success: true,
      data: roles
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch roles'
    });
  }
});

// Create new role
router.post('/roles', authenticate, authorize('roles', 'create'), async (req, res) => {
  try {
    const { organizationId } = req.user;
    const roleData = {
      ...req.body,
      organizationId,
      metadata: {
        createdBy: req.user.id,
        createdAt: new Date()
      }
    };

    // Generate invitation link for non-super admin roles
    if (roleData.name !== 'super_admin') {
      const role = new Role(roleData);
      role.generateInvitationLink();
      await role.save();

      res.json({
        success: true,
        data: role,
        invitationLink: `${process.env.FRONTEND_URL}/invite/${role.invitationLink}`
      });
    } else {
      const role = await Role.create(roleData);
      res.json({
        success: true,
        data: role
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to create role'
    });
  }
});

// Update role
router.put('/roles/:id', authenticate, authorize('roles', 'update'), async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const role = await Role.findByIdAndUpdate(
      id,
      {
        ...updates,
        'metadata.lastUpdatedBy': req.user.id,
        'metadata.updatedAt': new Date()
      },
      { new: true }
    ).populate('permissions.permission');

    res.json({
      success: true,
      data: role
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update role'
    });
  }
});

// Generate new invitation link for role
router.post('/roles/:id/invitation', authenticate, authorize('roles', 'update'), async (req, res) => {
  try {
    const { id } = req.params;

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({
        success: false,
        error: 'Role not found'
      });
    }

    if (role.name === 'super_admin') {
      return res.status(400).json({
        success: false,
        error: 'Cannot generate invitation link for super admin role'
      });
    }

    role.generateInvitationLink();
    await role.save();

    res.json({
      success: true,
      data: {
        invitationLink: `${process.env.FRONTEND_URL}/invite/${role.invitationLink}`,
        expiresAt: role.invitationExpiry
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate invitation link'
    });
  }
});

// ========================= PERMISSION MANAGEMENT =========================

// Get all permissions grouped by module
router.get('/permissions', authenticate, authorize('permissions', 'read'), async (req, res) => {
  try {
    const permissions = await Permission.find({ isActive: true })
      .sort({ module: 1, name: 1 });

    // Group permissions by module
    const groupedPermissions = permissions.reduce((acc, permission) => {
      if (!acc[permission.module]) {
        acc[permission.module] = [];
      }
      acc[permission.module].push(permission);
      return acc;
    }, {});

    // Define all available pages/modules
    const availableModules = [
      'dashboard',
      'students',
      'teachers',
      'classes',
      'attendance',
      'grades',
      'exams',
      'assignments',
      'library',
      'finance',
      'fees',
      'payments',
      'inventory',
      'events',
      'calendar',
      'notifications',
      'reports',
      'settings',
      'users',
      'roles',
      'permissions',
      'branches',
      'backup',
      'security',
      'system',
      'monitoring',
      'profile'
    ];

    res.json({
      success: true,
      data: {
        permissions: groupedPermissions,
        modules: availableModules
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch permissions'
    });
  }
});

// Assign permissions to role
router.post('/roles/:roleId/permissions', authenticate, authorize('permissions', 'update'), async (req, res) => {
  try {
    const { roleId } = req.params;
    const { permissions } = req.body;

    const role = await Role.findById(roleId);
    if (!role) {
      return res.status(404).json({
        success: false,
        error: 'Role not found'
      });
    }

    role.permissions = permissions;
    role.metadata.lastUpdatedBy = req.user.id;
    await role.save();

    res.json({
      success: true,
      data: role
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update permissions'
    });
  }
});

// ========================= BACKUP & RESTORE =========================

// Create backup
router.post('/backup', authenticate, authorize('backup', 'create'), async (req, res) => {
  try {
    const { organizationId } = req.user;
    const { description, includeFiles = false } = req.body;

    // Create backup directory
    const backupDir = path.join(process.cwd(), 'backups');
    await fs.mkdir(backupDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const backupName = `backup_${organizationId}_${timestamp}`;
    const backupPath = path.join(backupDir, `${backupName}.zip`);

    // Create zip archive
    const output = require('fs').createWriteStream(backupPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    archive.pipe(output);

    // Export database collections
    const collections = await mongoose.connection.db.listCollections().toArray();

    for (const collection of collections) {
      const data = await mongoose.connection.db
        .collection(collection.name)
        .find({ organizationId: mongoose.Types.ObjectId(organizationId) })
        .toArray();

      archive.append(JSON.stringify(data, null, 2), {
        name: `database/${collection.name}.json`
      });
    }

    // Include uploaded files if requested
    if (includeFiles) {
      const uploadsDir = path.join(process.cwd(), 'uploads');
      archive.directory(uploadsDir, 'uploads');
    }

    await archive.finalize();

    // Save backup record
    const backup = await SystemBackup.create({
      organizationId,
      name: backupName,
      description,
      type: 'manual',
      status: 'completed',
      size: (await fs.stat(backupPath)).size,
      path: backupPath,
      includesFiles: includeFiles,
      createdBy: req.user.id
    });

    res.json({
      success: true,
      data: backup
    });
  } catch (error) {
    console.error('Backup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create backup'
    });
  }
});

// Get backup history
router.get('/backups', authenticate, authorize('backup', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;

    const backups = await SystemBackup.find({ organizationId })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: backups
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch backups'
    });
  }
});

// Restore from backup
router.post('/restore/:backupId', authenticate, authorize('backup', 'create'), async (req, res) => {
  try {
    const { backupId } = req.params;
    const { confirmRestore } = req.body;

    if (!confirmRestore) {
      return res.status(400).json({
        success: false,
        error: 'Please confirm restore operation'
      });
    }

    const backup = await SystemBackup.findById(backupId);
    if (!backup) {
      return res.status(404).json({
        success: false,
        error: 'Backup not found'
      });
    }

    // Implementation would restore data from backup file
    // This is a simplified version
    backup.lastRestoredAt = new Date();
    backup.restoredBy = req.user.id;
    await backup.save();

    res.json({
      success: true,
      message: 'Restore initiated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to restore backup'
    });
  }
});

// ========================= USER MANAGEMENT =========================

// Get all users with roles
router.get('/users', authenticate, authorize('users', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;
    const { role, status, search } = req.query;

    const query = { organizationId };
    if (role) query.role = role;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const users = await User.find(query)
      .populate('role', 'name displayName level')
      .populate('branchId', 'name code')
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users'
    });
  }
});

// Invite user with role
router.post('/users/invite', authenticate, authorize('users', 'create'), async (req, res) => {
  try {
    const { email, roleId, name } = req.body;
    const { organizationId } = req.user;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User with this email already exists'
      });
    }

    // Get role and validate
    const role = await Role.findById(roleId);
    if (!role) {
      return res.status(404).json({
        success: false,
        error: 'Role not found'
      });
    }

    // Generate invitation token
    const invitationToken = require('crypto').randomBytes(32).toString('hex');
    const invitationExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Create pending user
    const user = await User.create({
      email,
      name,
      role: roleId,
      organizationId,
      status: 'pending',
      invitationToken,
      invitationExpiry,
      invitedBy: req.user.id
    });

    // Send invitation email
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    const invitationLink = `${process.env.FRONTEND_URL}/accept-invite/${invitationToken}`;

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: 'Invitation to Join School Management System',
      html: `
        <h2>You've been invited!</h2>
        <p>Hi ${name},</p>
        <p>You've been invited to join our School Management System with the role of ${role.displayName}.</p>
        <p>Click the link below to set up your account:</p>
        <a href="${invitationLink}">Accept Invitation</a>
        <p>This invitation will expire in 7 days.</p>
      `
    });

    res.json({
      success: true,
      data: {
        user,
        invitationLink
      }
    });
  } catch (error) {
    console.error('User invitation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to invite user'
    });
  }
});

// Update user status
router.patch('/users/:userId/status', authenticate, authorize('users', 'update'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      {
        status,
        'metadata.lastUpdatedBy': req.user.id,
        'metadata.updatedAt': new Date()
      },
      { new: true }
    ).populate('role');

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update user status'
    });
  }
});

// ========================= SECURITY SETTINGS =========================

// Get security settings
router.get('/security', authenticate, authorize('security', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;

    let settings = await SecuritySettings.findOne({ organizationId });

    if (!settings) {
      settings = await SecuritySettings.create({
        organizationId,
        ...SecuritySettings.getDefaultSettings()
      });
    }

    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch security settings'
    });
  }
});

// Update security settings
router.put('/security', authenticate, authorize('security', 'update'), async (req, res) => {
  try {
    const { organizationId } = req.user;
    const updates = req.body;

    const settings = await SecuritySettings.findOneAndUpdate(
      { organizationId },
      {
        ...updates,
        'metadata.updatedBy': req.user.id,
        'metadata.lastUpdated': new Date()
      },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update security settings'
    });
  }
});

// ========================= SYSTEM CONFIGURATION =========================

// Get system configuration
router.get('/configuration', authenticate, authorize('system', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;

    const config = await SystemConfiguration.findOne({ organizationId });

    res.json({
      success: true,
      data: config || {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch configuration'
    });
  }
});

// Update system configuration
router.put('/configuration', authenticate, authorize('system', 'update'), async (req, res) => {
  try {
    const { organizationId } = req.user;
    const updates = req.body;

    const config = await SystemConfiguration.findOneAndUpdate(
      { organizationId },
      {
        ...updates,
        organizationId,
        'metadata.lastModifiedBy': req.user.id,
        'metadata.lastModified': new Date()
      },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      data: config
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update configuration'
    });
  }
});

// ========================= BRANCH MANAGEMENT =========================

// Get all branches
router.get('/branches', authenticate, authorize('branches', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;

    const branches = await Branch.getActiveBranches(organizationId);

    res.json({
      success: true,
      data: branches
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch branches'
    });
  }
});

// Get branch hierarchy
router.get('/branches/hierarchy', authenticate, authorize('branches', 'read'), async (req, res) => {
  try {
    const { organizationId } = req.user;

    const hierarchy = await Branch.getBranchHierarchy(organizationId);

    res.json({
      success: true,
      data: hierarchy
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch branch hierarchy'
    });
  }
});

// Create branch
router.post('/branches', authenticate, authorize('branches', 'create'), async (req, res) => {
  try {
    const { organizationId } = req.user;
    const branchData = {
      ...req.body,
      organizationId,
      metadata: {
        createdBy: req.user.id,
        createdAt: new Date()
      }
    };

    const branch = await Branch.create(branchData);

    res.json({
      success: true,
      data: branch
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to create branch'
    });
  }
});

// Update branch
router.put('/branches/:id', authenticate, authorize('branches', 'update'), async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const branch = await Branch.findByIdAndUpdate(
      id,
      {
        ...updates,
        'metadata.updatedBy': req.user.id,
        'metadata.updatedAt': new Date()
      },
      { new: true }
    );

    res.json({
      success: true,
      data: branch
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update branch'
    });
  }
});

// Get branch metrics
router.get('/branches/:id/metrics', authenticate, authorize('monitoring', 'read'), async (req, res) => {
  try {
    const { id } = req.params;

    const branch = await Branch.findById(id);
    if (!branch) {
      return res.status(404).json({
        success: false,
        error: 'Branch not found'
      });
    }

    await branch.updateMetrics();

    res.json({
      success: true,
      data: branch.metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch branch metrics'
    });
  }
});

module.exports = router;