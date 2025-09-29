const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const csv = require('csv-parser');
const { createObjectCsvWriter } = require('csv-writer');

// Import models
const Asset = require('../models/Asset');
const Supply = require('../models/Supply');
const Maintenance = require('../models/Maintenance');
const InventoryRequest = require('../models/InventoryRequest');
const AssetTransaction = require('../models/AssetTransaction');

// Import middleware
const authMiddleware = require('../middleware/auth');
const roleMiddleware = require('../middleware/roleMiddleware');

// Import services
const InventoryAnalytics = require('../services/inventoryAnalytics');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/inventory');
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

// ============================================
// ASSET ROUTES
// ============================================

// GET /api/inventory/assets - List all assets with filtering
router.get('/assets', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('category').optional().trim(),
  query('status').optional().isIn(['available', 'assigned', 'in_use', 'under_maintenance', 'damaged', 'lost', 'stolen', 'disposed', 'retired']),
  query('condition').optional().isIn(['excellent', 'good', 'fair', 'poor', 'damaged']),
  query('location').optional().trim(),
  query('assignedTo').optional().isMongoId(),
  query('search').optional().trim(),
  query('sortBy').optional().isIn(['name', 'createdAt', 'purchaseDate', 'currentValue', 'status']),
  query('sortOrder').optional().isIn(['asc', 'desc']),
  query('branchId').optional().isMongoId()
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
      condition,
      location,
      assignedTo,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      branchId
    } = req.query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = {
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    };

    if (branchId) filter.branchId = branchId;
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (condition) filter.condition = condition;
    if (assignedTo) filter['currentAssignment.assignedTo'] = assignedTo;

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
        { description: new RegExp(search, 'i') },
        { assetId: new RegExp(search, 'i') },
        { serialNumber: new RegExp(search, 'i') },
        { barcode: new RegExp(search, 'i') }
      ];
    }

    // Execute query
    const [assets, total] = await Promise.all([
      Asset.find(filter)
        .populate('currentAssignment.assignedTo', 'name email')
        .populate('metadata.createdBy', 'name')
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Asset.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        assets,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching assets:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching assets',
      error: error.message
    });
  }
});

// GET /api/inventory/assets/:id - Get single asset details
router.get('/assets/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const asset = await Asset.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    })
      .populate('currentAssignment.assignedTo', 'name email phone')
      .populate('metadata.createdBy', 'name')
      .populate('metadata.lastUpdatedBy', 'name')
      .lean();

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    res.json({
      success: true,
      data: asset
    });
  } catch (error) {
    console.error('Error fetching asset:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching asset',
      error: error.message
    });
  }
});

// POST /api/inventory/assets - Create new asset
router.post('/assets', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('name').notEmpty().trim(),
  body('category').notEmpty().isIn(['furniture', 'electronics', 'books', 'laboratory', 'sports', 'vehicles', 'building', 'stationery', 'musical_instruments', 'art_supplies', 'cleaning_supplies', 'safety_equipment', 'other']),
  body('branchId').notEmpty().isMongoId(),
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

    const assetData = {
      ...req.body,
      organizationId: req.user.organizationId,
      metadata: {
        createdBy: req.user._id,
        createdAt: new Date()
      }
    };

    // Generate asset ID
    if (!assetData.assetId) {
      assetData.assetId = await Asset.generateAssetId(req.user.organizationId, assetData.category);
    }

    const asset = new Asset(assetData);
    await asset.save();

    res.status(201).json({
      success: true,
      message: 'Asset created successfully',
      data: asset
    });
  } catch (error) {
    console.error('Error creating asset:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating asset',
      error: error.message
    });
  }
});

// PUT /api/inventory/assets/:id - Update asset
router.put('/assets/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId(),
  body('name').optional().trim(),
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

    const asset = await Asset.findOneAndUpdate(
      {
        _id: req.params.id,
        organizationId: req.user.organizationId,
        'metadata.isDeleted': false
      },
      {
        ...req.body,
        'metadata.lastUpdatedBy': req.user._id,
        'metadata.updatedAt': new Date()
      },
      { new: true, runValidators: true }
    );

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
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
      message: 'Error updating asset',
      error: error.message
    });
  }
});

// DELETE /api/inventory/assets/:id - Soft delete asset
router.delete('/assets/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const asset = await Asset.findOneAndUpdate(
      {
        _id: req.params.id,
        organizationId: req.user.organizationId,
        'metadata.isDeleted': false
      },
      {
        'metadata.isDeleted': true,
        'metadata.deletedAt': new Date(),
        'metadata.deletedBy': req.user._id
      },
      { new: true }
    );

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    res.json({
      success: true,
      message: 'Asset deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting asset:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting asset',
      error: error.message
    });
  }
});

// ============================================
// SUPPLY ROUTES
// ============================================

// GET /api/inventory/supplies - List all supplies with filtering
router.get('/supplies', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('category').optional().trim(),
  query('status').optional().isIn(['active', 'inactive', 'discontinued', 'out_of_stock', 'low_stock', 'overstocked']),
  query('lowStock').optional().isBoolean(),
  query('search').optional().trim(),
  query('sortBy').optional().isIn(['name', 'createdAt', 'currentStock', 'unitCost']),
  query('sortOrder').optional().isIn(['asc', 'desc']),
  query('branchId').optional().isMongoId()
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
      lowStock,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      branchId
    } = req.query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = {
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    };

    if (branchId) filter.branchId = branchId;
    if (category) filter.category = category;
    if (status) filter.status = status;

    if (lowStock === 'true') {
      filter.$expr = {
        $lte: ['$inventory.currentStock', '$inventory.minimumStock']
      };
    }

    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { supplyId: new RegExp(search, 'i') },
        { sku: new RegExp(search, 'i') },
        { barcode: new RegExp(search, 'i') }
      ];
    }

    // Execute query
    const [supplies, total] = await Promise.all([
      Supply.find(filter)
        .populate('audit.createdBy', 'name')
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Supply.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        supplies,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching supplies:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching supplies',
      error: error.message
    });
  }
});

// GET /api/inventory/supplies/:id - Get single supply details
router.get('/supplies/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const supply = await Supply.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    })
      .populate('audit.createdBy', 'name')
      .populate('audit.lastModifiedBy', 'name')
      .lean();

    if (!supply) {
      return res.status(404).json({
        success: false,
        message: 'Supply not found'
      });
    }

    res.json({
      success: true,
      data: supply
    });
  } catch (error) {
    console.error('Error fetching supply:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching supply',
      error: error.message
    });
  }
});

// POST /api/inventory/supplies - Create new supply
router.post('/supplies', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('name').notEmpty().trim(),
  body('category').notEmpty().isIn(['stationery', 'cleaning', 'medical', 'laboratory', 'office', 'teaching', 'maintenance', 'cafeteria', 'sports', 'arts', 'technology', 'safety', 'other']),
  body('branchId').notEmpty().isMongoId(),
  body('inventory.unit').notEmpty(),
  body('inventory.currentStock').isInt({ min: 0 }),
  body('inventory.minimumStock').isInt({ min: 0 }),
  body('financial.unitCost').isFloat({ min: 0 })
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

    const supplyData = {
      ...req.body,
      organizationId: req.user.organizationId,
      audit: {
        createdBy: req.user._id
      }
    };

    const supply = new Supply(supplyData);
    await supply.save();

    res.status(201).json({
      success: true,
      message: 'Supply created successfully',
      data: supply
    });
  } catch (error) {
    console.error('Error creating supply:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating supply',
      error: error.message
    });
  }
});

// PUT /api/inventory/supplies/:id - Update supply
router.put('/supplies/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId()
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

    const supply = await Supply.findOneAndUpdate(
      {
        _id: req.params.id,
        organizationId: req.user.organizationId,
        'metadata.isDeleted': false
      },
      {
        ...req.body,
        'audit.lastModifiedBy': req.user._id
      },
      { new: true, runValidators: true }
    );

    if (!supply) {
      return res.status(404).json({
        success: false,
        message: 'Supply not found'
      });
    }

    res.json({
      success: true,
      message: 'Supply updated successfully',
      data: supply
    });
  } catch (error) {
    console.error('Error updating supply:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating supply',
      error: error.message
    });
  }
});

// POST /api/inventory/supplies/:id/stock/add - Add stock to supply
router.post('/supplies/:id/stock/add', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId(),
  body('quantity').isInt({ min: 1 }),
  body('reference').optional().trim(),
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

    const supply = await Supply.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!supply) {
      return res.status(404).json({
        success: false,
        message: 'Supply not found'
      });
    }

    await supply.addStock(req.body.quantity, {
      performedBy: req.user._id,
      reference: req.body.reference,
      notes: req.body.notes
    });

    res.json({
      success: true,
      message: 'Stock added successfully',
      data: supply
    });
  } catch (error) {
    console.error('Error adding stock:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding stock',
      error: error.message
    });
  }
});

// POST /api/inventory/supplies/:id/stock/issue - Issue stock from supply
router.post('/supplies/:id/stock/issue', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId(),
  body('quantity').isInt({ min: 1 }),
  body('reference').optional().trim(),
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

    const supply = await Supply.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!supply) {
      return res.status(404).json({
        success: false,
        message: 'Supply not found'
      });
    }

    await supply.issueStock(req.body.quantity, {
      performedBy: req.user._id,
      reference: req.body.reference,
      notes: req.body.notes
    });

    res.json({
      success: true,
      message: 'Stock issued successfully',
      data: supply
    });
  } catch (error) {
    console.error('Error issuing stock:', error);
    if (error.message === 'Insufficient stock') {
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock available'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Error issuing stock',
      error: error.message
    });
  }
});

// ============================================
// MAINTENANCE ROUTES
// ============================================

// GET /api/inventory/maintenance - List all maintenance records
router.get('/maintenance', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['scheduled', 'pending', 'in_progress', 'on_hold', 'completed', 'cancelled', 'overdue', 'rescheduled']),
  query('maintenanceType').optional().isIn(['preventive', 'corrective', 'predictive', 'emergency', 'routine', 'calibration', 'inspection', 'upgrade', 'replacement']),
  query('assetId').optional().isMongoId(),
  query('technicianId').optional().isMongoId(),
  query('priority').optional().isIn(['low', 'medium', 'high', 'urgent', 'critical']),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('branchId').optional().isMongoId()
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
      status,
      maintenanceType,
      assetId,
      technicianId,
      priority,
      startDate,
      endDate,
      branchId
    } = req.query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = {
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    };

    if (branchId) filter.branchId = branchId;
    if (status) filter.status = status;
    if (maintenanceType) filter.maintenanceType = maintenanceType;
    if (assetId) filter['asset.assetId'] = assetId;
    if (technicianId) filter['technician.primary'] = technicianId;
    if (priority) filter.priority = priority;

    if (startDate || endDate) {
      filter['schedule.scheduledDate'] = {};
      if (startDate) filter['schedule.scheduledDate'].$gte = new Date(startDate);
      if (endDate) filter['schedule.scheduledDate'].$lte = new Date(endDate);
    }

    // Execute query
    const [maintenanceRecords, total] = await Promise.all([
      Maintenance.find(filter)
        .populate('asset.assetId', 'name assetId')
        .populate('technician.primary', 'name email')
        .sort({ 'schedule.scheduledDate': -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Maintenance.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        maintenanceRecords,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching maintenance records:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance records',
      error: error.message
    });
  }
});

// GET /api/inventory/maintenance/:id - Get single maintenance record
router.get('/maintenance/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const maintenance = await Maintenance.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    })
      .populate('asset.assetId')
      .populate('technician.primary', 'name email phone')
      .populate('technician.team', 'name email')
      .populate('audit.createdBy', 'name')
      .populate('audit.lastModifiedBy', 'name')
      .lean();

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance record not found'
      });
    }

    res.json({
      success: true,
      data: maintenance
    });
  } catch (error) {
    console.error('Error fetching maintenance record:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance record',
      error: error.message
    });
  }
});

// POST /api/inventory/maintenance - Create new maintenance record
router.post('/maintenance', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('asset.assetId').notEmpty().isMongoId(),
  body('maintenanceType').notEmpty().isIn(['preventive', 'corrective', 'predictive', 'emergency', 'routine', 'calibration', 'inspection', 'upgrade', 'replacement']),
  body('schedule.scheduledDate').notEmpty().isISO8601(),
  body('technician.primary').notEmpty().isMongoId(),
  body('branchId').notEmpty().isMongoId(),
  body('title').notEmpty().trim(),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent', 'critical'])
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

    // Fetch asset details
    const asset = await Asset.findById(req.body.asset.assetId);
    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found'
      });
    }

    const maintenanceData = {
      ...req.body,
      organizationId: req.user.organizationId,
      asset: {
        ...req.body.asset,
        assetName: asset.name,
        assetCode: asset.assetId,
        assetCategory: asset.category,
        serialNumber: asset.serialNumber,
        model: asset.model,
        manufacturer: asset.brand
      },
      audit: {
        createdBy: req.user._id
      }
    };

    const maintenance = new Maintenance(maintenanceData);
    await maintenance.save();

    res.status(201).json({
      success: true,
      message: 'Maintenance record created successfully',
      data: maintenance
    });
  } catch (error) {
    console.error('Error creating maintenance record:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating maintenance record',
      error: error.message
    });
  }
});

// PUT /api/inventory/maintenance/:id - Update maintenance record
router.put('/maintenance/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId()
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

    const maintenance = await Maintenance.findOneAndUpdate(
      {
        _id: req.params.id,
        organizationId: req.user.organizationId,
        'metadata.isDeleted': false
      },
      {
        ...req.body,
        'audit.lastModifiedBy': req.user._id
      },
      { new: true, runValidators: true }
    );

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance record not found'
      });
    }

    res.json({
      success: true,
      message: 'Maintenance record updated successfully',
      data: maintenance
    });
  } catch (error) {
    console.error('Error updating maintenance record:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating maintenance record',
      error: error.message
    });
  }
});

// POST /api/inventory/maintenance/:id/start - Start maintenance
router.post('/maintenance/:id/start', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const maintenance = await Maintenance.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance record not found'
      });
    }

    await maintenance.startMaintenance(req.user._id);

    res.json({
      success: true,
      message: 'Maintenance started successfully',
      data: maintenance
    });
  } catch (error) {
    console.error('Error starting maintenance:', error);
    res.status(500).json({
      success: false,
      message: 'Error starting maintenance',
      error: error.message
    });
  }
});

// POST /api/inventory/maintenance/:id/complete - Complete maintenance
router.post('/maintenance/:id/complete', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId(),
  body('findings').optional().trim(),
  body('recommendations').optional().trim()
], async (req, res) => {
  try {
    const maintenance = await Maintenance.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance record not found'
      });
    }

    await maintenance.completeMaintenance(req.user._id, req.body);

    res.json({
      success: true,
      message: 'Maintenance completed successfully',
      data: maintenance
    });
  } catch (error) {
    console.error('Error completing maintenance:', error);
    res.status(500).json({
      success: false,
      message: 'Error completing maintenance',
      error: error.message
    });
  }
});

// ============================================
// INVENTORY REQUEST ROUTES
// ============================================

// GET /api/inventory/requests - List all inventory requests
router.get('/requests', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().trim(),
  query('requestType').optional().trim(),
  query('priority').optional().isIn(['low', 'medium', 'high', 'urgent', 'critical']),
  query('urgency').optional().isIn(['routine', 'soon', 'immediate', 'emergency']),
  query('requesterId').optional().isMongoId(),
  query('search').optional().trim(),
  query('branchId').optional().isMongoId()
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
      status,
      requestType,
      priority,
      urgency,
      requesterId,
      search,
      branchId
    } = req.query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = {
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    };

    if (branchId) filter.branchId = branchId;
    if (status) filter.status = status;
    if (requestType) filter.requestType = requestType;
    if (priority) filter.priority = priority;
    if (urgency) filter.urgency = urgency;
    if (requesterId) filter['requester.userId'] = requesterId;

    if (search) {
      filter.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { requestId: new RegExp(search, 'i') },
        { requestNumber: new RegExp(search, 'i') }
      ];
    }

    // Execute query
    const [requests, total] = await Promise.all([
      InventoryRequest.find(filter)
        .populate('requester.userId', 'name email')
        .populate('audit.createdBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      InventoryRequest.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        requests,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching requests',
      error: error.message
    });
  }
});

// GET /api/inventory/requests/:id - Get single request
router.get('/requests/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const request = await InventoryRequest.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    })
      .populate('requester.userId', 'name email phone department')
      .populate('approvalChain.approverId', 'name email')
      .populate('audit.createdBy', 'name')
      .populate('audit.lastModifiedBy', 'name')
      .populate('timeline.performedBy', 'name')
      .populate('comments.author', 'name')
      .lean();

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    console.error('Error fetching request:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching request',
      error: error.message
    });
  }
});

// POST /api/inventory/requests - Create new request
router.post('/requests', [
  authMiddleware,
  body('title').notEmpty().trim(),
  body('requestType').notEmpty().isIn(['new_asset', 'replacement', 'supply_restock', 'maintenance', 'repair', 'disposal', 'transfer', 'return', 'emergency']),
  body('category').notEmpty().trim(),
  body('branchId').notEmpty().isMongoId(),
  body('items').isArray({ min: 1 }),
  body('items.*.name').notEmpty().trim(),
  body('items.*.quantity').isInt({ min: 1 }),
  body('purpose.reason').notEmpty().trim()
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

    const requestData = {
      ...req.body,
      organizationId: req.user.organizationId,
      requester: {
        userId: req.user._id,
        name: req.user.name,
        department: req.user.department || 'Unknown',
        role: req.user.role,
        email: req.user.email,
        phone: req.user.phone
      },
      audit: {
        createdBy: req.user._id
      }
    };

    const inventoryRequest = new InventoryRequest(requestData);
    await inventoryRequest.save();

    res.status(201).json({
      success: true,
      message: 'Request created successfully',
      data: inventoryRequest
    });
  } catch (error) {
    console.error('Error creating request:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating request',
      error: error.message
    });
  }
});

// POST /api/inventory/requests/:id/submit - Submit request for approval
router.post('/requests/:id/submit', [
  authMiddleware,
  param('id').isMongoId()
], async (req, res) => {
  try {
    const request = await InventoryRequest.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    await request.submitRequest(req.user._id);

    res.json({
      success: true,
      message: 'Request submitted successfully',
      data: request
    });
  } catch (error) {
    console.error('Error submitting request:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting request',
      error: error.message
    });
  }
});

// POST /api/inventory/requests/:id/approve - Approve request
router.post('/requests/:id/approve', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId(),
  body('level').isInt({ min: 1 }),
  body('comments').optional().trim()
], async (req, res) => {
  try {
    const request = await InventoryRequest.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    await request.approveRequest(req.user._id, req.body.level, req.body.comments);

    res.json({
      success: true,
      message: 'Request approved successfully',
      data: request
    });
  } catch (error) {
    console.error('Error approving request:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving request',
      error: error.message
    });
  }
});

// POST /api/inventory/requests/:id/reject - Reject request
router.post('/requests/:id/reject', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId(),
  body('reason').notEmpty().trim(),
  body('canResubmit').optional().isBoolean()
], async (req, res) => {
  try {
    const request = await InventoryRequest.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    await request.rejectRequest(req.user._id, req.body.reason, req.body.canResubmit);

    res.json({
      success: true,
      message: 'Request rejected',
      data: request
    });
  } catch (error) {
    console.error('Error rejecting request:', error);
    res.status(500).json({
      success: false,
      message: 'Error rejecting request',
      error: error.message
    });
  }
});

// ============================================
// ANALYTICS ROUTES
// ============================================

// GET /api/inventory/analytics - Get inventory analytics
router.get('/analytics', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('branchId').optional().isMongoId(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], async (req, res) => {
  try {
    const { branchId, startDate, endDate } = req.query;

    const analytics = await InventoryAnalytics.getAnalytics(
      req.user.organizationId,
      branchId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics',
      error: error.message
    });
  }
});

// GET /api/inventory/analytics/asset-utilization - Get asset utilization metrics
router.get('/analytics/asset-utilization', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('branchId').optional().isMongoId(),
  query('period').optional().isIn(['daily', 'weekly', 'monthly', 'yearly'])
], async (req, res) => {
  try {
    const { branchId, period = 'monthly' } = req.query;

    const utilization = await InventoryAnalytics.getAssetUtilization(
      req.user.organizationId,
      branchId,
      period
    );

    res.json({
      success: true,
      data: utilization
    });
  } catch (error) {
    console.error('Error fetching asset utilization:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching asset utilization',
      error: error.message
    });
  }
});

// GET /api/inventory/analytics/cost-analysis - Get cost analysis
router.get('/analytics/cost-analysis', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('branchId').optional().isMongoId(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], async (req, res) => {
  try {
    const { branchId, startDate, endDate } = req.query;

    const costAnalysis = await InventoryAnalytics.getCostAnalysis(
      req.user.organizationId,
      branchId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    res.json({
      success: true,
      data: costAnalysis
    });
  } catch (error) {
    console.error('Error fetching cost analysis:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching cost analysis',
      error: error.message
    });
  }
});

// GET /api/inventory/analytics/maintenance-performance - Get maintenance performance metrics
router.get('/analytics/maintenance-performance', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('branchId').optional().isMongoId(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], async (req, res) => {
  try {
    const { branchId, startDate, endDate } = req.query;

    const performance = await InventoryAnalytics.getMaintenancePerformance(
      req.user.organizationId,
      branchId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    res.json({
      success: true,
      data: performance
    });
  } catch (error) {
    console.error('Error fetching maintenance performance:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching maintenance performance',
      error: error.message
    });
  }
});

// GET /api/inventory/analytics/supply-efficiency - Get supply efficiency metrics
router.get('/analytics/supply-efficiency', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('branchId').optional().isMongoId(),
  query('period').optional().isIn(['daily', 'weekly', 'monthly', 'yearly'])
], async (req, res) => {
  try {
    const { branchId, period = 'monthly' } = req.query;

    const efficiency = await InventoryAnalytics.getSupplyEfficiency(
      req.user.organizationId,
      branchId,
      period
    );

    res.json({
      success: true,
      data: efficiency
    });
  } catch (error) {
    console.error('Error fetching supply efficiency:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching supply efficiency',
      error: error.message
    });
  }
});

// ============================================
// EXPORT/IMPORT ROUTES
// ============================================

// GET /api/inventory/export - Export inventory data
router.get('/export', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('type').isIn(['assets', 'supplies', 'maintenance', 'requests']),
  query('format').isIn(['csv', 'json']),
  query('branchId').optional().isMongoId()
], async (req, res) => {
  try {
    const { type, format, branchId } = req.query;

    const filter = {
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    };

    if (branchId) filter.branchId = branchId;

    let data;
    switch (type) {
      case 'assets':
        data = await Asset.find(filter).lean();
        break;
      case 'supplies':
        data = await Supply.find(filter).lean();
        break;
      case 'maintenance':
        data = await Maintenance.find(filter).lean();
        break;
      case 'requests':
        data = await InventoryRequest.find(filter).lean();
        break;
    }

    if (format === 'json') {
      res.json({
        success: true,
        data
      });
    } else {
      // CSV export logic here
      // Implementation depends on csv-writer configuration
      res.status(501).json({
        success: false,
        message: 'CSV export not yet implemented'
      });
    }
  } catch (error) {
    console.error('Error exporting data:', error);
    res.status(500).json({
      success: false,
      message: 'Error exporting data',
      error: error.message
    });
  }
});

// POST /api/inventory/import - Import inventory data
router.post('/import', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  upload.single('file')
], async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Import logic here
    // Implementation depends on file type and data structure

    res.status(501).json({
      success: false,
      message: 'Import functionality not yet implemented'
    });
  } catch (error) {
    console.error('Error importing data:', error);
    res.status(500).json({
      success: false,
      message: 'Error importing data',
      error: error.message
    });
  }
});

module.exports = router;