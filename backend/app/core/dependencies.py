from typing import Optional, List, Annotated
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import JWTError

from app.core.database import get_database_session
from app.core.security import verify_token
from app.models.user import User, UserRole, UserStatus
from app.models.organization import Organization
from app.core.config import settings
import redis
from functools import wraps

# Redis client for caching and rate limiting
redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)

# HTTP Bearer token security
security = HTTPBearer(auto_error=False)


class TenantContext:
    """Context for multi-tenant operations."""
    
    def __init__(self, organization_id: int, organization: Organization, user: User):
        self.organization_id = organization_id
        self.organization = organization
        self.user = user
    
    def __repr__(self):
        return f"<TenantContext(org_id={self.organization_id}, user_id={self.user.id})>"


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: AsyncSession = Depends(get_database_session)
) -> User:
    """Get current authenticated user."""
    
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Verify token
    payload = verify_token(credentials.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Check if token is blacklisted
    if settings.TOKEN_BLACKLIST_ENABLED:
        is_blacklisted = await redis_client.get(f"blacklist:{credentials.credentials}")
        if is_blacklisted:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has been revoked",
                headers={"WWW-Authenticate": "Bearer"},
            )
    
    # Get user from database
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Check if user can login
    if not user.can_login:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled or locked",
        )
    
    return user


async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """Get current active user."""
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    return current_user


async def get_tenant_context(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_database_session)
) -> TenantContext:
    """Get tenant context for multi-tenant operations."""
    
    # Get organization
    result = await db.execute(
        select(Organization).where(Organization.id == current_user.organization_id)
    )
    organization = result.scalar_one_or_none()
    
    if not organization:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found"
        )
    
    if not organization.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization is not active"
        )
    
    return TenantContext(
        organization_id=organization.id,
        organization=organization,
        user=current_user
    )


def require_roles(allowed_roles: List[UserRole]):
    """Dependency factory for role-based access control."""
    
    def role_checker(current_user: User = Depends(get_current_active_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return current_user
    
    return role_checker


def require_admin():
    """Require admin or super_admin role."""
    return require_roles([UserRole.ADMIN, UserRole.SUPER_ADMIN])


def require_teacher_or_admin():
    """Require teacher, admin, or super_admin role."""
    return require_roles([UserRole.TEACHER, UserRole.ADMIN, UserRole.SUPER_ADMIN])


def require_super_admin():
    """Require super_admin role."""
    return require_roles([UserRole.SUPER_ADMIN])


async def get_current_student(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_database_session)
):
    """Get current user's student profile."""
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student access required"
        )
    
    if not current_user.student_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found"
        )
    
    return current_user.student_profile


async def get_current_teacher(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_database_session)
):
    """Get current user's teacher profile."""
    if current_user.role != UserRole.TEACHER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teacher access required"
        )
    
    if not current_user.teacher_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher profile not found"
        )
    
    return current_user.teacher_profile


class PermissionChecker:
    """Permission-based access control."""
    
    def __init__(self, required_permissions: List[str]):
        self.required_permissions = required_permissions
    
    async def __call__(self, current_user: User = Depends(get_current_active_user)) -> User:
        user_permissions = await self._get_user_permissions(current_user)
        
        for permission in self.required_permissions:
            if permission not in user_permissions:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Missing required permission: {permission}"
                )
        
        return current_user
    
    async def _get_user_permissions(self, user: User) -> List[str]:
        """Get user permissions based on role."""
        permissions = []
        
        if user.role == UserRole.SUPER_ADMIN:
            permissions = [
                "user:create", "user:read", "user:update", "user:delete",
                "organization:create", "organization:read", "organization:update", "organization:delete",
                "student:create", "student:read", "student:update", "student:delete",
                "teacher:create", "teacher:read", "teacher:update", "teacher:delete",
                "class:create", "class:read", "class:update", "class:delete",
                "grade:create", "grade:read", "grade:update", "grade:delete",
                "payment:create", "payment:read", "payment:update", "payment:delete",
                "report:read", "report:generate",
                "system:configure"
            ]
        elif user.role == UserRole.ADMIN:
            permissions = [
                "user:create", "user:read", "user:update",
                "student:create", "student:read", "student:update", "student:delete",
                "teacher:create", "teacher:read", "teacher:update", "teacher:delete",
                "class:create", "class:read", "class:update", "class:delete",
                "grade:read", "grade:update",
                "payment:create", "payment:read", "payment:update",
                "report:read", "report:generate"
            ]
        elif user.role == UserRole.TEACHER:
            permissions = [
                "student:read",
                "class:read",
                "grade:create", "grade:read", "grade:update",
                "attendance:create", "attendance:read", "attendance:update",
                "assignment:create", "assignment:read", "assignment:update",
                "report:read"
            ]
        elif user.role == UserRole.STUDENT:
            permissions = [
                "student:read:own",
                "grade:read:own",
                "attendance:read:own",
                "assignment:read", "assignment:submit",
                "payment:read:own"
            ]
        elif user.role == UserRole.PARENT:
            permissions = [
                "student:read:children",
                "grade:read:children",
                "attendance:read:children",
                "payment:read:children",
                "report:read:children"
            ]
        elif user.role == UserRole.STAFF:
            permissions = [
                "student:read",
                "teacher:read",
                "payment:read", "payment:update",
                "report:read"
            ]
        
        return permissions


def require_permissions(permissions: List[str]):
    """Dependency factory for permission-based access control."""
    return PermissionChecker(permissions)


# Rate limiting dependency
class RateLimiter:
    """Rate limiting dependency."""
    
    def __init__(self, requests_per_minute: int = 60):
        self.requests_per_minute = requests_per_minute
    
    async def __call__(self, request: Request):
        # Get client IP
        client_ip = request.client.host
        
        # Create rate limit key
        key = f"rate_limit:{client_ip}:{request.url.path}"
        
        # Check current count
        current_count = await redis_client.get(key)
        
        if current_count is None:
            # First request
            await redis_client.setex(key, 60, 1)
        else:
            current_count = int(current_count)
            if current_count >= self.requests_per_minute:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded"
                )
            await redis_client.incr(key)
        
        return True


# Common dependencies
DatabaseDep = Annotated[AsyncSession, Depends(get_database_session)]
CurrentUserDep = Annotated[User, Depends(get_current_active_user)]
TenantContextDep = Annotated[TenantContext, Depends(get_tenant_context)]
AdminUserDep = Annotated[User, Depends(require_admin())]
SuperAdminUserDep = Annotated[User, Depends(require_super_admin())]
TeacherOrAdminUserDep = Annotated[User, Depends(require_teacher_or_admin())]