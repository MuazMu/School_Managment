"""
Authentication and JWT Security Module
Implements secure JWT with refresh tokens and password hashing
"""
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, Tuple
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status, Depends
from fastapi.security import OAuth2PasswordBearer
import secrets
import hashlib
import redis.asyncio as redis
from sqlalchemy.ext.asyncio import AsyncSession
import logging
from ..config import settings


logger = logging.getLogger(__name__)


# Password hashing configuration
pwd_context = CryptContext(
    schemes=["argon2", "bcrypt"],
    deprecated="auto",
    argon2__rounds=4,
    argon2__memory_cost=65536,
    argon2__parallelism=2,
    bcrypt__rounds=12
)


# OAuth2 configuration
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


class PasswordManager:
    """
    Secure password management with hashing and validation
    """

    @staticmethod
    def hash_password(password: str) -> str:
        """
        Hash password using Argon2 or bcrypt
        """
        if not password:
            raise ValueError("Password cannot be empty")

        # Add pepper for additional security
        pepper = settings.SECRET_KEY.get_secret_value()[:8]
        peppered_password = password + pepper

        return pwd_context.hash(peppered_password)

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """
        Verify password against hash
        """
        if not plain_password or not hashed_password:
            return False

        # Add pepper
        pepper = settings.SECRET_KEY.get_secret_value()[:8]
        peppered_password = plain_password + pepper

        try:
            return pwd_context.verify(peppered_password, hashed_password)
        except Exception as e:
            logger.error(f"Password verification error: {str(e)}")
            return False

    @staticmethod
    def validate_password_strength(password: str) -> Tuple[bool, str]:
        """
        Validate password meets security requirements
        """
        if len(password) < settings.PASSWORD_MIN_LENGTH:
            return False, f"Password must be at least {settings.PASSWORD_MIN_LENGTH} characters"

        if len(password) > settings.PASSWORD_MAX_LENGTH:
            return False, f"Password must not exceed {settings.PASSWORD_MAX_LENGTH} characters"

        if settings.PASSWORD_REQUIRE_UPPERCASE and not any(c.isupper() for c in password):
            return False, "Password must contain at least one uppercase letter"

        if settings.PASSWORD_REQUIRE_LOWERCASE and not any(c.islower() for c in password):
            return False, "Password must contain at least one lowercase letter"

        if settings.PASSWORD_REQUIRE_NUMBERS and not any(c.isdigit() for c in password):
            return False, "Password must contain at least one number"

        if settings.PASSWORD_REQUIRE_SPECIAL:
            if not any(c in settings.PASSWORD_SPECIAL_CHARS for c in password):
                return False, "Password must contain at least one special character"

        # Check for common passwords
        common_passwords = [
            'password', '123456', 'password123', 'admin',
            'letmein', 'qwerty', 'abc123'
        ]
        if password.lower() in common_passwords:
            return False, "Password is too common"

        return True, "Password is strong"


class JWTManager:
    """
    Secure JWT token management with refresh tokens
    """

    def __init__(self):
        self.secret_key = settings.JWT_SECRET_KEY.get_secret_value()
        self.algorithm = settings.ALGORITHM
        self.access_token_expire = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        self.refresh_token_expire = timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        self._redis_client = None

    async def get_redis(self):
        """
        Get Redis client for token blacklisting
        """
        if not self._redis_client:
            self._redis_client = await redis.from_url(
                settings.REDIS_URL,
                password=settings.REDIS_PASSWORD.get_secret_value() if settings.REDIS_PASSWORD else None,
                encoding="utf-8",
                decode_responses=True
            )
        return self._redis_client

    def create_access_token(
        self,
        data: Dict[str, Any],
        expires_delta: Optional[timedelta] = None
    ) -> str:
        """
        Create secure JWT access token
        """
        to_encode = data.copy()

        # Add token identifier for revocation
        jti = secrets.token_urlsafe(32)
        to_encode.update({"jti": jti})

        # Set expiration
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + self.access_token_expire

        to_encode.update({
            "exp": expire,
            "iat": datetime.utcnow(),
            "type": "access"
        })

        # Add additional security claims
        to_encode.update({
            "iss": settings.APP_NAME,  # Issuer
            "aud": settings.APP_NAME,  # Audience
        })

        encoded_jwt = jwt.encode(to_encode, self.secret_key, algorithm=self.algorithm)
        return encoded_jwt

    def create_refresh_token(
        self,
        data: Dict[str, Any],
        expires_delta: Optional[timedelta] = None
    ) -> str:
        """
        Create secure refresh token
        """
        to_encode = data.copy()

        # Add token identifier
        jti = secrets.token_urlsafe(32)
        to_encode.update({"jti": jti})

        # Set expiration
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + self.refresh_token_expire

        to_encode.update({
            "exp": expire,
            "iat": datetime.utcnow(),
            "type": "refresh"
        })

        # Add security claims
        to_encode.update({
            "iss": settings.APP_NAME,
            "aud": settings.APP_NAME,
        })

        encoded_jwt = jwt.encode(to_encode, self.secret_key, algorithm=self.algorithm)
        return encoded_jwt

    async def verify_token(self, token: str, token_type: str = "access") -> Dict[str, Any]:
        """
        Verify and decode JWT token
        """
        try:
            # Decode token
            payload = jwt.decode(
                token,
                self.secret_key,
                algorithms=[self.algorithm],
                audience=settings.APP_NAME,
                issuer=settings.APP_NAME
            )

            # Verify token type
            if payload.get("type") != token_type:
                raise JWTError("Invalid token type")

            # Check if token is blacklisted
            if settings.TOKEN_BLACKLIST_ENABLED:
                redis_client = await self.get_redis()
                jti = payload.get("jti")
                if jti and await redis_client.exists(f"blacklist:{jti}"):
                    raise JWTError("Token has been revoked")

            return payload

        except JWTError as e:
            logger.warning(f"JWT verification failed: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
                headers={"WWW-Authenticate": "Bearer"},
            )

    async def revoke_token(self, token: str):
        """
        Revoke/blacklist a token
        """
        try:
            payload = jwt.decode(
                token,
                self.secret_key,
                algorithms=[self.algorithm],
                options={"verify_exp": False}  # Don't verify expiration for revocation
            )

            jti = payload.get("jti")
            if jti:
                redis_client = await self.get_redis()
                # Store in blacklist until token expires
                ttl = payload.get("exp", 0) - datetime.utcnow().timestamp()
                if ttl > 0:
                    await redis_client.setex(
                        f"blacklist:{jti}",
                        int(ttl),
                        "revoked"
                    )
                logger.info(f"Token revoked: {jti}")

        except Exception as e:
            logger.error(f"Error revoking token: {str(e)}")

    def create_token_pair(self, user_data: Dict[str, Any]) -> Dict[str, str]:
        """
        Create both access and refresh tokens
        """
        # Create access token with user data
        access_token = self.create_access_token(data=user_data)

        # Create refresh token with minimal data
        refresh_data = {"sub": user_data.get("sub")}  # Only user ID
        refresh_token = self.create_refresh_token(data=refresh_data)

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }

    async def refresh_access_token(self, refresh_token: str) -> str:
        """
        Generate new access token from refresh token
        """
        # Verify refresh token
        payload = await self.verify_token(refresh_token, token_type="refresh")

        # Create new access token
        user_data = {"sub": payload.get("sub")}
        # Fetch additional user data from database if needed

        new_access_token = self.create_access_token(data=user_data)
        return new_access_token


class SessionManager:
    """
    Secure session management
    """

    def __init__(self):
        self._redis_client = None

    async def get_redis(self):
        """
        Get Redis client for session storage
        """
        if not self._redis_client:
            self._redis_client = await redis.from_url(
                settings.REDIS_URL,
                password=settings.REDIS_PASSWORD.get_secret_value() if settings.REDIS_PASSWORD else None,
                encoding="utf-8",
                decode_responses=True
            )
        return self._redis_client

    async def create_session(self, user_id: str, session_data: Dict[str, Any]) -> str:
        """
        Create new session
        """
        session_id = secrets.token_urlsafe(32)
        redis_client = await self.get_redis()

        # Check max sessions per user
        user_sessions = await redis_client.keys(f"session:{user_id}:*")
        if len(user_sessions) >= settings.MAX_SESSIONS_PER_USER:
            # Remove oldest session
            oldest = min(user_sessions)
            await redis_client.delete(oldest)

        # Store session
        session_key = f"session:{user_id}:{session_id}"
        session_data.update({
            "user_id": user_id,
            "created_at": datetime.utcnow().isoformat(),
            "last_activity": datetime.utcnow().isoformat()
        })

        await redis_client.setex(
            session_key,
            settings.SESSION_TIMEOUT_MINUTES * 60,
            str(session_data)
        )

        return session_id

    async def get_session(self, session_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """
        Get session data
        """
        redis_client = await self.get_redis()
        session_key = f"session:{user_id}:{session_id}"

        session_data = await redis_client.get(session_key)
        if session_data:
            # Update last activity
            await redis_client.expire(session_key, settings.SESSION_TIMEOUT_MINUTES * 60)
            return eval(session_data)  # Convert string back to dict

        return None

    async def destroy_session(self, session_id: str, user_id: str):
        """
        Destroy session
        """
        redis_client = await self.get_redis()
        session_key = f"session:{user_id}:{session_id}"
        await redis_client.delete(session_key)

    async def destroy_all_user_sessions(self, user_id: str):
        """
        Destroy all sessions for a user
        """
        redis_client = await self.get_redis()
        user_sessions = await redis_client.keys(f"session:{user_id}:*")
        if user_sessions:
            await redis_client.delete(*user_sessions)


class LoginAttemptManager:
    """
    Manage login attempts for brute force protection
    """

    def __init__(self):
        self._redis_client = None

    async def get_redis(self):
        """
        Get Redis client
        """
        if not self._redis_client:
            self._redis_client = await redis.from_url(
                settings.REDIS_URL,
                password=settings.REDIS_PASSWORD.get_secret_value() if settings.REDIS_PASSWORD else None,
                encoding="utf-8",
                decode_responses=True
            )
        return self._redis_client

    async def record_attempt(self, identifier: str, success: bool = False):
        """
        Record login attempt
        """
        redis_client = await self.get_redis()
        key = f"login_attempts:{identifier}"

        if success:
            # Clear attempts on successful login
            await redis_client.delete(key)
        else:
            # Increment failed attempts
            attempts = await redis_client.incr(key)
            if attempts == 1:
                # Set expiry on first attempt
                await redis_client.expire(key, settings.LOCKOUT_DURATION_MINUTES * 60)

            logger.warning(f"Failed login attempt {attempts} for {identifier}")

    async def is_locked(self, identifier: str) -> bool:
        """
        Check if account is locked due to too many attempts
        """
        redis_client = await self.get_redis()
        key = f"login_attempts:{identifier}"
        attempts = await redis_client.get(key)

        if attempts and int(attempts) >= settings.MAX_LOGIN_ATTEMPTS:
            ttl = await redis_client.ttl(key)
            logger.warning(f"Account locked for {identifier}, TTL: {ttl} seconds")
            return True

        return False

    async def get_remaining_attempts(self, identifier: str) -> int:
        """
        Get remaining login attempts
        """
        redis_client = await self.get_redis()
        key = f"login_attempts:{identifier}"
        attempts = await redis_client.get(key)

        if attempts:
            return max(0, settings.MAX_LOGIN_ATTEMPTS - int(attempts))
        return settings.MAX_LOGIN_ATTEMPTS


# Create singleton instances
password_manager = PasswordManager()
jwt_manager = JWTManager()
session_manager = SessionManager()
login_attempt_manager = LoginAttemptManager()


# Dependency for getting current user
async def get_current_user(token: str = Depends(oauth2_scheme)) -> Dict[str, Any]:
    """
    Dependency to get current authenticated user from JWT
    """
    payload = await jwt_manager.verify_token(token)
    user_id = payload.get("sub")

    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Here you would typically fetch user from database
    # For now, return the payload
    return payload


# Dependency for optional authentication
async def get_current_user_optional(token: Optional[str] = Depends(oauth2_scheme)) -> Optional[Dict[str, Any]]:
    """
    Optional authentication - returns None if not authenticated
    """
    if not token:
        return None

    try:
        return await get_current_user(token)
    except HTTPException:
        return None


# Export
__all__ = [
    'password_manager',
    'jwt_manager',
    'session_manager',
    'login_attempt_manager',
    'PasswordManager',
    'JWTManager',
    'SessionManager',
    'LoginAttemptManager',
    'get_current_user',
    'get_current_user_optional'
]