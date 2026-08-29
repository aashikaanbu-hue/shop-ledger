import 'dotenv/config';

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: required('MONGODB_URI'),
  mongoDb: process.env.MONGODB_DB?.trim() || 'shop_ledger_v2',
  jwtSecret: required('JWT_SECRET'),
  clientUrls: (process.env.CLIENT_URLS || 'http://localhost:5173')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  publicAppUrl: process.env.PUBLIC_APP_URL?.trim() || 'http://localhost:5173',
  email: {
    brevoApiKey: process.env.BREVO_API_KEY?.trim(),
    fromAddress: process.env.EMAIL_FROM?.trim(),
    fromName: process.env.EMAIL_FROM_NAME?.trim() || 'Shop Ledger',
  },
  smtp: {
    host: process.env.SMTP_HOST?.trim(),
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER?.trim(),
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM?.trim() || 'Shop Ledger <no-reply@example.com>',
  },
};

if (config.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters.');
}
