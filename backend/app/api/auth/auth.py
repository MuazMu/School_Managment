from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Any, Dict

from app.core.database import get_database_session
from app.services.auth_service import AuthService
from app.schemas.auth import (
    LoginRequest, LoginResponse, RefreshTokenRequest, RefreshTokenResponse,
    LogoutRequest, RegisterRequest, RegisterResponse,
    EmailVerificationRequest, EmailVerificationResponse,
    PasswordResetRequest, PasswordResetResponse,
    PasswordResetConfirmRequest, PasswordResetConfirmResponse,
    ChangePasswordRequest, ChangePasswordResponse
)
from app.core.dependencies import get_current_active_user, RateLimiter
from app.models.user import User
from app.core.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])
security = HTTPBearer()
rate_limiter = RateLimiter(requests_per_minute=10)  # Stricter rate limiting for auth


@router.post("/login", response_model=LoginResponse)
async def login(
    request: Request,
    login_data: LoginRequest,
    db: AsyncSession = Depends(get_database_session),
    _: Any = Depends(rate_limiter)
):
    """
    Authenticate user and return access/refresh tokens.
    
    - **username**: Username or email address
    - **password**: User password
    - **organization_slug**: Organization identifier (optional)
    - **remember_me**: Keep user logged in longer
    - **device_info**: Device information for security
    """
    auth_service = AuthService(db)
    
    # Get client IP and user agent
    client_ip = request.client.host
    user_agent = request.headers.get("user-agent")
    
    try:
        result = await auth_service.login(
            login_data,
            ip_address=client_ip,
            user_agent=user_agent
        )
        return result
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Login failed"
        )


@router.post("/refresh", response_model=RefreshTokenResponse)
async def refresh_token(
    token_data: RefreshTokenRequest,
    db: AsyncSession = Depends(get_database_session),
    _: Any = Depends(rate_limiter)
):
    """
    Refresh access token using refresh token.
    
    - **refresh_token**: Valid refresh token
    """
    auth_service = AuthService(db)
    
    try:
        result = await auth_service.refresh_access_token(token_data.refresh_token)
        return result
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Token refresh failed"
        )


@router.post("/logout")
async def logout(
    logout_data: LogoutRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_database_session)
):
    """
    Logout user by revoking refresh tokens.
    
    - **refresh_token**: Refresh token to revoke (optional)
    - **logout_all_devices**: Logout from all devices
    """
    auth_service = AuthService(db)
    
    try:
        await auth_service.logout(
            refresh_token=logout_data.refresh_token,
            user_id=current_user.id,
            logout_all_devices=logout_data.logout_all_devices
        )
        return {"message": "Logged out successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Logout failed"
        )


@router.post("/register", response_model=RegisterResponse)
async def register(
    register_data: RegisterRequest,
    db: AsyncSession = Depends(get_database_session),
    _: Any = Depends(rate_limiter)
):
    """
    Register new user account.
    
    - **username**: Unique username (3-50 characters)
    - **email**: Valid email address
    - **password**: Strong password (min 8 chars, mixed case, numbers, symbols)
    - **first_name**: User's first name
    - **last_name**: User's last name
    - **role**: User role (student, teacher, parent, staff)
    - **organization_slug**: Organization identifier
    - **accept_terms**: Must accept terms and conditions
    """
    auth_service = AuthService(db)
    
    try:
        result = await auth_service.register(register_data)
        return result
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Registration failed"
        )


@router.post("/verify-email", response_model=EmailVerificationResponse)
async def verify_email(
    verification_data: EmailVerificationRequest,
    db: AsyncSession = Depends(get_database_session)
):
    """
    Verify user email address using verification token.
    
    - **token**: Email verification token
    """
    auth_service = AuthService(db)
    
    try:
        success = await auth_service.verify_email(verification_data.token)
        return {
            "message": "Email verified successfully" if success else "Verification failed",
            "verified": success
        }
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Email verification failed"
        )


@router.post("/password-reset", response_model=PasswordResetResponse)
async def request_password_reset(
    reset_data: PasswordResetRequest,
    db: AsyncSession = Depends(get_database_session),
    _: Any = Depends(rate_limiter)
):
    """
    Request password reset token.
    
    - **email**: Email address associated with account
    - **organization_slug**: Organization identifier (optional)
    """
    auth_service = AuthService(db)
    
    try:
        success = await auth_service.request_password_reset(
            reset_data.email,
            reset_data.organization_slug
        )
        return {
            "message": "If the email exists, a password reset link has been sent.",
            "reset_token_sent": success
        }
    except Exception as e:
        # Always return success to prevent email enumeration
        return {
            "message": "If the email exists, a password reset link has been sent.",
            "reset_token_sent": True
        }


@router.post("/password-reset/confirm", response_model=PasswordResetConfirmResponse)
async def confirm_password_reset(
    reset_data: PasswordResetConfirmRequest,
    db: AsyncSession = Depends(get_database_session)
):
    """
    Confirm password reset with token and new password.
    
    - **token**: Password reset token
    - **new_password**: New strong password
    """
    auth_service = AuthService(db)
    
    try:
        success = await auth_service.reset_password(
            reset_data.token,
            reset_data.new_password
        )
        return {
            "message": "Password reset successfully" if success else "Reset failed",
            "password_reset": success
        }
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Password reset failed"
        )


@router.post("/change-password", response_model=ChangePasswordResponse)
async def change_password(
    password_data: ChangePasswordRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_database_session)
):
    """
    Change user password (requires authentication).
    
    - **current_password**: Current password for verification
    - **new_password**: New strong password
    """
    auth_service = AuthService(db)
    
    try:
        success = await auth_service.change_password(
            current_user,
            password_data.current_password,
            password_data.new_password
        )
        return {
            "message": "Password changed successfully" if success else "Password change failed",
            "password_changed": success,
            "logout_required": True  # Force re-login for security
        }
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Password change failed"
        )


@router.get("/me")
async def get_current_user_info(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_database_session)
):
    """
    Get current authenticated user information.
    """
    # Get organization info
    from sqlalchemy import select
    from app.models.organization import Organization
    
    org_result = await db.execute(
        select(Organization).where(Organization.id == current_user.organization_id)
    )
    organization = org_result.scalar_one()
    
    return {
        "user": {
            "id": current_user.id,
            "username": current_user.username,
            "email": current_user.email,
            "first_name": current_user.first_name,
            "last_name": current_user.last_name,
            "full_name": current_user.full_name,
            "role": current_user.role,
            "status": current_user.status,
            "avatar_url": current_user.avatar_url,
            "phone": current_user.phone,
            "is_email_verified": current_user.is_email_verified,
            "last_login": current_user.last_login,
            "created_at": current_user.created_at
        },
        "organization": {
            "id": organization.id,
            "name": organization.name,
            "slug": organization.slug,
            "email": organization.email,
            "website": organization.website
        }
    }


@router.post("/validate-token")
async def validate_token(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    current_user: User = Depends(get_current_active_user)
):
    """
    Validate access token and return user info.
    """
    return {
        "valid": True,
        "user_id": current_user.id,
        "organization_id": current_user.organization_id,
        "role": current_user.role,
        "permissions": []  # TODO: Implement permissions
    }