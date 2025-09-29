from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from .base import TenantBaseModel
import enum


class NotificationType(str, enum.Enum):
    """Notification types."""
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    SUCCESS = "success"
    ANNOUNCEMENT = "announcement"
    REMINDER = "reminder"
    ASSIGNMENT = "assignment"
    GRADE = "grade"
    ATTENDANCE = "attendance"
    PAYMENT = "payment"
    EVENT = "event"


class NotificationPriority(str, enum.Enum):
    """Notification priority levels."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class NotificationChannel(str, enum.Enum):
    """Notification delivery channels."""
    IN_APP = "in_app"
    EMAIL = "email"
    SMS = "sms"
    PUSH = "push"
    WEBSOCKET = "websocket"


class Notification(TenantBaseModel):
    """Notification model."""
    
    __tablename__ = "notifications"
    
    # Recipient
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Notification content
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    
    # Notification metadata
    type = Column(String(20), default=NotificationType.INFO, nullable=False)
    priority = Column(String(10), default=NotificationPriority.MEDIUM, nullable=False)
    
    # Channels
    channels = Column(JSON, default=list)  # List of delivery channels
    
    # Status
    is_read = Column(Boolean, default=False)
    read_at = Column(DateTime)
    
    # Scheduling
    scheduled_at = Column(DateTime)  # For scheduled notifications
    
    # Additional data
    data = Column(JSON, default=dict)  # Additional payload data
    action_url = Column(String(500))  # URL for action button
    action_text = Column(String(100))  # Text for action button
    
    # Delivery tracking
    delivery_attempts = Column(Integer, default=0)
    last_delivery_attempt = Column(DateTime)
    delivery_status = Column(JSON, default=dict)  # Status per channel
    
    # Expiry
    expires_at = Column(DateTime)
    
    # Relationships
    user = relationship("User", back_populates="notifications")
    
    def __repr__(self):
        return f"<Notification(id={self.id}, user_id={self.user_id}, title='{self.title[:50]}')>"
    
    @property
    def is_expired(self) -> bool:
        """Check if notification is expired."""
        if not self.expires_at:
            return False
        from datetime import datetime
        return datetime.utcnow() > self.expires_at
    
    @property
    def is_urgent(self) -> bool:
        """Check if notification is urgent."""
        return self.priority == NotificationPriority.URGENT
    
    def mark_as_read(self) -> None:
        """Mark notification as read."""
        from datetime import datetime
        self.is_read = True
        self.read_at = datetime.utcnow()
    
    def add_delivery_status(self, channel: str, status: str, details: dict = None) -> None:
        """Add delivery status for a channel."""
        if not self.delivery_status:
            self.delivery_status = {}
        self.delivery_status[channel] = {
            "status": status,
            "timestamp": datetime.utcnow().isoformat(),
            "details": details or {}
        }


class NotificationTemplate(TenantBaseModel):
    """Notification template model."""
    
    __tablename__ = "notification_templates"
    
    # Template identification
    name = Column(String(100), unique=True, nullable=False)
    code = Column(String(50), unique=True, nullable=False)
    
    # Template content
    title_template = Column(String(255), nullable=False)
    message_template = Column(Text, nullable=False)
    
    # Template metadata
    type = Column(String(20), default=NotificationType.INFO, nullable=False)
    priority = Column(String(10), default=NotificationPriority.MEDIUM, nullable=False)
    
    # Default channels
    default_channels = Column(JSON, default=list)
    
    # Template variables
    variables = Column(JSON, default=list)  # List of available variables
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Additional settings
    settings = Column(JSON, default=dict)
    
    def __repr__(self):
        return f"<NotificationTemplate(id={self.id}, name='{self.name}', code='{self.code}')>"
    
    def render(self, context: dict) -> dict:
        """Render template with context variables."""
        from jinja2 import Template
        
        title_tmpl = Template(self.title_template)
        message_tmpl = Template(self.message_template)
        
        return {
            "title": title_tmpl.render(**context),
            "message": message_tmpl.render(**context),
            "type": self.type,
            "priority": self.priority,
            "channels": self.default_channels
        }


class NotificationPreference(TenantBaseModel):
    """User notification preferences."""
    
    __tablename__ = "notification_preferences"
    
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Notification type preferences
    notification_type = Column(String(20), nullable=False)
    
    # Channel preferences
    enabled_channels = Column(JSON, default=list)  # List of enabled channels
    
    # Timing preferences
    do_not_disturb_start = Column(String(5))  # HH:MM format
    do_not_disturb_end = Column(String(5))  # HH:MM format
    
    # Frequency settings
    digest_frequency = Column(String(20), default="daily")  # immediate, hourly, daily, weekly
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Relationships
    user = relationship("User")
    
    def __repr__(self):
        return f"<NotificationPreference(user_id={self.user_id}, type='{self.notification_type}')>"
    
    def is_channel_enabled(self, channel: str) -> bool:
        """Check if a channel is enabled for this notification type."""
        return channel in (self.enabled_channels or [])
    
    def is_in_do_not_disturb_hours(self) -> bool:
        """Check if current time is in do not disturb hours."""
        if not self.do_not_disturb_start or not self.do_not_disturb_end:
            return False
        
        from datetime import datetime, time
        current_time = datetime.now().time()
        start_time = time.fromisoformat(self.do_not_disturb_start)
        end_time = time.fromisoformat(self.do_not_disturb_end)
        
        if start_time <= end_time:
            return start_time <= current_time <= end_time
        else:  # Overnight period
            return current_time >= start_time or current_time <= end_time


class AnnouncementBoard(TenantBaseModel):
    """School announcement board."""
    
    __tablename__ = "announcement_board"
    
    # Announcement content
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    
    # Announcement metadata
    priority = Column(String(10), default=NotificationPriority.MEDIUM, nullable=False)
    category = Column(String(50))  # academic, administrative, event, holiday, etc.
    
    # Targeting
    target_roles = Column(JSON, default=list)  # List of user roles
    target_grades = Column(JSON, default=list)  # List of grade levels
    target_users = Column(JSON, default=list)  # Specific user IDs
    
    # Publishing
    published_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    published_at = Column(DateTime)
    
    # Scheduling
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime)
    
    # Attachments
    attachments = Column(JSON, default=list)  # List of file URLs
    
    # Status
    is_published = Column(Boolean, default=False)
    is_featured = Column(Boolean, default=False)
    
    # Engagement
    view_count = Column(Integer, default=0)
    
    # Relationships
    published_by_user = relationship("User")
    
    def __repr__(self):
        return f"<AnnouncementBoard(id={self.id}, title='{self.title[:50]}')>"
    
    @property
    def is_active(self) -> bool:
        """Check if announcement is currently active."""
        from datetime import datetime
        now = datetime.utcnow()
        
        if not self.is_published:
            return False
        
        if self.start_date > now:
            return False
        
        if self.end_date and self.end_date < now:
            return False
        
        return True
    
    def increment_view_count(self) -> None:
        """Increment view count."""
        self.view_count = (self.view_count or 0) + 1