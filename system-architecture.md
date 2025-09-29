# School Management Platform - System Architecture

## 1. Overall System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        WEB[Web Application<br/>React/Next.js]
        MOBILE[Mobile Apps<br/>React Native]
        ADMIN[Admin Portal<br/>React]
    end

    subgraph "API Gateway Layer"
        GATEWAY[API Gateway<br/>Kong/Nginx]
        AUTH[Auth Service<br/>JWT/OAuth2]
    end

    subgraph "Microservices Layer"
        USER[User Service]
        ACADEMIC[Academic Service]
        ATTENDANCE[Attendance Service]
        FINANCE[Finance Service]
        COMM[Communication Service]
        REPORT[Reporting Service]
        NOTIFICATION[Notification Service]
        FILE[File Service]
    end

    subgraph "Real-time Layer"
        SOCKET[Socket.io Server]
        PUBSUB[Redis Pub/Sub]
    end

    subgraph "Data Layer"
        POSTGRES[(PostgreSQL<br/>Multi-tenant DB)]
        REDIS[(Redis Cache)]
        S3[S3/MinIO<br/>File Storage]
        ELASTIC[(ElasticSearch<br/>Search/Analytics)]
    end

    subgraph "Infrastructure Layer"
        QUEUE[Message Queue<br/>RabbitMQ/SQS]
        MONITOR[Monitoring<br/>Prometheus/Grafana]
        LOGS[Logging<br/>ELK Stack]
    end

    WEB --> GATEWAY
    MOBILE --> GATEWAY
    ADMIN --> GATEWAY

    GATEWAY --> AUTH
    GATEWAY --> USER
    GATEWAY --> ACADEMIC
    GATEWAY --> ATTENDANCE
    GATEWAY --> FINANCE
    GATEWAY --> COMM
    GATEWAY --> REPORT
    GATEWAY --> NOTIFICATION
    GATEWAY --> FILE

    WEB -.-> SOCKET
    MOBILE -.-> SOCKET

    SOCKET --> PUBSUB

    USER --> POSTGRES
    ACADEMIC --> POSTGRES
    ATTENDANCE --> POSTGRES
    FINANCE --> POSTGRES

    USER --> REDIS
    ACADEMIC --> REDIS

    FILE --> S3
    REPORT --> ELASTIC

    NOTIFICATION --> QUEUE
    COMM --> QUEUE
```

## 2. Multi-Tenancy Implementation Strategy

### Database Architecture Pattern: Hybrid Approach

```sql
-- Shared tables with tenant_id discrimination
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    subdomain VARCHAR(100) UNIQUE,
    database_schema VARCHAR(100),
    subscription_tier VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    settings JSONB DEFAULT '{}'
);

-- Row-Level Security Policy
CREATE POLICY tenant_isolation ON users
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant')::VARCHAR);

-- Tenant-specific schema example
CREATE SCHEMA IF NOT EXISTS tenant_001;
SET search_path TO tenant_001, public;
```

### Tenant Isolation Strategy

```javascript
// Middleware for tenant identification
const tenantMiddleware = async (req, res, next) => {
    const tenant = await identifyTenant(req);

    if (!tenant) {
        return res.status(400).json({ error: 'Tenant not identified' });
    }

    // Set tenant context
    req.tenant = tenant;
    req.db = await getDatabaseConnection(tenant.database_schema);

    // Set tenant in async context for all queries
    AsyncLocalStorage.run({ tenantId: tenant.id }, next);
};

// Database query wrapper with tenant context
class TenantAwareRepository {
    constructor(model) {
        this.model = model;
    }

    async findAll(conditions = {}) {
        const tenantId = AsyncLocalStorage.getStore()?.tenantId;
        return this.model.findAll({
            where: { ...conditions, tenant_id: tenantId }
        });
    }
}
```

## 3. API Design Patterns and RESTful Conventions

### API Versioning and Structure

```yaml
# API Structure
/api/v1/
  /auth/
    POST   /login
    POST   /logout
    POST   /refresh
    GET    /profile

  /organizations/{org_id}/
    GET    /                     # Organization details
    PUT    /                     # Update organization

    /users/
      GET    /                   # List users
      POST   /                   # Create user
      GET    /{id}              # Get user
      PUT    /{id}              # Update user
      DELETE /{id}              # Delete user

    /students/
      GET    /                   # List with pagination
      POST   /                   # Bulk create support
      GET    /{id}/attendance    # Student attendance
      GET    /{id}/grades       # Student grades

    /classes/
      GET    /                   # List classes
      POST   /                   # Create class
      GET    /{id}/students     # Class students
      POST   /{id}/attendance    # Mark attendance
```

### Standard API Response Format

```javascript
// Success Response
{
    "success": true,
    "data": {
        "id": "123",
        "name": "John Doe",
        "email": "john@school.edu"
    },
    "meta": {
        "timestamp": "2024-01-15T10:30:00Z",
        "version": "v1",
        "tenant": "school_001"
    }
}

// Error Response
{
    "success": false,
    "error": {
        "code": "VALIDATION_ERROR",
        "message": "Invalid input data",
        "details": [
            {
                "field": "email",
                "message": "Invalid email format"
            }
        ]
    },
    "meta": {
        "timestamp": "2024-01-15T10:30:00Z",
        "request_id": "req_abc123"
    }
}

// Paginated Response
{
    "success": true,
    "data": [...],
    "pagination": {
        "page": 1,
        "limit": 20,
        "total": 150,
        "total_pages": 8,
        "has_next": true,
        "has_prev": false
    }
}
```

## 4. Database Architecture and Optimization

### Core Database Schema

```sql
-- Performance indexes
CREATE INDEX idx_users_tenant_email ON users(tenant_id, email);
CREATE INDEX idx_students_tenant_class ON students(tenant_id, class_id);
CREATE INDEX idx_attendance_date ON attendance(tenant_id, date);

-- Partitioning strategy for large tables
CREATE TABLE attendance (
    id BIGSERIAL,
    tenant_id VARCHAR(50),
    student_id UUID,
    date DATE,
    status VARCHAR(20),
    created_at TIMESTAMP
) PARTITION BY RANGE (date);

CREATE TABLE attendance_2024_q1 PARTITION OF attendance
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');

-- Materialized views for reporting
CREATE MATERIALIZED VIEW attendance_summary AS
SELECT
    tenant_id,
    student_id,
    DATE_TRUNC('month', date) as month,
    COUNT(*) FILTER (WHERE status = 'present') as present_days,
    COUNT(*) FILTER (WHERE status = 'absent') as absent_days
FROM attendance
GROUP BY tenant_id, student_id, DATE_TRUNC('month', date);

CREATE UNIQUE INDEX ON attendance_summary (tenant_id, student_id, month);
```

### Connection Pooling Configuration

```javascript
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    max: 20,                    // Maximum connections
    min: 5,                     // Minimum connections
    idleTimeoutMillis: 30000,   // Close idle connections after 30s
    connectionTimeoutMillis: 2000, // Timeout connection after 2s
    statement_timeout: 5000,     // Query timeout 5s
});

// Database query with automatic retry
async function executeQuery(query, params, retries = 3) {
    for (let i = 0; i < retries; i++) {
        try {
            const result = await pool.query(query, params);
            return result;
        } catch (error) {
            if (i === retries - 1) throw error;
            if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
                await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
                continue;
            }
            throw error;
        }
    }
}
```

## 5. Security Architecture

### JWT Token Strategy

```javascript
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

class AuthService {
    generateTokenPair(user, tenant) {
        const payload = {
            user_id: user.id,
            tenant_id: tenant.id,
            roles: user.roles,
            permissions: user.permissions
        };

        const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: '15m',
            issuer: 'school-platform',
            audience: tenant.id
        });

        const refreshToken = jwt.sign(
            { user_id: user.id, tenant_id: tenant.id },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        );

        return { accessToken, refreshToken };
    }

    async validateToken(token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Check if user still exists and is active
            const user = await User.findOne({
                where: {
                    id: decoded.user_id,
                    tenant_id: decoded.tenant_id,
                    is_active: true
                }
            });

            if (!user) {
                throw new Error('User not found or inactive');
            }

            return { valid: true, decoded, user };
        } catch (error) {
            return { valid: false, error: error.message };
        }
    }
}
```

### Role-Based Access Control (RBAC)

```javascript
// Permission matrix
const PERMISSIONS = {
    ADMIN: {
        users: ['create', 'read', 'update', 'delete'],
        students: ['create', 'read', 'update', 'delete'],
        grades: ['create', 'read', 'update', 'delete'],
        reports: ['create', 'read', 'export'],
        settings: ['read', 'update']
    },
    TEACHER: {
        users: [],
        students: ['read', 'update'],
        grades: ['create', 'read', 'update'],
        reports: ['read', 'export'],
        settings: []
    },
    STUDENT: {
        users: [],
        students: ['read:own'],
        grades: ['read:own'],
        reports: ['read:own'],
        settings: []
    },
    PARENT: {
        users: [],
        students: ['read:children'],
        grades: ['read:children'],
        reports: ['read:children'],
        settings: []
    }
};

// Authorization middleware
const authorize = (resource, action) => {
    return async (req, res, next) => {
        const userRole = req.user.role;
        const permissions = PERMISSIONS[userRole]?.[resource] || [];

        if (permissions.includes(action) || permissions.includes(`${action}:own`)) {
            // Additional ownership check if needed
            if (permissions.includes(`${action}:own`)) {
                const resourceOwner = await checkResourceOwnership(req);
                if (!resourceOwner) {
                    return res.status(403).json({ error: 'Forbidden' });
                }
            }
            next();
        } else {
            res.status(403).json({ error: 'Insufficient permissions' });
        }
    };
};
```

### Data Encryption

```javascript
const crypto = require('crypto');

class EncryptionService {
    constructor() {
        this.algorithm = 'aes-256-gcm';
        this.key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
    }

    encrypt(text) {
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);

        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');

        const authTag = cipher.getAuthTag();

        return {
            encrypted,
            iv: iv.toString('hex'),
            authTag: authTag.toString('hex')
        };
    }

    decrypt(encryptedData) {
        const decipher = crypto.createDecipheriv(
            this.algorithm,
            this.key,
            Buffer.from(encryptedData.iv, 'hex')
        );

        decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));

        let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    }
}
```

## 6. Caching Strategy

### Redis Implementation

```javascript
const Redis = require('ioredis');

class CacheService {
    constructor() {
        this.redis = new Redis({
            host: process.env.REDIS_HOST,
            port: process.env.REDIS_PORT,
            password: process.env.REDIS_PASSWORD,
            retryStrategy: (times) => Math.min(times * 50, 2000),
            maxRetriesPerRequest: 3
        });

        this.defaultTTL = 300; // 5 minutes
    }

    // Multi-level cache key strategy
    generateKey(tenant, resource, identifier) {
        return `${tenant}:${resource}:${identifier}`;
    }

    async get(key) {
        try {
            const data = await this.redis.get(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Cache get error:', error);
            return null; // Fail gracefully
        }
    }

    async set(key, value, ttl = this.defaultTTL) {
        try {
            await this.redis.set(key, JSON.stringify(value), 'EX', ttl);
        } catch (error) {
            console.error('Cache set error:', error);
            // Continue without cache
        }
    }

    async invalidate(pattern) {
        const keys = await this.redis.keys(pattern);
        if (keys.length > 0) {
            await this.redis.del(...keys);
        }
    }

    // Cache-aside pattern implementation
    async getOrSet(key, fetchFunction, ttl = this.defaultTTL) {
        let data = await this.get(key);

        if (!data) {
            data = await fetchFunction();
            if (data) {
                await this.set(key, data, ttl);
            }
        }

        return data;
    }
}

// Cache invalidation strategies
class CacheInvalidator {
    constructor(cacheService) {
        this.cache = cacheService;
    }

    async invalidateUser(tenantId, userId) {
        await this.cache.invalidate(`${tenantId}:user:${userId}*`);
        await this.cache.invalidate(`${tenantId}:permissions:${userId}`);
    }

    async invalidateClass(tenantId, classId) {
        await this.cache.invalidate(`${tenantId}:class:${classId}*`);
        await this.cache.invalidate(`${tenantId}:students:class:${classId}`);
    }
}
```

### Cache Warming Strategy

```javascript
class CacheWarmer {
    async warmupTenantCache(tenantId) {
        const warmupTasks = [
            this.warmupActiveUsers(tenantId),
            this.warmupClassSchedules(tenantId),
            this.warmupSystemSettings(tenantId)
        ];

        await Promise.allSettled(warmupTasks);
    }

    async warmupActiveUsers(tenantId) {
        const activeUsers = await db.query(
            `SELECT * FROM users
             WHERE tenant_id = $1
             AND last_login > NOW() - INTERVAL '7 days'
             AND is_active = true`,
            [tenantId]
        );

        for (const user of activeUsers) {
            const key = `${tenantId}:user:${user.id}`;
            await cache.set(key, user, 3600); // 1 hour TTL
        }
    }
}
```

## 7. File Storage Architecture

### Hybrid Storage Strategy

```javascript
class FileStorageService {
    constructor() {
        this.localStorage = new LocalFileStorage();
        this.s3Storage = new S3FileStorage();
        this.maxLocalSize = 10 * 1024 * 1024; // 10MB
    }

    async uploadFile(file, metadata) {
        const fileInfo = {
            id: uuidv4(),
            tenant_id: metadata.tenant_id,
            original_name: file.originalname,
            mime_type: file.mimetype,
            size: file.size,
            uploaded_by: metadata.user_id,
            uploaded_at: new Date()
        };

        // Choose storage based on file size and type
        if (file.size < this.maxLocalSize && this.isDocument(file.mimetype)) {
            fileInfo.storage_type = 'local';
            fileInfo.path = await this.localStorage.save(file, fileInfo);
        } else {
            fileInfo.storage_type = 's3';
            fileInfo.path = await this.s3Storage.upload(file, fileInfo);
        }

        // Save file metadata to database
        await db.query(
            `INSERT INTO files (id, tenant_id, original_name, mime_type, size,
             storage_type, path, uploaded_by, uploaded_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [fileInfo.id, fileInfo.tenant_id, fileInfo.original_name,
             fileInfo.mime_type, fileInfo.size, fileInfo.storage_type,
             fileInfo.path, fileInfo.uploaded_by, fileInfo.uploaded_at]
        );

        return fileInfo;
    }

    async getSignedUrl(fileId, expiresIn = 3600) {
        const file = await this.getFileMetadata(fileId);

        if (file.storage_type === 's3') {
            return this.s3Storage.getSignedUrl(file.path, expiresIn);
        } else {
            // Generate temporary access token for local files
            const token = jwt.sign(
                { file_id: fileId, path: file.path },
                process.env.FILE_ACCESS_SECRET,
                { expiresIn }
            );
            return `/api/v1/files/download/${fileId}?token=${token}`;
        }
    }
}

class S3FileStorage {
    constructor() {
        this.s3 = new AWS.S3({
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
            region: process.env.AWS_REGION
        });
        this.bucket = process.env.S3_BUCKET;
    }

    async upload(file, metadata) {
        const key = `${metadata.tenant_id}/${metadata.id}/${file.originalname}`;

        const params = {
            Bucket: this.bucket,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
            ServerSideEncryption: 'AES256',
            Metadata: {
                tenant_id: metadata.tenant_id,
                user_id: metadata.uploaded_by
            }
        };

        const result = await this.s3.upload(params).promise();
        return result.Key;
    }
}
```

## 8. Real-time Communication Design

### Socket.io Architecture

```javascript
const socketIO = require('socket.io');
const redisAdapter = require('socket.io-redis');

class RealtimeService {
    constructor(server) {
        this.io = socketIO(server, {
            cors: {
                origin: process.env.ALLOWED_ORIGINS.split(','),
                credentials: true
            },
            transports: ['websocket', 'polling']
        });

        // Use Redis adapter for horizontal scaling
        this.io.adapter(redisAdapter({
            host: process.env.REDIS_HOST,
            port: process.env.REDIS_PORT
        }));

        this.setupMiddleware();
        this.setupEventHandlers();
    }

    setupMiddleware() {
        this.io.use(async (socket, next) => {
            try {
                const token = socket.handshake.auth.token;
                const { valid, decoded } = await authService.validateToken(token);

                if (!valid) {
                    return next(new Error('Authentication error'));
                }

                socket.tenantId = decoded.tenant_id;
                socket.userId = decoded.user_id;
                socket.roles = decoded.roles;

                next();
            } catch (error) {
                next(error);
            }
        });
    }

    setupEventHandlers() {
        this.io.on('connection', (socket) => {
            // Join tenant-specific room
            socket.join(`tenant:${socket.tenantId}`);
            socket.join(`user:${socket.userId}`);

            // Join role-specific rooms
            socket.roles.forEach(role => {
                socket.join(`role:${socket.tenantId}:${role}`);
            });

            // Handle events
            socket.on('attendance:mark', this.handleAttendanceMark.bind(this));
            socket.on('message:send', this.handleMessage.bind(this));
            socket.on('notification:read', this.handleNotificationRead.bind(this));

            // Handle disconnection
            socket.on('disconnect', () => {
                this.handleDisconnect(socket);
            });
        });
    }

    async handleAttendanceMark(data) {
        // Validate permissions
        if (!this.hasPermission(socket, 'attendance', 'write')) {
            return socket.emit('error', { message: 'Unauthorized' });
        }

        // Process attendance
        const result = await attendanceService.mark(data);

        // Broadcast to relevant users
        this.io.to(`class:${data.classId}`).emit('attendance:updated', result);
    }

    // Room management for notifications
    broadcastToTenant(tenantId, event, data) {
        this.io.to(`tenant:${tenantId}`).emit(event, data);
    }

    broadcastToUser(userId, event, data) {
        this.io.to(`user:${userId}`).emit(event, data);
    }

    broadcastToRole(tenantId, role, event, data) {
        this.io.to(`role:${tenantId}:${role}`).emit(event, data);
    }
}
```

## 9. Scalability and Performance Patterns

### Load Balancing Configuration

```nginx
# Nginx configuration for load balancing
upstream api_servers {
    least_conn;
    server api1.internal:3000 weight=3;
    server api2.internal:3000 weight=3;
    server api3.internal:3000 weight=2;

    # Health check
    keepalive 32;
}

server {
    listen 80;
    server_name api.schoolplatform.com;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    limit_req zone=api_limit burst=20 nodelay;

    # Compression
    gzip on;
    gzip_types text/plain application/json application/javascript;
    gzip_min_length 1000;

    location /api/ {
        proxy_pass http://api_servers;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # Caching for GET requests
        proxy_cache api_cache;
        proxy_cache_valid 200 302 10m;
        proxy_cache_valid 404 1m;
        proxy_cache_use_stale error timeout http_500 http_502 http_503 http_504;
    }

    location /socket.io/ {
        proxy_pass http://api_servers;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### Database Read Replica Pattern

```javascript
class DatabaseManager {
    constructor() {
        this.writePool = new Pool({
            host: process.env.DB_MASTER_HOST,
            ...commonConfig
        });

        this.readPools = [
            new Pool({ host: process.env.DB_REPLICA_1, ...commonConfig }),
            new Pool({ host: process.env.DB_REPLICA_2, ...commonConfig })
        ];

        this.currentReadIndex = 0;
    }

    async query(sql, params, options = {}) {
        const isWrite = this.isWriteQuery(sql);
        const pool = isWrite ? this.writePool : this.getReadPool();

        try {
            const result = await pool.query(sql, params);
            return result;
        } catch (error) {
            // Fallback to master if replica fails
            if (!isWrite && error.code === 'ECONNREFUSED') {
                return this.writePool.query(sql, params);
            }
            throw error;
        }
    }

    getReadPool() {
        // Round-robin selection
        const pool = this.readPools[this.currentReadIndex];
        this.currentReadIndex = (this.currentReadIndex + 1) % this.readPools.length;
        return pool;
    }

    isWriteQuery(sql) {
        const writeKeywords = ['INSERT', 'UPDATE', 'DELETE', 'CREATE', 'ALTER', 'DROP'];
        const upperSql = sql.trim().toUpperCase();
        return writeKeywords.some(keyword => upperSql.startsWith(keyword));
    }
}
```

### Bulk Operations Optimization

```javascript
class BulkOperationService {
    async bulkCreateStudents(students, tenantId) {
        const BATCH_SIZE = 1000;
        const results = [];

        // Process in batches
        for (let i = 0; i < students.length; i += BATCH_SIZE) {
            const batch = students.slice(i, i + BATCH_SIZE);

            // Build bulk insert query
            const values = [];
            const placeholders = [];
            let paramIndex = 1;

            batch.forEach(student => {
                const row = [
                    tenantId,
                    student.name,
                    student.email,
                    student.class_id,
                    student.roll_number
                ];
                values.push(...row);
                placeholders.push(
                    `($${paramIndex}, $${paramIndex+1}, $${paramIndex+2}, $${paramIndex+3}, $${paramIndex+4})`
                );
                paramIndex += 5;
            });

            const query = `
                INSERT INTO students (tenant_id, name, email, class_id, roll_number)
                VALUES ${placeholders.join(', ')}
                ON CONFLICT (tenant_id, email) DO UPDATE
                SET name = EXCLUDED.name,
                    class_id = EXCLUDED.class_id,
                    roll_number = EXCLUDED.roll_number
                RETURNING id, email
            `;

            const result = await db.query(query, values);
            results.push(...result.rows);

            // Emit progress event
            await this.emitProgress(i + batch.length, students.length);
        }

        // Invalidate relevant caches
        await cacheService.invalidate(`${tenantId}:students:*`);

        return results;
    }

    async processLargeReport(reportParams) {
        // Use database cursor for memory efficiency
        const client = await db.getClient();

        try {
            await client.query('BEGIN');
            await client.query(`DECLARE report_cursor CURSOR FOR ${reportQuery}`);

            const results = [];
            let rows;

            do {
                const res = await client.query('FETCH 1000 FROM report_cursor');
                rows = res.rows;

                // Process batch
                const processed = await this.processBatch(rows);
                results.push(...processed);

            } while (rows.length > 0);

            await client.query('CLOSE report_cursor');
            await client.query('COMMIT');

            return results;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }
}
```

## 10. Deployment Architecture

### Docker Configuration

```dockerfile
# Multi-stage build for Node.js application
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy application code
COPY . .

# Build stage
FROM node:18-alpine

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy built application
COPY --from=builder --chown=nodejs:nodejs /app .

# Switch to non-root user
USER nodejs

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Use dumb-init to handle signals
ENTRYPOINT ["dumb-init", "--"]

EXPOSE 3000
CMD ["node", "server.js"]
```

### Docker Compose for Development

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: school_platform
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U admin"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  api:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      NODE_ENV: development
      DB_HOST: postgres
      REDIS_HOST: redis
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    ports:
      - "3000:3000"
    volumes:
      - ./backend:/app
      - /app/node_modules
    command: npm run dev

  nginx:
    image: nginx:alpine
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - api

volumes:
  postgres_data:
  redis_data:
```

### Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-deployment
  labels:
    app: school-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: school-api
  template:
    metadata:
      labels:
        app: school-api
    spec:
      containers:
      - name: api
        image: school-platform/api:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DB_HOST
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: host
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: password
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5

---
apiVersion: v1
kind: Service
metadata:
  name: api-service
spec:
  selector:
    app: school-api
  ports:
    - protocol: TCP
      port: 80
      targetPort: 3000
  type: LoadBalancer

---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-deployment
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

## 11. Monitoring and Logging Strategy

### Monitoring Setup

```javascript
const prometheus = require('prom-client');

class MonitoringService {
    constructor() {
        // Create a Registry
        this.register = new prometheus.Registry();

        // Add default metrics
        prometheus.collectDefaultMetrics({ register: this.register });

        // Custom metrics
        this.httpRequestDuration = new prometheus.Histogram({
            name: 'http_request_duration_seconds',
            help: 'Duration of HTTP requests in seconds',
            labelNames: ['method', 'route', 'status', 'tenant'],
            buckets: [0.1, 0.5, 1, 2, 5]
        });

        this.activeConnections = new prometheus.Gauge({
            name: 'websocket_active_connections',
            help: 'Number of active WebSocket connections',
            labelNames: ['tenant']
        });

        this.dbQueryDuration = new prometheus.Histogram({
            name: 'database_query_duration_seconds',
            help: 'Duration of database queries',
            labelNames: ['operation', 'table', 'tenant'],
            buckets: [0.01, 0.05, 0.1, 0.5, 1, 5]
        });

        this.cacheHitRate = new prometheus.Counter({
            name: 'cache_hits_total',
            help: 'Number of cache hits',
            labelNames: ['cache_type', 'tenant']
        });

        this.register.registerMetric(this.httpRequestDuration);
        this.register.registerMetric(this.activeConnections);
        this.register.registerMetric(this.dbQueryDuration);
        this.register.registerMetric(this.cacheHitRate);
    }

    // Middleware for HTTP monitoring
    httpMonitoring() {
        return (req, res, next) => {
            const start = Date.now();

            res.on('finish', () => {
                const duration = (Date.now() - start) / 1000;
                this.httpRequestDuration
                    .labels(req.method, req.route?.path || req.path, res.statusCode, req.tenant?.id)
                    .observe(duration);
            });

            next();
        };
    }

    // Database query monitoring
    async monitorQuery(queryFn, operation, table, tenantId) {
        const start = Date.now();

        try {
            const result = await queryFn();
            const duration = (Date.now() - start) / 1000;

            this.dbQueryDuration
                .labels(operation, table, tenantId)
                .observe(duration);

            return result;
        } catch (error) {
            this.dbQueryDuration
                .labels(operation, table, tenantId)
                .observe((Date.now() - start) / 1000);
            throw error;
        }
    }

    // Expose metrics endpoint
    async getMetrics() {
        return this.register.metrics();
    }
}
```

### Structured Logging

```javascript
const winston = require('winston');

class LoggingService {
    constructor() {
        this.logger = winston.createLogger({
            level: process.env.LOG_LEVEL || 'info',
            format: winston.format.combine(
                winston.format.timestamp(),
                winston.format.errors({ stack: true }),
                winston.format.json()
            ),
            defaultMeta: {
                service: 'school-platform',
                environment: process.env.NODE_ENV
            },
            transports: [
                // Console transport for development
                new winston.transports.Console({
                    format: winston.format.combine(
                        winston.format.colorize(),
                        winston.format.simple()
                    )
                }),
                // File transport for production
                new winston.transports.File({
                    filename: 'error.log',
                    level: 'error'
                }),
                new winston.transports.File({
                    filename: 'combined.log'
                })
            ]
        });

        // Add ELK transport in production
        if (process.env.NODE_ENV === 'production') {
            const ElasticsearchTransport = require('winston-elasticsearch');

            this.logger.add(new ElasticsearchTransport({
                level: 'info',
                clientOpts: {
                    node: process.env.ELASTICSEARCH_URL
                },
                index: 'school-platform-logs'
            }));
        }
    }

    // Request logging middleware
    requestLogging() {
        return (req, res, next) => {
            const requestId = uuidv4();
            req.requestId = requestId;

            const logData = {
                requestId,
                method: req.method,
                url: req.url,
                ip: req.ip,
                userAgent: req.get('user-agent'),
                tenantId: req.tenant?.id,
                userId: req.user?.id
            };

            this.logger.info('Request received', logData);

            const start = Date.now();

            res.on('finish', () => {
                const duration = Date.now() - start;

                this.logger.info('Request completed', {
                    ...logData,
                    statusCode: res.statusCode,
                    duration
                });
            });

            next();
        };
    }

    // Error logging
    logError(error, context = {}) {
        this.logger.error('Application error', {
            message: error.message,
            stack: error.stack,
            code: error.code,
            ...context
        });
    }

    // Audit logging
    logAudit(action, user, details) {
        this.logger.info('Audit log', {
            type: 'audit',
            action,
            userId: user.id,
            userEmail: user.email,
            tenantId: user.tenant_id,
            timestamp: new Date().toISOString(),
            details
        });
    }
}
```

## 12. Error Handling and Recovery Patterns

### Global Error Handler

```javascript
class ErrorHandler {
    constructor() {
        this.errorCodes = {
            VALIDATION_ERROR: 400,
            AUTHENTICATION_ERROR: 401,
            AUTHORIZATION_ERROR: 403,
            NOT_FOUND: 404,
            CONFLICT: 409,
            RATE_LIMIT_ERROR: 429,
            INTERNAL_SERVER_ERROR: 500,
            SERVICE_UNAVAILABLE: 503
        };
    }

    handle() {
        return (error, req, res, next) => {
            const errorResponse = this.formatError(error);

            // Log error
            logger.logError(error, {
                requestId: req.requestId,
                tenantId: req.tenant?.id,
                userId: req.user?.id,
                path: req.path,
                method: req.method
            });

            // Send response
            res.status(errorResponse.statusCode).json(errorResponse);
        };
    }

    formatError(error) {
        const statusCode = this.errorCodes[error.code] || 500;

        const response = {
            success: false,
            error: {
                code: error.code || 'INTERNAL_SERVER_ERROR',
                message: error.message || 'An unexpected error occurred'
            },
            meta: {
                timestamp: new Date().toISOString()
            }
        };

        // Add validation errors if present
        if (error.validationErrors) {
            response.error.details = error.validationErrors;
        }

        // Don't expose internal errors in production
        if (process.env.NODE_ENV === 'production' && statusCode === 500) {
            response.error.message = 'An internal server error occurred';
            delete response.error.stack;
        } else {
            response.error.stack = error.stack;
        }

        return { ...response, statusCode };
    }
}

// Circuit breaker pattern for external services
class CircuitBreaker {
    constructor(service, options = {}) {
        this.service = service;
        this.failureThreshold = options.failureThreshold || 5;
        this.cooldownPeriod = options.cooldownPeriod || 60000; // 1 minute
        this.requestTimeout = options.requestTimeout || 5000;

        this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
        this.failureCount = 0;
        this.nextAttempt = Date.now();
    }

    async call(...args) {
        if (this.state === 'OPEN') {
            if (Date.now() < this.nextAttempt) {
                throw new Error('Circuit breaker is OPEN');
            }
            this.state = 'HALF_OPEN';
        }

        try {
            const result = await this.executeWithTimeout(this.service(...args));
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    async executeWithTimeout(promise) {
        return Promise.race([
            promise,
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Request timeout')), this.requestTimeout)
            )
        ]);
    }

    onSuccess() {
        this.failureCount = 0;
        this.state = 'CLOSED';
    }

    onFailure() {
        this.failureCount++;

        if (this.failureCount >= this.failureThreshold) {
            this.state = 'OPEN';
            this.nextAttempt = Date.now() + this.cooldownPeriod;
        }
    }
}

// Retry mechanism
class RetryHandler {
    async execute(fn, options = {}) {
        const maxRetries = options.maxRetries || 3;
        const baseDelay = options.baseDelay || 1000;
        const maxDelay = options.maxDelay || 30000;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await fn();
            } catch (error) {
                if (attempt === maxRetries) {
                    throw error;
                }

                if (!this.isRetryable(error)) {
                    throw error;
                }

                const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
                await this.sleep(delay);
            }
        }
    }

    isRetryable(error) {
        const retryableCodes = ['ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET'];
        return retryableCodes.includes(error.code) || error.statusCode >= 500;
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
```

## Performance Requirements Summary

### Key Metrics
- **Uptime**: 99.9% availability (max 8.76 hours downtime/year)
- **Response Time**: < 3 seconds for 95th percentile
- **Concurrent Users**: Support 10,000+ concurrent connections
- **Database Queries**: < 100ms for 90% of queries
- **API Throughput**: 1000+ requests/second
- **Cache Hit Rate**: > 80% for frequently accessed data

### Optimization Checklist
- Database indexes on all foreign keys and frequently queried columns
- Connection pooling with appropriate limits
- Redis caching for session data and frequently accessed records
- CDN for static assets
- Gzip compression for API responses
- Database query optimization with EXPLAIN ANALYZE
- Horizontal scaling capability with stateless services
- Load balancing with health checks
- Rate limiting to prevent abuse
- Background job processing for heavy operations

## Technology Stack Recommendations

### Core Technologies
- **Backend**: Node.js with Express/Fastify
- **Database**: PostgreSQL (primary), Redis (cache)
- **Real-time**: Socket.io with Redis adapter
- **Message Queue**: RabbitMQ or AWS SQS
- **File Storage**: AWS S3 or MinIO (self-hosted)
- **Search**: ElasticSearch for full-text search
- **API Gateway**: Kong or Nginx
- **Monitoring**: Prometheus + Grafana
- **Logging**: ELK Stack (Elasticsearch, Logstash, Kibana)
- **Container**: Docker with Kubernetes orchestration
- **CI/CD**: GitLab CI or GitHub Actions

### Security Tools
- **Authentication**: JWT with refresh tokens
- **API Security**: Rate limiting, CORS, Helmet.js
- **Secrets Management**: HashiCorp Vault or AWS Secrets Manager
- **SSL/TLS**: Let's Encrypt with auto-renewal
- **Web Application Firewall**: Cloudflare or AWS WAF

This architecture ensures scalability, security, and maintainability while meeting the performance requirements for a multi-tenant school management platform.