const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

// Notification Schema
const notificationSchema = new mongoose.Schema({
  notificationId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  organizationId: {
    type: String,
    required: true,
    index: true
  },
  branchId: String,
  recipients: {
    userIds: [String],
    roles: [String],
    all: {
      type: Boolean,
      default: false
    }
  },
  type: {
    type: String,
    required: true,
    enum: [
      'announcement',
      'fee_reminder',
      'attendance_alert',
      'grade_update',
      'event_reminder',
      'payment_confirmation',
      'admission_update',
      'exam_schedule',
      'system_alert',
      'welcome',
      'password_reset'
    ],
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
    index: true
  },
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    maxlength: 2000
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  channels: {
    inApp: {
      type: Boolean,
      default: true
    },
    email: {
      type: Boolean,
      default: false
    },
    sms: {
      type: Boolean,
      default: false
    },
    push: {
      type: Boolean,
      default: false
    }
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'failed', 'cancelled'],
    default: 'pending',
    index: true
  },
  scheduledFor: Date,
  sentAt: Date,
  readBy: [{
    userId: String,
    readAt: Date
  }],
  deliveryStatus: {
    email: {
      sent: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      failed: { type: Number, default: 0 }
    },
    sms: {
      sent: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      failed: { type: Number, default: 0 }
    },
    push: {
      sent: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      failed: { type: Number, default: 0 }
    }
  },
  createdBy: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
notificationSchema.index({ organizationId: 1, type: 1 });
notificationSchema.index({ organizationId: 1, priority: 1 });
notificationSchema.index({ organizationId: 1, status: 1 });
notificationSchema.index({ 'recipients.userIds': 1 });
notificationSchema.index({ 'recipients.roles': 1 });
notificationSchema.index({ scheduledFor: 1 });
notificationSchema.index({ createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

class NotificationService {
  constructor() {
    this.io = null;
    this.emailTransporter = null;
    this.smsProvider = null;
    this.initializeEmailService();
  }

  setSocketIO(io) {
    this.io = io;
  }

  // Email service initialization
  initializeEmailService() {
    try {
      // Check if email is enabled
      if (process.env.EMAIL_ENABLED === 'false') {
        logger.info('Email service is disabled');
        this.emailEnabled = false;
        return;
      }

      this.emailTransporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || process.env.SMTP_HOST,
        port: process.env.EMAIL_PORT || process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.EMAIL_USER || process.env.SMTP_USER,
          pass: process.env.EMAIL_PASS || process.env.SMTP_PASS
        },
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 5000
      });

      // Only verify if credentials are provided
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        this.emailTransporter.verify((error, success) => {
          if (error) {
            logger.error('Email service verification failed:', error);
            this.emailEnabled = false;
          } else {
            logger.info('Email service is ready');
            this.emailEnabled = true;
          }
        });
      } else {
        logger.info('Email credentials not configured, email service disabled');
        this.emailEnabled = false;
      }
    } catch (error) {
      logger.error('Failed to initialize email service:', error);
      this.emailEnabled = false;
    }
  }

  // Create notification
  async createNotification(notificationData) {
    try {
      const notificationId = `NOTIF_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const notification = new Notification({
        notificationId,
        ...notificationData
      });

      await notification.save();

      // Send immediately if not scheduled
      if (!notificationData.scheduledFor) {
        await this.sendNotification(notification._id);
      }

      logger.info(`Notification created: ${notificationId}`);
      return notification;
    } catch (error) {
      logger.error('Failed to create notification:', error);
      throw error;
    }
  }

  // Send notification through all enabled channels
  async sendNotification(notificationId) {
    try {
      const notification = await Notification.findById(notificationId);
      if (!notification) {
        throw new Error('Notification not found');
      }

      if (notification.status !== 'pending') {
        logger.warn(`Notification ${notificationId} already processed`);
        return;
      }

      // Get recipients
      const recipients = await this.getRecipients(notification);

      // Send through enabled channels
      const results = {
        inApp: { sent: 0, failed: 0 },
        email: { sent: 0, failed: 0 },
        sms: { sent: 0, failed: 0 },
        push: { sent: 0, failed: 0 }
      };

      // In-app notifications
      if (notification.channels.inApp) {
        results.inApp = await this.sendInAppNotifications(notification, recipients);
      }

      // Email notifications
      if (notification.channels.email) {
        results.email = await this.sendEmailNotifications(notification, recipients);
      }

      // SMS notifications
      if (notification.channels.sms) {
        results.sms = await this.sendSMSNotifications(notification, recipients);
      }

      // Push notifications
      if (notification.channels.push) {
        results.push = await this.sendPushNotifications(notification, recipients);
      }

      // Update notification status
      notification.status = 'sent';
      notification.sentAt = new Date();
      notification.deliveryStatus = {
        email: results.email,
        sms: results.sms,
        push: results.push
      };

      await notification.save();

      logger.info(`Notification ${notificationId} sent successfully`);
      return results;
    } catch (error) {
      logger.error(`Failed to send notification ${notificationId}:`, error);

      // Update notification status to failed
      await Notification.findByIdAndUpdate(notificationId, {
        status: 'failed'
      });

      throw error;
    }
  }

  // Get notification recipients
  async getRecipients(notification) {
    const User = require('../models/User');
    let query = {
      organizationId: notification.organizationId,
      isActive: true,
      status: 'active'
    };

    // Filter by branch if specified
    if (notification.branchId) {
      query.branchIds = notification.branchId;
    }

    // Get recipients based on targeting
    if (notification.recipients.all) {
      // Send to all users in organization/branch
      return await User.find(query).select('userId personalInfo.email personalInfo.phone role preferences').lean();
    }

    let recipients = [];

    // Get specific users
    if (notification.recipients.userIds && notification.recipients.userIds.length > 0) {
      const userRecipients = await User.find({
        ...query,
        userId: { $in: notification.recipients.userIds }
      }).select('userId personalInfo.email personalInfo.phone role preferences').lean();

      recipients = recipients.concat(userRecipients);
    }

    // Get users by role
    if (notification.recipients.roles && notification.recipients.roles.length > 0) {
      const roleRecipients = await User.find({
        ...query,
        role: { $in: notification.recipients.roles }
      }).select('userId personalInfo.email personalInfo.phone role preferences').lean();

      recipients = recipients.concat(roleRecipients);
    }

    // Remove duplicates
    const uniqueRecipients = recipients.filter((recipient, index, self) =>
      index === self.findIndex(r => r.userId === recipient.userId)
    );

    return uniqueRecipients;
  }

  // Send in-app notifications via Socket.IO
  async sendInAppNotifications(notification, recipients) {
    if (!this.io) {
      logger.warn('Socket.IO not initialized for in-app notifications');
      return { sent: 0, failed: 0 };
    }

    let sent = 0;
    let failed = 0;

    try {
      const notificationData = {
        id: notification.notificationId,
        type: notification.type,
        priority: notification.priority,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        createdAt: notification.createdAt,
        organizationId: notification.organizationId
      };

      // Send to organization room (all users)
      if (notification.recipients.all) {
        this.io.to(notification.organizationId).emit('notification', notificationData);
        sent = recipients.length;
      } else {
        // Send to specific users
        for (const recipient of recipients) {
          const userRoom = `user_${recipient.userId}`;
          this.io.to(userRoom).emit('notification', notificationData);
          sent++;
        }
      }

      logger.info(`In-app notifications sent: ${sent}`);
    } catch (error) {
      logger.error('Failed to send in-app notifications:', error);
      failed = recipients.length;
    }

    return { sent, failed };
  }

  // Send email notifications
  async sendEmailNotifications(notification, recipients) {
    if (!this.emailTransporter) {
      logger.warn('Email transporter not initialized');
      return { sent: 0, failed: 0 };
    }

    let sent = 0;
    let failed = 0;

    for (const recipient of recipients) {
      // Check if user has email notifications enabled
      if (!recipient.preferences?.notifications?.email) {
        continue;
      }

      if (!recipient.personalInfo?.email) {
        failed++;
        continue;
      }

      try {
        const emailTemplate = this.getEmailTemplate(notification.type);
        const htmlContent = this.renderEmailTemplate(emailTemplate, {
          recipient,
          notification,
          organizationName: 'Your School' // This should come from organization data
        });

        const mailOptions = {
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: recipient.personalInfo.email,
          subject: notification.title,
          html: htmlContent,
          text: notification.message
        };

        await this.emailTransporter.sendMail(mailOptions);
        sent++;
      } catch (error) {
        logger.error(`Failed to send email to ${recipient.personalInfo.email}:`, error);
        failed++;
      }
    }

    logger.info(`Email notifications - sent: ${sent}, failed: ${failed}`);
    return { sent, failed };
  }

  // Send SMS notifications (placeholder for SMS provider integration)
  async sendSMSNotifications(notification, recipients) {
    // TODO: Integrate with SMS provider (Twilio, AWS SNS, etc.)
    let sent = 0;
    let failed = 0;

    for (const recipient of recipients) {
      // Check if user has SMS notifications enabled
      if (!recipient.preferences?.notifications?.sms) {
        continue;
      }

      if (!recipient.personalInfo?.phone) {
        failed++;
        continue;
      }

      try {
        // SMS sending logic would go here
        // await this.smsProvider.send({
        //   to: recipient.personalInfo.phone,
        //   message: notification.message
        // });

        // For now, just log
        logger.info(`SMS would be sent to ${recipient.personalInfo.phone}: ${notification.message}`);
        sent++;
      } catch (error) {
        logger.error(`Failed to send SMS to ${recipient.personalInfo.phone}:`, error);
        failed++;
      }
    }

    logger.info(`SMS notifications - sent: ${sent}, failed: ${failed}`);
    return { sent, failed };
  }

  // Send push notifications (placeholder for push notification service)
  async sendPushNotifications(notification, recipients) {
    // TODO: Integrate with push notification service (Firebase, OneSignal, etc.)
    let sent = 0;
    let failed = 0;

    for (const recipient of recipients) {
      // Check if user has push notifications enabled
      if (!recipient.preferences?.notifications?.push) {
        continue;
      }

      try {
        // Push notification logic would go here
        logger.info(`Push notification would be sent to ${recipient.userId}: ${notification.title}`);
        sent++;
      } catch (error) {
        logger.error(`Failed to send push notification to ${recipient.userId}:`, error);
        failed++;
      }
    }

    logger.info(`Push notifications - sent: ${sent}, failed: ${failed}`);
    return { sent, failed };
  }

  // Get email template based on notification type
  getEmailTemplate(type) {
    const templates = {
      announcement: 'announcement',
      fee_reminder: 'fee_reminder',
      attendance_alert: 'attendance_alert',
      grade_update: 'grade_update',
      event_reminder: 'event_reminder',
      payment_confirmation: 'payment_confirmation',
      welcome: 'welcome',
      password_reset: 'password_reset'
    };

    return templates[type] || 'default';
  }

  // Render email template
  renderEmailTemplate(template, data) {
    // Basic HTML template rendering
    // In production, you might want to use a proper template engine like Handlebars

    const baseTemplate = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${data.notification.title}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #3B82F6; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.organizationName}</h1>
            <h2>${data.notification.title}</h2>
          </div>
          <div class="content">
            <p>Dear ${data.recipient.personalInfo?.firstName || 'User'},</p>
            <p>${data.notification.message}</p>
            ${this.getTemplateSpecificContent(template, data)}
          </div>
          <div class="footer">
            <p>This is an automated message from ${data.organizationName}.</p>
            <p>Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return baseTemplate;
  }

  getTemplateSpecificContent(template, data) {
    switch (template) {
      case 'fee_reminder':
        return `
          <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <strong>Fee Details:</strong><br>
            Amount: ${data.notification.data?.amount || 'N/A'}<br>
            Due Date: ${data.notification.data?.dueDate || 'N/A'}
          </div>
        `;
      case 'payment_confirmation':
        return `
          <div style="background: #d1edff; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <strong>Payment Details:</strong><br>
            Amount: ${data.notification.data?.amount || 'N/A'}<br>
            Receipt: ${data.notification.data?.receiptNumber || 'N/A'}
          </div>
        `;
      default:
        return '';
    }
  }

  // Mark notification as read
  async markAsRead(notificationId, userId) {
    try {
      await Notification.findOneAndUpdate(
        {
          notificationId,
          'readBy.userId': { $ne: userId }
        },
        {
          $push: {
            readBy: {
              userId,
              readAt: new Date()
            }
          }
        }
      );

      return true;
    } catch (error) {
      logger.error('Failed to mark notification as read:', error);
      return false;
    }
  }

  // Get user notifications
  async getUserNotifications(organizationId, userId, options = {}) {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const skip = (page - 1) * limit;

    const query = {
      organizationId,
      $or: [
        { 'recipients.all': true },
        { 'recipients.userIds': userId },
        { 'recipients.roles': options.userRole }
      ],
      status: 'sent',
      isActive: true
    };

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('notificationId type priority title message data createdAt readBy')
      .lean();

    // Mark read status for user
    const notificationsWithReadStatus = notifications.map(notification => ({
      ...notification,
      isRead: notification.readBy.some(read => read.userId === userId)
    }));

    const total = await Notification.countDocuments(query);

    return {
      notifications: notificationsWithReadStatus,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  // Get notification statistics
  async getNotificationStats(organizationId, dateRange = {}) {
    const matchQuery = { organizationId };

    if (dateRange.start || dateRange.end) {
      matchQuery.createdAt = {};
      if (dateRange.start) matchQuery.createdAt.$gte = new Date(dateRange.start);
      if (dateRange.end) matchQuery.createdAt.$lte = new Date(dateRange.end);
    }

    const stats = await Notification.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          sent: { $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
          byType: {
            $push: {
              type: '$type',
              priority: '$priority'
            }
          }
        }
      }
    ]);

    return stats[0] || {
      total: 0,
      sent: 0,
      pending: 0,
      failed: 0,
      byType: []
    };
  }

  // Process scheduled notifications
  async processScheduledNotifications() {
    try {
      const now = new Date();
      const scheduledNotifications = await Notification.find({
        status: 'pending',
        scheduledFor: { $lte: now },
        isActive: true
      });

      for (const notification of scheduledNotifications) {
        await this.sendNotification(notification._id);
      }

      logger.info(`Processed ${scheduledNotifications.length} scheduled notifications`);
    } catch (error) {
      logger.error('Failed to process scheduled notifications:', error);
    }
  }

  // Cleanup old notifications
  async cleanupOldNotifications(daysToKeep = 90) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await Notification.deleteMany({
        createdAt: { $lt: cutoffDate },
        status: { $in: ['sent', 'failed'] }
      });

      logger.info(`Cleaned up ${result.deletedCount} old notifications`);
      return result.deletedCount;
    } catch (error) {
      logger.error('Failed to cleanup old notifications:', error);
      return 0;
    }
  }
}

// Singleton instance
const notificationService = new NotificationService();

module.exports = { notificationService, Notification };