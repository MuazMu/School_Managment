from pydantic_settings import BaseSettings
from pydantic import field_validator, SecretStr
from typing import Optional, List, Union
import os
import secrets
from functools import lru_cache
from pathlib import Path


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "School Management Platform"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    API_V1_STR: str = "/api/v1"
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent

    # Enhanced Security Configuration
    SECRET_KEY: SecretStr = SecretStr(os.getenv("SECRET_KEY", secrets.token_urlsafe(32)))
    JWT_SECRET_KEY: SecretStr = SecretStr(os.getenv("JWT_SECRET_KEY", secrets.token_urlsafe(32)))
    ENCRYPTION_KEY: SecretStr = SecretStr(os.getenv("ENCRYPTION_KEY", secrets.token_urlsafe(32)))

    # JWT Configuration
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15  # Reduced for better security
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ALGORITHM: str = "HS256"
    JWT_TOKEN_PREFIX: str = "Bearer"

    # Database with Security
    DATABASE_URL: SecretStr
    DATABASE_POOL_SIZE: int = 20
    DATABASE_MAX_OVERFLOW: int = 40
    DATABASE_POOL_TIMEOUT: int = 30
    DATABASE_ECHO: bool = False  # Never log SQL in production
    DATABASE_SSL_REQUIRE: bool = True

    # Redis Configuration
    REDIS_URL: str = "redis://localhost:6379"
    REDIS_PASSWORD: Optional[SecretStr] = None
    REDIS_SSL: bool = False

    # Enhanced CORS Configuration
    BACKEND_CORS_ORIGINS: List[str] = []
    ALLOW_CREDENTIALS: bool = True
    ALLOWED_METHODS: List[str] = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    ALLOWED_HEADERS: List[str] = ["*"]
    CORS_MAX_AGE: int = 3600

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    # Email Configuration
    MAIL_USERNAME: Optional[str] = None
    MAIL_PASSWORD: Optional[SecretStr] = None
    MAIL_FROM: Optional[str] = None
    MAIL_PORT: int = 587
    MAIL_SERVER: Optional[str] = None
    MAIL_TLS: bool = True
    MAIL_SSL: bool = False

    # AWS S3 with Security
    AWS_ACCESS_KEY_ID: Optional[SecretStr] = None
    AWS_SECRET_ACCESS_KEY: Optional[SecretStr] = None
    AWS_REGION: str = "us-east-1"
    S3_BUCKET_NAME: Optional[str] = None

    # Enhanced Rate Limiting
    RATE_LIMIT_PER_MINUTE: int = 60
    RATE_LIMIT_PER_HOUR: int = 1000
    RATE_LIMIT_BURST: int = 10

    # Enhanced File Upload Security
    MAX_FILE_SIZE: int = 10 * 1024 * 1024  # 10MB
    ALLOWED_FILE_TYPES: List[str] = [
        "image/jpeg", "image/png", "image/gif", "image/webp",
        "application/pdf", "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ]
    ALLOWED_FILE_EXTENSIONS: List[str] = [
        "jpg", "jpeg", "png", "gif", "webp", "pdf",
        "doc", "docx", "xls", "xlsx"
    ]
    UPLOAD_PATH: Path = BASE_DIR / "uploads"
    SECURE_UPLOAD_PATH: Path = BASE_DIR / "secure_uploads"

    # Password Policy
    PASSWORD_MIN_LENGTH: int = 8
    PASSWORD_MAX_LENGTH: int = 128
    PASSWORD_REQUIRE_UPPERCASE: bool = True
    PASSWORD_REQUIRE_LOWERCASE: bool = True
    PASSWORD_REQUIRE_NUMBERS: bool = True
    PASSWORD_REQUIRE_SPECIAL: bool = True
    PASSWORD_SPECIAL_CHARS: str = "!@#$%^&*()_+-=[]{}|;:,.<>?"
    PASSWORD_HASH_ALGORITHM: str = "argon2"

    # Session Security
    SESSION_TIMEOUT_MINUTES: int = 60
    MAX_SESSIONS_PER_USER: int = 3
    SESSION_COOKIE_SECURE: bool = True
    SESSION_COOKIE_HTTPONLY: bool = True
    SESSION_COOKIE_SAMESITE: str = "strict"

    # API Security
    API_KEY_HEADER: str = "X-API-Key"
    ENABLE_API_KEY_AUTH: bool = True
    API_RATE_LIMIT_ENABLED: bool = True

    # HTTPS/TLS Configuration
    FORCE_HTTPS: bool = True
    HSTS_MAX_AGE: int = 31536000  # 1 year

    # Security Headers
    X_CONTENT_TYPE_OPTIONS: str = "nosniff"
    X_FRAME_OPTIONS: str = "DENY"
    X_XSS_PROTECTION: str = "1; mode=block"
    REFERRER_POLICY: str = "strict-origin-when-cross-origin"
    PERMISSIONS_POLICY: str = "geolocation=(), microphone=(), camera=()"

    # CSP Configuration
    CSP_ENABLED: bool = True
    CSP_DIRECTIVES: dict = {
        "default-src": ["'self'"],
        "script-src": ["'self'", "'unsafe-inline'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", "data:", "https:"],
        "font-src": ["'self'"],
        "connect-src": ["'self'"],
        "frame-ancestors": ["'none'"],
        "base-uri": ["'self'"],
        "form-action": ["'self'"]
    }

    # Audit Configuration
    AUDIT_ENABLED: bool = True
    AUDIT_LOG_PATH: Path = Path("/var/log/school_management/audit.log")
    AUDIT_EVENTS: List[str] = [
        "login", "logout", "failed_login",
        "password_change", "permission_change",
        "data_access", "data_modification",
        "file_upload", "file_download"
    ]

    # Brute Force Protection
    MAX_LOGIN_ATTEMPTS: int = 5
    LOCKOUT_DURATION_MINUTES: int = 30

    # Token Blacklist
    TOKEN_BLACKLIST_ENABLED: bool = True
    TOKEN_BLACKLIST_TTL: int = 86400  # 24 hours

    # Monitoring
    SENTRY_DSN: Optional[SecretStr] = None
    ENABLE_PROMETHEUS: bool = True
    LOG_LEVEL: str = "INFO"

    class Config:
        env_file = ".env"
        case_sensitive = True
        validate_assignment = True
        extra = "forbid"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()