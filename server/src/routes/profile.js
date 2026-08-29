import express from 'express';
import { requireAuth } from '../auth.js';
import { getDatabase } from '../db.js';

const router = express.Router();
router.use(requireAuth);

const DEFAULT_PROFILE = {
  shopName: 'Shop Ledger',
  ownerName: '',
  address: '',
  phone: '',
  email: '',
  gstin: '',
  invoicePrefix: 'INV',
  defaultTaxRate: 0,
  currency: 'INR',
  invoiceFooter: 'Thank you for your business.',
  logoDataUrl: '',
};

function clean(value, limit) {
  return String(value || '').trim().slice(0, limit);
}

function payloadFrom(body) {
  const shopName = clean(body.shopName, 100);
  const ownerName = clean(body.ownerName, 100);
  const address = clean(body.address, 350);
  const phone = clean(body.phone, 30);
  const email = clean(body.email, 160).toLowerCase();
  const gstin = clean(body.gstin, 15).toUpperCase();
  const invoicePrefix = clean(body.invoicePrefix, 10).toUpperCase();
  const defaultTaxRate = Number(body.defaultTaxRate) || 0;
  const invoiceFooter = clean(body.invoiceFooter, 180);
  const logoDataUrl = String(body.logoDataUrl || '');

  if (shopName.length < 2) throw new Error('INVALID_SHOP_NAME');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new Error('INVALID_EMAIL');
  if (gstin && !/^[0-9A-Z]{15}$/.test(gstin)) throw new Error('INVALID_GSTIN');
  if (!/^[A-Z0-9-]{1,10}$/.test(invoicePrefix)) throw new Error('INVALID_PREFIX');
  if (!Number.isFinite(defaultTaxRate) || defaultTaxRate < 0 || defaultTaxRate > 100) {
    throw new Error('INVALID_TAX');
  }
  if (logoDataUrl && (
    logoDataUrl.length > 350_000
    || !/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(logoDataUrl)
  )) throw new Error('INVALID_LOGO');

  return {
    shopName,
    ownerName,
    address,
    phone,
    email,
    gstin,
    invoicePrefix,
    defaultTaxRate: Math.round(defaultTaxRate * 100) / 100,
    currency: 'INR',
    invoiceFooter: invoiceFooter || DEFAULT_PROFILE.invoiceFooter,
    logoDataUrl,
  };
}

function serialize(profile, user) {
  return {
    ...DEFAULT_PROFILE,
    ownerName: user?.name || '',
    email: user?.email || '',
    ...(profile || {}),
    id: profile?._id?.toString() || '',
    userId: undefined,
    _id: undefined,
  };
}

router.get('/', async (request, response, next) => {
  try {
    const profile = await getDatabase().collection('shopProfiles').findOne({ userId: request.user._id });
    response.json({ profile: serialize(profile, request.user) });
  } catch (error) {
    next(error);
  }
});

router.put('/', async (request, response, next) => {
  try {
    const now = new Date();
    const payload = payloadFrom(request.body);
    const profile = await getDatabase().collection('shopProfiles').findOneAndUpdate(
      { userId: request.user._id },
      {
        $set: { ...payload, updatedAt: now },
        $setOnInsert: { userId: request.user._id, createdAt: now },
      },
      { upsert: true, returnDocument: 'after' },
    );
    response.json({ profile: serialize(profile, request.user) });
  } catch (error) {
    if (String(error.message).startsWith('INVALID_')) {
      const messages = {
        INVALID_SHOP_NAME: 'Enter a valid shop name.',
        INVALID_EMAIL: 'Enter a valid business email.',
        INVALID_GSTIN: 'GSTIN must contain exactly 15 letters and numbers.',
        INVALID_PREFIX: 'Invoice prefix can use 1–10 letters, numbers, or hyphens.',
        INVALID_TAX: 'Default tax must be between 0 and 100.',
        INVALID_LOGO: 'Choose a PNG, JPG, or WebP logo smaller than 300 KB.',
      };
      return response.status(400).json({ error: messages[error.message] || 'Enter valid shop details.' });
    }
    next(error);
  }
});

export default router;
