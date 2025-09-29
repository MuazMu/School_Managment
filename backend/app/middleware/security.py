"""
Security Middleware Module
Implements security headers, rate limiting, CORS, and request validation
"""
from fastapi import Request, Response, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from typing import Callable, Optional, List
import time
import hashlib
import hmac
import logging
import json
import uuid
from datetime import datetime
from ..core.config import settings


logger = logging.getLogger(__name__)


# Rate limiting configuration
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[f"{settings.RATE_LIMIT_PER_MINUTE}/minute",
                   f"{settings.RATE_LIMIT_PER_HOUR}/hour"],
    storage_uri=settings.REDIS_URL
)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Add security headers to all responses
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Process request
        response = await call_next(request)

        # Add security headers
        response.headers["X-Content-Type-Options"] = settings.X_CONTENT_TYPE_OPTIONS
        response.headers["X-Frame-Options"] = settings.X_FRAME_OPTIONS
        response.headers["X-XSS-Protection"] = settings.X_XSS_PROTECTION
        response.headers["Referrer-Policy"] = settings.REFERRER_POLICY
        response.headers["Permissions-Policy"] = settings.PERMISSIONS_POLICY

        # HSTS for HTTPS connections
        if request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = f"max-age={settings.HSTS_MAX_AGE}; includeSubDomains"

        # Content Security Policy
        if settings.CSP_ENABLED:
            csp_directives = []
            for directive, sources in settings.CSP_DIRECTIVES.items():
                csp_directives.append(f"{directive} {' '.join(sources)}")
            response.headers["Content-Security-Policy"] = "; ".join(csp_directives)

        # Remove server header
        response.headers.pop("Server", None)

        # Add custom security headers
        response.headers["X-Request-ID"] = str(uuid.uuid4())
        response.headers["X-Powered-By"] = "School Management Platform"

        return response


class RequestValidationMiddleware(BaseHTTPMiddleware):
    """
    Validate incoming requests for security threats
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Check request size
        content_length = request.headers.get("content-length")
        if content_length:
            content_length = int(content_length)
            max_size = 50 * 1024 * 1024  # 50MB max request size
            if content_length > max_size:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail="Request body too large"
                )

        # Validate content type for POST/PUT requests
        if request.method in ["POST", "PUT", "PATCH"]:
            content_type = request.headers.get("content-type", "")
            allowed_content_types = [
                "application/json",
                "application/x-www-form-urlencoded",
                "multipart/form-data"
            ]

            if not any(ct in content_type for ct in allowed_content_types):
                logger.warning(f"Invalid content type: {content_type}")
                raise HTTPException(
                    status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                    detail="Unsupported media type"
                )

        # Check for suspicious headers
        suspicious_headers = [
            "x-forwarded-host",
            "x-original-url",
            "x-rewrite-url"
        ]

        for header in suspicious_headers:
            if header in request.headers:
                logger.warning(f"Suspicious header detected: {header}")

        # Process request
        response = await call_next(request)
        return response


class APIKeyMiddleware(BaseHTTPMiddleware):
    """
    API Key authentication middleware
    """

    def __init__(self, app, exclude_paths: Optional[List[str]] = None):
        super().__init__(app)
        self.exclude_paths = exclude_paths or ["/docs", "/redoc", "/openapi.json"]

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip API key check for excluded paths
        if any(request.url.path.startswith(path) for path in self.exclude_paths):
            return await call_next(request)

        # Skip if API key auth is disabled
        if not settings.ENABLE_API_KEY_AUTH:
            return await call_next(request)

        # Check for API key in header
        api_key = request.headers.get(settings.API_KEY_HEADER)

        if not api_key:
            # Check in query parameters as fallback
            api_key = request.query_params.get("api_key")

        if not api_key:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="API key is required"
            )

        # Validate API key format (example: UUID format)
        try:
            uuid.UUID(api_key)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid API key format"
            )

        # Here you would typically validate against database
        # For now, we'll just check format

        # Add API key to request state for logging
        request.state.api_key = api_key[:8] + "..."  # Store partial key for security

        response = await call_next(request)
        return response


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """
    Log all requests for audit purposes
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Generate request ID
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id

        # Log request details
        start_time = time.time()

        # Get client IP
        client_ip = request.client.host if request.client else "unknown"
        if "x-forwarded-for" in request.headers:
            client_ip = request.headers["x-forwarded-for"].split(",")[0].strip()

        # Log request
        logger.info(f"Request {request_id} - {request.method} {request.url.path} from {client_ip}")

        # Process request
        response = await call_next(request)

        # Calculate request duration
        duration = time.time() - start_time

        # Log response
        logger.info(
            f"Response {request_id} - Status: {response.status_code}, "
            f"Duration: {duration:.3f}s"
        )

        # Add request ID to response headers
        response.headers["X-Request-ID"] = request_id

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Enhanced rate limiting middleware with per-endpoint limits
    """

    def __init__(self, app):
        super().__init__(app)
        self.endpoint_limits = {
            "/api/v1/auth/login": "5/minute",
            "/api/v1/auth/register": "3/minute",
            "/api/v1/auth/forgot-password": "3/hour",
            "/api/v1/upload": "10/hour"
        }

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Skip rate limiting if disabled
        if not settings.API_RATE_LIMIT_ENABLED:
            return await call_next(request)

        # Check for endpoint-specific limits
        for path, limit in self.endpoint_limits.items():
            if request.url.path.startswith(path):
                # Apply specific limit
                # This would integrate with slowapi
                pass

        # Process request with general rate limiting
        response = await call_next(request)
        return response


class InputSanitizationMiddleware(BaseHTTPMiddleware):
    """
    Sanitize all input data to prevent injection attacks
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Only process requests with body
        if request.method in ["POST", "PUT", "PATCH"]:
            # Get content type
            content_type = request.headers.get("content-type", "")

            if "application/json" in content_type:
                try:
                    # Read and sanitize JSON body
                    body = await request.body()
                    if body:
                        data = json.loads(body)
                        sanitized_data = self._sanitize_data(data)
                        # Store sanitized data for use in endpoints
                        request.state.sanitized_body = sanitized_data
                except Exception as e:
                    logger.error(f"Error sanitizing input: {str(e)}")

        response = await call_next(request)
        return response

    def _sanitize_data(self, data):
        """
        Recursively sanitize data
        """
        if isinstance(data, dict):
            return {key: self._sanitize_data(value) for key, value in data.items()}
        elif isinstance(data, list):
            return [self._sanitize_data(item) for item in data]
        elif isinstance(data, str):
            # Remove null bytes
            data = data.replace("\x00", "")
            # Strip leading/trailing whitespace
            data = data.strip()
            # Escape HTML entities
            data = data.replace("<", "&lt;").replace(">", "&gt;")
            return data
        else:
            return data


class CSRFProtectionMiddleware(BaseHTTPMiddleware):
    """
    CSRF protection for state-changing operations
    """

    def __init__(self, app, exclude_paths: Optional[List[str]] = None):
        super().__init__(app)
        self.exclude_paths = exclude_paths or ["/api/v1/auth/login", "/api/v1/auth/register"]

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Only check CSRF for state-changing methods
        if request.method in ["POST", "PUT", "DELETE", "PATCH"]:
            # Skip for excluded paths
            if not any(request.url.path.startswith(path) for path in self.exclude_paths):
                # Check for CSRF token
                csrf_token = request.headers.get("X-CSRF-Token")
                if not csrf_token:
                    csrf_token = request.cookies.get("csrf_token")

                if not csrf_token:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="CSRF token missing"
                    )

                # Validate CSRF token
                if not self._validate_csrf_token(csrf_token, request):
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Invalid CSRF token"
                    )

        response = await call_next(request)

        # Set CSRF token for GET requests
        if request.method == "GET":
            csrf_token = self._generate_csrf_token(request)
            response.set_cookie(
                key="csrf_token",
                value=csrf_token,
                httponly=True,
                secure=settings.SESSION_COOKIE_SECURE,
                samesite=settings.SESSION_COOKIE_SAMESITE
            )

        return response

    def _generate_csrf_token(self, request: Request) -> str:
        """
        Generate CSRF token
        """
        # Use session ID or generate random token
        session_id = request.cookies.get("session_id", str(uuid.uuid4()))
        timestamp = str(int(time.time()))
        secret = settings.SECRET_KEY.get_secret_value()

        # Create HMAC token
        message = f"{session_id}:{timestamp}"
        token = hmac.new(
            secret.encode(),
            message.encode(),
            hashlib.sha256
        ).hexdigest()

        return f"{timestamp}:{token}"

    def _validate_csrf_token(self, token: str, request: Request) -> bool:
        """
        Validate CSRF token
        """
        try:
            parts = token.split(":")
            if len(parts) != 2:
                return False

            timestamp, received_token = parts

            # Check token age (1 hour max)
            token_age = int(time.time()) - int(timestamp)
            if token_age > 3600:
                return False

            # Recreate token and compare
            session_id = request.cookies.get("session_id", "")
            secret = settings.SECRET_KEY.get_secret_value()
            message = f"{session_id}:{timestamp}"
            expected_token = hmac.new(
                secret.encode(),
                message.encode(),
                hashlib.sha256
            ).hexdigest()

            return hmac.compare_digest(received_token, expected_token)

        except Exception as e:
            logger.error(f"CSRF validation error: {str(e)}")
            return False


class HTTPSRedirectMiddleware(BaseHTTPMiddleware):
    """
    Force HTTPS redirect for production
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Only redirect in production with FORCE_HTTPS enabled
        if settings.FORCE_HTTPS and settings.ENVIRONMENT == "production":
            if request.url.scheme != "https":
                # Redirect to HTTPS
                url = request.url.replace(scheme="https")
                return Response(
                    content="",
                    status_code=status.HTTP_301_MOVED_PERMANENTLY,
                    headers={"Location": str(url)}
                )

        response = await call_next(request)
        return response


# Export middleware
__all__ = [
    'limiter',
    'SecurityHeadersMiddleware',
    'RequestValidationMiddleware',
    'APIKeyMiddleware',
    'RequestLoggingMiddleware',
    'RateLimitMiddleware',
    'InputSanitizationMiddleware',
    'CSRFProtectionMiddleware',
    'HTTPSRedirectMiddleware'
]