import nodemailer from 'nodemailer';
import { config } from './config.js';

const BREVO_EMAIL_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

export class EmailDeliveryError extends Error {
  constructor(message = 'Could not send the password reset email.') {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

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

async function sendWithBrevo({ to, subject, text, html }) {
  const { brevoApiKey, fromAddress, fromName } = config.email;
  if (!brevoApiKey || !fromAddress) return false;

  let response;
  try {
    response = await fetch(BREVO_EMAIL_ENDPOINT, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': brevoApiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromAddress },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
        tags: ['password-reset'],
      }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch (error) {
    console.error('Brevo password reset request failed:', error?.name || 'NetworkError');
    throw new EmailDeliveryError();
  }

  if (!response.ok) {
    console.error(`Brevo password reset request failed with status ${response.status}.`);
    throw new EmailDeliveryError();
  }

  return true;
}

async function sendWithSmtp({ to, subject, text, html }) {
  const transporter = getTransporter();
  if (!transporter) return false;

  try {
    await transporter.sendMail({
      from: config.smtp.from,
      to,
      subject,
      text,
      html,
    });
  } catch (error) {
    console.error('SMTP password reset request failed:', error?.code || error?.name || 'EmailError');
    throw new EmailDeliveryError();
  }

  return true;
}

export async function sendPasswordResetEmail(email, token) {
  const resetUrl = `${config.publicAppUrl}/?reset_token=${encodeURIComponent(token)}`;
  const subject = 'Reset your Shop Ledger password';
  const text = `Open this link to reset your Shop Ledger password: ${resetUrl}\n\nThis link expires in 30 minutes.`;
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#241f16;max-width:560px;margin:auto"><div style="padding:20px 24px;background:#173f35;color:#fff;border-radius:14px 14px 0 0"><h1 style="font-size:24px;margin:0">Shop Ledger</h1></div><div style="padding:26px 24px;border:1px solid #e4d6bd;border-top:0;border-radius:0 0 14px 14px"><h2 style="margin-top:0">Reset your password</h2><p>We received a request to reset your Shop Ledger password. Use the button below within 30 minutes.</p><p style="margin:24px 0"><a href="${resetUrl}" style="display:inline-block;padding:12px 18px;border-radius:8px;background:#2f6b45;color:#fff;text-decoration:none;font-weight:700">Choose a new password</a></p><p style="font-size:13px;color:#6b5f45">If you did not request this, you can safely ignore this email. Your password will not change.</p></div></div>`;

  if (await sendWithBrevo({ to: email, subject, text, html })) return;
  if (await sendWithSmtp({ to: email, subject, text, html })) return;

  throw new EmailDeliveryError('Password reset email is not configured yet.');
}
