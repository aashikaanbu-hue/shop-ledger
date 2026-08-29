import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { createAccessToken, publicUser, requireAuth } from '../auth.js';
import { getDatabase } from '../db.js';
import { EmailDeliveryError, sendPasswordResetEmail } from '../email.js';

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again shortly.' },
});

router.use(authLimiter);

router.post('/register', async (request, response, next) => {
  try {
    const name = String(request.body.name || '').trim();
    const email = String(request.body.email || '').trim().toLowerCase();
    const password = String(request.body.password || '');

    if (name.length < 2 || name.length > 80) {
      return response.status(400).json({ error: 'Enter a valid shop owner name.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return response.status(400).json({ error: 'Enter a valid email address.' });
    }
    if (password.length < 8 || password.length > 128) {
      return response.status(400).json({ error: 'Password must contain 8 to 128 characters.' });
    }

    const users = getDatabase().collection('users');
    if (await users.findOne({ email })) {
      return response.status(409).json({ error: 'An account with this email already exists.' });
    }

    const now = new Date();
    const result = await users.insertOne({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      createdAt: now,
      updatedAt: now,
    });
    const user = { _id: result.insertedId, name, email, createdAt: now };
    return response.status(201).json({ token: createAccessToken(user), user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ error: 'An account with this email already exists.' });
    }
    next(error);
  }
});

router.post('/login', async (request, response, next) => {
  try {
    const email = String(request.body.email || '').trim().toLowerCase();
    const password = String(request.body.password || '');
    const user = await getDatabase().collection('users').findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({ error: 'Email or password is incorrect.' });
    }
    return response.json({ token: createAccessToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, (request, response) => {
  response.json({ user: publicUser(request.user) });
});

router.post('/forgot-password', async (request, response, next) => {
  try {
    const email = String(request.body.email || '').trim().toLowerCase();
    const users = getDatabase().collection('users');
    const user = await users.findOne({ email });

    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
      await users.updateOne(
        { _id: user._id },
        { $set: { resetTokenHash, resetTokenExpiresAt: new Date(Date.now() + 30 * 60 * 1000) } },
      );
      try {
        await sendPasswordResetEmail(email, token);
      } catch (error) {
        await users.updateOne(
          { _id: user._id, resetTokenHash },
          { $unset: { resetTokenHash: '', resetTokenExpiresAt: '' } },
        );
        if (error instanceof EmailDeliveryError) {
          console.error('Password reset email could not be delivered.');
        } else {
          throw error;
        }
      }
    }

    return response.json({ message: 'If an account exists for that email, a reset link has been sent.' });
  } catch (error) {
    next(error);
  }
});

router.post('/reset-password', async (request, response, next) => {
  try {
    const token = String(request.body.token || '');
    const password = String(request.body.password || '');
    if (!token || password.length < 8 || password.length > 128) {
      return response.status(400).json({ error: 'Use a valid reset link and an 8-character password.' });
    }

    const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const users = getDatabase().collection('users');
    const user = await users.findOne({ resetTokenHash, resetTokenExpiresAt: { $gt: new Date() } });
    if (!user) return response.status(400).json({ error: 'This reset link is invalid or has expired.' });

    await users.updateOne(
      { _id: user._id },
      {
        $set: { passwordHash: await bcrypt.hash(password, 12), updatedAt: new Date() },
        $unset: { resetTokenHash: '', resetTokenExpiresAt: '' },
      },
    );
    return response.json({ message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
});

export default router;
