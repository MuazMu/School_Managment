from typing import List, Optional, Dict, Any
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from fastapi_mail.errors import ConnectionErrors
from jinja2 import Environment, FileSystemLoader, select_autoescape
from pathlib import Path
import aiofiles
import logging

from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    """Email service for sending various types of emails."""
    
    def __init__(self):
        self.conf = ConnectionConfig(
            MAIL_USERNAME=settings.MAIL_USERNAME,
            MAIL_PASSWORD=settings.MAIL_PASSWORD.get_secret_value() if settings.MAIL_PASSWORD else None,
            MAIL_FROM=settings.MAIL_FROM,
            MAIL_PORT=settings.MAIL_PORT,
            MAIL_SERVER=settings.MAIL_SERVER,
            MAIL_STARTTLS=settings.MAIL_TLS,
            MAIL_SSL_TLS=settings.MAIL_SSL,
            USE_CREDENTIALS=True,
            VALIDATE_CERTS=True,
            TEMPLATE_FOLDER=Path(__file__).parent.parent / "templates" / "email"
        )
        
        # Initialize FastMail only if email is configured
        self.fastmail = None
        if self._is_email_configured():
            try:
                self.fastmail = FastMail(self.conf)
            except Exception as e:
                logger.error(f"Failed to initialize email service: {e}")
        
        # Initialize Jinja2 environment for templates
        template_dir = Path(__file__).parent.parent / "templates" / "email"
        template_dir.mkdir(parents=True, exist_ok=True)
        
        self.jinja_env = Environment(
            loader=FileSystemLoader(str(template_dir)),
            autoescape=select_autoescape(['html', 'xml'])
        )
    
    def _is_email_configured(self) -> bool:
        """Check if email is properly configured."""
        return all([
            settings.MAIL_SERVER,
            settings.MAIL_USERNAME,
            settings.MAIL_PASSWORD,
            settings.MAIL_FROM
        ])
    
    async def send_email(
        self,
        recipients: List[str],
        subject: str,
        body: str,
        html_body: Optional[str] = None,
        attachments: Optional[List[str]] = None
    ) -> bool:
        """Send email to recipients."""
        
        if not self.fastmail:
            logger.warning("Email service not configured, skipping email send")
            return False
        
        try:
            message = MessageSchema(
                subject=subject,
                recipients=recipients,
                body=html_body or body,
                subtype=MessageType.html if html_body else MessageType.plain,
                attachments=attachments or []
            )
            
            await self.fastmail.send_message(message)
            logger.info(f"Email sent successfully to {', '.join(recipients)}")
            return True
            
        except ConnectionErrors as e:
            logger.error(f"Email connection error: {e}")
            return False
        except Exception as e:
            logger.error(f"Failed to send email: {e}")
            return False
    
    async def send_template_email(
        self,
        recipients: List[str],
        subject: str,
        template_name: str,
        context: Dict[str, Any],
        attachments: Optional[List[str]] = None
    ) -> bool:
        """Send email using Jinja2 template."""
        
        try:
            # Load and render template
            template = self.jinja_env.get_template(f"{template_name}.html")
            html_body = template.render(**context)
            
            # Try to load plain text version
            try:
                text_template = self.jinja_env.get_template(f"{template_name}.txt")
                text_body = text_template.render(**context)
            except:
                text_body = None
            
            return await self.send_email(
                recipients=recipients,
                subject=subject,
                body=text_body or "Please enable HTML to view this email.",
                html_body=html_body,
                attachments=attachments
            )
            
        except Exception as e:
            logger.error(f"Failed to send template email: {e}")
            return False
    
    async def send_email_verification(
        self,
        email: str,
        first_name: str,
        verification_token: str
    ) -> bool:
        """Send email verification email."""
        
        verification_url = f"{settings.FRONTEND_URL}/verify-email?token={verification_token}"
        
        context = {
            "first_name": first_name,
            "verification_url": verification_url,
            "app_name": settings.APP_NAME
        }
        
        subject = f"Verify Your Email - {settings.APP_NAME}"
        
        # Try template first, fallback to simple email
        success = await self.send_template_email(
            recipients=[email],
            subject=subject,
            template_name="email_verification",
            context=context
        )
        
        if not success:
            # Fallback to simple text email
            body = f"""
            Hello {first_name},
            
            Welcome to {settings.APP_NAME}!
            
            Please verify your email address by clicking the link below:
            {verification_url}
            
            This link will expire in 24 hours.
            
            If you didn't create an account, please ignore this email.
            
            Best regards,
            The {settings.APP_NAME} Team
            """
            
            success = await self.send_email(
                recipients=[email],
                subject=subject,
                body=body
            )
        
        return success
    
    async def send_password_reset(
        self,
        email: str,
        first_name: str,
        reset_token: str
    ) -> bool:
        """Send password reset email."""
        
        reset_url = f"{settings.FRONTEND_URL}/reset-password?token={reset_token}"
        
        context = {
            "first_name": first_name,
            "reset_url": reset_url,
            "app_name": settings.APP_NAME
        }
        
        subject = f"Password Reset - {settings.APP_NAME}"
        
        # Try template first, fallback to simple email
        success = await self.send_template_email(
            recipients=[email],
            subject=subject,
            template_name="password_reset",
            context=context
        )
        
        if not success:
            # Fallback to simple text email
            body = f"""
            Hello {first_name},
            
            You requested a password reset for your {settings.APP_NAME} account.
            
            Please click the link below to reset your password:
            {reset_url}
            
            This link will expire in 1 hour.
            
            If you didn't request this reset, please ignore this email and your password will remain unchanged.
            
            Best regards,
            The {settings.APP_NAME} Team
            """
            
            success = await self.send_email(
                recipients=[email],
                subject=subject,
                body=body
            )
        
        return success
    
    async def send_welcome_email(
        self,
        email: str,
        first_name: str,
        organization_name: str
    ) -> bool:
        """Send welcome email after email verification."""
        
        context = {
            "first_name": first_name,
            "organization_name": organization_name,
            "app_name": settings.APP_NAME,
            "login_url": f"{settings.FRONTEND_URL}/login"
        }
        
        subject = f"Welcome to {settings.APP_NAME}!"
        
        return await self.send_template_email(
            recipients=[email],
            subject=subject,
            template_name="welcome",
            context=context
        )
    
    async def send_password_changed_notification(
        self,
        email: str,
        first_name: str
    ) -> bool:
        """Send notification when password is changed."""
        
        context = {
            "first_name": first_name,
            "app_name": settings.APP_NAME,
            "support_email": settings.MAIL_FROM
        }
        
        subject = f"Password Changed - {settings.APP_NAME}"
        
        return await self.send_template_email(
            recipients=[email],
            subject=subject,
            template_name="password_changed",
            context=context
        )
    
    async def send_login_notification(
        self,
        email: str,
        first_name: str,
        ip_address: str,
        device_info: str,
        login_time: str
    ) -> bool:
        """Send notification for new login."""
        
        context = {
            "first_name": first_name,
            "ip_address": ip_address,
            "device_info": device_info,
            "login_time": login_time,
            "app_name": settings.APP_NAME
        }
        
        subject = f"New Login - {settings.APP_NAME}"
        
        return await self.send_template_email(
            recipients=[email],
            subject=subject,
            template_name="login_notification",
            context=context
        )
    
    async def send_account_locked_notification(
        self,
        email: str,
        first_name: str,
        lockout_duration: int
    ) -> bool:
        """Send notification when account is locked."""
        
        context = {
            "first_name": first_name,
            "lockout_duration": lockout_duration,
            "app_name": settings.APP_NAME,
            "support_email": settings.MAIL_FROM
        }
        
        subject = f"Account Locked - {settings.APP_NAME}"
        
        return await self.send_template_email(
            recipients=[email],
            subject=subject,
            template_name="account_locked",
            context=context
        )
    
    async def send_bulk_email(
        self,
        recipients: List[str],
        subject: str,
        template_name: str,
        context: Dict[str, Any],
        batch_size: int = 50
    ) -> Dict[str, Any]:
        """Send bulk emails in batches."""
        
        total_sent = 0
        total_failed = 0
        
        # Process in batches
        for i in range(0, len(recipients), batch_size):
            batch = recipients[i:i + batch_size]
            
            success = await self.send_template_email(
                recipients=batch,
                subject=subject,
                template_name=template_name,
                context=context
            )
            
            if success:
                total_sent += len(batch)
            else:
                total_failed += len(batch)
        
        return {
            "total_recipients": len(recipients),
            "total_sent": total_sent,
            "total_failed": total_failed,
            "success_rate": total_sent / len(recipients) if recipients else 0
        }