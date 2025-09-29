# Production Deployment Guide

This comprehensive guide covers deploying the School Management System to production environments.

## 🏗️ System Architecture Overview

The system consists of:
- **Backend API**: Node.js/Express server with MongoDB
- **Frontend Web**: Next.js 14+ application with App Router
- **Mobile App**: React Native application for iOS/Android
- **Database**: MongoDB with comprehensive schemas
- **Authentication**: JWT-based with role-based access control (RBAC)
- **File Storage**: Local/Cloud storage for assets and documents
- **Logging**: Comprehensive system and security logging
- **Backup**: Automated backup system with scheduling

## 📋 Pre-Deployment Checklist

### 1. Environment Setup
- [ ] Production server provisioned (minimum 4GB RAM, 2 CPU cores)
- [ ] Node.js 18+ installed
- [ ] MongoDB 6.0+ installed and configured
- [ ] SSL certificates obtained and configured
- [ ] Domain name configured with DNS
- [ ] Firewall rules configured (ports 80, 443, 3000, 5000)

### 2. Security Configuration
- [ ] JWT_SECRET generated (minimum 64 characters)
- [ ] Database authentication enabled
- [ ] Rate limiting configured
- [ ] CORS properly configured
- [ ] Environment variables secured
- [ ] File upload size limits set
- [ ] Input validation enabled on all endpoints

### 3. Database Setup
- [ ] MongoDB production instance configured
- [ ] Database indexes created
- [ ] Initial admin user created
- [ ] Default roles and permissions initialized
- [ ] Backup strategy implemented
- [ ] Connection pooling configured

### 4. Performance Optimization
- [ ] Database query optimization
- [ ] API response caching implemented
- [ ] Static file serving optimized
- [ ] Image compression enabled
- [ ] CDN configured (optional)

### 5. Monitoring & Logging
- [ ] System health monitoring enabled
- [ ] Error tracking configured
- [ ] Performance monitoring enabled
- [ ] Log rotation configured
- [ ] Backup verification automated

## 🔧 Environment Variables

Create a `.env` file with the following variables:

```bash
# Server Configuration
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://yourdomain.com

# Database
MONGODB_URI=mongodb://username:password@localhost:27017/school_management

# JWT Configuration
JWT_SECRET=your-super-secure-jwt-secret-minimum-64-characters
JWT_EXPIRES_IN=24h
REFRESH_TOKEN_EXPIRES_IN=7d

# Email Configuration (Optional)
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=noreply@yourdomain.com
EMAIL_PASS=your-email-password
EMAIL_FROM=noreply@yourdomain.com

# File Storage Configuration
UPLOAD_MAX_SIZE=10485760
ALLOWED_FILE_TYPES=jpg,jpeg,png,pdf,doc,docx,xls,xlsx

# Redis Configuration (Optional)
REDIS_URL=redis://localhost:6379

# Cloud Storage (Optional)
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-west-2
AWS_S3_BUCKET=your-s3-bucket

# Backup Configuration
BACKUP_SCHEDULE=0 2 * * *
BACKUP_RETENTION_DAYS=30
```

## 🚀 Deployment Steps

### 1. Server Preparation

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install MongoDB 6.0+
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org

# Install PM2 for process management
sudo npm install -g pm2

# Install Nginx for reverse proxy
sudo apt-get install -y nginx
```

### 2. Application Deployment

```bash
# Clone repository
git clone https://github.com/yourusername/school-management-system.git
cd school-management-system

# Install backend dependencies
cd backend
npm ci --production
cd ..

# Install frontend dependencies
cd frontend
npm ci --production
npm run build
cd ..

# Install mobile app dependencies
cd mobile/SchoolManagementApp
npm ci --production
cd ../..
```

### 3. Database Initialization

```bash
# Start MongoDB service
sudo systemctl start mongod
sudo systemctl enable mongod

# Connect to MongoDB and create admin user
mongosh
use admin
db.createUser({
  user: "admin",
  pwd: "your-secure-password",
  roles: ["root"]
})

# Create application database
use school_management
db.createUser({
  user: "app_user",
  pwd: "your-app-password",
  roles: ["readWrite"]
})

# Initialize default data
cd backend
node src/utils/initializeDefaultData.js
```

### 4. System Health Check

```bash
# Run comprehensive health check
cd backend
node src/utils/systemHealthCheck.js
```

### 5. Process Management with PM2

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: 'school-management-backend',
      script: 'src/simple-server.js',
      cwd: './backend',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 5000
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      max_memory_restart: '1G'
    }
  ]
};
```

Start the application:

```bash
# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 startup script
pm2 startup
```

### 6. Nginx Configuration

Create `/etc/nginx/sites-available/school-management`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;

    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # File uploads
    location /uploads {
        alias /path/to/your/app/backend/uploads;
        expires 1M;
        access_log off;
        add_header Cache-Control "public, immutable";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types
        application/atom+xml
        application/javascript
        application/json
        application/rss+xml
        application/vnd.ms-fontobject
        application/x-font-ttf
        application/x-web-app-manifest+json
        application/xhtml+xml
        application/xml
        font/opentype
        image/svg+xml
        image/x-icon
        text/css
        text/plain
        text/x-component;
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/school-management /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 📊 Monitoring & Maintenance

### 1. Health Monitoring

Create a cron job for regular health checks:

```bash
# Edit crontab
crontab -e

# Add health check every 5 minutes
*/5 * * * * /usr/bin/node /path/to/your/app/backend/src/utils/systemHealthCheck.js >> /var/log/health-check.log 2>&1
```

### 2. Log Rotation

Configure log rotation in `/etc/logrotate.d/school-management`:

```
/path/to/your/app/backend/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        pm2 reloadLogs
    endscript
}
```

### 3. Automated Backups

Create backup script `/path/to/your/app/scripts/backup.sh`:

```bash
#!/bin/bash

BACKUP_DIR="/path/to/backups"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="school_management"

# Create backup directory
mkdir -p $BACKUP_DIR

# MongoDB backup
mongodump --db $DB_NAME --out $BACKUP_DIR/mongodb_$DATE

# Compress backup
tar -czf $BACKUP_DIR/backup_$DATE.tar.gz $BACKUP_DIR/mongodb_$DATE

# Remove uncompressed files
rm -rf $BACKUP_DIR/mongodb_$DATE

# Remove backups older than 30 days
find $BACKUP_DIR -name "backup_*.tar.gz" -mtime +30 -delete

echo "Backup completed: backup_$DATE.tar.gz"
```

Add to crontab:

```bash
# Daily backup at 2 AM
0 2 * * * /path/to/your/app/scripts/backup.sh >> /var/log/backup.log 2>&1
```

## 🔒 Security Best Practices

### 1. Firewall Configuration

```bash
# Install UFW
sudo apt-get install ufw

# Configure firewall rules
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable
```

### 2. MongoDB Security

```bash
# Edit MongoDB configuration
sudo nano /etc/mongod.conf

# Enable authentication
security:
  authorization: enabled

# Bind to localhost only (if not using remote connections)
net:
  bindIp: 127.0.0.1
```

### 3. Regular Security Updates

```bash
# Create update script
sudo crontab -e

# Add weekly security updates
0 3 * * 0 apt-get update && apt-get -y upgrade && pm2 restart all
```

## 📱 Mobile App Deployment

### 1. Android Deployment

```bash
cd mobile/SchoolManagementApp

# Build APK
npx react-native build-android --mode=release

# Generate signed APK
cd android
./gradlew assembleRelease
```

### 2. iOS Deployment

```bash
cd mobile/SchoolManagementApp

# Install CocoaPods dependencies
cd ios && pod install && cd ..

# Build for production
npx react-native build-ios --mode=Release
```

## 🚨 Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Check MongoDB service status
   - Verify connection string
   - Check network connectivity

2. **Permission Errors**
   - Verify file permissions
   - Check user ownership
   - Ensure directory access

3. **Memory Issues**
   - Monitor PM2 processes
   - Check system resources
   - Optimize database queries

4. **SSL Certificate Issues**
   - Verify certificate validity
   - Check Nginx configuration
   - Ensure proper certificate chain

### Performance Optimization

1. **Database Optimization**
   - Add appropriate indexes
   - Optimize slow queries
   - Implement connection pooling

2. **API Performance**
   - Enable response compression
   - Implement caching strategies
   - Optimize image processing

3. **Frontend Optimization**
   - Enable browser caching
   - Minimize bundle sizes
   - Implement lazy loading

## 📞 Support & Maintenance

### Regular Maintenance Tasks

- [ ] Weekly system health checks
- [ ] Monthly security updates
- [ ] Quarterly performance reviews
- [ ] Semi-annual backup restoration tests
- [ ] Annual security audits

### Monitoring Alerts

Set up alerts for:
- High memory usage (>80%)
- Database connection failures
- API response time >2s
- Failed backup operations
- Security incidents

### Contact Information

For technical support and maintenance:
- System Administrator: admin@yourdomain.com
- Development Team: dev@yourdomain.com
- Emergency Contact: +1-XXX-XXX-XXXX

---

## 📜 License & Compliance

Ensure compliance with:
- Data protection regulations (GDPR, CCPA)
- Educational data privacy laws (FERPA)
- Local privacy and security requirements
- Accessibility standards (WCAG 2.1)

---

**Last Updated**: January 2025
**Version**: 1.0.0