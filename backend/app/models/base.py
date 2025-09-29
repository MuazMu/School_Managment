from sqlalchemy import Column, Integer, DateTime, String, Boolean, Text
from sqlalchemy.sql import func
from sqlalchemy.ext.declarative import declared_attr
from app.core.database import Base
from typing import Any
import uuid


class TimestampMixin:
    """Mixin for adding timestamp fields to models."""
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)


class TenantMixin:
    """Mixin for multi-tenant support."""
    
    @declared_attr
    def organization_id(cls):
        return Column(Integer, nullable=False, index=True)


class BaseModel(Base, TimestampMixin):
    """Base model with common fields."""
    
    __abstract__ = True
    
    id = Column(Integer, primary_key=True, index=True)
    
    def to_dict(self) -> dict[str, Any]:
        """Convert model to dictionary."""
        return {c.name: getattr(self, c.name) for c in self.__table__.columns}


class TenantBaseModel(BaseModel, TenantMixin):
    """Base model for tenant-specific entities."""
    
    __abstract__ = True
    
    is_active = Column(Boolean, default=True, nullable=False)
    
    def __repr__(self):
        return f"<{self.__class__.__name__}(id={self.id}, organization_id={self.organization_id})>"