"""
Input Validation Schemas with Security
Comprehensive input validation to prevent injection attacks
"""
from pydantic import BaseModel, field_validator, constr, EmailStr, SecretStr
from typing import Optional, List, Any, Dict
import re
import bleach
from datetime import datetime
import uuid
from pathlib import Path


class SecurityMixin:
    """
    Mixin for common security validations
    """

    @staticmethod
    def sanitize_html(value: str) -> str:
        """
        Sanitize HTML input to prevent XSS attacks
        """
        allowed_tags = ['b', 'i', 'u', 'em', 'strong', 'p', 'br']
        allowed_attributes = {}
        return bleach.clean(value, tags=allowed_tags, attributes=allowed_attributes, strip=True)

    @staticmethod
    def validate_no_sql_injection(value: str) -> str:
        """
        Check for common SQL injection patterns
        """
        sql_patterns = [
            r"(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE)\b)",
            r"(--|\||;|\/\*|\*\/|xp_|sp_|0x)",
            r"(\bOR\b.*=.*)",
            r"(\bAND\b.*=.*)",
            r"(\'|\"|`)"
        ]

        for pattern in sql_patterns:
            if re.search(pattern, value, re.IGNORECASE):
                raise ValueError("Potential SQL injection detected")
        return value

    @staticmethod
    def validate_no_script_injection(value: str) -> str:
        """
        Check for script injection patterns
        """
        script_patterns = [
            r"<script.*?>.*?</script>",
            r"javascript:",
            r"on\w+\s*=",
            r"eval\(",
            r"expression\(",
            r"vbscript:",
            r"data:text/html"
        ]

        for pattern in script_patterns:
            if re.search(pattern, value, re.IGNORECASE):
                raise ValueError("Potential script injection detected")
        return value

    @staticmethod
    def validate_path_traversal(value: str) -> str:
        """
        Prevent path traversal attacks
        """
        if any(pattern in value for pattern in ['../', '..\\', '%2e%2e/', '%252e%252e/']):
            raise ValueError("Path traversal attempt detected")
        return value


class PasswordValidator(BaseModel):
    """
    Password validation with policy enforcement
    """
    password: SecretStr

    @field_validator('password')
    def validate_password_strength(cls, v: SecretStr) -> SecretStr:
        password = v.get_secret_value()

        # Length validation
        if len(password) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if len(password) > 128:
            raise ValueError("Password must not exceed 128 characters")

        # Complexity requirements
        if not re.search(r'[A-Z]', password):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r'[a-z]', password):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r'\d', password):
            raise ValueError("Password must contain at least one number")
        if not re.search(r'[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]', password):
            raise ValueError("Password must contain at least one special character")

        # Common password check
        common_passwords = ['password', '123456', 'password123', 'admin', 'letmein']
        if password.lower() in common_passwords:
            raise ValueError("Password is too common")

        return v


class EmailValidator(BaseModel):
    """
    Email validation with additional security checks
    """
    email: EmailStr

    @field_validator('email')
    def validate_email_security(cls, v: EmailStr) -> EmailStr:
        email = str(v).lower()

        # Block disposable email domains
        disposable_domains = [
            'tempmail.com', 'guerrillamail.com', '10minutemail.com',
            'throwaway.email', 'mailinator.com'
        ]

        domain = email.split('@')[1]
        if domain in disposable_domains:
            raise ValueError("Disposable email addresses are not allowed")

        # Check for suspicious patterns
        if re.search(r'[<>\'\"\\]', email):
            raise ValueError("Email contains invalid characters")

        return v


class UsernameValidator(BaseModel, SecurityMixin):
    """
    Username validation with security checks
    """
    username: constr(min_length=3, max_length=30)

    @field_validator('username')
    def validate_username(cls, v: str) -> str:
        # Allow only alphanumeric and limited special characters
        if not re.match(r'^[a-zA-Z0-9_.-]+$', v):
            raise ValueError("Username can only contain letters, numbers, dots, hyphens, and underscores")

        # Prevent reserved usernames
        reserved = ['admin', 'root', 'system', 'administrator', 'superuser']
        if v.lower() in reserved:
            raise ValueError("This username is reserved")

        # Check for SQL injection attempts
        cls.validate_no_sql_injection(v)

        return v


class FileUploadValidator(BaseModel, SecurityMixin):
    """
    File upload validation with security checks
    """
    filename: str
    content_type: str
    size: int

    @field_validator('filename')
    def validate_filename(cls, v: str) -> str:
        # Sanitize filename
        v = cls.validate_path_traversal(v)

        # Remove any path components
        filename = Path(v).name

        # Check extension
        allowed_extensions = ['.jpg', '.jpeg', '.png', '.pdf', '.doc', '.docx', '.xls', '.xlsx']
        ext = Path(filename).suffix.lower()
        if ext not in allowed_extensions:
            raise ValueError(f"File type {ext} is not allowed")

        # Sanitize filename characters
        safe_filename = re.sub(r'[^a-zA-Z0-9._-]', '_', filename)

        return safe_filename

    @field_validator('content_type')
    def validate_content_type(cls, v: str) -> str:
        allowed_types = [
            'image/jpeg', 'image/png', 'image/gif',
            'application/pdf', 'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ]

        if v not in allowed_types:
            raise ValueError(f"Content type {v} is not allowed")

        return v

    @field_validator('size')
    def validate_file_size(cls, v: int) -> int:
        max_size = 10 * 1024 * 1024  # 10MB
        if v > max_size:
            raise ValueError(f"File size exceeds maximum allowed size of {max_size} bytes")
        if v <= 0:
            raise ValueError("Invalid file size")

        return v


class TextInputValidator(BaseModel, SecurityMixin):
    """
    General text input validation with XSS and injection prevention
    """
    text: str

    @field_validator('text')
    def validate_text_input(cls, v: str) -> str:
        # Remove leading/trailing whitespace
        v = v.strip()

        # Check length
        if len(v) > 10000:
            raise ValueError("Text input too long")

        # Sanitize HTML
        v = cls.sanitize_html(v)

        # Check for script injection
        v = cls.validate_no_script_injection(v)

        # Check for SQL injection
        v = cls.validate_no_sql_injection(v)

        return v


class PhoneNumberValidator(BaseModel):
    """
    Phone number validation
    """
    phone_number: str

    @field_validator('phone_number')
    def validate_phone(cls, v: str) -> str:
        # Remove all non-digit characters
        digits = re.sub(r'\D', '', v)

        # Check length (adjust based on your requirements)
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError("Invalid phone number length")

        # Format the phone number (example for US numbers)
        if len(digits) == 10:
            formatted = f"({digits[:3]}) {digits[3:6]}-{digits[6:]}"
        else:
            formatted = digits

        return formatted


class DateTimeValidator(BaseModel):
    """
    DateTime validation with security checks
    """
    date_time: datetime

    @field_validator('date_time')
    def validate_datetime(cls, v: datetime) -> datetime:
        # Prevent dates too far in the past or future
        now = datetime.now()
        if v.year < 1900 or v.year > now.year + 100:
            raise ValueError("Date is out of acceptable range")

        return v


class URLValidator(BaseModel, SecurityMixin):
    """
    URL validation with security checks
    """
    url: str

    @field_validator('url')
    def validate_url(cls, v: str) -> str:
        # Basic URL pattern
        url_pattern = re.compile(
            r'^https?://'  # http:// or https://
            r'(?:(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,6}\.?|'  # domain
            r'localhost|'  # localhost
            r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})'  # IP
            r'(?::\d+)?'  # optional port
            r'(?:/?|[/?]\S+)$', re.IGNORECASE
        )

        if not url_pattern.match(v):
            raise ValueError("Invalid URL format")

        # Check for suspicious patterns
        if any(pattern in v.lower() for pattern in ['javascript:', 'data:', 'vbscript:']):
            raise ValueError("URL contains suspicious protocol")

        # Prevent SSRF attacks - block internal IPs
        internal_patterns = [
            r'^https?://127\.',
            r'^https?://10\.',
            r'^https?://172\.(1[6-9]|2[0-9]|3[0-1])\.',
            r'^https?://192\.168\.',
            r'^https?://localhost',
            r'^https?://0\.0\.0\.0'
        ]

        for pattern in internal_patterns:
            if re.match(pattern, v):
                raise ValueError("Internal URLs are not allowed")

        return v


class PaginationValidator(BaseModel):
    """
    Pagination parameters validation
    """
    page: int = 1
    per_page: int = 20

    @field_validator('page')
    def validate_page(cls, v: int) -> int:
        if v < 1:
            raise ValueError("Page number must be positive")
        if v > 10000:  # Prevent excessive pagination
            raise ValueError("Page number too large")
        return v

    @field_validator('per_page')
    def validate_per_page(cls, v: int) -> int:
        if v < 1:
            raise ValueError("Items per page must be positive")
        if v > 100:  # Prevent excessive data retrieval
            raise ValueError("Too many items per page requested")
        return v


class SearchQueryValidator(BaseModel, SecurityMixin):
    """
    Search query validation
    """
    query: constr(min_length=1, max_length=200)

    @field_validator('query')
    def validate_search_query(cls, v: str) -> str:
        # Remove special characters that could be used for injection
        v = re.sub(r'[<>\'\"\\%]', '', v)

        # Check for SQL injection
        v = cls.validate_no_sql_injection(v)

        # Check for script injection
        v = cls.validate_no_script_injection(v)

        return v.strip()


class APIKeyValidator(BaseModel):
    """
    API Key validation
    """
    api_key: str

    @field_validator('api_key')
    def validate_api_key(cls, v: str) -> str:
        # Check format (example: UUID format)
        try:
            uuid.UUID(v)
        except ValueError:
            raise ValueError("Invalid API key format")

        return v


class JSONValidator(BaseModel):
    """
    JSON input validation
    """
    data: Dict[str, Any]

    @field_validator('data')
    def validate_json_depth(cls, v: Dict[str, Any]) -> Dict[str, Any]:
        def check_depth(obj, current_depth=0, max_depth=5):
            if current_depth > max_depth:
                raise ValueError("JSON nesting too deep")

            if isinstance(obj, dict):
                for value in obj.values():
                    check_depth(value, current_depth + 1, max_depth)
            elif isinstance(obj, list):
                for item in obj:
                    check_depth(item, current_depth + 1, max_depth)

        check_depth(v)
        return v


# Export validators
__all__ = [
    'PasswordValidator',
    'EmailValidator',
    'UsernameValidator',
    'FileUploadValidator',
    'TextInputValidator',
    'PhoneNumberValidator',
    'DateTimeValidator',
    'URLValidator',
    'PaginationValidator',
    'SearchQueryValidator',
    'APIKeyValidator',
    'JSONValidator',
    'SecurityMixin'
]