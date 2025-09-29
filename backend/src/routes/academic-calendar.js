const express = require('express');
const router = express.Router();
const { body, query, param, validationResult } = require('express-validator');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Mock academic year data - in a real app, this would come from database
const currentAcademicYear = {
  id: 1,
  name: "2024-2025",
  startDate: "2024-09-01",
  endDate: "2025-06-30",
  isActive: true,
  terms: [
    {
      id: 1,
      name: "Fall Term",
      startDate: "2024-09-01",
      endDate: "2024-12-20"
    },
    {
      id: 2,
      name: "Spring Term",
      startDate: "2025-01-08",
      endDate: "2025-06-30"
    }
  ]
};

// GET /api/academic-calendar/academic-years/current - Get current academic year
router.get('/academic-years/current', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff', 'student', 'parent'])
], async (req, res) => {
  try {
    res.json({
      success: true,
      data: currentAcademicYear
    });
  } catch (error) {
    console.error('Error fetching current academic year:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch current academic year',
      error: error.message
    });
  }
});

// GET /api/academic-calendar/academic-years - Get all academic years
router.get('/academic-years', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff'])
], async (req, res) => {
  try {
    const academicYears = [
      currentAcademicYear,
      {
        id: 2,
        name: "2023-2024",
        startDate: "2023-09-01",
        endDate: "2024-06-30",
        isActive: false
      },
      {
        id: 3,
        name: "2025-2026",
        startDate: "2025-09-01",
        endDate: "2026-06-30",
        isActive: false
      }
    ];

    res.json({
      success: true,
      data: academicYears
    });
  } catch (error) {
    console.error('Error fetching academic years:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch academic years',
      error: error.message
    });
  }
});

// POST /api/academic-calendar/academic-years - Create new academic year
router.post('/academic-years', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('name').notEmpty().withMessage('Academic year name is required'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('endDate').isISO8601().withMessage('Valid end date is required')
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

    const { name, startDate, endDate, terms } = req.body;

    // Mock creation - in real app, save to database
    const newAcademicYear = {
      id: Date.now(), // Mock ID
      name,
      startDate,
      endDate,
      isActive: false,
      terms: terms || [],
      createdAt: new Date().toISOString(),
      createdBy: req.user?.userId || 'system'
    };

    res.status(201).json({
      success: true,
      message: 'Academic year created successfully',
      data: newAcademicYear
    });
  } catch (error) {
    console.error('Error creating academic year:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create academic year',
      error: error.message
    });
  }
});

// PUT /api/academic-calendar/academic-years/:id - Update academic year
router.put('/academic-years/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isInt().withMessage('Valid academic year ID is required')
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

    const { id } = req.params;
    const updates = req.body;

    // Mock update - in real app, update in database
    if (id == "1") {
      const updatedAcademicYear = {
        ...currentAcademicYear,
        ...updates,
        id: parseInt(id),
        updatedAt: new Date().toISOString(),
        updatedBy: req.user?.userId || 'system'
      };

      res.json({
        success: true,
        message: 'Academic year updated successfully',
        data: updatedAcademicYear
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Academic year not found'
      });
    }
  } catch (error) {
    console.error('Error updating academic year:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update academic year',
      error: error.message
    });
  }
});

// GET /api/academic-calendar/terms - Get terms for academic year
router.get('/terms', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff', 'student', 'parent']),
  query('academicYearId').optional().isInt()
], async (req, res) => {
  try {
    const { academicYearId } = req.query;

    // Mock terms data
    let terms = currentAcademicYear.terms;

    if (academicYearId && academicYearId != "1") {
      terms = []; // No terms for other academic years in mock data
    }

    res.json({
      success: true,
      data: terms
    });
  } catch (error) {
    console.error('Error fetching terms:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch terms',
      error: error.message
    });
  }
});

module.exports = router;