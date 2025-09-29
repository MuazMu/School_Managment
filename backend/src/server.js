const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const xss = require('xss-clean');
const hpp = require('hpp');
const mongoSanitize = require('express-mongo-sanitize');
const cookieParser = require('cookie-parser');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');

// Import database initializer
const { initialize: initializeDatabase, healthCheck, cleanup } = require('./database/initDatabase');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const studentRoutes = require('./routes/students');
const paymentRoutes = require('./routes/payments');
const organizationRoutes = require('./routes/organizations');
const dashboardRoutes = require('./routes/dashboard');
const inventoryRoutesV2 = require('./routes/inventory-v2');
const attendanceRoutes = require('./routes/attendance');
const reportsRoutes = require('./routes/reports');
const feesRoutes = require('./routes/fees');
const teacherRoutes = require('./routes/teachers');
const classRoutes = require('./routes/classes');
const examRoutes = require('./routes/exams');
const gradeRoutes = require('./routes/grades');

// Import middleware
const errorHandler = require('./middleware/errorHandler');
const logger = require('./utils/logger');

// Load environment variables
require('dotenv').config();

class Server {
  constructor() {
    this.app = express();
    this.server = http.createServer(this.app);
    this.io = socketIo(this.server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        credentials: true
      }
    });
    this.port = process.env.PORT || 5000;
    this.isShuttingDown = false;
  }

  async initialize() {
    try {
      console.log('Starting server initialization...');

      // Initialize database
      await initializeDatabase();

      // Setup middleware
      this.setupMiddleware();

      // Setup routes
      this.setupRoutes();

      // Setup Socket.IO
      this.setupSocketIO();

      // Setup error handling
      this.setupErrorHandling();

      // Setup graceful shutdown
      this.setupGracefulShutdown();

      console.log('Server initialization completed successfully');

    } catch (error) {
      console.error('Server initialization failed:', error);
      process.exit(1);
    }
  }

  setupMiddleware() {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https:"],
          scriptSrc: ["'self'", "https:"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'", "https:", "ws:", "wss:"],
          fontSrc: ["'self'", "https:"],
        },
      },
    }));

    // CORS configuration
    this.app.use(cors({
      origin: function (origin, callback) {
        const allowedOrigins = [
          process.env.FRONTEND_URL || 'http://localhost:3000',
          'http://localhost:3001',
          'http://localhost:19006', // Expo development
          'exp://localhost:19000',  // Expo development
        ];

        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Organization-ID']
    }));

    // Rate limiting
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // limit each IP to 100 requests per windowMs
      message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: '15 minutes'
      },
      standardHeaders: true,
      legacyHeaders: false,
    });

    // Stricter rate limiting for auth endpoints
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // limit each IP to 5 requests per windowMs
      message: {
        error: 'Too many authentication attempts, please try again later.',
        retryAfter: '15 minutes'
      },
      standardHeaders: true,
      legacyHeaders: false,
    });

    this.app.use('/api/', limiter);
    this.app.use('/api/auth/', authLimiter);

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    this.app.use(cookieParser());

    // Security middleware
    this.app.use(xss());
    this.app.use(mongoSanitize());
    this.app.use(hpp());
    this.app.use(compression());

    // Logging middleware
    this.app.use((req, res, next) => {
      logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
      });
      next();
    });

    // Static files
    this.app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
  }

  setupRoutes() {
    // Health check endpoint
    this.app.get('/health', async (req, res) => {
      try {
        const dbHealth = await healthCheck();
        res.status(200).json({
          status: 'OK',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          environment: process.env.NODE_ENV || 'development',
          database: dbHealth ? 'Connected' : 'Disconnected',
          memory: process.memoryUsage(),
          version: process.env.npm_package_version || '1.0.0'
        });
      } catch (error) {
        res.status(503).json({
          status: 'Service Unavailable',
          timestamp: new Date().toISOString(),
          error: error.message
        });
      }
    });

    // API routes
    this.app.use('/api/auth', authRoutes);
    this.app.use('/api/users', userRoutes);
    this.app.use('/api/students', studentRoutes);
    this.app.use('/api/payments', paymentRoutes);
    this.app.use('/api/organizations', organizationRoutes);
    this.app.use('/api/dashboard', dashboardRoutes);
    this.app.use('/api/inventory', inventoryRoutesV2);
    this.app.use('/api/attendance', attendanceRoutes);
    this.app.use('/api/reports', reportsRoutes);
    this.app.use('/api/fees', feesRoutes);
    this.app.use('/api/teachers', teacherRoutes);
    this.app.use('/api/classes', classRoutes);
    this.app.use('/api/exams', examRoutes);
    this.app.use('/api/grades', gradeRoutes);

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        message: 'EduManage School Management System API',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString(),
        docs: '/api/docs'
      });
    });

    // API documentation endpoint
    this.app.get('/api/docs', (req, res) => {
      res.json({
        message: 'EduManage API Documentation',
        version: '1.0.0',
        endpoints: {
          auth: {
            'POST /api/auth/register': 'Register new organization',
            'POST /api/auth/login': 'User login',
            'POST /api/auth/refresh': 'Refresh access token',
            'POST /api/auth/logout': 'User logout',
            'POST /api/auth/forgot-password': 'Request password reset',
            'POST /api/auth/reset-password': 'Reset password'
          },
          users: {
            'GET /api/users': 'Get users list',
            'POST /api/users': 'Create new user',
            'GET /api/users/:id': 'Get user by ID',
            'PUT /api/users/:id': 'Update user',
            'DELETE /api/users/:id': 'Delete user',
            'POST /api/users/bulk-import': 'Bulk import users'
          },
          students: {
            'GET /api/students': 'Get students list',
            'POST /api/students': 'Create new student',
            'GET /api/students/:id': 'Get student by ID',
            'PUT /api/students/:id': 'Update student',
            'DELETE /api/students/:id': 'Delete student',
            'POST /api/students/bulk-import': 'Bulk import students',
            'GET /api/students/export': 'Export students data',
            'POST /api/students/:id/attendance': 'Mark attendance'
          },
          payments: {
            'GET /api/payments/dashboard': 'Get payment dashboard',
            'POST /api/payments/record': 'Record payment',
            'GET /api/payments/history': 'Get payment history',
            'POST /api/payments/bulk-import': 'Bulk import payments',
            'POST /api/payments/send-reminders': 'Send payment reminders'
          },
          organizations: {
            'GET /api/organizations': 'Get organizations list',
            'POST /api/organizations': 'Create organization',
            'GET /api/organizations/:id': 'Get organization by ID',
            'PUT /api/organizations/:id': 'Update organization',
            'DELETE /api/organizations/:id': 'Delete organization'
          }
        }
      });
    });

    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
        timestamp: new Date().toISOString()
      });
    });
  }

  setupSocketIO() {
    this.io.on('connection', (socket) => {
      console.log(`User connected: ${socket.id}`);

      // Join organization room
      socket.on('join-organization', (organizationId) => {
        socket.join(`org-${organizationId}`);
        console.log(`User ${socket.id} joined organization ${organizationId}`);
      });

      // Join user room
      socket.on('join-user', (userId) => {
        socket.join(`user-${userId}`);
        console.log(`User ${socket.id} joined user room ${userId}`);
      });

      // Handle real-time notifications
      socket.on('mark-notification-read', (notificationId) => {
        socket.to(`user-${socket.userId}`).emit('notification-read', notificationId);
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
      });
    });

    // Make io available globally for sending notifications
    global.io = this.io;
  }

  setupErrorHandling() {
    // Global error handler
    this.app.use(errorHandler);

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      console.error('Uncaught Exception:', error);

      // Graceful shutdown
      this.gracefulShutdown('SIGTERM');
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      console.error('Unhandled Rejection at:', promise, 'reason:', reason);

      // Graceful shutdown
      this.gracefulShutdown('SIGTERM');
    });
  }

  setupGracefulShutdown() {
    // Graceful shutdown handlers
    process.on('SIGTERM', () => this.gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => this.gracefulShutdown('SIGINT'));
    process.on('SIGUSR2', () => this.gracefulShutdown('SIGUSR2')); // nodemon restart
  }

  async gracefulShutdown(signal) {
    if (this.isShuttingDown) {
      console.log('Shutdown already in progress...');
      return;
    }

    this.isShuttingDown = true;
    console.log(`Received ${signal}. Starting graceful shutdown...`);

    // Set a timeout for forceful shutdown
    const forceShutdownTimeout = setTimeout(() => {
      console.error('Forceful shutdown due to timeout');
      process.exit(1);
    }, 10000); // 10 seconds

    try {
      // Stop accepting new connections
      this.server.close((err) => {
        if (err) {
          console.error('Error during server shutdown:', err);
        } else {
          console.log('HTTP server closed');
        }
      });

      // Close Socket.IO connections
      this.io.close(() => {
        console.log('Socket.IO server closed');
      });

      // Close database connections
      await cleanup();

      // Clear the timeout
      clearTimeout(forceShutdownTimeout);

      console.log('Graceful shutdown completed');
      process.exit(0);

    } catch (error) {
      console.error('Error during graceful shutdown:', error);
      clearTimeout(forceShutdownTimeout);
      process.exit(1);
    }
  }

  async start() {
    try {
      await this.initialize();

      this.server.listen(this.port, () => {
        console.log(`
🚀 EduManage Server Started Successfully!

📊 Server Information:
   • Environment: ${process.env.NODE_ENV || 'development'}
   • Port: ${this.port}
   • API URL: http://localhost:${this.port}
   • Health Check: http://localhost:${this.port}/health
   • API Docs: http://localhost:${this.port}/api/docs

🔧 Features Enabled:
   • Database: MongoDB with indexes and constraints
   • Security: Helmet, CORS, Rate limiting, XSS protection
   • Real-time: Socket.IO for notifications
   • Monitoring: Health checks and logging
   • Demo Data: Available with test accounts

📝 Demo Accounts:
   • Admin: admin@demo.com / Admin@123
   • Teacher: teacher@demo.com / Teacher@123
   • Student: student@demo.com / Student@123
   • Parent: parent@demo.com / Parent@123

🎯 Ready to serve requests!
        `);
      });

    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  }
}

// Start the server
const server = new Server();
server.start().catch((error) => {
  console.error('Server startup failed:', error);
  process.exit(1);
});

module.exports = server;