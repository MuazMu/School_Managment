const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

// Import middleware
const { applyAll: applyPerformanceMiddleware, rateLimiters } = require('./middleware/performance');
const errorHandler = require('./middleware/errorHandler');

// Import utilities
const logger = require('./utils/logger');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Global error handlers
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// MongoDB connection with retry logic
const connectDB = async () => {
  const maxRetries = 5;
  let retries = 0;

  while (retries < maxRetries) {
    try {
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10,
        minPoolSize: 2,
        socketTimeoutMS: 45000,
      });

      logger.info('Connected to MongoDB successfully');

      // Set up connection event handlers
      mongoose.connection.on('error', (err) => {
        logger.error('MongoDB connection error:', err);
      });

      mongoose.connection.on('disconnected', () => {
        logger.warn('MongoDB disconnected. Attempting to reconnect...');
      });

      mongoose.connection.on('reconnected', () => {
        logger.info('MongoDB reconnected');
      });

      break;
    } catch (error) {
      retries++;
      logger.error(`MongoDB connection attempt ${retries} failed:`, error.message);

      if (retries === maxRetries) {
        logger.error('Max retries reached. Could not connect to MongoDB');
        process.exit(1);
      }

      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
};

// Connect to database
connectDB();

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      'http://localhost:3003'
    ];

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Correlation-ID'],
  exposedHeaders: ['X-Request-ID', 'X-Response-Time', 'X-API-Version'],
  maxAge: 86400 // 24 hours
};

// Apply middleware
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply performance and security middleware
applyPerformanceMiddleware(app);

// Logging middleware (only in development)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: {
      write: (message) => logger.info(message.trim())
    }
  }));
}

// Health check endpoints
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.get('/api/health', async (req, res) => {
  try {
    const dbState = mongoose.connection.readyState;
    const dbStates = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    // Check database connection with a simple query
    let dbResponseTime = null;
    if (dbState === 1) {
      const start = Date.now();
      await mongoose.connection.db.admin().ping();
      dbResponseTime = Date.now() - start;
    }

    res.json({
      status: 'ok',
      message: 'API server is running',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      database: {
        status: dbStates[dbState],
        responseTime: dbResponseTime ? `${dbResponseTime}ms` : null
      },
      uptime: process.uptime(),
      memory: {
        used: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
        total: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      message: 'Service unavailable',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// API Routes - Core
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const organizationsRoutes = require('./routes/organizations');
const rolesRoutes = require('./routes/roles');

// API Routes - Academic
const studentsRoutes = require('./routes/students');
const teachersRoutes = require('./routes/teachers');
const classesRoutes = require('./routes/classes');
const gradesRoutes = require('./routes/grades');
const examsRoutes = require('./routes/exams');
const questionsRoutes = require('./routes/questions');
const resultsRoutes = require('./routes/results');
const timetableRoutes = require('./routes/timetable');

// API Routes - Administrative
const calendarRoutes = require('./routes/calendar');
const inventoryRoutes = require('./routes/inventory');
const paymentsRoutes = require('./routes/payments-v2');
const studentPortalRoutes = require('./routes/student-portal');
const parentsRoutes = require('./routes/parents');
const dashboardRoutes = require('./routes/dashboard');
const systemRoutes = require('./routes/system');
const adminRoutes = require('./routes/admin');

// API Routes - Features
const notificationsRoutes = require('./routes/notifications');
const studentIdCardsRoutes = require('./routes/student-id-cards');

// Apply rate limiting to auth routes
app.use('/api/auth/login', rateLimiters.auth);
app.use('/api/auth/register', rateLimiters.auth);
app.use('/api/auth/reset-password', rateLimiters.auth);

// Apply general rate limiting to all API routes
app.use('/api', rateLimiters.api);

// Mount routes with error handling
const mountRoute = (path, router, name) => {
  try {
    app.use(path, router);
    logger.info(`${name} routes loaded at ${path}`);
  } catch (error) {
    logger.error(`Error loading ${name} routes:`, error.message);
  }
};

// Mount Core Routes
mountRoute('/api/auth', authRoutes, 'Authentication');
mountRoute('/api/users', usersRoutes, 'Users');
mountRoute('/api/organizations', organizationsRoutes, 'Organizations');
mountRoute('/api/roles', rolesRoutes, 'Roles');

// Mount Academic Routes
mountRoute('/api/students', studentsRoutes, 'Students');
mountRoute('/api/teachers', teachersRoutes, 'Teachers');
mountRoute('/api/classes', classesRoutes, 'Classes');
mountRoute('/api/grades', gradesRoutes, 'Grades');
mountRoute('/api/exams', examsRoutes, 'Exams');
mountRoute('/api/questions', questionsRoutes, 'Questions');
mountRoute('/api/results', resultsRoutes, 'Results');
mountRoute('/api/timetable', timetableRoutes, 'Timetable');

// Mount Administrative Routes
mountRoute('/api/calendar', calendarRoutes, 'Calendar');
mountRoute('/api/inventory', inventoryRoutes, 'Inventory');
mountRoute('/api/payments', paymentsRoutes, 'Payments');
mountRoute('/api/student-portal', studentPortalRoutes, 'Student Portal');
mountRoute('/api/parents', parentsRoutes, 'Parents');
mountRoute('/api/dashboard', dashboardRoutes, 'Dashboard');
mountRoute('/api/system', systemRoutes, 'System');
mountRoute('/api/admin', adminRoutes, 'Admin');

// Mount Feature Routes
mountRoute('/api/notifications', notificationsRoutes, 'Notifications');
mountRoute('/api/student-id-cards', studentIdCardsRoutes, 'Student ID Cards');

// Load additional API routes if they exist
const fs = require('fs');
const loadAdditionalRoutes = () => {
  const additionalRoutes = [
    { path: '/api/library', file: './routes/library', name: 'Library' },
    { path: '/api/transportation', file: './routes/transportation', name: 'Transportation' },
    { path: '/api/health-records', file: './routes/health-records', name: 'Health Records' },
    { path: '/api/communication', file: './routes/communication', name: 'Communication' },
    { path: '/api/finance', file: './routes/finance', name: 'Finance' },
    { path: '/api/parent-portal', file: './routes/parent-portal', name: 'Parent Portal' }
  ];

  additionalRoutes.forEach(({ path, file, name }) => {
    try {
      const routePath = require.resolve(file);
      const router = require(routePath);
      mountRoute(path, router, name);
    } catch (error) {
      logger.warn(`${name} routes not found, skipping...`);
    }
  });
};

loadAdditionalRoutes();

// API documentation endpoint
app.get('/api/docs', (req, res) => {
  res.json({
    version: '1.0.0',
    title: 'School Management System API',
    description: 'Comprehensive API for school management',
    endpoints: {
      core: {
        auth: '/api/auth',
        users: '/api/users',
        organizations: '/api/organizations',
        roles: '/api/roles'
      },
      academic: {
        students: '/api/students',
        teachers: '/api/teachers',
        classes: '/api/classes',
        grades: '/api/grades',
        exams: '/api/exams',
        questions: '/api/questions',
        results: '/api/results',
        timetable: '/api/timetable'
      },
      administrative: {
        calendar: '/api/calendar',
        inventory: '/api/inventory',
        payments: '/api/payments',
        studentPortal: '/api/student-portal',
        parents: '/api/parents',
        dashboard: '/api/dashboard',
        system: '/api/system',
        admin: '/api/admin'
      },
      features: {
        notifications: '/api/notifications',
        studentIdCards: '/api/student-id-cards',
        library: '/api/library',
        transportation: '/api/transportation',
        healthRecords: '/api/health-records',
        communication: '/api/communication',
        finance: '/api/finance',
        parentPortal: '/api/parent-portal'
      }
    },
    authentication: 'Bearer token required for most endpoints',
    rateLimit: {
      general: '100 requests per 15 minutes',
      api: '200 requests per 15 minutes',
      auth: '5 requests per 15 minutes'
    }
  });
});

// 404 handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: 'Resource not found',
    path: req.originalUrl
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Global error handler:', err);

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      success: false,
      message: `Duplicate value for ${field}`,
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }

  // MongoDB validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message
    }));
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired'
    });
  }

  // CORS error
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'CORS policy violation'
    });
  }

  // Default error response
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? {
      stack: err.stack,
      ...err
    } : undefined
  });
});

// Graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Received shutdown signal, closing server gracefully...');

  server.close(async () => {
    logger.info('HTTP server closed');

    try {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during graceful shutdown:', error);
      process.exit(1);
    }
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Start server
const server = app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  logger.info(`API documentation available at http://localhost:${PORT}/api/docs`);
});

// Handle server errors
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    logger.error(`Port ${PORT} is already in use`);
    process.exit(1);
  } else {
    logger.error('Server error:', error);
  }
});

module.exports = app;