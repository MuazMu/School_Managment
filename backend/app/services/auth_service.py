from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from fastapi import HTTPException, status
import secrets
import uuid

from app.core.security import (
    verify_password, get_password_hash, create_access_token,
    create_refresh_token, verify_token, generate_password_reset_token,
    verify_password_reset_token
)
from app.core.config import settings
from app.models.user import User, UserRole, UserStatus, RefreshToken
from app.models.organization import Organization
from app.schemas.auth import (
    LoginRequest, RegisterRequest, PasswordResetRequest,
    PasswordResetConfirmRequest, ChangePasswordRequest
)
from app.services.email_service import EmailService
from app.core.dependencies import redis_client
import redis


class AuthService:
    """Authentication service."""
    
    def __init__(self, db: AsyncSession, email_service: EmailService = None):
        self.db = db
        self.email_service = email_service or EmailService()
    
    async def authenticate_user(
        self,
        username_or_email: str,
        password: str,
        organization_slug: Optional[str] = None
    ) -> Optional[User]:
        """Authenticate user by username/email and password."""
        
        # Build query conditions
        conditions = [
            or_(
                User.username == username_or_email,
                User.email == username_or_email
            )
        ]
        
        # Add organization filter if provided
        if organization_slug:
            org_query = select(Organization).where(Organization.slug == organization_slug)
            org_result = await self.db.execute(org_query)
            organization = org_result.scalar_one_or_none()
            
            if not organization:
                return None
            
            conditions.append(User.organization_id == organization.id)
        
        # Execute query
        query = select(User).where(and_(*conditions))
        result = await self.db.execute(query)
        user = result.scalar_one_or_none()
        
        if not user:
            return None
        
        # Check password
        if not verify_password(password, user.hashed_password):
            # Increment failed login attempts
            await self._increment_failed_login_attempts(user)
            return None
        
        # Reset failed login attempts on successful login
        if user.failed_login_attempts > 0:
            user.failed_login_attempts = 0
            user.locked_until = None
        
        # Update last login
        user.last_login = datetime.utcnow()
        await self.db.commit()
        
        return user
    
    async def login(
        self,
        login_data: LoginRequest,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> Dict[str, Any]:
        """Login user and create tokens."""
        
        # Check rate limiting
        await self._check_login_rate_limit(ip_address)
        
        # Authenticate user
        user = await self.authenticate_user(
            login_data.username,
            login_data.password,
            login_data.organization_slug
        )
        
        if not user:
            # Log failed login attempt
            await self._log_failed_login_attempt(login_data.username, ip_address)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect username or password"
            )
        
        # Check if user can login
        if not user.can_login:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is disabled or locked"
            )
        
        # Create tokens
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": str(user.id), "org_id": str(user.organization_id)},
            expires_delta=access_token_expires
        )
        
        refresh_token = create_refresh_token(
            data={"sub": str(user.id), "org_id": str(user.organization_id)}
        )
        
        # Store refresh token in database
        refresh_token_obj = RefreshToken(
            token=refresh_token,
            user_id=user.id,
            organization_id=user.organization_id,
            expires_at=datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
            device_info=login_data.device_info,
            ip_address=ip_address,
            user_agent=user_agent
        )
        
        self.db.add(refresh_token_obj)
        await self.db.commit()
        
        # Get organization
        org_result = await self.db.execute(
            select(Organization).where(Organization.id == user.organization_id)
        )
        organization = org_result.scalar_one()
        
        # Log successful login
        await self._log_successful_login(user, ip_address)
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "role": user.role,
                "status": user.status,
                "avatar_url": user.avatar_url
            },
            "organization": {
                "id": organization.id,
                "name": organization.name,
                "slug": organization.slug
            }
        }
    
    async def refresh_access_token(self, refresh_token: str) -> Dict[str, Any]:
        """Refresh access token using refresh token."""
        
        # Verify refresh token
        payload = verify_token(refresh_token, "refresh")
        if not payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token"
            )
        
        # Check if refresh token exists in database
        query = select(RefreshToken).where(
            and_(
                RefreshToken.token == refresh_token,
                RefreshToken.is_revoked == False,
                RefreshToken.expires_at > datetime.utcnow()
            )
        )
        result = await self.db.execute(query)
        token_obj = result.scalar_one_or_none()
        
        if not token_obj:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token not found or expired"
            )
        
        # Get user
        user_result = await self.db.execute(
            select(User).where(User.id == token_obj.user_id)
        )
        user = user_result.scalar_one_or_none()
        
        if not user or not user.can_login:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or cannot login"
            )
        
        # Create new access token
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": str(user.id), "org_id": str(user.organization_id)},
            expires_delta=access_token_expires
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        }
    
    async def logout(
        self,
        refresh_token: Optional[str] = None,
        user_id: Optional[int] = None,
        logout_all_devices: bool = False
    ) -> bool:
        """Logout user by revoking refresh tokens."""
        
        if logout_all_devices and user_id:
            # Revoke all refresh tokens for the user
            query = select(RefreshToken).where(
                and_(
                    RefreshToken.user_id == user_id,
                    RefreshToken.is_revoked == False
                )
            )
            result = await self.db.execute(query)
            tokens = result.scalars().all()
            
            for token in tokens:
                token.is_revoked = True
        
        elif refresh_token:
            # Revoke specific refresh token
            query = select(RefreshToken).where(
                and_(
                    RefreshToken.token == refresh_token,
                    RefreshToken.is_revoked == False
                )
            )
            result = await self.db.execute(query)
            token_obj = result.scalar_one_or_none()
            
            if token_obj:
                token_obj.is_revoked = True
        
        await self.db.commit()
        return True
    
    async def register(
        self,
        register_data: RegisterRequest
    ) -> Dict[str, Any]:
        """Register new user."""
        
        # Check if organization exists
        org_result = await self.db.execute(
            select(Organization).where(Organization.slug == register_data.organization_slug)
        )
        organization = org_result.scalar_one_or_none()
        
        if not organization or not organization.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Organization not found or inactive"
            )
        
        # Check if username already exists
        username_result = await self.db.execute(
            select(User).where(User.username == register_data.username)
        )
        if username_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered"
            )
        
        # Check if email already exists
        email_result = await self.db.execute(
            select(User).where(User.email == register_data.email)
        )
        if email_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create user
        hashed_password = get_password_hash(register_data.password)
        verification_token = secrets.token_urlsafe(32)
        
        user = User(
            username=register_data.username,
            email=register_data.email,
            hashed_password=hashed_password,
            first_name=register_data.first_name,
            last_name=register_data.last_name,
            middle_name=register_data.middle_name,
            phone=register_data.phone,
            role=register_data.role,
            status=UserStatus.PENDING,
            organization_id=organization.id,
            email_verification_token=verification_token
        )
        
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        
        # Send verification email
        if self.email_service:
            await self.email_service.send_email_verification(
                user.email,
                user.first_name,
                verification_token
            )
        
        return {
            "user_id": user.id,
            "username": user.username,
            "email": user.email,
            "message": "Registration successful. Please check your email to verify your account.",
            "verification_required": True
        }
    
    async def verify_email(self, token: str) -> bool:
        """Verify user email."""
        
        # Find user with verification token
        query = select(User).where(
            and_(
                User.email_verification_token == token,
                User.is_email_verified == False
            )
        )
        result = await self.db.execute(query)
        user = result.scalar_one_or_none()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired verification token"
            )
        
        # Mark email as verified
        user.is_email_verified = True
        user.email_verification_token = None
        user.status = UserStatus.ACTIVE
        
        await self.db.commit()
        return True
    
    async def request_password_reset(self, email: str, organization_slug: Optional[str] = None) -> bool:
        """Request password reset."""
        
        # Build query conditions
        conditions = [User.email == email]
        
        if organization_slug:
            org_result = await self.db.execute(
                select(Organization).where(Organization.slug == organization_slug)
            )
            organization = org_result.scalar_one_or_none()
            
            if organization:
                conditions.append(User.organization_id == organization.id)
        
        # Find user
        query = select(User).where(and_(*conditions))
        result = await self.db.execute(query)
        user = result.scalar_one_or_none()
        
        if not user:
            # Don't reveal if email exists or not for security
            return True
        
        # Generate reset token
        reset_token = generate_password_reset_token(user.email)
        
        # Store reset token
        user.password_reset_token = reset_token
        user.password_reset_expires = datetime.utcnow() + timedelta(hours=1)
        
        await self.db.commit()
        
        # Send reset email
        if self.email_service:
            await self.email_service.send_password_reset(
                user.email,
                user.first_name,
                reset_token
            )
        
        return True
    
    async def reset_password(self, token: str, new_password: str) -> bool:
        """Reset password using token."""
        
        # Verify token
        email = verify_password_reset_token(token)
        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired reset token"
            )
        
        # Find user
        query = select(User).where(
            and_(
                User.email == email,
                User.password_reset_token == token,
                User.password_reset_expires > datetime.utcnow()
            )
        )
        result = await self.db.execute(query)
        user = result.scalar_one_or_none()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired reset token"
            )
        
        # Update password
        user.hashed_password = get_password_hash(new_password)
        user.password_reset_token = None
        user.password_reset_expires = None
        user.password_changed_at = datetime.utcnow()
        
        # Revoke all refresh tokens
        await self.logout(user_id=user.id, logout_all_devices=True)
        
        await self.db.commit()
        return True
    
    async def change_password(
        self,
        user: User,
        current_password: str,
        new_password: str
    ) -> bool:
        """Change user password."""
        
        # Verify current password
        if not verify_password(current_password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect"
            )
        
        # Update password
        user.hashed_password = get_password_hash(new_password)
        user.password_changed_at = datetime.utcnow()
        
        # Revoke all refresh tokens except current session
        await self.logout(user_id=user.id, logout_all_devices=True)
        
        await self.db.commit()
        return True
    
    async def _increment_failed_login_attempts(self, user: User) -> None:
        """Increment failed login attempts and lock account if needed."""
        user.failed_login_attempts += 1
        
        if user.failed_login_attempts >= settings.MAX_LOGIN_ATTEMPTS:
            user.locked_until = datetime.utcnow() + timedelta(
                minutes=settings.LOCKOUT_DURATION_MINUTES
            )
        
        await self.db.commit()
    
    async def _check_login_rate_limit(self, ip_address: Optional[str]) -> None:
        """Check login rate limiting."""
        if not ip_address:
            return
        
        key = f"login_rate_limit:{ip_address}"
        current_count = await redis_client.get(key)
        
        if current_count is None:
            await redis_client.setex(key, 300, 1)  # 5 minutes
        else:
            current_count = int(current_count)
            if current_count >= 10:  # Max 10 login attempts per 5 minutes
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many login attempts. Please try again later."
                )
            await redis_client.incr(key)
    
    async def _log_failed_login_attempt(self, username: str, ip_address: Optional[str]) -> None:
        """Log failed login attempt."""
        # Implementation for audit logging
        pass
    
    async def _log_successful_login(self, user: User, ip_address: Optional[str]) -> None:
        """Log successful login."""
        # Implementation for audit logging
        pass