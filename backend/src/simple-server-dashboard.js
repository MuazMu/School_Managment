const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
.then(() => {
  console.log('✅ Connected to MongoDB successfully');
  console.log('   Database:', mongoose.connection.db.databaseName);
})
.catch((error) => {
  console.error('❌ MongoDB connection error:', error.message);
  console.error('   Please ensure MongoDB is running and credentials are correct');
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Backend server is running with dashboard endpoints',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    endpoints: {
      auth: '/api/auth',
      dashboard: '/api/dashboard',
      adminDashboard: '/api/dashboard/admin',
      teacherDashboard: '/api/dashboard/teacher',
      studentDashboard: '/api/dashboard/student',
      parentDashboard: '/api/dashboard/parent'
    }
  });
});

// Import and use routes
try {
  const authRoutes = require('./routes/auth');
  app.use('/api/auth', authRoutes);
  console.log('✅ Auth routes loaded');
} catch (error) {
  console.error('❌ Error loading auth routes:', error.message);
}

try {
  const dashboardRoutes = require('./routes/dashboard');
  app.use('/api/dashboard', dashboardRoutes);
  console.log('✅ Dashboard routes loaded successfully');
  console.log('  📊 Admin: /api/dashboard/admin');
  console.log('  👨‍🏫 Teacher: /api/dashboard/teacher');
  console.log('  🎓 Student: /api/dashboard/student');
  console.log('  👪 Parent: /api/dashboard/parent');
} catch (error) {
  console.error('❌ Error loading dashboard routes:', error.message);
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.path
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 Backend server is running on port', PORT);
  console.log('📊 Health check: http://localhost:' + PORT + '/api/health');
  console.log('🔗 Frontend URL:', process.env.FRONTEND_URL || 'http://localhost:3000');
  console.log('\n📚 Available Dashboard Endpoints:');
  console.log('  GET /api/dashboard/admin - Admin dashboard');
  console.log('  GET /api/dashboard/teacher - Teacher dashboard');
  console.log('  GET /api/dashboard/student - Student dashboard');
  console.log('  GET /api/dashboard/parent - Parent dashboard');
  console.log('  GET /api/dashboard/stats/:metric - Dashboard statistics');
  console.log('  GET /api/dashboard/realtime - Real-time updates');
  console.log('  GET /api/dashboard/notifications - User notifications');
  console.log('  GET /api/dashboard/quick-actions - Quick action items');
  console.log('  GET /api/dashboard/summary - Role-based summary');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  mongoose.connection.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('👋 SIGINT received. Shutting down gracefully...');
  mongoose.connection.close();
  process.exit(0);
});

module.exports = app;