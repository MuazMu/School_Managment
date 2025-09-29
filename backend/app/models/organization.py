from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, JSON
from sqlalchemy.orm import relationship
from .base import BaseModel
from typing import Dict, Any


class Organization(BaseModel):
    """Organization/School model for multi-tenancy."""
    
    __tablename__ = "organizations"
    
    name = Column(String(255), nullable=False)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text)
    
    # Contact Information
    email = Column(String(255), nullable=False)
    phone = Column(String(20))
    website = Column(String(255))
    
    # Address
    address_line1 = Column(String(255))
    address_line2 = Column(String(255))
    city = Column(String(100))
    state = Column(String(100))
    postal_code = Column(String(20))
    country = Column(String(100))
    
    # Settings
    settings = Column(JSON, default=dict)
    
    # Status
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    
    # Subscription
    subscription_type = Column(String(50), default="basic", nullable=False)
    subscription_expires_at = Column(DateTime(timezone=True))
    
    # Logo and branding
    logo_url = Column(String(500))
    primary_color = Column(String(7), default="#007bff")  # Hex color
    secondary_color = Column(String(7), default="#6c757d")
    
    # Relationships
    users = relationship("User", back_populates="organization", cascade="all, delete-orphan")
    students = relationship("Student", back_populates="organization", cascade="all, delete-orphan")
    teachers = relationship("Teacher", back_populates="organization", cascade="all, delete-orphan")
    classes = relationship("Class", back_populates="organization", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Organization(id={self.id}, name='{self.name}', slug='{self.slug}')>"
    
    @property
    def is_subscription_active(self) -> bool:
        """Check if subscription is active."""
        if not self.subscription_expires_at:
            return True  # Lifetime subscription
        return self.subscription_expires_at > func.now()
    
    def get_setting(self, key: str, default: Any = None) -> Any:
        """Get organization setting."""
        return self.settings.get(key, default) if self.settings else default
    
    def set_setting(self, key: str, value: Any) -> None:
        """Set organization setting."""
        if not self.settings:
            self.settings = {}
        self.settings[key] = value