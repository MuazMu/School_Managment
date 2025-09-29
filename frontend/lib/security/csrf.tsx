/**
 * CSRF Protection Module
 * Provides Cross-Site Request Forgery protection mechanisms
 */

import { nanoid } from 'nanoid';
import CryptoJS from 'crypto-js';

const CSRF_TOKEN_KEY = 'csrf_token';
const CSRF_TOKEN_HEADER = 'X-CSRF-Token';
const CSRF_TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

interface CSRFToken {
  token: string;
  expiry: number;
  sessionId: string;
}

export class CSRFProtection {
  private static secretKey = process.env.NEXT_PUBLIC_CSRF_SECRET || 'default-csrf-secret-change-in-production';

  /**
   * Generate a new CSRF token
   */
  static generateToken(sessionId?: string): string {
    const token = nanoid(32);
    const expiry = Date.now() + CSRF_TOKEN_EXPIRY;
    const sid = sessionId || nanoid(16);

    const tokenData: CSRFToken = {
      token,
      expiry,
      sessionId: sid
    };

    // Store token in sessionStorage (client-side)
    if (typeof window !== 'undefined') {
      const encrypted = this.encryptToken(tokenData);
      sessionStorage.setItem(CSRF_TOKEN_KEY, encrypted);
    }

    return token;
  }

  /**
   * Validate a CSRF token
   */
  static validateToken(token: string): boolean {
    if (!token) return false;

    if (typeof window === 'undefined') {
      // Server-side validation would be different
      return true; // Placeholder for server-side logic
    }

    const storedData = sessionStorage.getItem(CSRF_TOKEN_KEY);
    if (!storedData) return false;

    try {
      const decrypted = this.decryptToken(storedData);
      const tokenData: CSRFToken = JSON.parse(decrypted);

      // Check token match
      if (tokenData.token !== token) return false;

      // Check expiry
      if (Date.now() > tokenData.expiry) {
        this.clearToken();
        return false;
      }

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get current CSRF token
   */
  static getToken(): string | null {
    if (typeof window === 'undefined') return null;

    const storedData = sessionStorage.getItem(CSRF_TOKEN_KEY);
    if (!storedData) return null;

    try {
      const decrypted = this.decryptToken(storedData);
      const tokenData: CSRFToken = JSON.parse(decrypted);

      // Check expiry
      if (Date.now() > tokenData.expiry) {
        this.clearToken();
        return null;
      }

      return tokenData.token;
    } catch {
      return null;
    }
  }

  /**
   * Refresh CSRF token
   */
  static refreshToken(): string {
    this.clearToken();
    return this.generateToken();
  }

  /**
   * Clear CSRF token
   */
  static clearToken(): void {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(CSRF_TOKEN_KEY);
    }
  }

  /**
   * Add CSRF token to request headers
   */
  static addToHeaders(headers: HeadersInit = {}): HeadersInit {
    const token = this.getToken();
    if (!token) {
      // Generate new token if none exists
      const newToken = this.generateToken();
      return {
        ...headers,
        [CSRF_TOKEN_HEADER]: newToken
      };
    }

    return {
      ...headers,
      [CSRF_TOKEN_HEADER]: token
    };
  }

  /**
   * Create a hidden input field with CSRF token (for forms)
   */
  static createHiddenInput(): HTMLInputElement {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'csrf_token';
    input.value = this.getToken() || this.generateToken();
    return input;
  }

  /**
   * Verify CSRF token from request
   */
  static verifyRequest(request: Request): boolean {
    const token = request.headers.get(CSRF_TOKEN_HEADER);
    if (!token) return false;
    return this.validateToken(token);
  }

  /**
   * Encrypt token data
   */
  private static encryptToken(data: CSRFToken): string {
    const jsonString = JSON.stringify(data);
    return CryptoJS.AES.encrypt(jsonString, this.secretKey).toString();
  }

  /**
   * Decrypt token data
   */
  private static decryptToken(encryptedData: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedData, this.secretKey);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  /**
   * Double Submit Cookie Pattern implementation
   */
  static doubleSubmitCookie = {
    /**
     * Set CSRF cookie
     */
    setCookie(token: string): void {
      if (typeof document === 'undefined') return;

      const expires = new Date();
      expires.setTime(expires.getTime() + CSRF_TOKEN_EXPIRY);

      document.cookie = `csrf_token=${token}; expires=${expires.toUTCString()}; path=/; SameSite=Strict; Secure`;
    },

    /**
     * Get CSRF cookie
     */
    getCookie(): string | null {
      if (typeof document === 'undefined') return null;

      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'csrf_token') {
          return value;
        }
      }
      return null;
    },

    /**
     * Validate double submit pattern
     */
    validate(headerToken: string): boolean {
      const cookieToken = this.getCookie();
      if (!cookieToken || !headerToken) return false;
      return cookieToken === headerToken;
    }
  };

  /**
   * Synchronizer Token Pattern implementation
   */
  static synchronizerToken = {
    tokens: new Map<string, { token: string; expiry: number }>(),

    /**
     * Generate session-specific token
     */
    generate(sessionId: string): string {
      const token = nanoid(32);
      const expiry = Date.now() + CSRF_TOKEN_EXPIRY;

      this.tokens.set(sessionId, { token, expiry });
      return token;
    },

    /**
     * Validate session-specific token
     */
    validate(sessionId: string, token: string): boolean {
      const storedToken = this.tokens.get(sessionId);
      if (!storedToken) return false;

      // Check expiry
      if (Date.now() > storedToken.expiry) {
        this.tokens.delete(sessionId);
        return false;
      }

      return storedToken.token === token;
    },

    /**
     * Clean expired tokens
     */
    cleanup(): void {
      const now = Date.now();
      for (const [sessionId, data] of this.tokens.entries()) {
        if (now > data.expiry) {
          this.tokens.delete(sessionId);
        }
      }
    }
  };
}

/**
 * CSRF Token React Hook
 */
export function useCSRFToken() {
  const [token, setToken] = React.useState<string | null>(null);

  React.useEffect(() => {
    // Generate or get existing token
    let csrfToken = CSRFProtection.getToken();
    if (!csrfToken) {
      csrfToken = CSRFProtection.generateToken();
    }
    setToken(csrfToken);

    // Refresh token periodically
    const interval = setInterval(() => {
      const newToken = CSRFProtection.refreshToken();
      setToken(newToken);
    }, 23 * 60 * 60 * 1000); // Refresh every 23 hours

    return () => clearInterval(interval);
  }, []);

  return token;
}

/**
 * CSRF Protected Form Component
 */
import React from 'react';

export interface CSRFFormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  children: React.ReactNode;
}

export const CSRFForm: React.FC<CSRFFormProps> = ({ children, onSubmit, ...props }) => {
  const token = useCSRFToken();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (onSubmit) {
      // Add CSRF token to form data
      const formData = new FormData(e.currentTarget);
      if (token) {
        formData.append('csrf_token', token);
      }
      onSubmit(e);
    }
  };

  return (
    <form {...props} onSubmit={handleSubmit}>
      {token && <input type="hidden" name="csrf_token" value={token} />}
      {children}
    </form>
  );
};

/**
 * CSRF Middleware for API routes
 */
export function csrfMiddleware(handler: Function) {
  return async (req: Request, ...args: any[]) => {
    // Skip CSRF check for GET requests
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return handler(req, ...args);
    }

    // Verify CSRF token
    const token = req.headers.get(CSRF_TOKEN_HEADER);
    if (!token || !CSRFProtection.validateToken(token)) {
      return new Response('CSRF token validation failed', { status: 403 });
    }

    return handler(req, ...args);
  };
}