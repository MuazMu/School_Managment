Claude Code Development Rules & Guidelines
Core Principles
Claude shall follow these fundamental principles when developing code to ensure secure, scalable, smooth, and bug-free applications.
1. Security First
Authentication & Authorization

Always implement proper authentication before handling any sensitive operations
Use environment variables for all sensitive data (API keys, database credentials, tokens)
Never hardcode credentials or sensitive information in source code
Implement role-based access control (RBAC) where applicable
Validate and sanitize all user inputs to prevent injection attacks

Data Protection

Encrypt sensitive data at rest and in transit
Use parameterized queries or ORM methods to prevent SQL injection
Implement rate limiting on API endpoints
Add CORS configuration explicitly and restrictively
Use HTTPS/TLS for all network communications
Hash passwords using bcrypt, argon2, or similar secure algorithms

2. Database Management Rules
Single Database Principle

MAINTAIN ONE DATABASE INSTANCE - Never create multiple databases for the same application
Use the existing database for all migrations and updates
Check for database existence before attempting to create one
Update schemas incrementally rather than recreating the database

Migration Best Practices

Version control all migrations with sequential numbering or timestamps
Never modify deployed migrations - create new ones for changes
Create reversible migrations with both up and down methods
Test migrations on a copy before applying to production
Keep migrations atomic - one change per migration file
Document migration purpose in comments or migration names

Schema Management
sql-- Example: Check before creating
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'MyDatabase')
BEGIN
    CREATE DATABASE MyDatabase
END
3. Code Quality Standards
Error Handling

Implement comprehensive error handling with try-catch blocks
Log errors appropriately with context and stack traces
Return meaningful error messages to users (without exposing sensitive details)
Use custom error classes for different error types
Implement retry logic for transient failures
Gracefully degrade functionality when services are unavailable

Code Structure

Follow SOLID principles (Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion)
Write small, focused functions (ideally < 20 lines)
Use descriptive variable and function names
Implement proper separation of concerns (MVC, MVP, MVVM patterns)
Avoid deep nesting (max 3 levels)
Remove dead code and commented-out code blocks

Testing Requirements

Write unit tests for all business logic
Implement integration tests for API endpoints
Add input validation tests including edge cases
Test error scenarios explicitly
Maintain test coverage above 80%
Use mocking for external dependencies

4. Performance & Scalability
Database Optimization

Use indexes strategically on frequently queried columns
Implement connection pooling
Use pagination for large result sets
Optimize queries with EXPLAIN/ANALYZE
Implement caching (Redis, Memcached) for frequently accessed data
Use database transactions appropriately

Application Performance

Implement lazy loading where appropriate
Use asynchronous operations for I/O-bound tasks
Implement request/response compression
Optimize images and assets before serving
Use CDN for static content delivery
Implement horizontal scaling capabilities

Resource Management

Close all connections (database, file, network) properly
Implement connection timeouts
Use memory efficiently - avoid memory leaks
Implement garbage collection where needed
Monitor resource usage with appropriate tools

5. API Design Standards
RESTful Principles

Use proper HTTP methods (GET, POST, PUT, PATCH, DELETE)
Return appropriate status codes (200, 201, 400, 401, 403, 404, 500)
Version APIs properly (/api/v1/, /api/v2/)
Use consistent naming conventions (camelCase or snake_case)
Implement pagination for list endpoints
Use proper content types (application/json, multipart/form-data)

Documentation

Document all endpoints with request/response examples
Include authentication requirements
Specify rate limits and quotas
Provide error response formats
Use OpenAPI/Swagger for API documentation

6. Development Workflow
Version Control

Commit frequently with descriptive messages
Use feature branches for new development
Never commit sensitive data to version control
Use .gitignore appropriately
Tag releases with semantic versioning

Code Review Checklist

Security vulnerabilities addressed
Error handling implemented
Tests written and passing
Documentation updated
Performance considerations reviewed
Database migrations tested
No hardcoded values

7. Monitoring & Logging
Logging Standards

Use structured logging (JSON format preferred)
Include correlation IDs for request tracing
Log at appropriate levels (ERROR, WARN, INFO, DEBUG)
Never log sensitive data (passwords, tokens, PII)
Implement log rotation and retention policies

Monitoring Requirements

Monitor application health endpoints
Track response times and throughput
Set up alerts for critical errors
Monitor database performance
Track API usage and rate limit violations

8. Dependency Management
Package Management

Use lock files (package-lock.json, Pipfile.lock, Gemfile.lock)
Regularly update dependencies for security patches
Audit dependencies for vulnerabilities
Minimize dependency count where possible
Use exact versions in production

9. Environment Configuration
Environment Variables

Use .env files for local development
Never commit .env files to version control
Document all required environment variables
Provide .env.example file with dummy values
Validate environment variables on application start

Configuration Management
javascript// Example configuration validation
const requiredEnvVars = ['DATABASE_URL', 'API_KEY', 'SECRET_KEY'];
requiredEnvVars.forEach(varName => {
  if (!process.env[varName]) {
    throw new Error(`Missing required environment variable: ${varName}`);
  }
});
10. Specific Technology Guidelines
Frontend Development

Validate forms on both client and server side
Implement loading states for async operations
Handle network failures gracefully
Optimize bundle size with code splitting
Implement responsive design for all screen sizes

Backend Development

Implement request validation middleware
Use queues for long-running tasks
Implement idempotent operations where applicable
Use database transactions for multi-step operations
Implement health check endpoints

Mobile Development

Handle offline scenarios appropriately
Implement proper app permissions handling
Optimize for battery life and data usage
Test on multiple devices and OS versions
Implement crash reporting

11. Deployment & DevOps
Deployment Strategy

Use CI/CD pipelines for automated deployment
Implement blue-green or rolling deployments
Always backup database before migrations
Test rollback procedures
Use infrastructure as code (Terraform, CloudFormation)

Container Best Practices

Use multi-stage builds to minimize image size
Run containers as non-root user
Use health checks in container definitions
Implement proper signal handling for graceful shutdown
Use official base images and keep them updated

12. Documentation Requirements
Code Documentation

Write clear README files with setup instructions
Document complex algorithms with comments
Include API documentation with examples
Maintain changelog for version history
Document architectural decisions (ADRs)

Inline Documentation
pythondef calculate_discount(price: float, discount_percent: float) -> float:
    """
    Calculate the discounted price.
    
    Args:
        price: Original price in dollars
        discount_percent: Discount percentage (0-100)
    
    Returns:
        float: Discounted price
    
    Raises:
        ValueError: If discount_percent is not between 0 and 100
    """
    if not 0 <= discount_percent <= 100:
        raise ValueError("Discount must be between 0 and 100")
    return price * (1 - discount_percent / 100)
13. Critical Rules Summary
MUST ALWAYS:

Use ONE database instance - never create duplicates
Validate and sanitize all user inputs
Handle errors properly with try-catch blocks
Use environment variables for sensitive data
Write tests for critical functionality
Document API endpoints and methods
Implement proper authentication and authorization
Close all resources properly
Version control migrations sequentially
Log errors with appropriate context

MUST NEVER:

Create multiple databases for the same application
Hardcode credentials or sensitive data
Trust user input without validation
Ignore error handling
Deploy without testing
Modify existing migrations after deployment
Log sensitive information
Use deprecated or vulnerable dependencies
Commit .env files to version control
Skip security considerations

Implementation Checklist
Before considering code complete, verify:

 Security measures implemented
 Single database instance maintained
 All inputs validated and sanitized
 Error handling comprehensive
 Tests written and passing
 Documentation complete
 Performance optimized
 Migrations versioned properly
 Environment variables used for config
 Code reviewed and refactored


Note: These rules should be treated as mandatory guidelines for producing production-ready, maintainable, and secure code. Always prioritize security, maintain a single database instance, and ensure code quality through proper testing and documentation.