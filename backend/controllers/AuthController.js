
const db = require('../models/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const EmailService = require('../services/EmailService');
const BaseController = require('./BaseController');

const JWT_SECRET_KEY = process.env.JWT_SECRET || 'vmms-jwt-secret-key-2024-secure';

class AuthController extends BaseController {
    /**
     * Handle user login
     */
    static async login(req, res) {
        const { user_name, pass } = req.body;

        if (!user_name || !pass) {
            return res.status(400).json({ success: false, message: 'Username and password are required' });
        }

        try {
            const query = `
        SELECT u.*, e.email, e.name, e.fname, e.lname, r.role_name
        FROM users u 
        LEFT JOIN employees e ON u.employee_id = e.employee_id 
        LEFT JOIN roles r ON u.role_id = r.role_id
        WHERE u.user_name = ?
      `;

            const [results] = await db.execute(query, [user_name]);

            if (results.length === 0) {
                return res.status(401).json({ success: false, message: 'Invalid username or password' });
            }

            const user = results[0];

            if (user.status !== 'active') {
                return res.status(403).json({ success: false, message: 'Account is not active' });
            }

            const passwordMatch = await bcrypt.compare(pass, user.password);

            if (passwordMatch) {
                // Update online status
                await db.execute('UPDATE users SET online_flag = 1, last_login = NOW() WHERE user_id = ?', [user.user_id]);

                // Generate token
                const token = jwt.sign(
                    {
                        user_id: user.user_id,
                        role_id: user.role_id,
                        user_name: user.user_name,
                        name: user.name,
                        role_name: user.role_name,
                        tenant_id: user.tenant_id
                    },
                    JWT_SECRET_KEY,
                    { expiresIn: '24h' }
                );

                // Remove password from user object before sending
                delete user.password;

                return res.status(200).json({ success: true, token, user });
            } else {
                return res.status(401).json({ success: false, message: 'Invalid username or password' });
            }
        } catch (error) {
            console.error('Login error:', error);
            return res.status(500).json({ success: false, message: 'Internal server error' });
        }
    }

    /**
     * Handle user logout
     */
    static async logout(req, res) {
        const userId = req.params.user_id || req.user?.user_id;

        if (!userId) {
            return res.status(400).json({ success: false, message: 'User ID is required' });
        }

        try {
            await db.execute('UPDATE users SET online_flag = 0 WHERE user_id = ?', [userId]);
            return res.status(200).json({ success: true, message: 'Logout successful' });
        } catch (error) {
            console.error('Logout error:', error);
            return res.status(500).json({ success: false, message: 'Internal server error' });
        }
    }

    /**
     * Forgot Password - Send OTP
     */
    static async forgotPassword(req, res) {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ success: false, message: 'Email is required' });
        }

        try {
            // Find user by email
            const query = `
        SELECT u.user_id, u.user_name, e.name, e.email 
        FROM users u
        JOIN employees e ON u.employee_id = e.employee_id
        WHERE e.email = ? AND u.status = 'active'
      `;
            const [users] = await db.execute(query, [email]);

            if (users.length === 0) {
                // For security, don't reveal if email exists or not
                return res.status(200).json({
                    success: true,
                    message: 'If an account exists with this email, an OTP has been sent.'
                });
            }

            const user = users[0];
            const otp = Math.floor(100000 + Math.random() * 900000).toString();
            const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

            // Store OTP
            await db.execute(
                'INSERT INTO password_resets (user_id, otp, expires_at) VALUES (?, ?, ?)',
                [user.user_id, otp, expiresAt]
            );

            // Send Email
            const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; rounded: 10px;">
          <h2 style="color: #16284F; text-align: center;">Password Reset Request</h2>
          <p>Hello ${user.name},</p>
          <p>We received a request to reset your password for the VMMS system. Use the following One-Time Password (OTP) to proceed:</p>
          <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #0C7C92; margin: 20px 0;">
            ${otp}
          </div>
          <p>This OTP is valid for 15 minutes. If you did not request a password reset, please ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="font-size: 12px; color: #888; text-align: center;">Ethiopian IT Park Corporation - VMMS</p>
        </div>
      `;

            await EmailService.sendEmail(
                user.email,
                'VMMS Password Reset OTP',
                `Your OTP for password reset is: ${otp}`,
                emailHtml
            );

            return res.status(200).json({
                success: true,
                message: 'OTP sent successfully'
            });
        } catch (error) {
            console.error('Forgot password error:', error);
            return res.status(500).json({ success: false, message: 'Internal server error' });
        }
    }

    /**
     * Verify OTP
     */
    static async verifyOTP(req, res) {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({ success: false, message: 'Email and OTP are required' });
        }

        try {
            const query = `
        SELECT pr.* 
        FROM password_resets pr
        JOIN users u ON pr.user_id = u.user_id
        JOIN employees e ON u.employee_id = e.employee_id
        WHERE e.email = ? AND pr.otp = ? AND pr.is_used = 0 AND pr.expires_at > NOW()
        ORDER BY pr.created_at DESC LIMIT 1
      `;
            const [results] = await db.execute(query, [email, otp]);

            if (results.length === 0) {
                return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
            }

            return res.status(200).json({ success: true, message: 'OTP verified successfully' });
        } catch (error) {
            console.error('Verify OTP error:', error);
            return res.status(500).json({ success: false, message: 'Internal server error' });
        }
    }

    /**
     * Reset Password
     */
    static async resetPassword(req, res) {
        const { email, otp, newPassword } = req.body;

        if (!email || !otp || !newPassword) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }

        try {
            // Verify OTP again
            const query = `
        SELECT pr.*, u.user_id 
        FROM password_resets pr
        JOIN users u ON pr.user_id = u.user_id
        JOIN employees e ON u.employee_id = e.employee_id
        WHERE e.email = ? AND pr.otp = ? AND pr.is_used = 0 AND pr.expires_at > NOW()
        ORDER BY pr.created_at DESC LIMIT 1
      `;
            const [results] = await db.execute(query, [email, otp]);

            if (results.length === 0) {
                return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
            }

            const resetRequest = results[0];
            const hashedPassword = await bcrypt.hash(newPassword, 10);

            // Update password and mark OTP as used
            await db.execute('UPDATE users SET password = ? WHERE user_id = ?', [hashedPassword, resetRequest.user_id]);
            await db.execute('UPDATE password_resets SET is_used = 1 WHERE id = ?', [resetRequest.id]);

            return res.status(200).json({ success: true, message: 'Password reset successfully' });
        } catch (error) {
            console.error('Reset password error:', error);
            return res.status(500).json({ success: false, message: 'Internal server error' });
        }
    }

    /**
     * Change Password (Logged in)
     */
    static async changePassword(req, res) {
        const currentPassword = req.body.currentPassword?.trim();
        const newPassword = req.body.newPassword?.trim();
        const userId = req.user?.user_id;

        console.log('🔐 Change Password Request:', {
            userId,
            bodyKeys: Object.keys(req.body),
            currentPasswordLength: currentPassword?.length,
            hasNewPassword: !!newPassword
        });

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'Current and new passwords are required' });
        }

        try {
            const [users] = await db.execute('SELECT password FROM users WHERE user_id = ?', [userId]);

            if (users.length === 0) {
                return res.status(404).json({ success: false, message: 'User not found' });
            }

            const user = users[0];
            console.log('🔐 Stored Password Format:', {
                length: user.password?.length,
                prefix: user.password?.substring(0, 7)
            });
            const passwordMatch = await bcrypt.compare(currentPassword, user.password);

            console.log('🔐 Password Match Result:', passwordMatch);

            if (!passwordMatch) {
                return res.status(400).json({ success: false, message: 'Incorrect current password' });
            }

            const hashedPassword = await bcrypt.hash(newPassword, 10);
            await db.execute('UPDATE users SET password = ? WHERE user_id = ?', [hashedPassword, userId]);

            return res.status(200).json({ success: true, message: 'Password changed successfully' });
        } catch (error) {
            console.error('Change password error:', error);
            return res.status(500).json({ success: false, message: 'Internal server error' });
        }
    }
}

module.exports = AuthController;
