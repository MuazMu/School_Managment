/**
 * Sanitizer Module - XSS Prevention and Output Sanitization
 * Provides comprehensive sanitization for different contexts
 */

import DOMPurify from 'isomorphic-dompurify';
import escapeHtml from 'escape-html';
import he from 'he';
import validator from 'validator';

// Configure DOMPurify with strict settings
const configureDOMPurify = () => {
  // Allow only safe HTML tags
  const ALLOWED_TAGS = [
    'p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'blockquote', 'a', 'code', 'pre', 'span', 'div'
  ];

  const ALLOWED_ATTR = ['href', 'title', 'target', 'class', 'id'];

  return {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    SAFE_FOR_TEMPLATES: true,
    WHOLE_DOCUMENT: false,
    RETURN_DOM: false,
    RETURN_DOM_FRAGMENT: false,
    FORCE_BODY: true,
    SANITIZE_DOM: true,
    IN_PLACE: false,
    USE_PROFILES: false
  };
};

export class Sanitizer {
  /**
   * Sanitize HTML content to prevent XSS attacks
   * Use for rendering user-generated HTML content
   */
  static sanitizeHTML(dirty: string, options?: any): string {
    if (!dirty || typeof dirty !== 'string') {
      return '';
    }

    const config = options || configureDOMPurify();
    return DOMPurify.sanitize(dirty, config) as unknown as string;
  }

  /**
   * Escape HTML entities to prevent injection
   * Use for displaying user input as text
   */
  static escapeHTML(text: string): string {
    if (!text || typeof text !== 'string') {
      return '';
    }
    return escapeHtml(text);
  }

  /**
   * Decode HTML entities safely
   */
  static decodeHTML(text: string): string {
    if (!text || typeof text !== 'string') {
      return '';
    }
    return he.decode(text);
  }

  /**
   * Sanitize for JavaScript context (e.g., JSON in script tags)
   */
  static sanitizeForJS(data: any): string {
    const jsonString = JSON.stringify(data);
    // Escape script tags and HTML entities in JSON
    return jsonString
      .replace(/</g, '\\u003C')
      .replace(/>/g, '\\u003E')
      .replace(/&/g, '\\u0026')
      .replace(/'/g, '\\u0027')
      .replace(/"/g, '\\u0022');
  }

  /**
   * Sanitize URL to prevent javascript: and data: protocols
   */
  static sanitizeURL(url: string): string {
    if (!url || typeof url !== 'string') {
      return '';
    }

    // Remove whitespace and control characters
    const cleanUrl = url.trim().replace(/[\x00-\x1F\x7F]/g, '');

    // Check for dangerous protocols
    const dangerousProtocols = ['javascript:', 'data:', 'vbscript:', 'file:'];
    const lowerUrl = cleanUrl.toLowerCase();

    for (const protocol of dangerousProtocols) {
      if (lowerUrl.startsWith(protocol)) {
        return '';
      }
    }

    // Validate URL format
    if (!validator.isURL(cleanUrl, {
      require_protocol: false,
      require_valid_protocol: true,
      protocols: ['http', 'https'],
      allow_query_components: true,
      allow_fragments: true
    })) {
      // If not a valid URL, check if it's a relative path
      if (!cleanUrl.startsWith('/') && !cleanUrl.startsWith('#')) {
        return '';
      }
    }

    return cleanUrl;
  }

  /**
   * Sanitize CSS to prevent style-based attacks
   */
  static sanitizeCSS(css: string): string {
    if (!css || typeof css !== 'string') {
      return '';
    }

    // Remove dangerous CSS properties and values
    const dangerous = [
      'javascript:', 'expression', 'behavior', 'vbscript:',
      '-moz-binding', '@import', '@charset'
    ];

    let cleanCSS = css;
    dangerous.forEach(item => {
      const regex = new RegExp(item, 'gi');
      cleanCSS = cleanCSS.replace(regex, '');
    });

    return cleanCSS;
  }

  /**
   * Sanitize file names to prevent directory traversal
   */
  static sanitizeFileName(fileName: string): string {
    if (!fileName || typeof fileName !== 'string') {
      return '';
    }

    // Remove directory traversal attempts and special characters
    return fileName
      .replace(/\.\./g, '')
      .replace(/[\/\\]/g, '')
      .replace(/^\.+/, '')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 255); // Limit file name length
  }

  /**
   * Sanitize SQL input (basic protection, use parameterized queries in production)
   */
  static sanitizeSQL(input: string): string {
    if (!input || typeof input !== 'string') {
      return '';
    }

    // Basic SQL injection prevention (use parameterized queries instead)
    return input
      .replace(/'/g, "''")
      .replace(/;/g, '')
      .replace(/--/g, '')
      .replace(/\/\*/g, '')
      .replace(/\*\//g, '')
      .replace(/xp_/gi, '')
      .replace(/script/gi, '');
  }

  /**
   * Sanitize email addresses
   */
  static sanitizeEmail(email: string): string {
    if (!email || typeof email !== 'string') {
      return '';
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (!validator.isEmail(trimmedEmail)) {
      return '';
    }

    return validator.normalizeEmail(trimmedEmail) || '';
  }

  /**
   * Sanitize phone numbers
   */
  static sanitizePhone(phone: string): string {
    if (!phone || typeof phone !== 'string') {
      return '';
    }

    // Remove all non-digit characters except + for international
    return phone.replace(/[^\d+]/g, '').slice(0, 20);
  }

  /**
   * Sanitize and validate JSON
   */
  static sanitizeJSON(jsonString: string): object | null {
    if (!jsonString || typeof jsonString !== 'string') {
      return null;
    }

    try {
      const parsed = JSON.parse(jsonString);
      // Re-stringify and parse to remove any executable code
      return JSON.parse(JSON.stringify(parsed));
    } catch {
      return null;
    }
  }

  /**
   * Strip all HTML tags and return plain text
   */
  static stripHTML(html: string): string {
    if (!html || typeof html !== 'string') {
      return '';
    }

    const div = document.createElement('div');
    div.innerHTML = DOMPurify.sanitize(html);
    return div.textContent || div.innerText || '';
  }

  /**
   * Sanitize for attribute context
   */
  static sanitizeAttribute(value: string): string {
    if (!value || typeof value !== 'string') {
      return '';
    }

    return value
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\//g, '&#x2F;');
  }

  /**
   * Create safe text node (for direct DOM manipulation)
   */
  static createSafeTextNode(text: string): Text {
    return document.createTextNode(text);
  }

  /**
   * Safe innerHTML setter using DOMPurify
   */
  static setSafeHTML(element: HTMLElement, html: string): void {
    if (!element || !html) {
      return;
    }

    const clean = this.sanitizeHTML(html);
    element.innerHTML = clean;
  }

  /**
   * Sanitize user input based on input type
   */
  static sanitizeInput(value: string, type: 'text' | 'email' | 'url' | 'number' | 'tel' | 'search' = 'text'): string {
    if (!value || typeof value !== 'string') {
      return '';
    }

    switch (type) {
      case 'email':
        return this.sanitizeEmail(value);
      case 'url':
        return this.sanitizeURL(value);
      case 'tel':
        return this.sanitizePhone(value);
      case 'number':
        return value.replace(/[^0-9.-]/g, '');
      case 'search':
        // Allow alphanumeric, spaces, and common search operators
        return value.replace(/[^a-zA-Z0-9\s\-+."']/g, '').slice(0, 200);
      default:
        return this.escapeHTML(value);
    }
  }
}

// Export sanitization functions for direct use
export const {
  sanitizeHTML,
  escapeHTML,
  decodeHTML,
  sanitizeForJS,
  sanitizeURL,
  sanitizeCSS,
  sanitizeFileName,
  sanitizeSQL,
  sanitizeEmail,
  sanitizePhone,
  sanitizeJSON,
  stripHTML,
  sanitizeAttribute,
  createSafeTextNode,
  setSafeHTML,
  sanitizeInput
} = Sanitizer;