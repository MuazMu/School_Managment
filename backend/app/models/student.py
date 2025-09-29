from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, JSON, Numeric, Date
from sqlalchemy.orm import relationship
from .base import TenantBaseModel
from typing import Dict, Any, List
import enum


class StudentStatus(str, enum.Enum):
    """Student status."""
    ACTIVE = "active"
    INACTIVE = "inactive"
    GRADUATED = "graduated"
    TRANSFERRED = "transferred"
    SUSPENDED = "suspended"
    EXPELLED = "expelled"


class Student(TenantBaseModel):
    """Student model."""
    
    __tablename__ = "students"
    
    # Basic Information
    student_id = Column(String(50), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    
    # Academic Information
    admission_date = Column(Date, nullable=False)
    graduation_date = Column(Date)
    current_grade = Column(String(10))
    section = Column(String(10))
    roll_number = Column(String(20))
    
    # Status
    status = Column(String(20), default=StudentStatus.ACTIVE, nullable=False)
    
    # Guardian Information
    guardian_name = Column(String(255))
    guardian_relationship = Column(String(50))
    guardian_phone = Column(String(20))
    guardian_email = Column(String(255))
    guardian_address = Column(Text)
    
    # Emergency Contact
    emergency_contact_name = Column(String(255))
    emergency_contact_phone = Column(String(20))
    emergency_contact_relationship = Column(String(50))
    
    # Medical Information
    blood_group = Column(String(5))
    medical_conditions = Column(Text)
    allergies = Column(Text)
    medications = Column(Text)
    
    # Academic Records
    previous_school = Column(String(255))
    transfer_certificate_number = Column(String(100))
    
    # Additional Information
    notes = Column(Text)
    custom_fields = Column(JSON, default=dict)
    
    # Financial
    fee_concession_percentage = Column(Numeric(5, 2), default=0)
    scholarship_details = Column(Text)
    
    # Relationships
    user = relationship("User", back_populates="student_profile")
    organization = relationship("Organization", back_populates="students")
    
    # Academic relationships
    enrollments = relationship("Enrollment", back_populates="student", cascade="all, delete-orphan")
    attendances = relationship("Attendance", back_populates="student", cascade="all, delete-orphan")
    grades = relationship("Grade", back_populates="student", cascade="all, delete-orphan")
    fee_records = relationship("FeeRecord", back_populates="student", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Student(id={self.id}, student_id='{self.student_id}', user_id={self.user_id})>"
    
    @property
    def full_name(self) -> str:
        """Get student's full name from user."""
        return self.user.full_name if self.user else ""
    
    @property
    def age(self) -> int:
        """Calculate student's age."""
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
    
    @property
    def is_active(self) -> bool:
        """Check if student is active."""
        return self.status == StudentStatus.ACTIVE