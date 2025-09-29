/**
 * Input Validator Module - Comprehensive Input Validation
 * Provides validation for various input types with security focus
 */

import validator from 'validator';
import { z } from 'zod';

// Common validation schemas
export const ValidationSchemas = {
  // User authentication schemas
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .max(255, 'Email is too long')
    .transform(val => val.toLowerCase().trim()),

  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),

  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username is too long')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens'),

  // Personal information schemas
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name is too long')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name can only contain letters, spaces, hyphens, and apostrophes'),

  phone: z.string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
    .optional(),

  dateOfBirth: z.string()
    .refine(val => {
      const date = new Date(val);
      const now = new Date();
      const age = now.getFullYear() - date.getFullYear();
      return age >= 0 && age <= 120;
    }, 'Invalid date of birth'),

  // Address schemas
  address: z.object({
    street: z.string().min(1).max(200),
    city: z.string().min(1).max(100),
    state: z.string().min(2).max(100),
    zipCode: z.string().regex(/^\d{5}(-\d{4})?$/, 'Invalid ZIP code'),
    country: z.string().min(2).max(100)
  }),

  // File upload schema
  file: z.object({
    name: z.string().max(255),
    size: z.number().max(10 * 1024 * 1024, 'File size must be less than 10MB'),
    type: z.string().regex(/^(image\/(jpeg|png|gif|webp)|application\/pdf|text\/plain)$/, 'Invalid file type')
  }),

  // URL schema
  url: z.string()
    .url('Invalid URL format')
    .refine(val => {
      try {
        const url = new URL(val);
        return ['http:', 'https:'].includes(url.protocol);
      } catch {
        return false;
      }
    }, 'Only HTTP and HTTPS URLs are allowed'),

  // Numeric schemas
  grade: z.number()
    .min(0, 'Grade cannot be negative')
    .max(100, 'Grade cannot exceed 100'),

  studentId: z.string()
    .regex(/^[A-Z]{2}\d{8}$/, 'Invalid student ID format'),

  // Text content schemas
  message: z.string()
    .min(1, 'Message is required')
    .max(1000, 'Message is too long'),

  comment: z.string()
    .min(1, 'Comment is required')
    .max(500, 'Comment is too long')
};

export class InputValidator {
  /**
   * Validate email address
   */
  static validateEmail(email: string): { isValid: boolean; error?: string } {
    try {
      ValidationSchemas.email.parse(email);
      return { isValid: true };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return { isValid: false, error: error.errors[0]?.message };
      }
      return { isValid: false, error: 'Invalid email' };
    }
  }

  /**
   * Validate password strength
   */
  static validatePassword(password: string): { isValid: boolean; error?: string; strength?: 'weak' | 'medium' | 'strong' } {
    try {
      ValidationSchemas.password.parse(password);

      // Calculate password strength
      let strength: 'weak' | 'medium' | 'strong' = 'weak';
      if (password.length >= 12 && /[A-Z].*[A-Z]/.test(password) && /\d.*\d/.test(password)) {
        strength = 'strong';
      } else if (password.length >= 10) {
        strength = 'medium';
      }

      return { isValid: true, strength };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return { isValid: false, error: error.errors[0]?.message };
      }
      return { isValid: false, error: 'Invalid password' };
    }
  }

  /**
   * Validate URL
   */
  static validateURL(url: string): { isValid: boolean; error?: string } {
    try {
      ValidationSchemas.url.parse(url);

      // Additional security checks
      const parsedUrl = new URL(url);

      // Check for local/private IPs
      const hostname = parsedUrl.hostname;
      if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('10.')) {
        return { isValid: false, error: 'Local URLs are not allowed' };
      }

      return { isValid: true };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return { isValid: false, error: error.errors[0]?.message };
      }
      return { isValid: false, error: 'Invalid URL' };
    }
  }

  /**
   * Validate file upload
   */
  static validateFile(file: File, options?: {
    maxSize?: number;
    allowedTypes?: string[];
  }): { isValid: boolean; error?: string } {
    const maxSize = options?.maxSize || 10 * 1024 * 1024; // 10MB default
    const allowedTypes = options?.allowedTypes || [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'text/plain',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    // Check file size
    if (file.size > maxSize) {
      return { isValid: false, error: `File size must be less than ${maxSize / 1024 / 1024}MB` };
    }

    // Check file type
    if (!allowedTypes.includes(file.type)) {
      return { isValid: false, error: 'File type not allowed' };
    }

    // Check file name for dangerous patterns
    const fileName = file.name.toLowerCase();
    const dangerousExtensions = ['.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js', '.jar'];

    for (const ext of dangerousExtensions) {
      if (fileName.endsWith(ext)) {
        return { isValid: false, error: 'Potentially dangerous file type' };
      }
    }

    return { isValid: true };
  }

  /**
   * Validate credit card number (for payment forms)
   */
  static validateCreditCard(cardNumber: string): { isValid: boolean; error?: string; type?: string } {
    const cleaned = cardNumber.replace(/\s/g, '');

    if (!validator.isCreditCard(cleaned)) {
      return { isValid: false, error: 'Invalid credit card number' };
    }

    // Detect card type
    let type = 'unknown';
    if (/^4/.test(cleaned)) type = 'visa';
    else if (/^5[1-5]/.test(cleaned)) type = 'mastercard';
    else if (/^3[47]/.test(cleaned)) type = 'amex';
    else if (/^6(?:011|5)/.test(cleaned)) type = 'discover';

    return { isValid: true, type };
  }

  /**
   * Validate phone number
   */
  static validatePhone(phone: string, locale?: string): { isValid: boolean; error?: string } {
    const cleaned = phone.replace(/\D/g, '');

    if (cleaned.length < 10 || cleaned.length > 15) {
      return { isValid: false, error: 'Invalid phone number length' };
    }

    if (!validator.isMobilePhone(phone, locale as any || 'any')) {
      return { isValid: false, error: 'Invalid phone number format' };
    }

    return { isValid: true };
  }

  /**
   * Validate date input
   */
  static validateDate(date: string, options?: {
    minDate?: Date;
    maxDate?: Date;
    futureOnly?: boolean;
    pastOnly?: boolean;
  }): { isValid: boolean; error?: string } {
    if (!validator.isDate(date)) {
      return { isValid: false, error: 'Invalid date format' };
    }

    const inputDate = new Date(date);
    const now = new Date();

    if (options?.futureOnly && inputDate <= now) {
      return { isValid: false, error: 'Date must be in the future' };
    }

    if (options?.pastOnly && inputDate >= now) {
      return { isValid: false, error: 'Date must be in the past' };
    }

    if (options?.minDate && inputDate < options.minDate) {
      return { isValid: false, error: `Date must be after ${options.minDate.toLocaleDateString()}` };
    }

    if (options?.maxDate && inputDate > options.maxDate) {
      return { isValid: false, error: `Date must be before ${options.maxDate.toLocaleDateString()}` };
    }

    return { isValid: true };
  }

  /**
   * Validate numeric input
   */
  static validateNumber(value: string, options?: {
    min?: number;
    max?: number;
    integer?: boolean;
    positive?: boolean;
  }): { isValid: boolean; error?: string } {
    if (!validator.isNumeric(value, { no_symbols: false })) {
      return { isValid: false, error: 'Must be a number' };
    }

    const num = parseFloat(value);

    if (options?.integer && !Number.isInteger(num)) {
      return { isValid: false, error: 'Must be an integer' };
    }

    if (options?.positive && num <= 0) {
      return { isValid: false, error: 'Must be a positive number' };
    }

    if (options?.min !== undefined && num < options.min) {
      return { isValid: false, error: `Must be at least ${options.min}` };
    }

    if (options?.max !== undefined && num > options.max) {
      return { isValid: false, error: `Must be at most ${options.max}` };
    }

    return { isValid: true };
  }

  /**
   * Validate alphanumeric input
   */
  static validateAlphanumeric(value: string, options?: {
    allowSpaces?: boolean;
    allowDashes?: boolean;
    allowUnderscores?: boolean;
  }): { isValid: boolean; error?: string } {
    let pattern = '^[a-zA-Z0-9';

    if (options?.allowSpaces) pattern += '\\s';
    if (options?.allowDashes) pattern += '-';
    if (options?.allowUnderscores) pattern += '_';

    pattern += ']+$';

    const regex = new RegExp(pattern);

    if (!regex.test(value)) {
      return { isValid: false, error: 'Contains invalid characters' };
    }

    return { isValid: true };
  }

  /**
   * Validate JSON string
   */
  static validateJSON(jsonString: string): { isValid: boolean; error?: string; parsed?: any } {
    try {
      const parsed = JSON.parse(jsonString);
      return { isValid: true, parsed };
    } catch (error) {
      return { isValid: false, error: 'Invalid JSON format' };
    }
  }

  /**
   * Validate IP address
   */
  static validateIP(ip: string, version?: 4 | 6): { isValid: boolean; error?: string } {
    if (version === 4 && !validator.isIP(ip, 4)) {
      return { isValid: false, error: 'Invalid IPv4 address' };
    }

    if (version === 6 && !validator.isIP(ip, 6)) {
      return { isValid: false, error: 'Invalid IPv6 address' };
    }

    if (!version && !validator.isIP(ip)) {
      return { isValid: false, error: 'Invalid IP address' };
    }

    return { isValid: true };
  }

  /**
   * Validate MAC address
   */
  static validateMAC(mac: string): { isValid: boolean; error?: string } {
    if (!validator.isMACAddress(mac)) {
      return { isValid: false, error: 'Invalid MAC address' };
    }

    return { isValid: true };
  }

  /**
   * Custom validation with Zod schema
   */
  static validateWithSchema<T>(value: any, schema: z.ZodSchema<T>): {
    isValid: boolean;
    error?: string;
    data?: T;
    errors?: z.ZodIssue[];
  } {
    try {
      const data = schema.parse(value);
      return { isValid: true, data };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return {
          isValid: false,
          error: error.errors[0]?.message,
          errors: error.errors
        };
      }
      return { isValid: false, error: 'Validation failed' };
    }
  }

  /**
   * Batch validation for forms
   */
  static validateForm<T extends Record<string, any>>(
    data: T,
    schema: z.ZodSchema<T>
  ): {
    isValid: boolean;
    errors: Record<string, string>;
    validatedData?: T;
  } {
    try {
      const validatedData = schema.parse(data);
      return { isValid: true, errors: {}, validatedData };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach(err => {
          const path = err.path.join('.');
          if (!errors[path]) {
            errors[path] = err.message;
          }
        });
        return { isValid: false, errors };
      }
      return { isValid: false, errors: { _form: 'Validation failed' } };
    }
  }
}