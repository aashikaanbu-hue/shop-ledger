"use client";

import { useState } from 'react';
import { updateShopProfile } from './api-client';

const COPY = {
  en: {
    title: 'Shop profile & invoice branding', subtitle: 'Keep your business identity consistent across bills and reports.',
    identity: 'Business identity', invoice: 'Invoice defaults', preview: 'Live invoice preview',
    shopName: 'Shop name', owner: 'Owner name', address: 'Business address', phone: 'Phone number', email: 'Business email', gstin: 'GSTIN (optional)',
    prefix: 'Invoice prefix', tax: 'Default GST / Tax %', currency: 'Currency', footer: 'Invoice footer message', logo: 'Shop logo', upload: 'Upload logo', remove: 'Remove logo',
    save: 'Save shop profile', saving: 'Saving…', saved: 'Shop profile saved. New invoices will use this branding.',
    hint: 'PNG, JPG or WebP. The image is resized securely before upload.', sampleInvoice: 'SAMPLE-00001', billTo: 'Bill to', customer: 'Sample customer', total: 'Grand total',
  },
  ta: {
    title: 'கடை விவரம் & இன்வாய்ஸ் பிராண்டிங்', subtitle: 'பில்கள் மற்றும் அறிக்கைகளில் உங்கள் வணிக அடையாளத்தை ஒரே மாதிரியாக வைத்திருங்கள்.',
    identity: 'வணிக அடையாளம்', invoice: 'இன்வாய்ஸ் இயல்புநிலைகள்', preview: 'நேரடி இன்வாய்ஸ் முன்னோட்டம்',
    shopName: 'கடை பெயர்', owner: 'உரிமையாளர் பெயர்', address: 'வணிக முகவரி', phone: 'தொலைபேசி எண்', email: 'வணிக மின்னஞ்சல்', gstin: 'GSTIN (விருப்பம்)',
    prefix: 'இன்வாய்ஸ் முன்பெயர்', tax: 'இயல்புநிலை GST / வரி %', currency: 'நாணயம்', footer: 'இன்வாய்ஸ் இறுதி செய்தி', logo: 'கடை லோகோ', upload: 'லோகோ பதிவேற்று', remove: 'லோகோ நீக்கு',
    save: 'கடை விவரத்தைச் சேமிக்கவும்', saving: 'சேமிக்கிறது…', saved: 'கடை விவரம் சேமிக்கப்பட்டது. புதிய இன்வாய்ஸ்களில் இது பயன்படுத்தப்படும்.',
    hint: 'PNG, JPG அல்லது WebP. பதிவேற்றும் முன் படம் பாதுகாப்பாக அளவு குறைக்கப்படும்.', sampleInvoice: 'மாதிரி-00001', billTo: 'பெறுநர்', customer: 'மாதிரி வாடிக்கையாளர்', total: 'இறுதி மொத்தம்',
  },
};

const EMPTY = {
  shopName: 'Shop Ledger', ownerName: '', address: '', phone: '', email: '', gstin: '',
  invoicePrefix: 'INV', defaultTaxRate: 0, currency: 'INR',
  invoiceFooter: 'Thank you for your business.', logoDataUrl: '',
};

function resizeLogo(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
      reject(new Error('Choose a PNG, JPG, or WebP image smaller than 5 MB.'));
      return;
    }
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 420 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      const result = canvas.toDataURL('image/webp', 0.82);
      if (result.length > 350_000) reject(new Error('Logo is still too large. Choose a simpler image.'));
      else resolve(result);
    };
    image.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Could not read this image.')); };
    image.src = objectUrl;
  });
}

export default function ProfilePanel({ colors, language = 'en', profile, onProfileChange, notify }) {
  const t = COPY[language];
  const [form, setForm] = useState({ ...EMPTY, ...(profile || {}) });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const inputStyle = {
    width: '100%', padding: '10px 11px', borderRadius: 9, border: `1px solid ${colors.border}`,
    background: colors.inputBg, color: colors.text, fontSize: '.84rem',
  };

  async function chooseLogo(event) {
    try {
      const logoDataUrl = await resizeLogo(event.target.files?.[0]);
      setForm((current) => ({ ...current, logoDataUrl }));
      setError('');
    } catch (logoError) {
      setError(logoError.message);
    } finally {
      event.target.value = '';
    }
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await updateShopProfile({ ...form, defaultTaxRate: Number(form.defaultTaxRate) || 0 });
      setForm({ ...EMPTY, ...saved });
      onProfileChange?.(saved);
      setError('');
      notify?.(t.saved);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return <section>
    <div className="ll-commerce-head"><div><h2 style={{ margin: 0, color: colors.ink, fontFamily: language === 'ta' ? "'Noto Sans Tamil'" : "'Fraunces', serif", fontSize: '1.35rem' }}>{t.title}</h2><p style={{ margin: '.25rem 0 0', color: colors.textSoft, fontSize: '.8rem' }}>{t.subtitle}</p></div></div>
    <div className="ll-profile-grid">
      <form onSubmit={submit} className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card }}>
        <div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.identity}</strong></div>
        <div className="ll-logo-editor" style={{ borderColor: colors.border, background: colors.inputBg }}>
          <div className="ll-logo-preview" style={{ borderColor: colors.border, background: colors.card }}>
            {form.logoDataUrl ? <img src={form.logoDataUrl} alt="Shop logo preview" /> : <span style={{ color: colors.green }}>₹</span>}
          </div>
          <div><strong style={{ color: colors.text }}>{t.logo}</strong><p style={{ color: colors.textSoft }}>{t.hint}</p><div className="ll-action-row" style={{ justifyContent: 'flex-start' }}><label className="ll-upload-button" style={{ background: colors.green, color: colors.paper }}>{t.upload}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseLogo} /></label>{form.logoDataUrl && <button type="button" onClick={() => setForm((current) => ({ ...current, logoDataUrl: '' }))} style={{ color: colors.red }}>{t.remove}</button>}</div></div>
        </div>
        <div className="ll-form-row"><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.shopName}</span><input required minLength={2} maxLength={100} value={form.shopName} onChange={update('shopName')} style={inputStyle} /></label><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.owner}</span><input maxLength={100} value={form.ownerName} onChange={update('ownerName')} style={inputStyle} /></label></div>
        <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.address}</span><textarea rows={3} maxLength={350} value={form.address} onChange={update('address')} style={{ ...inputStyle, resize: 'vertical' }} /></label>
        <div className="ll-form-row"><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.phone}</span><input maxLength={30} value={form.phone} onChange={update('phone')} style={inputStyle} /></label><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.email}</span><input type="email" maxLength={160} value={form.email} onChange={update('email')} style={inputStyle} /></label></div>
        <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.gstin}</span><input maxLength={15} value={form.gstin} onChange={(event) => setForm((current) => ({ ...current, gstin: event.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '') }))} placeholder="22AAAAA0000A1Z5" style={inputStyle} /></label>
        <div className="ll-commerce-card-title" style={{ marginTop: '.4rem' }}><strong style={{ color: colors.ink }}>{t.invoice}</strong></div>
        <div className="ll-form-row ll-form-row-3"><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.prefix}</span><input required maxLength={10} value={form.invoicePrefix} onChange={(event) => setForm((current) => ({ ...current, invoicePrefix: event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') }))} style={inputStyle} /></label><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.tax}</span><input type="number" min="0" max="100" step="0.01" value={form.defaultTaxRate} onChange={update('defaultTaxRate')} style={inputStyle} /></label><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.currency}</span><select value="INR" disabled style={inputStyle}><option>INR — ₹</option></select></label></div>
        <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.footer}</span><input maxLength={180} value={form.invoiceFooter} onChange={update('invoiceFooter')} style={inputStyle} /></label>
        {error && <p style={{ margin: 0, color: colors.red, fontSize: '.78rem' }}>{error}</p>}
        <button type="submit" disabled={saving} className="ll-primary-button" style={{ background: colors.ink, color: colors.paper, opacity: saving ? .55 : 1 }}>{saving ? t.saving : t.save}</button>
      </form>

      <aside className="ll-profile-preview" style={{ borderColor: colors.border, background: colors.card }}>
        <div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.preview}</strong><span className="ll-status-pill" style={{ background: colors.greenBg, color: colors.green }}>LIVE</span></div>
        <div className="ll-paper-preview" style={{ color: '#241f16' }}>
          <div className="ll-paper-head"><div className="ll-paper-brand">{form.logoDataUrl ? <img src={form.logoDataUrl} alt="" /> : <span>₹</span>}<div><h3>{form.shopName || 'Shop Ledger'}</h3><small>{form.address || 'Your business address'}</small></div></div><div><strong>{form.invoicePrefix || 'INV'}-00001</strong><small>29 Aug 2026</small></div></div>
          <div className="ll-paper-contact">{form.phone && <span>☎ {form.phone}</span>}{form.email && <span>✉ {form.email}</span>}{form.gstin && <span>GSTIN: {form.gstin}</span>}</div>
          <p><strong>{t.billTo}:</strong> {t.customer}</p>
          <table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead><tbody><tr><td>Sample product</td><td>2</td><td>₹500</td><td>₹1,000</td></tr></tbody></table>
          <div className="ll-paper-total"><span>{t.total}</span><strong>₹{(1000 + 1000 * (Number(form.defaultTaxRate) || 0) / 100).toLocaleString('en-IN')}</strong></div>
          <footer>{form.invoiceFooter || 'Thank you for your business.'}</footer>
        </div>
      </aside>
    </div>
  </section>;
}
