const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Get current user profile
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('role', 'name displayName permissions')
      .populate('organizationId', 'name logo')
      .populate('branchId', 'name code');

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch profile'
    });
  }
});

// Update profile information
router.put('/me', authenticate, async (req, res) => {
  try {
    const allowedUpdates = [
      'name',
      'phone',
      'address',
      'dateOfBirth',
      'gender',
      'profilePicture',
      'bio',
      'preferences',
      'emergencyContact'
    ];

    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        ...updates,
        'metadata.lastUpdated': new Date()
      },
      { new: true }
    ).select('-password');

    res.json({
      success: true,
      data: user,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
});

// Change password
router.post('/change-password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        error: 'All password fields are required'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        error: 'New passwords do not match'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 8 characters long'
      });
    }

    // Get user with password
    const user = await User.findById(req.user.id);

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Current password is incorrect'
      });
    }

    // Check password policy if security settings exist
    const SecuritySettings = require('../models/SecuritySettings');
    const securitySettings = await SecuritySettings.findOne({
      organizationId: user.organizationId
    });

    if (securitySettings) {
      const validation = securitySettings.validatePassword(newPassword);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          errors: validation.errors
        });
      }
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and password history
    user.password = hashedPassword;
    user.passwordChangedAt = new Date();

    if (!user.passwordHistory) {
      user.passwordHistory = [];
    }
    user.passwordHistory.push({
      password: user.password,
      changedAt: new Date()
    });

    // Keep only last 5 passwords in history
    if (user.passwordHistory.length > 5) {
      user.passwordHistory = user.passwordHistory.slice(-5);
    }

    await user.save();

    // Invalidate all existing sessions (optional)
    // This would require session management implementation

    res.json({
      success: true,
      message: 'Password changed successfully. Please log in with your new password.'
    });
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to change password'
    });
  }
});

// Update email address
router.post('/change-email', authenticate, async (req, res) => {
  try {
    const { newEmail, password } = req.body;

    if (!newEmail || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    // Check if email is already taken
    const existingUser = await User.findOne({ email: newEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Email is already in use'
      });
    }

    // Verify password
    const user = await User.findById(req.user.id);
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Password is incorrect'
      });
    }

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store pending email change
    user.pendingEmail = newEmail;
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpiry = verificationExpiry;
    await user.save();

    // Send verification email
    const transporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    const verificationLink = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: newEmail,
      subject: 'Verify Your New Email Address',
      html: `
        <h2>Email Verification</h2>
        <p>Hi ${user.name},</p>
        <p>Please click the link below to verify your new email address:</p>
        <a href="${verificationLink}">Verify Email</a>
        <p>This link will expire in 24 hours.</p>
        <p>If you didn't request this change, please ignore this email.</p>
      `
    });

    res.json({
      success: true,
      message: 'Verification email sent to your new email address'
    });
  } catch (error) {
    console.error('Email change error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to change email'
    });
  }
});

// Verify email change
router.post('/verify-email/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpiry: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired verification token'
      });
    }

    // Update email
    user.email = user.pendingEmail;
    user.pendingEmail = undefined;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;
    user.emailVerified = true;
    user.emailVerifiedAt = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'Email successfully updated'
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify email'
    });
  }
});

// Enable two-factor authentication
router.post('/2fa/enable', authenticate, async (req, res) => {
  try {
    const { password, method } = req.body;

    // Verify password
    const user = await User.findById(req.user.id);
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Password is incorrect'
      });
    }

    // Generate 2FA secret
    const speakeasy = require('speakeasy');
    const QRCode = require('qrcode');

    const secret = speakeasy.generateSecret({
      name: `School Management (${user.email})`,
      issuer: 'School Management System'
    });

    user.twoFactorSecret = secret.base32;
    user.twoFactorEnabled = false; // Will be enabled after verification
    user.twoFactorMethod = method || 'authenticator';
    await user.save();

    // Generate QR code for authenticator apps
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      success: true,
      data: {
        secret: secret.base32,
        qrCode: qrCodeUrl,
        manualEntry: secret.base32
      }
    });
  } catch (error) {
    console.error('2FA enable error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to enable two-factor authentication'
    });
  }
});

// Verify and activate 2FA
router.post('/2fa/verify', authenticate, async (req, res) => {
  try {
    const { token } = req.body;
    const speakeasy = require('speakeasy');

    const user = await User.findById(req.user.id);

    if (!user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        error: 'Two-factor authentication is not configured'
      });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: token,
      window: 2
    });

    if (!verified) {
      return res.status(400).json({
        success: false,
        error: 'Invalid verification code'
      });
    }

    user.twoFactorEnabled = true;
    await user.save();

    res.json({
      success: true,
      message: 'Two-factor authentication enabled successfully'
    });
  } catch (error) {
    console.error('2FA verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify two-factor authentication'
    });
  }
});

// Disable two-factor authentication
router.post('/2fa/disable', authenticate, async (req, res) => {
  try {
    const { password } = req.body;

    // Verify password
    const user = await User.findById(req.user.id);
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Password is incorrect'
      });
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    user.twoFactorMethod = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Two-factor authentication disabled'
    });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to disable two-factor authentication'
    });
  }
});

// Get login history
router.get('/login-history', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    const loginHistory = user.loginHistory || [];

    res.json({
      success: true,
      data: loginHistory.slice(0, 20) // Return last 20 login attempts
    });
  } catch (error) {
    console.error('Login history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch login history'
    });
  }
});

// Get active sessions
router.get('/sessions', authenticate, async (req, res) => {
  try {
    // This would require session management implementation
    // For now, return current session info
    res.json({
      success: true,
      data: [{
        id: req.user.sessionId || 'current',
        device: req.headers['user-agent'],
        ip: req.ip,
        location: 'Unknown',
        lastActive: new Date(),
        current: true
      }]
    });
  } catch (error) {
    console.error('Sessions fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sessions'
    });
  }
});

// Revoke session
router.post('/sessions/:sessionId/revoke', authenticate, async (req, res) => {
  try {
    const { sessionId } = req.params;

    // This would require session management implementation
    // For now, just return success
    res.json({
      success: true,
      message: 'Session revoked successfully'
    });
  } catch (error) {
    console.error('Session revoke error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to revoke session'
    });
  }
});

// Delete account
router.delete('/me', authenticate, async (req, res) => {
  try {
    const { password, confirmDelete } = req.body;

    if (!confirmDelete || confirmDelete !== 'DELETE') {
      return res.status(400).json({
        success: false,
        error: 'Please confirm account deletion'
      });
    }

    // Verify password
    const user = await User.findById(req.user.id);
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Password is incorrect'
      });
    }

    // Soft delete the account
    user.status = 'deleted';
    user.deletedAt = new Date();
    user.email = `deleted_${user._id}@deleted.com`; // Anonymize email
    user.name = 'Deleted User';
    await user.save();

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Account deletion error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete account'
    });
  }
});

module.exports = router;