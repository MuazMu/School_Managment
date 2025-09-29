from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Date, Time, Text
from sqlalchemy.orm import relationship
from .base import TenantBaseModel
import enum


class AttendanceStatus(str, enum.Enum):
    """Attendance status."""
    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    EXCUSED = "excused"
    SICK = "sick"
    HOLIDAY = "holiday"


class Attendance(TenantBaseModel):
    """Student attendance model."""
    
    __tablename__ = "attendance"
    
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    date = Column(Date, nullable=False)
    
    # Attendance details
    status = Column(String(20), default=AttendanceStatus.PRESENT, nullable=False)
    check_in_time = Column(Time)
    check_out_time = Column(Time)
    
    # Additional information
    notes = Column(Text)
    marked_by = Column(Integer, ForeignKey("teachers.id"))
    marked_at = Column(DateTime)
    
    # For partial attendance (specific periods)
    period = Column(String(20))  # morning, afternoon, period_1, period_2, etc.
    subject_id = Column(Integer, ForeignKey("subjects.id"))
    
    # Relationships
    student = relationship("Student", back_populates="attendances")
    marked_by_teacher = relationship("Teacher")
    subject = relationship("Subject")
    
    def __repr__(self):
        return f"<Attendance(student_id={self.student_id}, date={self.date}, status='{self.status}')>"
    
    @property
    def is_present(self) -> bool:
        """Check if student was present."""
        return self.status in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]


class TeacherAttendance(TenantBaseModel):
    """Teacher attendance model."""
    
    __tablename__ = "teacher_attendance"
    
    teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=False)
    date = Column(Date, nullable=False)
    
    # Attendance details
    status = Column(String(20), default=AttendanceStatus.PRESENT, nullable=False)
    check_in_time = Column(Time)
    check_out_time = Column(Time)
    
    # Work hours
    scheduled_hours = Column(Integer, default=8)
    actual_hours = Column(Integer)
    overtime_hours = Column(Integer, default=0)
    
    # Additional information
    notes = Column(Text)
    marked_by = Column(Integer, ForeignKey("users.id"))  # HR or admin
    marked_at = Column(DateTime)
    
    # Leave details if absent
    leave_type = Column(String(20))  # sick, casual, earned, maternity, etc.
    leave_approved_by = Column(Integer, ForeignKey("users.id"))
    
    # Relationships
    teacher = relationship("Teacher", back_populates="attendances")
    marked_by_user = relationship("User", foreign_keys=[marked_by])
    leave_approved_by_user = relationship("User", foreign_keys=[leave_approved_by])
    
    def __repr__(self):
        return f"<TeacherAttendance(teacher_id={self.teacher_id}, date={self.date}, status='{self.status}')>"
    
    @property
    def is_present(self) -> bool:
        """Check if teacher was present."""
        return self.status in [AttendanceStatus.PRESENT, AttendanceStatus.LATE]
    
    @property
    def total_hours(self) -> int:
        """Calculate total working hours."""
        return (self.actual_hours or 0) + (self.overtime_hours or 0)