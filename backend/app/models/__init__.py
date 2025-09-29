# Import all models to ensure they are registered with SQLAlchemy
from .base import BaseModel, TenantBaseModel
from .organization import Organization
from .user import User, UserRole, UserStatus, RefreshToken
from .student import Student, StudentStatus
from .teacher import Teacher, TeacherStatus
from .academic import (
    Class, Subject, Enrollment, ClassTeacher, SubjectTeacher,
    Grade, Assignment, AssignmentSubmission
)
from .attendance import Attendance, TeacherAttendance, AttendanceStatus
from .payment import (
    FeeType, FeeRecord, Payment, PaymentReminder,
    PaymentStatus, PaymentMethod
)
from .notification import (
    Notification, NotificationTemplate, NotificationPreference,
    AnnouncementBoard, NotificationType, NotificationPriority,
    NotificationChannel
)

# Export all models
__all__ = [
    # Base models
    "BaseModel",
    "TenantBaseModel",
    
    # Organization
    "Organization",
    
    # User models
    "User",
    "UserRole",
    "UserStatus",
    "RefreshToken",
    
    # Student models
    "Student",
    "StudentStatus",
    
    # Teacher models
    "Teacher",
    "TeacherStatus",
    
    # Academic models
    "Class",
    "Subject",
    "Enrollment",
    "ClassTeacher",
    "SubjectTeacher",
    "Grade",
    "Assignment",
    "AssignmentSubmission",
    
    # Attendance models
    "Attendance",
    "TeacherAttendance",
    "AttendanceStatus",
    
    # Payment models
    "FeeType",
    "FeeRecord",
    "Payment",
    "PaymentReminder",
    "PaymentStatus",
    "PaymentMethod",
    
    # Notification models
    "Notification",
    "NotificationTemplate",
    "NotificationPreference",
    "AnnouncementBoard",
    "NotificationType",
    "NotificationPriority",
    "NotificationChannel",
]