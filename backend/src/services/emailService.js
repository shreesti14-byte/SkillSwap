import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export const isEmailConfigured = () =>
  Boolean(env.resendApiKey || (env.smtpUser && env.smtpPass));

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildResetEmailHtml = ({ fullName, otp }) => {
  const firstName = escapeHtml((fullName || 'there').split(' ')[0]);
  const safeOtp = escapeHtml(otp);
  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #E5E7EB;border-radius:16px;background:#ffffff;color:#172033;">
      <div style="font-size:18px;font-weight:800;color:#4338CA;margin-bottom:12px;">SkillSwap</div>
      <h2 style="margin:0 0 8px;font-size:20px;color:#172033;">Reset your password</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
        Hi ${firstName}, use this 6-digit verification code to reset your SkillSwap password. It expires in <strong>15 minutes</strong>.
      </p>
      <div style="margin:20px 0;padding:16px;border-radius:12px;background:#EEF2FF;text-align:center;font-size:28px;font-weight:800;letter-spacing:8px;color:#1C3593;">
        ${safeOtp}
      </div>
      <p style="margin:0;font-size:12px;color:#64748B;">
        If you did not request a password reset, you can safely ignore this email.
      </p>
    </div>
  `;
};

export const sendPasswordResetOtp = async ({ to, fullName, otp }) => {
  const subject = 'Your SkillSwap Password Reset Code';
  const text = `Hi ${fullName || 'there'}, your SkillSwap password reset code is ${otp}. It expires in 15 minutes.`;
  const html = buildResetEmailHtml({ fullName, otp });
  const from = env.emailFrom || 'SkillSwap <no-reply@skillswap.app>';

  if (env.resendApiKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
        html,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Resend email delivery failed: ${errBody}`);
    }
    return;
  }

  if (env.smtpUser && env.smtpPass) {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });

    await transporter.sendMail({
      from: env.emailFrom || `SkillSwap <${env.smtpUser}>`,
      to,
      subject,
      text,
      html,
    });
    return;
  }

  if (!env.isProduction) {
    console.info(`[SkillSwap Dev] Password reset OTP for ${to}: ${otp}`);
    return;
  }

  throw new Error('Email service is not configured on the server.');
};
