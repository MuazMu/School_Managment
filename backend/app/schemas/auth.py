from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, Dict, Any
from datetime import datetime
from app.models.user import UserRole


class LoginRequest(BaseModel):
    """Schema for login request."""
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=1)
    organization_slug: Optional[str] = Field(None, min_length=3, max_length=100)
    remember_me: bool = False
    
    # Device information for security
    device_info: Optional[str] = Field(None, max_length=255)
    user_agent: Optional[str] = Field(None, max_length=500)


class LoginResponse(BaseModel):
    """Schema for login response."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: Dict[str, Any]
    organization: Dict[str, Any]
    permissions: Optional[List[str]] = None


class RefreshTokenRequest(BaseModel):
    """Schema for refresh token request."""
    refresh_token: str


class RefreshTokenResponse(BaseModel):
    """Schema for refresh token response."""
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class LogoutRequest(BaseModel):
    """Schema for logout request."""
    refresh_token: Optional[str] = None
    logout_all_devices: bool = False


class RegisterRequest(BaseModel):
    """Schema for user registration."""
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, regex=r'^[+]?[1-9]?[0-9]{7,15}$')
    role: UserRole = UserRole.STUDENT
    organization_slug: str = Field(..., min_length=3, max_length=100)
    
    # Terms and conditions
    accept_terms: bool = Field(..., description="Must accept terms and conditions")
    
    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        if not any(c in '!@#$%^&*()_+-=[]{}|;:,.<>?' for c in v):
            raise ValueError('Password must contain at least one special character')
        return v
    
    @validator('accept_terms')
    def validate_terms(cls, v):
        if not v:
            raise ValueError('Must accept terms and conditions')
        return v
    
    class Config:
        use_enum_values = True


class RegisterResponse(BaseModel):
    """Schema for registration response."""
    user_id: int
    username: str
    email: str
    message: str
    verification_required: bool = True


class EmailVerificationRequest(BaseModel):
    """Schema for email verification."""
    token: str


class EmailVerificationResponse(BaseModel):
    """Schema for email verification response."""
    message: str
    verified: bool


class ResendVerificationRequest(BaseModel):
    """Schema for resending verification email."""
    email: EmailStr


class PasswordResetRequest(BaseModel):
    """Schema for password reset request."""
    email: EmailStr
    organization_slug: Optional[str] = Field(None, min_length=3, max_length=100)


class PasswordResetResponse(BaseModel):
    """Schema for password reset response."""
    message: str
    reset_token_sent: bool


class PasswordResetConfirmRequest(BaseModel):
    """Schema for password reset confirmation."""
    token: str
    new_password: str = Field(..., min_length=8, max_length=128)
    
    @validator('new_password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        if not any(c in '!@#$%^&*()_+-=[]{}|;:,.<>?' for c in v):
            raise ValueError('Password must contain at least one special character')
        return v


class PasswordResetConfirmResponse(BaseModel):
    """Schema for password reset confirmation response."""
    message: str
    password_reset: bool


class TokenValidationRequest(BaseModel):
    """Schema for token validation."""
    token: str


class TokenValidationResponse(BaseModel):
    """Schema for token validation response."""
    valid: bool
    user_id: Optional[int] = None
    organization_id: Optional[int] = None
    expires_at: Optional[datetime] = None
    permissions: Optional[List[str]] = None


class ChangePasswordRequest(BaseModel):
    """Schema for changing password (authenticated user)."""
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)
    
    @validator('new_password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        if not any(c in '!@#$%^&*()_+-=[]{}|;:,.<>?' for c in v):
            raise ValueError('Password must contain at least one special character')
        return v


class ChangePasswordResponse(BaseModel):
    """Schema for change password response."""
    message: str
    password_changed: bool
    logout_required: bool = True


class TwoFactorSetupRequest(BaseModel):
    """Schema for two-factor authentication setup."""
    enable: bool
    verification_code: Optional[str] = Field(None, min_length=6, max_length=6)


class TwoFactorSetupResponse(BaseModel):
    """Schema for two-factor authentication setup response."""
    enabled: bool
    qr_code_url: Optional[str] = None
    backup_codes: Optional[List[str]] = None
    secret_key: Optional[str] = None


class SessionInfo(BaseModel):
    """Schema for session information."""
    session_id: str
    user_id: int
    organization_id: int
    device_info: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime
    last_activity: datetime
    expires_at: datetime
    is_current: bool


class ActiveSessionsResponse(BaseModel):
    """Schema for active sessions response."""
    sessions: List[SessionInfo]
    total: int


class RevokeSessionRequest(BaseModel):
    """Schema for revoking a session."""
    session_id: str


class RevokeSessionResponse(BaseModel):
    """Schema for revoke session response."""
    message: str
    revoked: bool