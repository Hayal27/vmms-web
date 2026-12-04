/**
 * Public Visitor Portal Authentication Controller
 * Supports Google / Gmail OAuth Sign-Up & Sign-In as well as Email + OTP Verification
 * Ethiopian IT Park Corporation - VMMS
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const db = require('../models/db');
const EmailService = require('../services/EmailService');
const AppConfig = require('../config/appConfig');

const JWT_SECRET_KEY = process.env.JWT_SECRET || 'vmms-jwt-secret-key-2024-secure';
const PUBLIC_TOKEN_EXPIRES_IN = process.env.PUBLIC_JWT_EXPIRES_IN || '7d';

const ALLOWED_CATEGORIES = new Set([
  'individual_visitor',
  'corporate_liaison',
  'tech_contractor',
  'diplomatic_gov'
]);

function signPublicToken(user) {
  return jwt.sign(
    {
      type: 'public_visitor',
      public_user_id: user.id,
      email: user.email,
      full_name: user.full_name,
      auth_provider: user.auth_provider || 'local'
    },
    JWT_SECRET_KEY,
    { expiresIn: PUBLIC_TOKEN_EXPIRES_IN }
  );
}

function sanitizePublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    organization: row.organization,
    access_category: row.access_category,
    auth_provider: row.auth_provider,
    avatar_url: row.avatar_url,
    is_verified: Boolean(row.is_verified),
    status: row.status,
    last_login: row.last_login,
    created_at: row.created_at
  };
}

function generateSixDigitOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function validatePasswordStrength(password) {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  const met = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[!@#$%^&*(),.?":{}|<>]/.test(password)
  ].filter(Boolean).length;
  if (met < 3) {
    return 'Password must satisfy at least 3 security criteria (8+ chars, uppercase, number, symbol).';
  }
  return null;
}

class PublicAuthController {
  /**
   * GET /api/public/auth/google-config
   * Expose public Google Client ID configuration status
   */
  static async getGoogleConfig(req, res) {
    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    return res.json({
      success: true,
      data: {
        enabled: Boolean(clientId),
        clientId: clientId || null
      }
    });
  }

  /**
   * POST /api/public/auth/register
   * Register a new public visitor account with Email/Gmail + OTP verification
   */
  static async register(req, res) {
    try {
      const {
        full_name,
        email,
        phone,
        organization = '',
        access_category = 'individual_visitor',
        password
      } = req.body || {};

      if (!full_name || !email || !phone || !password) {
        return res.status(400).json({
          success: false,
          message: 'Full name, email address, phone number, and password are required.'
        });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid email address.'
        });
      }

      const cleanPhone = String(phone).trim();
      if (!/^\+?[0-9\-\s]{8,20}$/.test(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid mobile phone number.'
        });
      }

      const pwError = validatePasswordStrength(password);
      if (pwError) {
        return res.status(400).json({
          success: false,
          message: pwError
        });
      }

      const category = ALLOWED_CATEGORIES.has(access_category)
        ? access_category
        : 'individual_visitor';

      const [existing] = await db.execute(
        'SELECT id, is_verified, auth_provider FROM public_users WHERE email = ?',
        [normalizedEmail]
      );

      if (existing.length > 0 && existing[0].is_verified) {
        return res.status(409).json({
          success: false,
          message: 'An active account with this email already exists. Please sign in.'
        });
      }

      const saltRounds = AppConfig.security.bcryptRounds || 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);
      const otp = generateSixDigitOtp();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      if (existing.length > 0) {
        await db.execute(
          `UPDATE public_users
           SET full_name = ?, phone = ?, organization = ?, access_category = ?,
               password_hash = ?, otp_code = ?, otp_expires_at = ?, updated_at = NOW()
           WHERE id = ?`,
          [
            String(full_name).trim(),
            cleanPhone,
            String(organization).trim(),
            category,
            passwordHash,
            otp,
            otpExpires,
            existing[0].id
          ]
        );
      } else {
        await db.execute(
          `INSERT INTO public_users
           (full_name, email, phone, organization, access_category, auth_provider, password_hash, is_verified, otp_code, otp_expires_at)
           VALUES (?, ?, ?, ?, ?, 'local', ?, 0, ?, ?)`,
          [
            String(full_name).trim(),
            normalizedEmail,
            cleanPhone,
            String(organization).trim(),
            category,
            passwordHash,
            otp,
            otpExpires
          ]
        );
      }

      // Send OTP email (gracefully handle SMTP absence in local dev)
      let emailDispatched = false;
      try {
        const emailResult = await EmailService.sendEmail(
          normalizedEmail,
          'EITPC Public Visitor Portal — 6-Digit Verification Code',
          `Your verification code is: ${otp}. It expires in 10 minutes.`,
          `
            <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
              <h2 style="color: #1e3a8a; margin-bottom: 8px;">Ethiopian IT Park Corporation</h2>
              <p style="color: #475569; font-size: 14px;">Hello ${String(full_name).trim()},</p>
              <p style="color: #475569; font-size: 14px;">Use the 6-digit verification code below to activate your Public Visitor Portal account:</p>
              <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 16px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 8px; color: #1d4ed8; margin: 20px 0;">
                ${otp}
              </div>
              <p style="color: #64748b; font-size: 12px;">This code is valid for 10 minutes.</p>
            </div>
          `
        );
        emailDispatched = Boolean(emailResult?.success);
      } catch (emailErr) {
        console.warn('Public registration OTP email dispatch failed:', emailErr.message);
      }

      const payload = {
        email: normalizedEmail,
        emailDispatched
      };

      // Only expose debugOtp in development when explicitly enabled or SMTP is unavailable
      if (AppConfig.isDevelopment() && (!emailDispatched || process.env.DEBUG_MODE === 'true')) {
        payload.debugOtp = otp;
      }

      return res.status(201).json({
        success: true,
        message: emailDispatched
          ? 'Verification code sent to your email address.'
          : 'Account registered. Enter the verification code to activate.',
        data: payload
      });
    } catch (error) {
      console.error('Public register error:', error);
      return res.status(500).json({
        success: false,
        message: 'Registration failed. Please try again.'
      });
    }
  }

  /**
   * POST /api/public/auth/verify-otp
   * Verify 6-digit OTP and issue session token
   */
  static async verifyOtp(req, res) {
    try {
      const { email, otp } = req.body || {};
      if (!email || !otp) {
        return res.status(400).json({
          success: false,
          message: 'Email and 6-digit OTP code are required.'
        });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const [rows] = await db.execute(
        'SELECT * FROM public_users WHERE email = ?',
        [normalizedEmail]
      );

      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Account not found for this email address.'
        });
      }

      const user = rows[0];
      if (!user.otp_code || user.otp_code !== String(otp).trim()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid verification code. Please check and try again.'
        });
      }

      if (user.otp_expires_at && new Date(user.otp_expires_at).getTime() < Date.now()) {
        return res.status(400).json({
          success: false,
          message: 'Verification code has expired. Please request a new code.'
        });
      }

      await db.execute(
        `UPDATE public_users
         SET is_verified = 1, otp_code = NULL, otp_expires_at = NULL, last_login = NOW(), updated_at = NOW()
         WHERE id = ?`,
        [user.id]
      );

      const [updated] = await db.execute('SELECT * FROM public_users WHERE id = ?', [user.id]);
      const verifiedUser = updated[0];
      const token = signPublicToken(verifiedUser);

      return res.json({
        success: true,
        message: 'Email verified and account activated successfully.',
        data: {
          token,
          user: sanitizePublicUser(verifiedUser)
        }
      });
    } catch (error) {
      console.error('Public verifyOtp error:', error);
      return res.status(500).json({
        success: false,
        message: 'OTP verification failed.'
      });
    }
  }

  /**
   * POST /api/public/auth/resend-otp
   */
  static async resendOtp(req, res) {
    try {
      const { email } = req.body || {};
      if (!email) {
        return res.status(400).json({ success: false, message: 'Email address is required.' });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const [rows] = await db.execute('SELECT * FROM public_users WHERE email = ?', [normalizedEmail]);
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'No account found with that email.' });
      }

      const user = rows[0];
      if (user.is_verified) {
        return res.status(400).json({ success: false, message: 'Account is already verified.' });
      }

      const otp = generateSixDigitOtp();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
      await db.execute(
        'UPDATE public_users SET otp_code = ?, otp_expires_at = ?, updated_at = NOW() WHERE id = ?',
        [otp, otpExpires, user.id]
      );

      let emailDispatched = false;
      try {
        const resMail = await EmailService.sendEmail(
          normalizedEmail,
          'EITPC Public Visitor Portal — New Verification Code',
          `Your new verification code is: ${otp}.`,
          `<p>Hello ${user.full_name},</p><p>Your new verification code is: <strong>${otp}</strong> (valid 10 minutes).</p>`
        );
        emailDispatched = Boolean(resMail?.success);
      } catch (e) {
        console.warn('Resend OTP email failed:', e.message);
      }

      const data = { email: normalizedEmail, emailDispatched };
      if (AppConfig.isDevelopment() && (!emailDispatched || process.env.DEBUG_MODE === 'true')) {
        data.debugOtp = otp;
      }

      return res.json({
        success: true,
        message: 'A new verification code has been issued.',
        data
      });
    } catch (error) {
      console.error('Public resendOtp error:', error);
      return res.status(500).json({ success: false, message: 'Failed to resend verification code.' });
    }
  }

  /**
   * POST /api/public/auth/login
   */
  static async login(req, res) {
    try {
      const { email, password } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email address and password are required.'
        });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const [rows] = await db.execute(
        'SELECT * FROM public_users WHERE email = ?',
        [normalizedEmail]
      );

      if (rows.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email address or password.'
        });
      }

      const user = rows[0];
      if (user.status !== 'active') {
        return res.status(403).json({
          success: false,
          message: 'This account is currently suspended. Contact EITPC support.'
        });
      }

      if (!user.password_hash) {
        return res.status(400).json({
          success: false,
          message: 'This account uses Google Sign-In. Please click "Continue with Google".'
        });
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email address or password.'
        });
      }

      if (!user.is_verified) {
        return res.status(403).json({
          success: false,
          requiresVerification: true,
          email: user.email,
          message: 'Your account is pending email verification.'
        });
      }

      await db.execute('UPDATE public_users SET last_login = NOW() WHERE id = ?', [user.id]);
      const token = signPublicToken(user);

      return res.json({
        success: true,
        message: 'Signed in successfully.',
        data: {
          token,
          user: sanitizePublicUser(user)
        }
      });
    } catch (error) {
      console.error('Public login error:', error);
      return res.status(500).json({
        success: false,
        message: 'Sign in failed. Please try again.'
      });
    }
  }

  /**
   * POST /api/public/auth/google
   * Authenticate or Sign Up using Google / Gmail OAuth ID Token or Access Token
   */
  static async googleAuth(req, res) {
    try {
      const { credential, access_token, phone, organization, access_category } = req.body || {};
      if (!credential && !access_token) {
        return res.status(400).json({
          success: false,
          message: 'Google credential token is required.'
        });
      }

      let googleProfile = null;
      const configuredClientId = process.env.GOOGLE_CLIENT_ID || '';

      if (credential) {
        // Verify Google ID Token with Google's tokeninfo endpoint
        const verifyRes = await axios.get('https://oauth2.googleapis.com/tokeninfo', {
          params: { id_token: credential },
          timeout: 10000
        });
        const info = verifyRes.data;
        if (!info || !info.email || !info.sub) {
          return res.status(401).json({
            success: false,
            message: 'Unable to verify Google identity token.'
          });
        }
        if (configuredClientId && info.aud !== configuredClientId) {
          return res.status(401).json({
            success: false,
            message: 'Google token audience mismatch.'
          });
        }
        if (info.email_verified !== 'true' && info.email_verified !== true) {
          return res.status(403).json({
            success: false,
            message: 'Your Google account email is not verified.'
          });
        }
        googleProfile = {
          googleId: info.sub,
          email: String(info.email).trim().toLowerCase(),
          fullName: info.name || info.given_name || info.email.split('@')[0],
          avatarUrl: info.picture || null
        };
      } else if (access_token) {
        const userInfoRes = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${access_token}` },
          timeout: 10000
        });
        const info = userInfoRes.data;
        if (!info || !info.email || !info.sub) {
          return res.status(401).json({
            success: false,
            message: 'Unable to verify Google access token.'
          });
        }
        if (info.email_verified !== true && info.email_verified !== 'true') {
          return res.status(403).json({
            success: false,
            message: 'Your Google account email is not verified.'
          });
        }
        googleProfile = {
          googleId: info.sub,
          email: String(info.email).trim().toLowerCase(),
          fullName: info.name || info.given_name || info.email.split('@')[0],
          avatarUrl: info.picture || null
        };
      }

      const [existingRows] = await db.execute(
        'SELECT * FROM public_users WHERE google_id = ? OR email = ? LIMIT 1',
        [googleProfile.googleId, googleProfile.email]
      );

      let userRecord;
      let isNewUser = false;

      if (existingRows.length > 0) {
        const existing = existingRows[0];
        if (existing.status !== 'active') {
          return res.status(403).json({
            success: false,
            message: 'This account is currently suspended.'
          });
        }

        await db.execute(
          `UPDATE public_users
           SET google_id = COALESCE(google_id, ?),
               avatar_url = COALESCE(?, avatar_url),
               is_verified = 1,
               last_login = NOW(),
               updated_at = NOW()
           WHERE id = ?`,
          [googleProfile.googleId, googleProfile.avatarUrl, existing.id]
        );
        const [refreshed] = await db.execute('SELECT * FROM public_users WHERE id = ?', [existing.id]);
        userRecord = refreshed[0];
      } else {
        isNewUser = true;
        const category = ALLOWED_CATEGORIES.has(access_category)
          ? access_category
          : 'individual_visitor';

        const [insertRes] = await db.execute(
          `INSERT INTO public_users
           (full_name, email, phone, organization, access_category, auth_provider, google_id, avatar_url, is_verified, last_login)
           VALUES (?, ?, ?, ?, ?, 'google', ?, ?, 1, NOW())`,
          [
            googleProfile.fullName,
            googleProfile.email,
            phone ? String(phone).trim() : null,
            organization ? String(organization).trim() : null,
            category,
            googleProfile.googleId,
            googleProfile.avatarUrl
          ]
        );
        const [created] = await db.execute('SELECT * FROM public_users WHERE id = ?', [insertRes.insertId]);
        userRecord = created[0];
      }

      const token = signPublicToken(userRecord);
      return res.json({
        success: true,
        message: isNewUser
          ? 'Google account registered and signed in successfully.'
          : 'Signed in with Google successfully.',
        data: {
          token,
          isNewUser,
          needsProfileCompletion: !userRecord.phone,
          user: sanitizePublicUser(userRecord)
        }
      });
    } catch (error) {
      console.error('Google OAuth error:', error?.response?.data || error.message);
      return res.status(401).json({
        success: false,
        message: 'Google authentication failed. Please try again.'
      });
    }
  }

  /**
   * GET /api/public/auth/me
   */
  static async getProfile(req, res) {
    try {
      const [rows] = await db.execute(
        'SELECT * FROM public_users WHERE id = ?',
        [req.publicUser.public_user_id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }
      return res.json({
        success: true,
        data: sanitizePublicUser(rows[0])
      });
    } catch (error) {
      console.error('Public getProfile error:', error);
      return res.status(500).json({ success: false, message: 'Failed to load profile.' });
    }
  }

  /**
   * PUT /api/public/auth/me
   * Allow public user (especially Google sign-up) to complete/update contact details
   */
  static async updateProfile(req, res) {
    try {
      const { full_name, phone, organization, access_category } = req.body || {};
      const userId = req.publicUser.public_user_id;

      const updates = [];
      const params = [];

      if (full_name && String(full_name).trim()) {
        updates.push('full_name = ?');
        params.push(String(full_name).trim());
      }
      if (phone !== undefined) {
        const cleanPhone = String(phone).trim();
        if (cleanPhone && !/^\+?[0-9\-\s]{8,20}$/.test(cleanPhone)) {
          return res.status(400).json({ success: false, message: 'Invalid phone number format.' });
        }
        updates.push('phone = ?');
        params.push(cleanPhone || null);
      }
      if (organization !== undefined) {
        updates.push('organization = ?');
        params.push(String(organization).trim() || null);
      }
      if (access_category && ALLOWED_CATEGORIES.has(access_category)) {
        updates.push('access_category = ?');
        params.push(access_category);
      }

      if (updates.length === 0) {
        return res.status(400).json({ success: false, message: 'No valid profile fields provided.' });
      }

      params.push(userId);
      await db.execute(
        `UPDATE public_users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`,
        params
      );

      const [rows] = await db.execute('SELECT * FROM public_users WHERE id = ?', [userId]);
      return res.json({
        success: true,
        message: 'Profile updated successfully.',
        data: sanitizePublicUser(rows[0])
      });
    } catch (error) {
      console.error('Public updateProfile error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update profile.' });
    }
  }

  /**
   * GET /api/public/auth/dashboard
   * Live dashboard metrics, active QR pass, recent requests, and lifecycle timeline
   */
  static async getDashboardSummary(req, res) {
    try {
      const userId = req.publicUser.public_user_id;

      const [userRows] = await db.execute('SELECT * FROM public_users WHERE id = ?', [userId]);
      if (userRows.length === 0) {
        return res.status(404).json({ success: false, message: 'Public user not found.' });
      }
      const requester = sanitizePublicUser(userRows[0]);

      const [metricsRows] = await db.execute(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status IN ('pending','pre_registered') THEN 1 ELSE 0 END) AS pending,
           SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
           SUM(CASE WHEN status = 'checked_in' THEN 1 ELSE 0 END) AS checked_in,
           SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
           SUM(CASE WHEN destination_type = 'itpc_admin' THEN 1 ELSE 0 END) AS itpc_admin_count,
           SUM(CASE WHEN destination_type = 'tenant' THEN 1 ELSE 0 END) AS tenant_count
         FROM visitors
         WHERE public_user_id = ? AND deleted_at IS NULL`,
        [userId]
      );

      const m = metricsRows[0] || {};
      const metrics = {
        total: Number(m.total || 0),
        pending: Number(m.pending || 0),
        approved: Number(m.approved || 0),
        checked_in: Number(m.checked_in || 0),
        rejected: Number(m.rejected || 0),
        itpc_admin_count: Number(m.itpc_admin_count || 0),
        tenant_count: Number(m.tenant_count || 0)
      };

      const [activePassRows] = await db.execute(
        `SELECT v.*,
                t.name AS tenant_name,
                t.building AS tenant_building,
                t.floor AS tenant_floor,
                e.name AS host_name,
                e.phone AS host_phone
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         LEFT JOIN employees e ON v.host_id = e.employee_id
         WHERE v.public_user_id = ?
           AND v.deleted_at IS NULL
           AND v.status IN ('approved', 'checked_in')
         ORDER BY
           CASE WHEN DATE(v.visit_date) = CURDATE() THEN 0 ELSE 1 END,
           v.visit_date ASC,
           v.created_at DESC
         LIMIT 1`,
        [userId]
      );

      const activePass = activePassRows.length > 0 ? {
        ...activePassRows[0],
        qr_code_url: activePassRows[0].qr_code || null,
        token: activePassRows[0].visitor_number
      } : null;

      const [recentRequests] = await db.execute(
        `SELECT v.*,
                t.name AS tenant_name,
                t.building AS tenant_building,
                t.floor AS tenant_floor,
                e.name AS host_name
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         LEFT JOIN employees e ON v.host_id = e.employee_id
         WHERE v.public_user_id = ? AND v.deleted_at IS NULL
         ORDER BY v.created_at DESC
         LIMIT 5`,
        [userId]
      );

      const [lifecycleActivity] = await db.execute(
        `SELECT vt.id, vt.visitor_id, vt.action, vt.description, vt.location, vt.created_at,
                v.visitor_number, v.name AS visitor_name, v.destination_type, v.lms_issue_code
         FROM visitor_timeline vt
         INNER JOIN visitors v ON vt.visitor_id = v.id
         WHERE v.public_user_id = ? AND v.deleted_at IS NULL
         ORDER BY vt.created_at DESC
         LIMIT 12`,
        [userId]
      );

      const notifications = lifecycleActivity.slice(0, 6).map((item) => ({
        id: item.id,
        title: `${item.visitor_number || 'Application'} • ${item.action}`,
        message: item.description || `Status updated for ${item.visitor_name}`,
        time: item.created_at
      }));

      return res.json({
        success: true,
        data: {
          requester,
          metrics,
          activePass,
          recentRequests,
          lifecycleActivity,
          notifications
        }
      });
    } catch (error) {
      console.error('Public getDashboardSummary error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to load public dashboard summary.'
      });
    }
  }
}

module.exports = PublicAuthController;
