const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
require('dotenv').config();

// Global error handlers
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Initialize WebSocket server
const socketServer = require('./websocket/socketServer');
socketServer.initialize(server);

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3003'],
  credentials: true
}));
app.use(express.json());

// Connect to MongoDB using optimized configuration
const databaseConfig = require('./config/database.config');

async function connectDatabase() {
  try {
    console.log('🔍 Connecting to MongoDB with optimized configuration...');
    await databaseConfig.connect();

    // Apply production optimizations if in production
    if (process.env.NODE_ENV === 'production') {
      await databaseConfig.optimizeForProduction();
    }

    console.log('✅ Connected to MongoDB successfully with optimized settings');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
}

// Initialize database connection
connectDatabase();

// Health check endpoint with enhanced database information
app.get('/api/health', async (req, res) => {
  try {
    const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

    // Get detailed connection stats if connected
    let connectionStats = null;
    if (mongoose.connection.readyState === 1) {
      try {
        connectionStats = await databaseConfig.getConnectionStats();
      } catch (error) {
        console.warn('Could not retrieve connection stats:', error.message);
      }
    }

    res.json({
      status: 'ok',
      message: 'Backend server is running',
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
        optimized: true,
        environment: process.env.NODE_ENV || 'development',
        connectionStats: connectionStats ? {
          activeConnections: connectionStats.connection.current,
          availableConnections: connectionStats.connection.available,
          collections: connectionStats.database.collections,
          documents: connectionStats.database.documents
        } : null
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Health check failed',
      timestamp: new Date().toISOString(),
      database: { status: 'error', error: error.message }
    });
  }
});


// Import and use routes
try {
  const authRoutes = require('./routes/auth');
  app.use('/api/auth', authRoutes);
  console.log('✅ Auth routes loaded');
} catch (error) {
  console.error('❌ Error loading auth routes:', error.message);
}

// Import exam management routes
try {
  const examRoutes = require('./routes/exams');
  app.use('/api/exams', examRoutes);
  console.log('✅ Exam routes loaded');
} catch (error) {
  console.error('❌ Error loading exam routes:', error.message);
}

// Import question bank routes
try {
  const questionRoutes = require('./routes/questions');
  app.use('/api/questions', questionRoutes);
  console.log('✅ Question routes loaded');
} catch (error) {
  console.error('❌ Error loading question routes:', error.message);
}

// Import results management routes
try {
  const resultsRoutes = require('./routes/results');
  app.use('/api', resultsRoutes); // Results routes handle their own path structure
  console.log('✅ Results routes loaded');
} catch (error) {
  console.error('❌ Error loading results routes:', error.message);
}

// Import other existing routes if available
try {
  const studentRoutes = require('./routes/students');
  app.use('/api/students', studentRoutes);
  console.log('✅ Student routes loaded');
} catch (error) {
  console.error('⚠️ Student routes not available:', error.message);
}

try {
  const organizationRoutes = require('./routes/organizations');
  app.use('/api/organizations', organizationRoutes);
  console.log('✅ Organization routes loaded');
} catch (error) {
  console.error('⚠️ Organization routes not available:', error.message);
}

try {
  const teacherRoutes = require('./routes/teachers');
  app.use('/api/teachers', teacherRoutes);
  console.log('✅ Teacher routes loaded');
} catch (error) {
  console.error('⚠️ Teacher routes not available:', error.message);
}

try {
  const classRoutes = require('./routes/classes');
  app.use('/api/classes', classRoutes);
  console.log('✅ Class routes loaded');
} catch (error) {
  console.error('⚠️ Class routes not available:', error.message);
}

try {
  const gradeRoutes = require('./routes/grades');
  app.use('/api/grades', gradeRoutes);
  console.log('✅ Grade routes loaded');
} catch (error) {
  console.error('⚠️ Grade routes not available:', error.message);
}

try {
  const calendarRoutes = require('./routes/calendar');
  app.use('/api/calendar', calendarRoutes);
  console.log('✅ Calendar routes loaded');
} catch (error) {
  console.error('⚠️ Calendar routes not available:', error.message);
}

// Import academic calendar routes
try {
  const academicCalendarRoutes = require('./routes/academic-calendar');
  app.use('/api/academic-calendar', academicCalendarRoutes);
  console.log('✅ Academic calendar routes loaded');
} catch (error) {
  console.error('⚠️ Academic calendar routes not available:', error.message);
}

try {
  const dashboardRoutes = require('./routes/dashboard');
  app.use('/api/dashboard', dashboardRoutes);
  console.log('✅ Dashboard routes loaded');
} catch (error) {
  console.error('⚠️ Dashboard routes not available:', error.message);
}

// Import parent portal routes
try {
  const parentRoutes = require('./routes/parents');
  app.use('/api/parents', parentRoutes);
  console.log('✅ Parent routes loaded');
} catch (error) {
  console.error('⚠️ Parent routes not available:', error.message);
}

// Import student portal routes
try {
  const studentPortalRoutes = require('./routes/student-portal');
  app.use('/api/student-portal', studentPortalRoutes);
  console.log('✅ Student portal routes loaded');
} catch (error) {
  console.error('⚠️ Student portal routes not available:', error.message);
}

// Import inventory/asset management routes
try {
  const inventoryRoutes = require('./routes/inventory');
  app.use('/api/inventory', inventoryRoutes);
  console.log('✅ Inventory routes loaded');
} catch (error) {
  console.error('⚠️ Inventory routes not available:', error.message);
}

// Import system administration routes
try {
  const systemRoutes = require('./routes/system');
  app.use('/api/system', systemRoutes);
  console.log('✅ System administration routes loaded');
} catch (error) {
  console.error('⚠️ System administration routes not available:', error.message);
}

// Import comprehensive admin system routes
try {
  const adminSystemRoutes = require('./routes/admin-system');
  app.use('/api/admin', adminSystemRoutes);
  console.log('✅ Admin system routes loaded');
} catch (error) {
  console.error('⚠️ Admin system routes not available:', error.message);
}

// Import profile management routes
try {
  const profileRoutes = require('./routes/profile');
  app.use('/api/profile', profileRoutes);
  console.log('✅ Profile management routes loaded');
} catch (error) {
  console.error('⚠️ Profile management routes not available:', error.message);
}

// Import role management routes
try {
  const roleRoutes = require('./routes/roles');
  app.use('/api/roles', roleRoutes);
  console.log('✅ Role management routes loaded');
} catch (error) {
  console.error('⚠️ Role management routes not available:', error.message);
}

// Import payment system routes
try {
  const paymentRoutes = require('./routes/payments-v2');
  app.use('/api/payments/v2', paymentRoutes);
  console.log('✅ Payment system routes loaded');
} catch (error) {
  console.error('⚠️ Payment system routes not available:', error.message);
}

try {
  const studentIdCardRoutes = require('./routes/student-id-cards');
  app.use('/api/student-id-cards', studentIdCardRoutes);
  console.log('✅ Student ID card routes loaded');
} catch (error) {
  console.error('⚠️ Student ID card routes not available:', error.message);
}


// Export app for testing
module.exports = app;

// Only start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  // Start server with WebSocket support
  console.log('🔄 Starting server...');
  try {
    server.listen(PORT, () => {
      console.log(`🚀 Backend server is running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🔗 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
      console.log(`🔌 WebSocket server is ready for real-time connections`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
  }
}

// Graceful shutdown with optimized database disconnect
process.on('SIGTERM', async () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  try {
    await databaseConfig.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
});

process.on('SIGINT', async () => {
  console.log('👋 SIGINT received. Shutting down gracefully...');
  try {
    await databaseConfig.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
});// restart
