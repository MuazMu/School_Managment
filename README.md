# 🎓 EduManage - Comprehensive School Management Platform

A modern, multi-tenant school management system built with Next.js, Node.js, MongoDB, and React Native. Designed for educational institutions of all sizes.

## 🌟 Features

### 👥 Multi-Tenant Architecture
- **Organization Isolation**: Complete data separation between institutions
- **Branch Management**: Support for multiple campuses/branches
- **Scalable Infrastructure**: Built to handle thousands of organizations

### 🔐 Role-Based Access Control
- **Super Admin**: Platform-wide management
- **Admin**: Organization-level administration
- **Teacher**: Class and student management
- **Student**: Academic portal and resources
- **Parent**: Child monitoring and communication
- **Staff**: Administrative support functions

### 📚 Academic Management
- **Student Information System**: Complete student lifecycle management
- **Attendance Tracking**: Real-time attendance monitoring
- **Grade Management**: Comprehensive grading and reporting
- **Assignment System**: Digital homework and project management
- **Exam Scheduling**: Automated exam planning and notifications

### 💰 Financial Management
- **Fee Collection**: Automated fee calculation and collection
- **Payment Processing**: Multiple payment gateway integration
- **Financial Reporting**: Detailed financial analytics
- **Bulk Operations**: Mass payment imports and processing

### 📱 Multi-Platform Support
- **Web Application**: Responsive React/Next.js frontend
- **Mobile App**: React Native iOS/Android application
- **Progressive Web App**: Offline-capable web experience

### 🔄 Real-Time Features
- **Live Notifications**: Socket.IO powered real-time updates
- **Communication System**: In-app messaging and announcements
- **Activity Feeds**: Real-time academic and administrative updates

## 🏗️ Technology Stack

### Backend
- **Node.js**: Server runtime
- **Express.js**: Web framework
- **MongoDB**: Primary database
- **Mongoose**: ODM for MongoDB
- **Redis**: Caching and session management
- **Socket.IO**: Real-time communication
- **JWT**: Authentication and authorization
- **Multer**: File upload handling

### Frontend
- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Framer Motion**: Smooth animations
- **React Hook Form**: Form management
- **Zod**: Schema validation

### Mobile
- **React Native**: Cross-platform mobile development
- **Expo**: Development and deployment platform
- **Native Base**: UI component library
- **AsyncStorage**: Local data persistence

### Infrastructure
- **Docker**: Containerization
- **Docker Compose**: Multi-service orchestration
- **Nginx**: Reverse proxy and load balancing
- **PM2**: Process management

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- Redis (v6 or higher)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/spring-of-knowledge.git
   cd spring-of-knowledge
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Setup environment**
   ```bash
   npm run setup
   ```

4. **Start development servers**
   ```bash
   npm run dev
   ```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- API Documentation: http://localhost:5000/api/docs

### Using Docker

1. **Start with Docker Compose**
   ```bash
   npm run docker:up
   ```

2. **View logs**
   ```bash
   npm run docker:logs
   ```

3. **Stop services**
   ```bash
   npm run docker:down
   ```

## 📖 Demo Accounts

The system automatically creates demo accounts for testing:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@demo.com | Admin@123 |
| Teacher | teacher@demo.com | Teacher@123 |
| Student | student@demo.com | Student@123 |
| Parent | parent@demo.com | Parent@123 |

## 📁 Project Structure

```
spring-of-knowledge/
├── backend/                 # Node.js/Express API server
│   ├── src/
│   │   ├── models/         # MongoDB schemas
│   │   ├── routes/         # API endpoints
│   │   ├── middleware/     # Custom middleware
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Helper functions
│   │   └── database/       # Database configuration
│   ├── uploads/            # File uploads
│   └── logs/               # Application logs
├── frontend/               # Next.js web application
│   ├── app/                # App Router pages
│   ├── components/         # Reusable UI components
│   ├── lib/                # Utility libraries
│   └── public/             # Static assets
├── mobile/                 # React Native mobile app
│   └── SchoolManagementApp/
│       ├── src/
│       │   ├── screens/    # Mobile screens
│       │   ├── components/ # Mobile components
│       │   └── utils/      # Mobile utilities
│       └── assets/         # Mobile assets
├── scripts/                # Setup and utility scripts
├── docker/                 # Docker configuration
└── docs/                   # Documentation
```

## 🔧 Configuration

### Backend Configuration

Key environment variables in `backend/.env`:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/school_management
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret

# Email
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# File Uploads
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads
```

### Frontend Configuration

Key environment variables in `frontend/.env.local`:

```env
# API
NEXT_PUBLIC_API_URL=http://localhost:5000/api

# Features
NEXT_PUBLIC_ENABLE_DEMO_MODE=true
NEXT_PUBLIC_ENABLE_SOCKET_IO=true
NEXT_PUBLIC_ENABLE_PWA=true
```

## 📱 Mobile Development

### Starting the Mobile App

1. **Install Expo CLI**
   ```bash
   npm install -g @expo/cli
   ```

2. **Start the development server**
   ```bash
   npm run dev:mobile
   ```

3. **Run on device/simulator**
   - Install Expo Go app on your mobile device
   - Scan the QR code displayed in terminal
   - Or use iOS Simulator/Android Emulator

### Building for Production

```bash
cd mobile/SchoolManagementApp
expo build:android
expo build:ios
```

## 🧪 Testing

### Running Tests

```bash
# All tests
npm test

# Backend tests only
npm run test:backend

# Frontend tests only
npm run test:frontend
```

### Test Coverage

- Unit tests for business logic
- Integration tests for API endpoints
- Component tests for UI elements
- E2E tests for critical user flows

## 🔍 API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - Register new organization
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout

### Student Management

- `GET /api/students` - List students
- `POST /api/students` - Create student
- `GET /api/students/:id` - Get student details
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student

### Payment Management

- `GET /api/payments/dashboard` - Payment dashboard
- `POST /api/payments/record` - Record payment
- `GET /api/payments/history` - Payment history

For complete API documentation, visit: http://localhost:5000/api/docs

## 🚀 Deployment

### Production Deployment

1. **Build applications**
   ```bash
   npm run build
   ```

2. **Set production environment variables**
   ```bash
   NODE_ENV=production
   MONGODB_URI=your-production-mongodb-uri
   JWT_SECRET=your-production-jwt-secret
   ```

3. **Start production servers**
   ```bash
   npm start
   ```

### Docker Production

```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Environment-Specific Configurations

- **Development**: Local MongoDB, verbose logging
- **Staging**: Cloud MongoDB, moderate logging
- **Production**: Replica set MongoDB, minimal logging

## 📊 Monitoring and Analytics

### Health Monitoring

- Application health checks: `/health`
- Database connectivity monitoring
- Redis connectivity monitoring
- Real-time performance metrics

### Logging

- Structured JSON logging
- Error tracking and alerting
- User activity logging
- API request/response logging

## 🔒 Security Features

### Authentication & Authorization
- JWT-based authentication
- Role-based access control (RBAC)
- Session management
- Password encryption (bcrypt)

### Input Validation & Sanitization
- XSS protection
- SQL injection prevention
- Input sanitization
- File upload validation

### Rate Limiting & DDoS Protection
- API rate limiting
- Authentication attempt limiting
- Brute force protection

### Data Protection
- Data encryption at rest
- HTTPS enforcement
- CORS configuration
- Secure headers (Helmet.js)

## 🤝 Contributing

### Development Workflow

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Make changes and commit**
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. **Push to branch**
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open a Pull Request**

### Code Standards

- **ESLint**: Code linting
- **Prettier**: Code formatting
- **TypeScript**: Type safety
- **Conventional Commits**: Commit message format

### Testing Requirements

- All new features must include tests
- Maintain minimum 80% test coverage
- Integration tests for API endpoints
- Component tests for UI elements

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Support

### Documentation
- [API Documentation](http://localhost:5000/api/docs)
- [User Guide](docs/user-guide.md)
- [Developer Guide](docs/developer-guide.md)

### Community
- [GitHub Issues](https://github.com/yourusername/spring-of-knowledge/issues)
- [Discussions](https://github.com/yourusername/spring-of-knowledge/discussions)

### Commercial Support
For enterprise support and custom development, contact: support@edumanage.com

## 🗺️ Roadmap

### Version 1.1 (Next Release)
- [ ] Advanced reporting and analytics
- [ ] Mobile app offline synchronization
- [ ] Multi-language support
- [ ] Advanced notification system

### Version 1.2 (Future)
- [ ] AI-powered insights and recommendations
- [ ] Integration with popular LMS platforms
- [ ] Advanced scheduling algorithms
- [ ] Blockchain-based certificates

### Version 2.0 (Long-term)
- [ ] Microservices architecture
- [ ] GraphQL API
- [ ] Advanced AI tutoring system
- [ ] IoT device integration

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [Express.js](https://expressjs.com/) - Node.js web framework
- [MongoDB](https://www.mongodb.com/) - Document database
- [React Native](https://reactnative.dev/) - Mobile framework
- [Tailwind CSS](https://tailwindcss.com/) - CSS framework

---

**Built with ❤️ for the education community**