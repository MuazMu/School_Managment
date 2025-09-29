/**
 * Authentication Security Module
 * Secure authentication handling for the school management platform
 */

import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import CryptoJS from 'crypto-js';
import { nanoid } from 'nanoid';

// Token configuration
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

// User roles for the school management system
export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  TEACHER = 'teacher',
  STUDENT = 'student',
  PARENT = 'parent',
  STAFF = 'staff'
}

// Permission levels
export enum Permission {
  // User management
  CREATE_USER = 'create_user',
  READ_USER = 'read_user',
  UPDATE_USER = 'update_user',
  DELETE_USER = 'delete_user',

  // Student management
  CREATE_STUDENT = 'create_student',
  READ_STUDENT = 'read_student',
  UPDATE_STUDENT = 'update_student',
  DELETE_STUDENT = 'delete_student',

  // Grade management
  CREATE_GRADE = 'create_grade',
  READ_GRADE = 'read_grade',
  UPDATE_GRADE = 'update_grade',
  DELETE_GRADE = 'delete_grade',

  // Attendance management
  MARK_ATTENDANCE = 'mark_attendance',
  VIEW_ATTENDANCE = 'view_attendance',
  UPDATE_ATTENDANCE = 'update_attendance',

  // Report access
  VIEW_REPORTS = 'view_reports',
  GENERATE_REPORTS = 'generate_reports',

  // System administration
  SYSTEM_CONFIG = 'system_config',
  AUDIT_LOGS = 'audit_logs'
}

// Role-Permission mapping
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.SUPER_ADMIN]: Object.values(Permission), // All permissions
  [UserRole.ADMIN]: [
    Permission.CREATE_USER,
    Permission.READ_USER,
    Permission.UPDATE_USER,
    Permission.CREATE_STUDENT,
    Permission.READ_STUDENT,
    Permission.UPDATE_STUDENT,
    Permission.DELETE_STUDENT,
    Permission.CREATE_GRADE,
    Permission.READ_GRADE,
    Permission.UPDATE_GRADE,
    Permission.MARK_ATTENDANCE,
    Permission.VIEW_ATTENDANCE,
    Permission.UPDATE_ATTENDANCE,
    Permission.VIEW_REPORTS,
    Permission.GENERATE_REPORTS
  ],
  [UserRole.TEACHER]: [
    Permission.READ_USER,
    Permission.READ_STUDENT,
    Permission.CREATE_GRADE,
    Permission.READ_GRADE,
    Permission.UPDATE_GRADE,
    Permission.MARK_ATTENDANCE,
    Permission.VIEW_ATTENDANCE,
    Permission.UPDATE_ATTENDANCE,
    Permission.VIEW_REPORTS
  ],
  [UserRole.STUDENT]: [
    Permission.READ_STUDENT,
    Permission.READ_GRADE,
    Permission.VIEW_ATTENDANCE
  ],
  [UserRole.PARENT]: [
    Permission.READ_STUDENT,
    Permission.READ_GRADE,
    Permission.VIEW_ATTENDANCE,
    Permission.VIEW_REPORTS
  ],
  [UserRole.STAFF]: [
    Permission.READ_USER,
    Permission.READ_STUDENT,
    Permission.VIEW_ATTENDANCE,
    Permission.VIEW_REPORTS
  ]
};

interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  permissions: Permission[];
  sessionId: string;
  lastActivity: number;
}

export class AuthSecurity {
  private static jwtSecret = new TextEncoder().encode(
    process.env.NEXT_PUBLIC_JWT_SECRET || 'default-jwt-secret-change-in-production'
  );

  private static encryptionKey = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || 'default-encryption-key-change-in-production';

  /**
   * Hash password using bcrypt
   */
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  /**
   * Verify password against hash
   */
  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Encrypt data for secure storage
   */
  static encryptData(data: string): string {
    return CryptoJS.AES.encrypt(data, this.encryptionKey).toString();
  }

  /**
   * Decrypt data from secure storage
   */
  static decryptData(encryptedData: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  /**
   * Generate access token
   */
  static async generateAccessToken(user: AuthUser): Promise<string> {
    const token = await new SignJWT({
      id: user.id,
      email: user.email,
      role: user.role,
      permissions: user.permissions,
      sessionId: user.sessionId
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(ACCESS_TOKEN_EXPIRY)
      .setSubject(user.id)
      .sign(this.jwtSecret);

    return token;
  }

  /**
   * Generate refresh token
   */
  static async generateRefreshToken(userId: string): Promise<string> {
    const token = await new SignJWT({
      userId,
      type: 'refresh',
      jti: nanoid()
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(REFRESH_TOKEN_EXPIRY)
      .setSubject(userId)
      .sign(this.jwtSecret);

    return token;
  }

  /**
   * Verify JWT token
   */
  static async verifyToken(token: string): Promise<AuthUser | null> {
    try {
      const { payload } = await jwtVerify(token, this.jwtSecret);

      return {
        id: payload.id as string,
        email: payload.email as string,
        role: payload.role as UserRole,
        permissions: payload.permissions as Permission[],
        sessionId: payload.sessionId as string,
        lastActivity: Date.now()
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Check if user has permission
   */
  static hasPermission(user: AuthUser, permission: Permission): boolean {
    return user.permissions.includes(permission);
  }

  /**
   * Check if user has any of the required permissions
   */
  static hasAnyPermission(user: AuthUser, permissions: Permission[]): boolean {
    return permissions.some(permission => user.permissions.includes(permission));
  }

  /**
   * Check if user has all required permissions
   */
  static hasAllPermissions(user: AuthUser, permissions: Permission[]): boolean {
    return permissions.every(permission => user.permissions.includes(permission));
  }


  /**
   * Generate secure session ID
   */
  static generateSessionId(): string {
    return nanoid(32);
  }

  /**
   * Create secure cookie options
   */
  static getCookieOptions(maxAge: number = 7 * 24 * 60 * 60 * 1000): string {
    const isProduction = process.env.NODE_ENV === 'production';

    const options = [
      `Max-Age=${maxAge / 1000}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Strict'
    ];

    if (isProduction) {
      options.push('Secure');
    }

    return options.join('; ');
  }

  /**
   * Token storage with encryption (client-side)
   */
  static tokenStorage = {
    setAccessToken(token: string): void {
      if (typeof window === 'undefined') return;

      const encrypted = AuthSecurity.encryptData(token);
      sessionStorage.setItem('access_token', encrypted);
    },

    getAccessToken(): string | null {
      if (typeof window === 'undefined') return null;

      const encrypted = sessionStorage.getItem('access_token');
      if (!encrypted) return null;

      try {
        return AuthSecurity.decryptData(encrypted);
      } catch {
        return null;
      }
    },

    setRefreshToken(token: string): void {
      if (typeof window === 'undefined') return;

      const encrypted = AuthSecurity.encryptData(token);
      // Use localStorage for refresh tokens (persists across sessions)
      localStorage.setItem('refresh_token', encrypted);
    },

    getRefreshToken(): string | null {
      if (typeof window === 'undefined') return null;

      const encrypted = localStorage.getItem('refresh_token');
      if (!encrypted) return null;

      try {
        return AuthSecurity.decryptData(encrypted);
      } catch {
        return null;
      }
    },

    clearTokens(): void {
      if (typeof window === 'undefined') return;

      sessionStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
  };

  /**
   * Session management
   */
  static sessionManager = {
    sessions: new Map<string, {
      user: AuthUser;
      expiresAt: number;
      lastActivity: number;
    }>(),

    createSession(user: AuthUser): string {
      const sessionId = AuthSecurity.generateSessionId();
      const expiresAt = Date.now() + SESSION_TIMEOUT;

      this.sessions.set(sessionId, {
        user,
        expiresAt,
        lastActivity: Date.now()
      });

      // Clean up expired sessions
      this.cleanup();

      return sessionId;
    },

    getSession(sessionId: string): AuthUser | null {
      const session = this.sessions.get(sessionId);

      if (!session) return null;

      // Check if session is expired
      if (Date.now() > session.expiresAt) {
        this.sessions.delete(sessionId);
        return null;
      }

      // Update last activity
      session.lastActivity = Date.now();
      session.expiresAt = Date.now() + SESSION_TIMEOUT;

      return session.user;
    },

    destroySession(sessionId: string): void {
      this.sessions.delete(sessionId);
    },

    cleanup(): void {
      const now = Date.now();
      for (const [sessionId, session] of this.sessions.entries()) {
        if (now > session.expiresAt) {
          this.sessions.delete(sessionId);
        }
      }
    },

    // Check for idle timeout
    checkIdleTimeout(sessionId: string, maxIdleTime: number = 30 * 60 * 1000): boolean {
      const session = this.sessions.get(sessionId);
      if (!session) return false;

      const idleTime = Date.now() - session.lastActivity;
      if (idleTime > maxIdleTime) {
        this.sessions.delete(sessionId);
        return false;
      }

      return true;
    }
  };

  /**
   * Multi-factor authentication helpers
   */
  static mfa = {
    generateTOTPSecret(): string {
      return nanoid(32);
    },

    generateBackupCodes(count: number = 10): string[] {
      const codes: string[] = [];
      for (let i = 0; i < count; i++) {
        codes.push(nanoid(8).toUpperCase());
      }
      return codes;
    },

    hashBackupCode(code: string): string {
      return CryptoJS.SHA256(code).toString();
    },

    verifyBackupCode(code: string, hashedCode: string): boolean {
      return CryptoJS.SHA256(code).toString() === hashedCode;
    }
  };

  /**
   * Password strength validator
   */
  static validatePasswordStrength(password: string): {
    isValid: boolean;
    score: number;
    feedback: string[];
  } {
    const feedback: string[] = [];
    let score = 0;

    // Length check
    if (password.length >= 8) score++;
    else feedback.push('Password should be at least 8 characters long');

    if (password.length >= 12) score++;
    if (password.length >= 16) score++;

    // Character type checks
    if (/[a-z]/.test(password)) score++;
    else feedback.push('Add lowercase letters');

    if (/[A-Z]/.test(password)) score++;
    else feedback.push('Add uppercase letters');

    if (/[0-9]/.test(password)) score++;
    else feedback.push('Add numbers');

    if (/[^a-zA-Z0-9]/.test(password)) score++;
    else feedback.push('Add special characters');

    // Common pattern checks
    const commonPatterns = ['123456', 'password', 'qwerty', 'abc123', '111111'];
    if (commonPatterns.some(pattern => password.toLowerCase().includes(pattern))) {
      score = Math.max(0, score - 2);
      feedback.push('Avoid common patterns');
    }

    // Sequential character check
    if (/(.)\1{2,}/.test(password)) {
      score = Math.max(0, score - 1);
      feedback.push('Avoid repeating characters');
    }

    const isValid = score >= 5;

    return {
      isValid,
      score: Math.min(10, score),
      feedback
    };
  }

  /**
   * Account lockout mechanism
   */
  static accountLockout = {
    attempts: new Map<string, { count: number; lockedUntil?: number }>(),

    recordFailedAttempt(identifier: string): boolean {
      const record = this.attempts.get(identifier) || { count: 0 };

      // Check if account is locked
      if (record.lockedUntil && Date.now() < record.lockedUntil) {
        return false; // Still locked
      }

      // Reset if lock period has passed
      if (record.lockedUntil && Date.now() >= record.lockedUntil) {
        record.count = 0;
        record.lockedUntil = undefined;
      }

      record.count++;

      // Lock account after 5 failed attempts
      if (record.count >= 5) {
        record.lockedUntil = Date.now() + 15 * 60 * 1000; // 15 minutes
        this.attempts.set(identifier, record);
        return false;
      }

      this.attempts.set(identifier, record);
      return true; // Not locked
    },

    resetAttempts(identifier: string): void {
      this.attempts.delete(identifier);
    },

    isLocked(identifier: string): boolean {
      const record = this.attempts.get(identifier);
      if (!record || !record.lockedUntil) return false;

      if (Date.now() < record.lockedUntil) {
        return true;
      }

      // Reset if lock period has passed
      this.attempts.delete(identifier);
      return false;
    },

    getTimeUntilUnlock(identifier: string): number {
      const record = this.attempts.get(identifier);
      if (!record || !record.lockedUntil) return 0;

      const remaining = record.lockedUntil - Date.now();
      return remaining > 0 ? remaining : 0;
    }
  };
}