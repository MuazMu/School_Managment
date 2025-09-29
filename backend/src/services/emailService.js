const logger = require('../utils/logger');

/**
 * Mock email service for development
 * In production, integrate with real email service (SendGrid, AWS SES, etc.)
 */
class EmailService {
  constructor() {
    this.isProduction = process.env.NODE_ENV === 'production';
  }

  /**
   * Send email
   * @param {Object} options - Email options
   * @returns {Promise}
   */
  async sendEmail(options) {
    const { to, subject, html, text } = options;

    try {
      if (this.isProduction) {
        // In production, integrate with actual email service
        // Example: SendGrid, AWS SES, Mailgun, etc.
        logger.info('Email would be sent in production', {
          to,
          subject,
          preview: text?.substring(0, 100)
        });
      } else {
        // In development, just log the email
        logger.info('Development email:', {
          to,
          subject,
          text: text?.substring(0, 200),
          htmlLength: html?.length
        });
      }

      return {
        success: true,
        messageId: `mock-${Date.now()}`,
        to,
        subject
      };
    } catch (error) {
      logger.error('Email sending failed:', error);
      throw error;
    }
  }

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(user) {
    const subject = 'Welcome to Spring of Knowledge';
    const text = `
      Welcome ${user.personalInfo.firstName}!

      Your account has been created successfully.
      You can now login with your credentials.

      Best regards,
      Spring of Knowledge Team
    `;

    const html = `
      <h1>Welcome ${user.personalInfo.firstName}!</h1>
      <p>Your account has been created successfully.</p>
      <p>You can now login with your credentials.</p>
      <br>
      <p>Best regards,<br>Spring of Knowledge Team</p>
    `;

    return this.sendEmail({
      to: user.personalInfo.email,
      subject,
      text,
      html
    });
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(user, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

    const subject = 'Password Reset Request';
    const text = `
      Hi ${user.personalInfo.firstName},

      You requested a password reset. Click the link below to reset your password:
      ${resetUrl}

      This link will expire in 1 hour.

      If you didn't request this, please ignore this email.

      Best regards,
      Spring of Knowledge Team
    `;

    const html = `
      <h1>Password Reset Request</h1>
      <p>Hi ${user.personalInfo.firstName},</p>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
      <p>Or copy this link: ${resetUrl}</p>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request this, please ignore this email.</p>
      <br>
      <p>Best regards,<br>Spring of Knowledge Team</p>
    `;

    return this.sendEmail({
      to: user.personalInfo.email,
      subject,
      text,
      html
    });
  }

  /**
   * Send invitation email
   */
  async sendInvitationEmail(email, inviteToken, role, organizationName) {
    const inviteUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/accept-invite?token=${inviteToken}`;

    const subject = `Invitation to join ${organizationName}`;
    const text = `
      You've been invited to join ${organizationName} as a ${role}.

      Click the link below to accept the invitation and set up your account:
      ${inviteUrl}

      This invitation will expire in 7 days.

      Best regards,
      ${organizationName} Team
    `;

    const html = `
      <h1>You're Invited!</h1>
      <p>You've been invited to join <strong>${organizationName}</strong> as a <strong>${role}</strong>.</p>
      <p>Click the link below to accept the invitation and set up your account:</p>
      <a href="${inviteUrl}" style="display: inline-block; padding: 10px 20px; background-color: #2196F3; color: white; text-decoration: none; border-radius: 5px;">Accept Invitation</a>
      <p>Or copy this link: ${inviteUrl}</p>
      <p>This invitation will expire in 7 days.</p>
      <br>
      <p>Best regards,<br>${organizationName} Team</p>
    `;

    return this.sendEmail({
      to: email,
      subject,
      text,
      html
    });
  }

  /**
   * Send notification email
   */
  async sendNotificationEmail(user, notification) {
    const subject = notification.subject || 'New Notification';
    const text = `
      Hi ${user.personalInfo.firstName},

      ${notification.message}

      Best regards,
      Spring of Knowledge Team
    `;

    const html = `
      <h1>${notification.title || 'Notification'}</h1>
      <p>Hi ${user.personalInfo.firstName},</p>
      <p>${notification.message}</p>
      <br>
      <p>Best regards,<br>Spring of Knowledge Team</p>
    `;

    return this.sendEmail({
      to: user.personalInfo.email,
      subject,
      text,
      html
    });
  }
}

module.exports = new EmailService();