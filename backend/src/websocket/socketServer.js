const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const SystemHealth = require('../models/SystemHealth');
const os = require('os');
const mongoose = require('mongoose');

class SocketServer {
  constructor() {
    this.io = null;
    this.connectedUsers = new Map();
    this.rooms = new Map();
    this.systemMonitoringInterval = null;
  }

  initialize(server) {
    this.io = socketIO(server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        credentials: true
      }
    });

    this.setupMiddleware();
    this.setupEventHandlers();
    this.startSystemMonitoring();

    return this.io;
  }

  setupMiddleware() {
    // Authentication middleware
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token;

        if (!token) {
          return next(new Error('Authentication error: No token provided'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId)
          .populate('role')
          .select('-password');

        if (!user) {
          return next(new Error('Authentication error: User not found'));
        }

        socket.userId = user._id.toString();
        socket.user = user;
        socket.organizationId = user.organizationId.toString();

        next();
      } catch (error) {
        next(new Error('Authentication error: Invalid token'));
      }
    });
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`User ${socket.user.name} connected`);

      // Add to connected users
      this.connectedUsers.set(socket.userId, {
        socketId: socket.id,
        user: socket.user,
        connectedAt: new Date()
      });

      // Join organization room
      socket.join(`org:${socket.organizationId}`);

      // Join branch room if applicable
      if (socket.user.branchId) {
        socket.join(`branch:${socket.user.branchId}`);
      }

      // Join role-based room
      socket.join(`role:${socket.user.role._id}`);

      // Send connection success
      socket.emit('connected', {
        userId: socket.userId,
        organization: socket.organizationId,
        role: socket.user.role.name
      });

      // Broadcast user online status
      this.broadcastUserStatus(socket.userId, 'online');

      // Handle real-time events
      this.handleSystemEvents(socket);
      this.handleAdminEvents(socket);
      this.handleNotificationEvents(socket);
      this.handleChatEvents(socket);
      this.handleCollaborationEvents(socket);

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`User ${socket.user.name} disconnected`);
        this.connectedUsers.delete(socket.userId);
        this.broadcastUserStatus(socket.userId, 'offline');
        this.leaveAllRooms(socket);
      });
    });
  }

  handleSystemEvents(socket) {
    // System health monitoring subscription
    socket.on('subscribe:system-health', () => {
      if (this.hasPermission(socket.user, 'system', 'read')) {
        socket.join('system:health');
        socket.emit('subscription:confirmed', { channel: 'system:health' });
      }
    });

    // System alerts subscription
    socket.on('subscribe:system-alerts', () => {
      if (this.hasPermission(socket.user, 'monitoring', 'read')) {
        socket.join('system:alerts');
        socket.emit('subscription:confirmed', { channel: 'system:alerts' });
      }
    });

    // Request immediate system status
    socket.on('request:system-status', async () => {
      if (this.hasPermission(socket.user, 'system', 'read')) {
        const status = await this.getSystemStatus(socket.organizationId);
        socket.emit('system:status', status);
      }
    });
  }

  handleAdminEvents(socket) {
    // Role updates
    socket.on('role:updated', (data) => {
      if (this.hasPermission(socket.user, 'roles', 'update')) {
        this.io.to(`org:${socket.organizationId}`).emit('role:changed', data);
      }
    });

    // Permission updates
    socket.on('permission:updated', (data) => {
      if (this.hasPermission(socket.user, 'permissions', 'update')) {
        // Notify affected users
        this.io.to(`role:${data.roleId}`).emit('permission:changed', data);
      }
    });

    // User management events
    socket.on('user:invited', (data) => {
      if (this.hasPermission(socket.user, 'users', 'create')) {
        this.io.to(`org:${socket.organizationId}`).emit('user:new-invitation', data);
      }
    });

    socket.on('user:status-changed', (data) => {
      if (this.hasPermission(socket.user, 'users', 'update')) {
        // Notify the affected user
        const affectedUser = this.connectedUsers.get(data.userId);
        if (affectedUser) {
          this.io.to(affectedUser.socketId).emit('account:status-changed', data);
        }
      }
    });

    // Branch updates
    socket.on('branch:updated', (data) => {
      if (this.hasPermission(socket.user, 'branches', 'update')) {
        this.io.to(`branch:${data.branchId}`).emit('branch:changed', data);
      }
    });

    // Backup events
    socket.on('backup:started', (data) => {
      if (this.hasPermission(socket.user, 'backup', 'create')) {
        this.io.to(`org:${socket.organizationId}`).emit('backup:in-progress', data);
      }
    });

    socket.on('backup:completed', (data) => {
      if (this.hasPermission(socket.user, 'backup', 'create')) {
        this.io.to(`org:${socket.organizationId}`).emit('backup:finished', data);
      }
    });

    // Security alerts
    socket.on('security:alert', (data) => {
      if (this.hasPermission(socket.user, 'security', 'read')) {
        // Notify all admins
        this.io.to(`role:admin`).emit('security:notification', data);
        this.io.to(`role:super_admin`).emit('security:notification', data);
      }
    });
  }

  handleNotificationEvents(socket) {
    // Subscribe to personal notifications
    socket.on('subscribe:notifications', () => {
      socket.join(`user:${socket.userId}:notifications`);
    });

    // Send notification
    socket.on('notification:send', async (data) => {
      const { targetType, targetId, notification } = data;

      switch (targetType) {
        case 'user':
          this.sendToUser(targetId, 'notification:received', notification);
          break;
        case 'role':
          this.io.to(`role:${targetId}`).emit('notification:received', notification);
          break;
        case 'branch':
          this.io.to(`branch:${targetId}`).emit('notification:received', notification);
          break;
        case 'organization':
          this.io.to(`org:${targetId}`).emit('notification:received', notification);
          break;
      }
    });

    // Mark notification as read
    socket.on('notification:read', (notificationId) => {
      socket.emit('notification:marked-read', { notificationId });
    });
  }

  handleChatEvents(socket) {
    // Join chat room
    socket.on('chat:join', (roomId) => {
      socket.join(`chat:${roomId}`);
      socket.to(`chat:${roomId}`).emit('chat:user-joined', {
        userId: socket.userId,
        userName: socket.user.name
      });
    });

    // Leave chat room
    socket.on('chat:leave', (roomId) => {
      socket.leave(`chat:${roomId}`);
      socket.to(`chat:${roomId}`).emit('chat:user-left', {
        userId: socket.userId,
        userName: socket.user.name
      });
    });

    // Send message
    socket.on('chat:message', (data) => {
      const { roomId, message } = data;

      const messageData = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: socket.userId,
        userName: socket.user.name,
        userAvatar: socket.user.avatar,
        message,
        timestamp: new Date()
      };

      this.io.to(`chat:${roomId}`).emit('chat:new-message', messageData);
    });

    // Typing indicator
    socket.on('chat:typing', (roomId) => {
      socket.to(`chat:${roomId}`).emit('chat:user-typing', {
        userId: socket.userId,
        userName: socket.user.name
      });
    });

    socket.on('chat:stop-typing', (roomId) => {
      socket.to(`chat:${roomId}`).emit('chat:user-stopped-typing', {
        userId: socket.userId
      });
    });
  }

  handleCollaborationEvents(socket) {
    // Document collaboration
    socket.on('document:open', (documentId) => {
      socket.join(`document:${documentId}`);

      const room = `document:${documentId}`;
      if (!this.rooms.has(room)) {
        this.rooms.set(room, new Set());
      }
      this.rooms.get(room).add(socket.userId);

      // Notify others in the document
      socket.to(room).emit('document:user-joined', {
        userId: socket.userId,
        userName: socket.user.name
      });

      // Send current collaborators
      socket.emit('document:collaborators', Array.from(this.rooms.get(room)));
    });

    socket.on('document:close', (documentId) => {
      const room = `document:${documentId}`;
      socket.leave(room);

      if (this.rooms.has(room)) {
        this.rooms.get(room).delete(socket.userId);
        if (this.rooms.get(room).size === 0) {
          this.rooms.delete(room);
        }
      }

      socket.to(room).emit('document:user-left', {
        userId: socket.userId
      });
    });

    // Document changes
    socket.on('document:change', (data) => {
      const { documentId, changes, cursor } = data;

      socket.to(`document:${documentId}`).emit('document:updated', {
        userId: socket.userId,
        userName: socket.user.name,
        changes,
        cursor
      });
    });

    // Cursor position
    socket.on('document:cursor', (data) => {
      const { documentId, position } = data;

      socket.to(`document:${documentId}`).emit('document:cursor-moved', {
        userId: socket.userId,
        userName: socket.user.name,
        position
      });
    });
  }

  startSystemMonitoring() {
    // Send system metrics every 30 seconds to subscribed clients
    this.systemMonitoringInterval = setInterval(async () => {
      try {
        const organizations = await mongoose.model('Organization').find({ isActive: true });

        for (const org of organizations) {
          const metrics = await this.getSystemMetrics(org._id);
          this.io.to('system:health').emit('system:metrics', metrics);

          // Check for alerts
          const alerts = this.checkSystemAlerts(metrics);
          if (alerts.length > 0) {
            this.io.to('system:alerts').emit('system:alerts', alerts);
          }
        }
      } catch (error) {
        console.error('System monitoring error:', error);
      }
    }, 30000); // Every 30 seconds
  }

  async getSystemMetrics(organizationId) {
    const cpuUsage = process.cpuUsage();
    const memUsage = process.memoryUsage();

    return {
      organizationId,
      timestamp: new Date(),
      cpu: {
        usage: ((cpuUsage.user + cpuUsage.system) / 1000000).toFixed(2),
        cores: os.cpus().length,
        loadAverage: os.loadavg()
      },
      memory: {
        total: os.totalmem(),
        free: os.freemem(),
        used: os.totalmem() - os.freemem(),
        percentage: ((os.totalmem() - os.freemem()) / os.totalmem() * 100).toFixed(2)
      },
      uptime: process.uptime(),
      activeConnections: this.connectedUsers.size
    };
  }

  async getSystemStatus(organizationId) {
    const metrics = await this.getSystemMetrics(organizationId);
    const health = await SystemHealth.getLatestHealth(organizationId);

    return {
      metrics,
      health,
      status: this.determineSystemStatus(metrics, health)
    };
  }

  determineSystemStatus(metrics, health) {
    if (metrics.memory.percentage > 90 || metrics.cpu.loadAverage[0] > os.cpus().length * 2) {
      return 'critical';
    }
    if (metrics.memory.percentage > 75 || metrics.cpu.loadAverage[0] > os.cpus().length) {
      return 'warning';
    }
    return 'healthy';
  }

  checkSystemAlerts(metrics) {
    const alerts = [];

    if (metrics.memory.percentage > 90) {
      alerts.push({
        type: 'memory',
        severity: 'critical',
        message: `Memory usage critical: ${metrics.memory.percentage}%`,
        timestamp: new Date()
      });
    }

    if (metrics.cpu.loadAverage[0] > os.cpus().length * 2) {
      alerts.push({
        type: 'cpu',
        severity: 'critical',
        message: `CPU load critical: ${metrics.cpu.loadAverage[0].toFixed(2)}`,
        timestamp: new Date()
      });
    }

    return alerts;
  }

  broadcastUserStatus(userId, status) {
    this.io.emit('user:status', {
      userId,
      status,
      timestamp: new Date()
    });
  }

  sendToUser(userId, event, data) {
    const user = this.connectedUsers.get(userId);
    if (user) {
      this.io.to(user.socketId).emit(event, data);
    }
  }

  hasPermission(user, resource, action) {
    if (!user.role || !user.role.permissions) return false;

    if (user.role.name === 'super_admin') return true;

    const permission = user.role.permissions.find(p =>
      p.resource === resource && p.actions.includes(action)
    );

    return !!permission;
  }

  leaveAllRooms(socket) {
    // Clean up document rooms
    this.rooms.forEach((users, room) => {
      if (users.has(socket.userId)) {
        users.delete(socket.userId);
        if (users.size === 0) {
          this.rooms.delete(room);
        }
        socket.to(room).emit('user:left-room', {
          userId: socket.userId,
          room
        });
      }
    });
  }

  broadcast(event, data, filter = null) {
    if (filter) {
      // Broadcast to specific rooms or users based on filter
      Object.keys(filter).forEach(key => {
        const value = filter[key];
        if (key === 'organization') {
          this.io.to(`org:${value}`).emit(event, data);
        } else if (key === 'branch') {
          this.io.to(`branch:${value}`).emit(event, data);
        } else if (key === 'role') {
          this.io.to(`role:${value}`).emit(event, data);
        } else if (key === 'user') {
          this.sendToUser(value, event, data);
        }
      });
    } else {
      // Broadcast to all connected clients
      this.io.emit(event, data);
    }
  }

  getConnectedUsers() {
    return Array.from(this.connectedUsers.values());
  }

  getOnlineUserCount() {
    return this.connectedUsers.size;
  }

  shutdown() {
    if (this.systemMonitoringInterval) {
      clearInterval(this.systemMonitoringInterval);
    }

    this.io.close();
  }
}

module.exports = new SocketServer();