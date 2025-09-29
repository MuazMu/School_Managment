const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const csv = require('csv-parser');
const { createObjectCsvWriter } = require('csv-writer');

const Asset = require('../models/Asset');
const AssetTransaction = require('../models/AssetTransaction');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/assets');
    try {
      await fs.mkdir(uploadPath, { recursive: true });
      cb(null, uploadPath);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xlsx|csv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and documents are allowed'));
    }
  }
});

// GET /api/inventory - List assets with advanced filtering
router.get('/', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('category').optional().trim(),
  query('status').optional().isIn(['available', 'assigned', 'in_use', 'under_maintenance', 'damaged', 'lost', 'stolen', 'disposed', 'retired']),
  query('location').optional().trim(),
  query('search').optional().trim(),
  query('sortBy').optional().isIn(['name', 'createdAt', 'purchaseDate', 'currentValue']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      page = 1,
      limit = 20,
      category,
      status,
      location,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = {
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    };

    if (category) filter.category = category;
    if (status) filter.status = status;
    if (location) {
      filter.$or = [
        { 'location.building': new RegExp(location, 'i') },
        { 'location.room': new RegExp(location, 'i') },
        { 'location.department': new RegExp(location, 'i') }
      ];
    }
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { assetId: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { serialNumber: new RegExp(search, 'i') },
        { brand: new RegExp(search, 'i') }
      ];
    }

    // Build sort object
    const sort = {};
    if (sortBy === 'createdAt') {
      sort['metadata.createdAt'] = sortOrder === 'desc' ? -1 : 1;
    } else if (sortBy === 'purchaseDate') {
      sort['purchaseInfo.purchaseDate'] = sortOrder === 'desc' ? -1 : 1;
    } else {
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    }

    const assets = await Asset.find(filter)
      .populate('currentAssignment.assignedTo', 'personalInfo.firstName personalInfo.lastName')
      .populate('metadata.createdBy', 'personalInfo.firstName personalInfo.lastName')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Asset.countDocuments(filter);

    // Get summary statistics
    const stats = await Asset.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$depreciation.currentValue' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        assets,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalRecords: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1
        },
        statistics: stats
      }
    });
  } catch (error) {
    console.error('Error fetching assets:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch assets',
      error: error.message
    });
  }
});

// GET /api/inventory/dashboard - Dashboard analytics
router.get('/dashboard', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff'])
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;

    // Total assets by status
    const statusStats = await Asset.aggregate([
      { $match: { organizationId, 'metadata.isDeleted': false } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$depreciation.currentValue' }
        }
      }
    ]);

    // Assets by category
    const categoryStats = await Asset.aggregate([
      { $match: { organizationId, 'metadata.isDeleted': false } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalValue: { $sum: '$depreciation.currentValue' }
        }
      }
    ]);

    // Recently added assets
    const recentAssets = await Asset.find({
      organizationId,
      'metadata.isDeleted': false
    })
    .sort({ 'metadata.createdAt': -1 })
    .limit(5)
    .select('name assetId category status metadata.createdAt')
    .lean();

    // Assets requiring maintenance
    const maintenanceRequired = await Asset.find({
      organizationId,
      'metadata.isDeleted': false,
      'maintenanceSchedule.nextMaintenance': { $lte: new Date() }
    }).countDocuments();

    // Overdue assets
    const overdueAssets = await AssetTransaction.find({
      organizationId,
      dueDate: { $lt: new Date() },
      actualReturnDate: { $exists: false },
      type: { $in: ['assigned', 'checkout'] }
    }).countDocuments();

    // Total value calculation
    const totalValue = await Asset.aggregate([
      { $match: { organizationId, 'metadata.isDeleted': false } },
      {
        $group: {
          _id: null,
          originalValue: { $sum: '$purchaseInfo.purchasePrice' },
          currentValue: { $sum: '$depreciation.currentValue' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          totalAssets: statusStats.reduce((sum, stat) => sum + stat.count, 0),
          totalValue: totalValue[0]?.currentValue || 0,
          originalValue: totalValue[0]?.originalValue || 0,
          maintenanceRequired,
          overdueAssets
        },
        statusBreakdown: statusStats,
        categoryBreakdown: categoryStats,
        recentAssets
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: error.message
    });
  }
});

// GET /api/inventory/:id - Get single asset
router.get('/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid asset ID',
        errors: errors.array()
      });
    }

    const asset = await Asset.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    })
    .populate('currentAssignment.assignedTo', 'personalInfo.firstName personalInfo.lastName personalInfo.email')
    .populate('metadata.createdBy', 'personalInfo.firstName personalInfo.lastName')
    .populate('metadata.lastUpdatedBy', 'personalInfo.firstName personalInfo.lastName')
    .lean();

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Get transaction history
    const transactions = await AssetTransaction.getAssetHistory(asset._id, 20);

    res.json({
      success: true,
      data: {
        asset,
        transactions
      }
    });
  } catch (error) {
    console.error('Error fetching asset:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch asset',
      error: error.message
    });
  }
});

// POST /api/inventory - Create new asset
router.post('/', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  upload.fields([
    { name: 'images', maxCount: 5 },
    { name: 'documents', maxCount: 10 }
  ]),
  body('name').notEmpty().trim().withMessage('Asset name is required'),
  body('category').isIn(['furniture', 'electronics', 'books', 'laboratory', 'sports', 'vehicles', 'building', 'stationery', 'musical_instruments', 'art_supplies', 'cleaning_supplies', 'safety_equipment', 'other']),
  body('status').optional().isIn(['available', 'assigned', 'in_use', 'under_maintenance', 'damaged', 'lost', 'stolen', 'disposed', 'retired']),
  body('condition').optional().isIn(['excellent', 'good', 'fair', 'poor', 'damaged']),
  body('purchaseInfo.purchasePrice').optional().isFloat({ min: 0 }),
  body('purchaseInfo.purchaseDate').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    // Generate asset ID
    const assetId = await Asset.generateAssetId(req.user.organizationId, req.body.category);

    // Prepare asset data
    const assetData = {
      ...req.body,
      organizationId: req.user.organizationId,
      branchId: req.user.branchId || req.user.organizationId,
      assetId,
      metadata: {
        createdBy: req.user.userId
      }
    };

    // Handle file uploads
    if (req.files) {
      if (req.files.images) {
        assetData.images = req.files.images.map(file => ({
          url: `/uploads/assets/${file.filename}`,
          description: `Asset image - ${file.originalname}`,
          uploadedBy: req.user.userId
        }));
      }

      if (req.files.documents) {
        assetData.documents = req.files.documents.map(file => ({
          name: file.originalname,
          url: `/uploads/assets/${file.filename}`,
          type: file.originalname.includes('manual') ? 'manual' :
                file.originalname.includes('warranty') ? 'warranty' :
                file.originalname.includes('invoice') ? 'invoice' : 'other',
          uploadedBy: req.user.userId
        }));
      }
    }

    const asset = new Asset(assetData);
    await asset.save();

    // Create transaction record
    const transaction = new AssetTransaction({
      organizationId: req.user.organizationId,
      branchId: assetData.branchId,
      assetId: asset._id,
      type: 'created',
      performedBy: req.user.userId,
      toStatus: asset.status,
      description: `Asset created: ${asset.name}`,
      toLocation: asset.location
    });
    await transaction.save();

    res.status(201).json({
      success: true,
      message: 'Asset created successfully',
      data: asset
    });
  } catch (error) {
    console.error('Error creating asset:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create asset',
      error: error.message
    });
  }
});

// PUT /api/inventory/:id - Update asset
router.put('/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId(),
  upload.fields([
    { name: 'images', maxCount: 5 },
    { name: 'documents', maxCount: 10 }
  ]),
  body('name').optional().notEmpty().trim(),
  body('category').optional().isIn(['furniture', 'electronics', 'books', 'laboratory', 'sports', 'vehicles', 'building', 'stationery', 'musical_instruments', 'art_supplies', 'cleaning_supplies', 'safety_equipment', 'other']),
  body('status').optional().isIn(['available', 'assigned', 'in_use', 'under_maintenance', 'damaged', 'lost', 'stolen', 'disposed', 'retired']),
  body('condition').optional().isIn(['excellent', 'good', 'fair', 'poor', 'damaged'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const asset = await Asset.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    // Store original values for transaction
    const originalStatus = asset.status;
    const originalLocation = { ...asset.location };

    // Handle file uploads
    if (req.files) {
      if (req.files.images) {
        const newImages = req.files.images.map(file => ({
          url: `/uploads/assets/${file.filename}`,
          description: `Asset image - ${file.originalname}`,
          uploadedBy: req.user.userId
        }));
        asset.images = [...(asset.images || []), ...newImages];
      }

      if (req.files.documents) {
        const newDocuments = req.files.documents.map(file => ({
          name: file.originalname,
          url: `/uploads/assets/${file.filename}`,
          type: file.originalname.includes('manual') ? 'manual' :
                file.originalname.includes('warranty') ? 'warranty' :
                file.originalname.includes('invoice') ? 'invoice' : 'other',
          uploadedBy: req.user.userId
        }));
        asset.documents = [...(asset.documents || []), ...newDocuments];
      }
    }

    // Update asset
    Object.assign(asset, req.body);
    asset.metadata.lastUpdatedBy = req.user.userId;
    await asset.save();

    // Create transaction if status or location changed
    if (originalStatus !== asset.status || JSON.stringify(originalLocation) !== JSON.stringify(asset.location)) {
      const transaction = new AssetTransaction({
        organizationId: req.user.organizationId,
        branchId: asset.branchId,
        assetId: asset._id,
        type: originalStatus !== asset.status ? 'status_change' : 'location_change',
        performedBy: req.user.userId,
        fromStatus: originalStatus,
        toStatus: asset.status,
        fromLocation: originalLocation,
        toLocation: asset.location,
        description: `Asset updated: ${asset.name}`
      });
      await transaction.save();
    }

    res.json({
      success: true,
      message: 'Asset updated successfully',
      data: asset
    });
  } catch (error) {
    console.error('Error updating asset:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update asset',
      error: error.message
    });
  }
});

// POST /api/inventory/:id/assign - Assign asset to user
router.post('/:id/assign', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId(),
  body('assignedTo').isMongoId().withMessage('Assigned user ID is required'),
  body('expectedReturnDate').optional().isISO8601(),
  body('notes').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const asset = await Asset.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    if (!asset.isAvailableForAssignment()) {
      return res.status(400).json({
        success: false,
        message: 'Asset is not available for assignment'
      });
    }

    // Update asset assignment
    asset.currentAssignment = {
      assignedTo: req.body.assignedTo,
      assignedDate: new Date(),
      expectedReturnDate: req.body.expectedReturnDate,
      assignedBy: req.user.userId,
      notes: req.body.notes
    };
    asset.status = 'assigned';
    await asset.save();

    // Create transaction
    const transaction = new AssetTransaction({
      organizationId: req.user.organizationId,
      branchId: asset.branchId,
      assetId: asset._id,
      type: 'assigned',
      performedBy: req.user.userId,
      assignedTo: req.body.assignedTo,
      fromStatus: 'available',
      toStatus: 'assigned',
      expectedReturnDate: req.body.expectedReturnDate,
      dueDate: req.body.expectedReturnDate,
      description: `Asset assigned to user`,
      notes: req.body.notes
    });
    await transaction.save();

    res.json({
      success: true,
      message: 'Asset assigned successfully',
      data: { asset, transaction }
    });
  } catch (error) {
    console.error('Error assigning asset:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign asset',
      error: error.message
    });
  }
});

// POST /api/inventory/:id/return - Return assigned asset
router.post('/:id/return', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId(),
  body('condition').optional().isIn(['excellent', 'good', 'fair', 'poor', 'damaged']),
  body('notes').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const asset = await Asset.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    if (!asset.currentAssignment.assignedTo) {
      return res.status(400).json({
        success: false,
        message: 'Asset is not currently assigned'
      });
    }

    const assignedTo = asset.currentAssignment.assignedTo;
    const conditionBefore = asset.condition;

    // Update asset
    if (req.body.condition) {
      asset.condition = req.body.condition;
    }
    asset.status = req.body.condition === 'damaged' ? 'damaged' : 'available';
    asset.currentAssignment = {};
    await asset.save();

    // Create return transaction
    const transaction = new AssetTransaction({
      organizationId: req.user.organizationId,
      branchId: asset.branchId,
      assetId: asset._id,
      type: 'returned',
      performedBy: req.user.userId,
      assignedFrom: assignedTo,
      fromStatus: 'assigned',
      toStatus: asset.status,
      actualReturnDate: new Date(),
      conditionBefore,
      conditionAfter: asset.condition,
      description: 'Asset returned',
      notes: req.body.notes
    });
    await transaction.save();

    res.json({
      success: true,
      message: 'Asset returned successfully',
      data: { asset, transaction }
    });
  } catch (error) {
    console.error('Error returning asset:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to return asset',
      error: error.message
    });
  }
});

// GET /api/inventory/transactions - Get transaction history
router.get('/transactions/history', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('type').optional().trim(),
  query('assetId').optional().isMongoId(),
  query('userId').optional().isMongoId()
], async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      assetId,
      userId
    } = req.query;

    const skip = (page - 1) * limit;

    const filter = {
      organizationId: req.user.organizationId
    };

    if (type) filter.type = type;
    if (assetId) filter.assetId = assetId;
    if (userId) {
      filter.$or = [
        { performedBy: userId },
        { assignedTo: userId },
        { assignedFrom: userId }
      ];
    }

    const transactions = await AssetTransaction.find(filter)
      .populate('assetId', 'name assetId category')
      .populate('performedBy', 'personalInfo.firstName personalInfo.lastName')
      .populate('assignedTo', 'personalInfo.firstName personalInfo.lastName')
      .populate('assignedFrom', 'personalInfo.firstName personalInfo.lastName')
      .sort({ transactionDate: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await AssetTransaction.countDocuments(filter);

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalRecords: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching transaction history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction history',
      error: error.message
    });
  }
});

// GET /api/inventory/reports/overdue - Get overdue assets
router.get('/reports/overdue', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff'])
], async (req, res) => {
  try {
    const overdueTransactions = await AssetTransaction.getOverdueTransactions(req.user.organizationId);

    res.json({
      success: true,
      data: overdueTransactions
    });
  } catch (error) {
    console.error('Error fetching overdue assets:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch overdue assets',
      error: error.message
    });
  }
});

// GET /api/inventory/reports/maintenance - Get assets requiring maintenance
router.get('/reports/maintenance', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff'])
], async (req, res) => {
  try {
    const assetsNeedingMaintenance = await Asset.find({
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false,
      'maintenanceSchedule.nextMaintenance': { $lte: new Date() }
    })
    .select('name assetId category location maintenanceSchedule status')
    .sort({ 'maintenanceSchedule.nextMaintenance': 1 })
    .lean();

    res.json({
      success: true,
      data: assetsNeedingMaintenance
    });
  } catch (error) {
    console.error('Error fetching maintenance reports:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch maintenance reports',
      error: error.message
    });
  }
});

// DELETE /api/inventory/:id - Delete asset (soft delete)
router.delete('/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const asset = await Asset.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    if (asset.currentAssignment.assignedTo) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete asset that is currently assigned'
      });
    }

    // Soft delete
    asset.metadata.isDeleted = true;
    asset.metadata.deletedAt = new Date();
    asset.metadata.deletedBy = req.user.userId;
    await asset.save();

    // Create transaction
    const transaction = new AssetTransaction({
      organizationId: req.user.organizationId,
      branchId: asset.branchId,
      assetId: asset._id,
      type: 'disposed',
      performedBy: req.user.userId,
      fromStatus: asset.status,
      toStatus: 'disposed',
      description: 'Asset deleted/disposed'
    });
    await transaction.save();

    res.json({
      success: true,
      message: 'Asset deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting asset:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete asset',
      error: error.message
    });
  }
});

module.exports = router;