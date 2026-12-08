import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required in production.');
}

// In local dev without .env configured yet, generate an ephemeral per-process secret
// instead of hardcoding a predictable secret literal.
const fallbackDevSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillswap',
  jwtSecret: process.env.JWT_SECRET || fallbackDevSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  cookieSecure: process.env.COOKIE_SECURE === 'true' || isProduction,
  googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
  resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
  emailFrom: (process.env.EMAIL_FROM || process.env.SMTP_USER || '').trim(),
  smtpHost: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
  smtpPort: Number(process.env.SMTP_PORT) || 465,
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: (process.env.SMTP_PASS || '').trim(),
};
