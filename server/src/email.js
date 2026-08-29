import nodemailer from 'nodemailer';
import { config } from './config.js';

function getTransporter() {
  const { host, port, secure, user, pass } = config.smtp;
  if (!host || !user || !pass) return null;
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

export async function sendPasswordResetEmail(email, token) {
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error('Password reset email is not configured yet.');
  }

  const resetUrl = `${config.publicAppUrl}/?reset_token=${encodeURIComponent(token)}`;
  await transporter.sendMail({
    from: config.smtp.from,
    to: email,
    subject: 'Reset your Shop Ledger password',
    text: `Open this link to reset your Shop Ledger password: ${resetUrl}\n\nThis link expires in 30 minutes.`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#241f16"><h2>Reset your Shop Ledger password</h2><p>Click the button below to choose a new password. This link expires in 30 minutes.</p><p><a href="${resetUrl}" style="display:inline-block;padding:11px 17px;border-radius:8px;background:#173f35;color:#fff;text-decoration:none">Reset password</a></p><p style="font-size:12px;color:#6b5f45">If you did not request this, you can ignore this email.</p></div>`,
  });
}
