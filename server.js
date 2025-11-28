require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Email configuration for your domain
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: 'mail.monstertrading.site', // Your domain's mail server
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER || 'noreply@monstertrading.site',
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Store verification codes (in production, use a proper database)
const verificationCodes = new Map();

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Monster Future AI Backend is running',
    service: 'Free Tier - Vercel + Domain Email'
  });
});

// Send verification code
app.post('/api/send-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Generate 6-digit code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store code (10 minutes expiry)
    verificationCodes.set(email, {
      code: verificationCode,
      expires: Date.now() + 10 * 60 * 1000
    });

    const transporter = createTransporter();

    const mailOptions = {
      from: '"Monster Future AI" <noreply@monstertrading.site>',
      to: email,
      subject: 'Monster Future AI - Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #8B0000, #FF4500); color: white; padding: 30px; text-align: center;">
            <h1>MONSTER FUTURE AI</h1>
            <p>Email Verification Required</p>
          </div>
          <div style="padding: 30px;">
            <h2>Hello Trader!</h2>
            <p>Your verification code is:</p>
            <div style="background: linear-gradient(135deg, #8B0000, #FF4500); color: white; font-size: 32px; font-weight: bold; text-align: center; padding: 20px; border-radius: 8px; margin: 20px 0;">
              ${verificationCode}
            </div>
            <p>This code will expire in 10 minutes.</p>
            <p>If you didn't request this code, please ignore this email.</p>
          </div>
          <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666;">
            <p>&copy; 2023 Monster Future AI</p>
            <p>support@monstertrading.site</p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);

    console.log(`✅ Verification code sent to: ${email}`);

    res.json({
      success: true,
      message: 'Verification code sent successfully'
    });

  } catch (error) {
    console.error('❌ Email error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send verification code'
    });
  }
});

// Verify code
app.post('/api/verify-code', async (req, res) => {
  try {
    const { email, code } = req.body;

    const storedData = verificationCodes.get(email);

    if (!storedData) {
      return res.status(400).json({
        success: false,
        message: 'No verification code found'
      });
    }

    if (Date.now() > storedData.expires) {
      verificationCodes.delete(email);
      return res.status(400).json({
        success: false,
        message: 'Verification code expired'
      });
    }

    if (storedData.code !== code) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code'
      });
    }

    verificationCodes.delete(email);

    res.json({
      success: true,
      message: 'Email verified successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Verification failed'
    });
  }
});

// Export for Vercel
module.exports = app;