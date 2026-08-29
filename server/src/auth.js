import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { config } from './config.js';
import { getDatabase } from './db.js';

export function createAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email },
    config.jwtSecret,
    { expiresIn: '7d', issuer: 'shop-ledger-api', audience: 'shop-ledger-web' },
  );
}

export async function requireAuth(request, response, next) {
  try {
    const header = request.get('authorization') || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return response.status(401).json({ error: 'Please sign in to continue.' });
    }

    const payload = jwt.verify(token, config.jwtSecret, {
      issuer: 'shop-ledger-api',
      audience: 'shop-ledger-web',
    });
    const user = await getDatabase().collection('users').findOne(
      { _id: new ObjectId(payload.sub) },
      { projection: { passwordHash: 0, resetTokenHash: 0, resetTokenExpiresAt: 0 } },
    );
    if (!user) return response.status(401).json({ error: 'Account no longer exists.' });

    request.user = user;
    next();
  } catch {
    return response.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}

export function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}
