from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Numeric, Date, Text, JSON
from sqlalchemy.orm import relationship
from .base import TenantBaseModel
import enum
from decimal import Decimal


class PaymentStatus(str, enum.Enum):
    """Payment status."""
    PENDING = "pending"
    PAID = "paid"
    PARTIAL = "partial"
    OVERDUE = "overdue"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"


class PaymentMethod(str, enum.Enum):
    """Payment methods."""
    CASH = "cash"
    BANK_TRANSFER = "bank_transfer"
    CREDIT_CARD = "credit_card"
    DEBIT_CARD = "debit_card"
    CHECK = "check"
    ONLINE = "online"
    UPI = "upi"
    WALLET = "wallet"


class FeeType(TenantBaseModel):
    """Fee type/category model."""
    
    __tablename__ = "fee_types"
    
    name = Column(String(100), nullable=False)
    description = Column(Text)
    code = Column(String(20), unique=True, nullable=False)
    
    # Fee details
    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), default="USD")
    
    # Fee configuration
    is_mandatory = Column(Boolean, default=True)
    is_recurring = Column(Boolean, default=False)
    recurrence_period = Column(String(20))  # monthly, quarterly, yearly
    
    # Academic year
    academic_year = Column(String(20), nullable=False)
    
    # Applicable to
    applicable_to_grades = Column(JSON, default=list)  # List of grade levels
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Relationships
    fee_records = relationship("FeeRecord", back_populates="fee_type", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<FeeType(id={self.id}, name='{self.name}', amount={self.amount})>"


class FeeRecord(TenantBaseModel):
    """Fee record for students."""
    
    __tablename__ = "fee_records"
    
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    fee_type_id = Column(Integer, ForeignKey("fee_types.id"), nullable=False)
    
    # Fee details
    academic_year = Column(String(20), nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    discount_amount = Column(Numeric(10, 2), default=0)
    final_amount = Column(Numeric(10, 2), nullable=False)
    
    # Due date
    due_date = Column(Date, nullable=False)
    
    # Payment status
    status = Column(String(20), default=PaymentStatus.PENDING, nullable=False)
    paid_amount = Column(Numeric(10, 2), default=0)
    remaining_amount = Column(Numeric(10, 2))
    
    # Late fee
    late_fee = Column(Numeric(10, 2), default=0)
    
    # Additional details
    notes = Column(Text)
    waived_by = Column(Integer, ForeignKey("users.id"))  # Admin who waived the fee
    waived_reason = Column(Text)
    waived_at = Column(DateTime)
    
    # Relationships
    student = relationship("Student", back_populates="fee_records")
    fee_type = relationship("FeeType", back_populates="fee_records")
    payments = relationship("Payment", back_populates="fee_record", cascade="all, delete-orphan")
    waived_by_user = relationship("User")
    
    def __repr__(self):
        return f"<FeeRecord(student_id={self.student_id}, fee_type_id={self.fee_type_id}, amount={self.final_amount})>"
    
    @property
    def is_overdue(self) -> bool:
        """Check if fee is overdue."""
        from datetime import date
        return self.due_date < date.today() and self.status != PaymentStatus.PAID
    
    @property
    def is_fully_paid(self) -> bool:
        """Check if fee is fully paid."""
        return self.paid_amount >= self.final_amount
    
    def calculate_remaining_amount(self) -> Decimal:
        """Calculate remaining amount to be paid."""
        return max(Decimal('0'), self.final_amount - self.paid_amount)


class Payment(TenantBaseModel):
    """Payment transactions."""
    
    __tablename__ = "payments"
    
    # Payment identification
    payment_id = Column(String(50), unique=True, nullable=False, index=True)
    transaction_id = Column(String(100))  # External transaction ID
    
    # Fee record
    fee_record_id = Column(Integer, ForeignKey("fee_records.id"), nullable=False)
    
    # Payment details
    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), default="USD")
    payment_method = Column(String(20), nullable=False)
    
    # Payment status
    status = Column(String(20), default=PaymentStatus.PENDING, nullable=False)
    
    # Payment dates
    payment_date = Column(DateTime, nullable=False)
    processed_at = Column(DateTime)
    
    # Payment gateway details
    gateway_name = Column(String(50))  # stripe, razorpay, paypal, etc.
    gateway_transaction_id = Column(String(100))
    gateway_response = Column(JSON)
    
    # Receipt details
    receipt_number = Column(String(50), unique=True)
    receipt_url = Column(String(500))
    
    # Bank details (for offline payments)
    bank_name = Column(String(100))
    check_number = Column(String(50))
    check_date = Column(Date)
    
    # Additional details
    notes = Column(Text)
    processed_by = Column(Integer, ForeignKey("users.id"))  # Staff who processed payment
    
    # Refund details
    refund_amount = Column(Numeric(10, 2), default=0)
    refund_reason = Column(Text)
    refunded_at = Column(DateTime)
    refunded_by = Column(Integer, ForeignKey("users.id"))
    
    # Relationships
    fee_record = relationship("FeeRecord", back_populates="payments")
    processed_by_user = relationship("User", foreign_keys=[processed_by])
    refunded_by_user = relationship("User", foreign_keys=[refunded_by])
    
    def __repr__(self):
        return f"<Payment(id={self.id}, payment_id='{self.payment_id}', amount={self.amount}, status='{self.status}')>"
    
    @property
    def is_successful(self) -> bool:
        """Check if payment is successful."""
        return self.status == PaymentStatus.PAID
    
    @property
    def net_amount(self) -> Decimal:
        """Calculate net amount after refunds."""
        return self.amount - (self.refund_amount or Decimal('0'))


class PaymentReminder(TenantBaseModel):
    """Payment reminders."""
    
    __tablename__ = "payment_reminders"
    
    fee_record_id = Column(Integer, ForeignKey("fee_records.id"), nullable=False)
    
    # Reminder details
    reminder_date = Column(Date, nullable=False)
    reminder_type = Column(String(20), nullable=False)  # email, sms, notification
    
    # Status
    is_sent = Column(Boolean, default=False)
    sent_at = Column(DateTime)
    
    # Template and content
    template_used = Column(String(100))
    message_content = Column(Text)
    
    # Delivery details
    recipient_email = Column(String(255))
    recipient_phone = Column(String(20))
    delivery_status = Column(String(20))  # sent, delivered, failed
    delivery_response = Column(JSON)
    
    # Relationships
    fee_record = relationship("FeeRecord")
    
    def __repr__(self):
        return f"<PaymentReminder(fee_record_id={self.fee_record_id}, reminder_date={self.reminder_date})>"