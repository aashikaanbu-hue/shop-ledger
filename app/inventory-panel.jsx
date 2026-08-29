"use client";

import { useEffect, useMemo, useState } from 'react';
import { createProduct, deleteProduct, listProducts, updateProduct } from './api-client';

const EMPTY_FORM = {
  name: '', sku: '', category: '', costPrice: '', sellingPrice: '', stockQuantity: '', lowStockThreshold: '5',
};

const COPY = {
  en: {
    title: 'Products & inventory', subtitle: 'Track every item, selling price and live stock level.',
    products: 'Products', units: 'Units in stock', value: 'Stock value', low: 'Low stock',
    add: 'Add product', update: 'Update product', cancel: 'Cancel edit', name: 'Product name', sku: 'SKU / code',
    category: 'Category', cost: 'Buying price ₹', price: 'Selling price ₹', stock: 'Current stock', threshold: 'Low-stock alert at',
    search: 'Search product, SKU or category…', empty: 'No products yet. Add your first product.', noMatch: 'No products match this search.',
    saved: 'Product saved.', updated: 'Product updated.', deleted: 'Product deleted.', edit: 'Edit', remove: 'Delete',
    margin: 'Margin', status: 'Status', healthy: 'In stock', lowLabel: 'Low stock', loading: 'Opening inventory…',
    invalid: 'Enter a product name, selling price and valid stock values.', confirm: 'Delete this product?',
  },
  ta: {
    title: 'பொருட்கள் & சரக்கு', subtitle: 'ஒவ்வொரு பொருளின் விலை மற்றும் இருப்பை நேரடியாகக் கண்காணிக்கவும்.',
    products: 'பொருட்கள்', units: 'மொத்த இருப்பு', value: 'சரக்கு மதிப்பு', low: 'குறைந்த இருப்பு',
    add: 'பொருளைச் சேர்க்கவும்', update: 'பொருளைப் புதுப்பிக்கவும்', cancel: 'திருத்தத்தை ரத்து செய்க', name: 'பொருளின் பெயர்', sku: 'SKU / குறியீடு',
    category: 'வகை', cost: 'வாங்கிய விலை ₹', price: 'விற்பனை விலை ₹', stock: 'தற்போதைய இருப்பு', threshold: 'குறைந்த இருப்பு எச்சரிக்கை',
    search: 'பொருள், SKU அல்லது வகையைத் தேடுக…', empty: 'இன்னும் பொருட்கள் இல்லை. முதல் பொருளைச் சேர்க்கவும்.', noMatch: 'தேடலுக்கு பொருள் இல்லை.',
    saved: 'பொருள் சேர்க்கப்பட்டது.', updated: 'பொருள் புதுப்பிக்கப்பட்டது.', deleted: 'பொருள் நீக்கப்பட்டது.', edit: 'திருத்து', remove: 'நீக்கு',
    margin: 'லாப வித்தியாசம்', status: 'நிலை', healthy: 'இருப்பில் உள்ளது', lowLabel: 'இருப்பு குறைவு', loading: 'சரக்கு திறக்கிறது…',
    invalid: 'பெயர், விற்பனை விலை மற்றும் சரியான இருப்பை உள்ளிடவும்.', confirm: 'இந்தப் பொருளை நீக்கவா?',
  },
};

function rupee(value) {
  return `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;
}

export default function InventoryPanel({ colors, language = 'en', notify }) {
  const t = COPY[language];
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      setProducts(await listProducts());
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => ({
    products: products.length,
    units: products.reduce((sum, product) => sum + Number(product.stockQuantity), 0),
    value: products.reduce((sum, product) => sum + Number(product.stockQuantity) * Number(product.costPrice), 0),
    low: products.filter((product) => product.lowStock).length,
  }), [products]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) => [product.name, product.sku, product.category]
      .some((value) => String(value || '').toLowerCase().includes(query)));
  }, [products, search]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setError('');
  }

  function edit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name, sku: product.sku, category: product.category,
      costPrice: String(product.costPrice), sellingPrice: String(product.sellingPrice),
      stockQuantity: String(product.stockQuantity), lowStockThreshold: String(product.lowStockThreshold),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(event) {
    event.preventDefault();
    const payload = {
      ...form,
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      stockQuantity: Number(form.stockQuantity),
      lowStockThreshold: Number(form.lowStockThreshold),
    };
    if (!form.name.trim() || payload.sellingPrice <= 0 || payload.costPrice < 0 ||
        !Number.isInteger(payload.stockQuantity) || payload.stockQuantity < 0 ||
        !Number.isInteger(payload.lowStockThreshold) || payload.lowStockThreshold < 0) {
      setError(t.invalid);
      return;
    }
    setSaving(true);
    try {
      const product = editingId
        ? await updateProduct(editingId, payload)
        : await createProduct(payload);
      setProducts((current) => editingId
        ? current.map((item) => item.id === editingId ? product : item).sort((a, b) => a.name.localeCompare(b.name))
        : [...current, product].sort((a, b) => a.name.localeCompare(b.name)));
      notify?.(editingId ? t.updated : t.saved);
      resetForm();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(product) {
    if (!window.confirm(t.confirm)) return;
    try {
      await deleteProduct(product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      if (editingId === product.id) resetForm();
      notify?.(t.deleted);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const inputStyle = {
    width: '100%', padding: '10px 11px', borderRadius: 9, border: `1px solid ${colors.border}`,
    background: colors.inputBg, color: colors.text, fontSize: '.84rem',
  };

  return (
    <section>
      <div className="ll-commerce-head">
        <div>
          <h2 style={{ margin: 0, color: colors.ink, fontFamily: language === 'ta' ? "'Noto Sans Tamil'" : "'Fraunces', serif", fontSize: '1.35rem' }}>{t.title}</h2>
          <p style={{ margin: '.25rem 0 0', color: colors.textSoft, fontSize: '.8rem' }}>{t.subtitle}</p>
        </div>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.search} style={{ ...inputStyle, maxWidth: 340 }} />
      </div>

      <div className="ll-commerce-stats">
        {[
          ['▦', t.products, stats.products, colors.ink], ['▤', t.units, stats.units, colors.green],
          ['₹', t.value, rupee(stats.value), colors.green], ['!', t.low, stats.low, stats.low ? colors.red : colors.green],
        ].map(([icon, label, value, color]) => (
          <div key={label} className="ll-commerce-stat" style={{ borderColor: colors.border, background: colors.card }}>
            <span className="ll-commerce-icon" style={{ background: colors.accentSoft, color }}>{icon}</span>
            <div><small style={{ color: colors.textSoft }}>{label}</small><strong style={{ color }}>{value}</strong></div>
          </div>
        ))}
      </div>

      <div className="ll-commerce-grid">
        <form onSubmit={submit} className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card }}>
          <div className="ll-commerce-card-title">
            <strong style={{ color: colors.ink }}>{editingId ? t.update : t.add}</strong>
            {editingId && <button type="button" className="ll-text-button" onClick={resetForm} style={{ color: colors.textSoft }}>{t.cancel}</button>}
          </div>
          <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.name}</span><input value={form.name} onChange={(e) => updateField('name', e.target.value)} style={inputStyle} /></label>
          <div className="ll-form-row">
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.sku}</span><input value={form.sku} onChange={(e) => updateField('sku', e.target.value)} style={inputStyle} /></label>
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.category}</span><input value={form.category} onChange={(e) => updateField('category', e.target.value)} style={inputStyle} /></label>
          </div>
          <div className="ll-form-row">
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.cost}</span><input type="number" min="0" step="0.01" value={form.costPrice} onChange={(e) => updateField('costPrice', e.target.value)} style={inputStyle} /></label>
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.price}</span><input type="number" min="0.01" step="0.01" value={form.sellingPrice} onChange={(e) => updateField('sellingPrice', e.target.value)} style={inputStyle} /></label>
          </div>
          <div className="ll-form-row">
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.stock}</span><input type="number" min="0" step="1" value={form.stockQuantity} onChange={(e) => updateField('stockQuantity', e.target.value)} style={inputStyle} /></label>
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.threshold}</span><input type="number" min="0" step="1" value={form.lowStockThreshold} onChange={(e) => updateField('lowStockThreshold', e.target.value)} style={inputStyle} /></label>
          </div>
          {error && <p style={{ margin: 0, color: colors.red, fontSize: '.78rem' }}>{error}</p>}
          <button type="submit" disabled={saving} className="ll-primary-button" style={{ background: colors.ink, color: colors.paper, opacity: saving ? .65 : 1 }}>
            {saving ? '…' : editingId ? t.update : t.add}
          </button>
        </form>

        <div className="ll-commerce-card ll-commerce-table-card" style={{ borderColor: colors.border, background: colors.card }}>
          {loading ? <p style={{ color: colors.textSoft }}>{t.loading}</p> : filtered.length === 0 ? (
            <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>▦<span>{products.length ? t.noMatch : t.empty}</span></div>
          ) : (
            <div className="ll-commerce-table-wrap">
              <table className="ll-commerce-table">
                <thead><tr style={{ color: colors.textSoft }}><th>{t.products}</th><th>{t.stock}</th><th>{t.price}</th><th>{t.margin}</th><th>{t.status}</th><th></th></tr></thead>
                <tbody>
                  {filtered.map((product) => (
                    <tr key={product.id} style={{ borderColor: colors.border }}>
                      <td><strong style={{ color: colors.text }}>{product.name}</strong><small style={{ color: colors.textSoft }}>{product.sku || 'No SKU'} · {product.category}</small></td>
                      <td style={{ color: product.lowStock ? colors.red : colors.text, fontWeight: 700 }}>{product.stockQuantity}</td>
                      <td style={{ color: colors.text }}>{rupee(product.sellingPrice)}</td>
                      <td style={{ color: product.sellingPrice >= product.costPrice ? colors.green : colors.red }}>{rupee(product.sellingPrice - product.costPrice)}</td>
                      <td><span className="ll-status-pill" style={{ background: product.lowStock ? colors.redBg : colors.greenBg, color: product.lowStock ? colors.red : colors.green }}>{product.lowStock ? t.lowLabel : t.healthy}</span></td>
                      <td><div className="ll-action-row"><button onClick={() => edit(product)} style={{ color: colors.green }}>{t.edit}</button><button onClick={() => remove(product)} style={{ color: colors.red }}>{t.remove}</button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
