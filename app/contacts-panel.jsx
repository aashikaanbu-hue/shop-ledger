"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  createCustomer, createSupplier, deleteCustomer, deleteSupplier, listCustomers, listSuppliers,
  recordCustomerPayment, recordSupplierPayment, updateCustomer, updateSupplier,
} from './api-client';

const EMPTY = { name: '', phone: '', email: '', address: '', gstNumber: '', openingBalance: '0', note: '' };

const COPY = {
  en: {
    title: 'Customers & suppliers', subtitle: 'Keep contact history, credit balances and supplier dues in one place.',
    customers: 'Customers', suppliers: 'Suppliers', totalDue: 'Total pending', addCustomer: 'Add customer', addSupplier: 'Add supplier',
    updateCustomer: 'Update customer', updateSupplier: 'Update supplier', name: 'Name', phone: 'Phone', email: 'Email', address: 'Address',
    gst: 'GST number', opening: 'Opening balance ₹', note: 'Note', search: 'Search name, phone or email…', emptyCustomer: 'No customers yet.',
    emptySupplier: 'No suppliers yet.', invoices: 'invoices', purchases: 'purchases', spent: 'Total business', balance: 'Pending balance',
    edit: 'Edit', remove: 'Delete', payment: 'Record payment', amount: 'Amount received / paid ₹', method: 'Method', savePayment: 'Save payment',
    cancel: 'Cancel', saved: 'Contact saved.', updated: 'Contact updated.', deleted: 'Contact deleted.', paid: 'Payment recorded.',
    loading: 'Opening contacts…', invalid: 'Enter a name and valid balance.', confirm: 'Delete this contact?', noMatch: 'No matching contacts.',
  },
  ta: {
    title: 'வாடிக்கையாளர்கள் & சப்ளையர்கள்', subtitle: 'தொடர்பு, கடன் மற்றும் நிலுவைத் தொகைகளை ஒரே இடத்தில் நிர்வகிக்கவும்.',
    customers: 'வாடிக்கையாளர்கள்', suppliers: 'சப்ளையர்கள்', totalDue: 'மொத்த நிலுவை', addCustomer: 'வாடிக்கையாளரைச் சேர்க்கவும்', addSupplier: 'சப்ளையரைச் சேர்க்கவும்',
    updateCustomer: 'வாடிக்கையாளரைப் புதுப்பிக்கவும்', updateSupplier: 'சப்ளையரைப் புதுப்பிக்கவும்', name: 'பெயர்', phone: 'தொலைபேசி', email: 'மின்னஞ்சல்', address: 'முகவரி',
    gst: 'GST எண்', opening: 'ஆரம்ப நிலுவை ₹', note: 'குறிப்பு', search: 'பெயர், தொலைபேசி அல்லது மின்னஞ்சல் தேடுக…', emptyCustomer: 'வாடிக்கையாளர்கள் இல்லை.',
    emptySupplier: 'சப்ளையர்கள் இல்லை.', invoices: 'பில்கள்', purchases: 'கொள்முதல்கள்', spent: 'மொத்த வணிகம்', balance: 'நிலுவைத் தொகை',
    edit: 'திருத்து', remove: 'நீக்கு', payment: 'பணம் பதிவு', amount: 'பெற்ற / செலுத்திய தொகை ₹', method: 'முறை', savePayment: 'பணத்தைச் சேமிக்கவும்',
    cancel: 'ரத்து', saved: 'தொடர்பு சேர்க்கப்பட்டது.', updated: 'தொடர்பு புதுப்பிக்கப்பட்டது.', deleted: 'தொடர்பு நீக்கப்பட்டது.', paid: 'பணம் பதிவு செய்யப்பட்டது.',
    loading: 'தொடர்புகள் திறக்கின்றன…', invalid: 'பெயர் மற்றும் சரியான நிலுவையை உள்ளிடவும்.', confirm: 'இந்தத் தொடர்பை நீக்கவா?', noMatch: 'பொருந்தும் தொடர்பு இல்லை.',
  },
};

function rupee(value) {
  return `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;
}

export default function ContactsPanel({ colors, language = 'en', notify, onLedgerChanged }) {
  const t = COPY[language];
  const [mode, setMode] = useState('customers');
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [paymentFor, setPaymentFor] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  async function load() {
    setLoading(true);
    try {
      const [customerRows, supplierRows] = await Promise.all([listCustomers(), listSuppliers()]);
      setCustomers(customerRows); setSuppliers(supplierRows); setError('');
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const rows = mode === 'customers' ? customers : suppliers;
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((item) => [item.name, item.phone, item.email, item.gstNumber]
      .some((value) => String(value || '').toLowerCase().includes(query)));
  }, [rows, search]);
  const due = rows.reduce((sum, item) => sum + Number(item.balanceDue || 0), 0);

  function changeMode(next) {
    setMode(next); setForm(EMPTY); setEditingId(''); setPaymentFor(''); setSearch(''); setError('');
  }

  function updateField(field, value) { setForm((current) => ({ ...current, [field]: value })); }
  function reset() { setForm(EMPTY); setEditingId(''); setError(''); }

  function edit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name, phone: item.phone, email: item.email, address: item.address,
      gstNumber: item.gstNumber || '', openingBalance: String(item.balanceDue || 0), note: item.note || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.name.trim() || Number(form.openingBalance) < 0) { setError(t.invalid); return; }
    setSaving(true);
    try {
      const payload = { ...form, openingBalance: Number(form.openingBalance) || 0 };
      if (editingId) {
        const updated = mode === 'customers' ? await updateCustomer(editingId, payload) : await updateSupplier(editingId, payload);
        const setter = mode === 'customers' ? setCustomers : setSuppliers;
        setter((current) => current.map((item) => item.id === updated.id ? updated : item));
        notify?.(t.updated);
      } else {
        const created = mode === 'customers' ? await createCustomer(payload) : await createSupplier(payload);
        const setter = mode === 'customers' ? setCustomers : setSuppliers;
        setter((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
        notify?.(t.saved);
      }
      reset();
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  async function remove(item) {
    if (!window.confirm(t.confirm)) return;
    try {
      if (mode === 'customers') await deleteCustomer(item.id); else await deleteSupplier(item.id);
      const setter = mode === 'customers' ? setCustomers : setSuppliers;
      setter((current) => current.filter((row) => row.id !== item.id));
      notify?.(t.deleted);
    } catch (requestError) { setError(requestError.message); }
  }

  async function savePayment(item) {
    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0) { setError(t.invalid); return; }
    setSaving(true);
    try {
      const payload = { amount, method: paymentMethod, date: new Date().toISOString() };
      const updated = mode === 'customers'
        ? await recordCustomerPayment(item.id, payload)
        : await recordSupplierPayment(item.id, payload);
      const setter = mode === 'customers' ? setCustomers : setSuppliers;
      setter((current) => current.map((row) => row.id === updated.id ? updated : row));
      setPaymentFor(''); setPaymentAmount(''); notify?.(t.paid);
      if (mode === 'suppliers') await onLedgerChanged?.();
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  const inputStyle = { width: '100%', padding: '10px 11px', borderRadius: 9, border: `1px solid ${colors.border}`, background: colors.inputBg, color: colors.text, fontSize: '.82rem' };
  if (loading) return <div className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card, color: colors.textSoft }}>{t.loading}</div>;

  return <section>
    <div className="ll-commerce-head">
      <div><h2 style={{ margin: 0, color: colors.ink, fontFamily: language === 'ta' ? "'Noto Sans Tamil'" : "'Fraunces', serif", fontSize: '1.35rem' }}>{t.title}</h2><p style={{ margin: '.25rem 0 0', color: colors.textSoft, fontSize: '.8rem' }}>{t.subtitle}</p></div>
      <div className="ll-contact-switch"><button className={mode === 'customers' ? 'active' : ''} onClick={() => changeMode('customers')}>{t.customers}</button><button className={mode === 'suppliers' ? 'active' : ''} onClick={() => changeMode('suppliers')}>{t.suppliers}</button></div>
    </div>

    <div className="ll-mini-stats">
      <div style={{ background: colors.card, borderColor: colors.border }}><span style={{ color: colors.textSoft }}>{mode === 'customers' ? t.customers : t.suppliers}</span><strong style={{ color: colors.ink }}>{rows.length}</strong></div>
      <div style={{ background: colors.redBg, borderColor: colors.redBorder }}><span style={{ color: colors.textSoft }}>{t.totalDue}</span><strong style={{ color: colors.red }}>{rupee(due)}</strong></div>
    </div>

    <div className="ll-contacts-grid">
      <form onSubmit={submit} className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card }}>
        <div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{editingId ? (mode === 'customers' ? t.updateCustomer : t.updateSupplier) : (mode === 'customers' ? t.addCustomer : t.addSupplier)}</strong>{editingId && <button type="button" className="ll-text-button" onClick={reset} style={{ color: colors.textSoft }}>{t.cancel}</button>}</div>
        <div className="ll-form-row"><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.name} *</span><input value={form.name} onChange={(e) => updateField('name', e.target.value)} style={inputStyle} /></label><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.phone}</span><input value={form.phone} onChange={(e) => updateField('phone', e.target.value)} style={inputStyle} /></label></div>
        <div className="ll-form-row"><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.email}</span><input type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} style={inputStyle} /></label>{mode === 'suppliers' && <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.gst}</span><input value={form.gstNumber} onChange={(e) => updateField('gstNumber', e.target.value)} style={inputStyle} /></label>}</div>
        <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.address}</span><textarea rows="2" value={form.address} onChange={(e) => updateField('address', e.target.value)} style={{ ...inputStyle, resize: 'vertical' }} /></label>
        {!editingId && <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.opening}</span><input type="number" min="0" step="0.01" value={form.openingBalance} onChange={(e) => updateField('openingBalance', e.target.value)} style={inputStyle} /></label>}
        <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.note}</span><input value={form.note} onChange={(e) => updateField('note', e.target.value)} style={inputStyle} /></label>
        {error && <p style={{ margin: 0, color: colors.red, fontSize: '.78rem' }}>{error}</p>}
        <button disabled={saving} className="ll-primary-button" style={{ background: colors.ink, color: colors.paper, opacity: saving ? .6 : 1 }}>{editingId ? (mode === 'customers' ? t.updateCustomer : t.updateSupplier) : (mode === 'customers' ? t.addCustomer : t.addSupplier)}</button>
      </form>

      <div className="ll-commerce-card ll-contact-list-card" style={{ borderColor: colors.border, background: colors.card }}>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.search} style={inputStyle} />
        {filtered.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>◎<span>{search ? t.noMatch : mode === 'customers' ? t.emptyCustomer : t.emptySupplier}</span></div> : <div className="ll-contact-list">{filtered.map((item) => <article key={item.id} className="ll-contact-row" style={{ borderColor: colors.border, background: colors.inputBg }}>
          <div className="ll-contact-top"><div><strong style={{ color: colors.ink }}>{item.name}</strong><small style={{ color: colors.textSoft }}>{[item.phone, item.email, item.gstNumber].filter(Boolean).join(' · ') || '—'}</small></div><div style={{ textAlign: 'right' }}><strong style={{ color: item.balanceDue > 0 ? colors.red : colors.green }}>{rupee(item.balanceDue)}</strong><small style={{ color: colors.textSoft }}>{t.balance}</small></div></div>
          <div className="ll-contact-meta" style={{ color: colors.textSoft }}><span>{mode === 'customers' ? item.invoiceCount : item.purchaseCount} {mode === 'customers' ? t.invoices : t.purchases}</span><span>{t.spent}: {rupee(mode === 'customers' ? item.totalPurchases : item.totalPurchased)}</span></div>
          {paymentFor === item.id && <div className="ll-payment-row" style={{ borderColor: colors.border }}><input type="number" min="0.01" max={item.balanceDue} step="0.01" placeholder={t.amount} value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} style={inputStyle} /><select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={inputStyle}><option>Cash</option><option>UPI</option><option>Card</option></select><button onClick={() => savePayment(item)} disabled={saving} style={{ background: colors.green, color: colors.paper }}>{t.savePayment}</button></div>}
          <div className="ll-action-row">{item.balanceDue > 0 && <button onClick={() => { setPaymentFor(paymentFor === item.id ? '' : item.id); setPaymentAmount(''); }} style={{ color: colors.green }}>{t.payment}</button>}<button onClick={() => edit(item)} style={{ color: colors.text }}>{t.edit}</button><button onClick={() => remove(item)} style={{ color: colors.red }}>{t.remove}</button></div>
        </article>)}</div>}
      </div>
    </div>
  </section>;
}
