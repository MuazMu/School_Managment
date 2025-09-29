from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, JSON, Numeric, Date
from sqlalchemy.orm import relationship
from .base import TenantBaseModel
from typing import Dict, Any, List
import enum


class TeacherStatus(str, enum.Enum):
    """Teacher status."""
    ACTIVE = "active"
    INACTIVE = "inactive"
    ON_LEAVE = "on_leave"
    TERMINATED = "terminated"
    RETIRED = "retired"


class Teacher(TenantBaseModel):
    """Teacher model."""
    
    __tablename__ = "teachers"
    
    # Basic Information
    employee_id = Column(String(50), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    
    # Employment Information
    hire_date = Column(Date, nullable=False)
    termination_date = Column(Date)
    employment_type = Column(String(20), default="full_time")  # full_time, part_time, contract
    department = Column(String(100))
    position = Column(String(100))
    
    # Status
    status = Column(String(20), default=TeacherStatus.ACTIVE, nullable=False)
    
    # Professional Information
    qualifications = Column(Text)
    experience_years = Column(Integer, default=0)
    specializations = Column(JSON, default=list)  # List of subjects/areas
    certifications = Column(JSON, default=list)
    
    # Contact Information (work)
    work_phone = Column(String(20))
    work_email = Column(String(255))
    office_location = Column(String(100))
    
    # Emergency Contact
    emergency_contact_name = Column(String(255))
    emergency_contact_phone = Column(String(20))
    emergency_contact_relationship = Column(String(50))
    
    # Salary and Benefits
    base_salary = Column(Numeric(10, 2))
    salary_currency = Column(String(3), default="USD")
    
    # Additional Information
    notes = Column(Text)
    custom_fields = Column(JSON, default=dict)
    
    # Performance
    performance_rating = Column(Numeric(3, 2))  # 0.00 to 5.00
    last_performance_review = Column(Date)
    
    # Relationships
    user = relationship("User", back_populates="teacher_profile")
    organization = relationship("Organization", back_populates="teachers")
    
    # Teaching relationships
    class_assignments = relationship("ClassTeacher", back_populates="teacher", cascade="all, delete-orphan")
    subject_assignments = relationship("SubjectTeacher", back_populates="teacher", cascade="all, delete-orphan")
    attendances = relationship("TeacherAttendance", back_populates="teacher", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Teacher(id={self.id}, employee_id='{self.employee_id}', user_id={self.user_id})>"
    
    @property
    def full_name(self) -> str:
        """Get teacher's full name from user."""
        return self.user.full_name if self.user else ""
    
    @property
    def age(self) -> int:
        """Calculate teacher's age."""
        if not self.user or not self.user.date_of_birth:
            return 0
        from datetime import date
        today = date.today()
        return today.year - self.user.date_of_birth.year - ((today.month, today.day) < (self.user.date_of_birth.month, self.user.date_of_birth.day))
    
    def get_custom_field(self, key: str, default: Any = None) -> Any:
        """Get custom field value."""
        return self.custom_fields.get(key, default) if self.custom_fields else default
    
    def set_custom_field(self, key: str, value: Any) -> None:
        """Set custom field value."""
        if not self.custom_fields:
            self.custom_fields = {}
        self.custom_fields[key] = value
    
    def add_specialization(self, specialization: str) -> None:
        """Add a specialization."""
        if not self.specializations:
            self.specializations = []
        if specialization not in self.specializations:
            self.specializations.append(specialization)
    
    def remove_specialization(self, specialization: str) -> None:
        """Remove a specialization."""
        if self.specializations and specialization in self.specializations:
            self.specializations.remove(specialization)
    
    @property
    def is_active(self) -> bool:
        """Check if teacher is active."""
        return self.status == TeacherStatus.ACTIVE
    
    @property
    def years_of_service(self) -> int:
        """Calculate years of service."""
        if not self.hire_date:
            return 0
        from datetime import date
        end_date = self.termination_date or date.today()
        return end_date.year - self.hire_date.year