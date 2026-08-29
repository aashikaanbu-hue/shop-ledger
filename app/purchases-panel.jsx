"use client";

import { useEffect, useMemo, useState } from 'react';
import { cancelPurchase, createPurchase, listProducts, listPurchases, listSuppliers } from './api-client';

const COPY = {
  en: {
    title: 'Purchases & stock inward', subtitle: 'Record supplier purchases and increase inventory automatically.', newPurchase: 'New purchase', history: 'Purchase history',
    supplier: 'Choose supplier', product: 'Choose product', addItem: 'Add item', noSuppliers: 'Add a supplier first from Customers & suppliers.', noProducts: 'Add products in Inventory first.',
    item: 'Item', qty: 'Qty', cost: 'Unit cost ₹', total: 'Total', remove: 'Remove', date: 'Purchase date', paid: 'Paid now ₹', method: 'Payment method', note: 'Note',
    grand: 'Purchase total', balance: 'Balance due', create: 'Save purchase & add stock', creating: 'Saving purchase…', emptyCart: 'Add products received from your supplier.',
    purchases: 'Purchases', purchased: 'Total purchased', totalPaid: 'Amount paid', totalDue: 'Pending', items: 'items', cancel: 'Cancel purchase',
    saved: 'Purchase saved and stock updated.', cancelled: 'Purchase cancelled and stock restored.', confirm: 'Cancel this purchase and remove its stock?', loading: 'Opening purchases…',
    noHistory: 'No purchases recorded yet.', invalid: 'Choose a supplier and add valid product quantities and costs.', status: { Paid: 'Paid', Partial: 'Part paid', Pending: 'Pending' },
  },
  ta: {
    title: 'கொள்முதல் & சரக்கு வரவு', subtitle: 'சப்ளையர் கொள்முதலைப் பதிவு செய்து சரக்கை தானாக அதிகரிக்கவும்.', newPurchase: 'புதிய கொள்முதல்', history: 'கொள்முதல் வரலாறு',
    supplier: 'சப்ளையரைத் தேர்வு செய்க', product: 'பொருளைத் தேர்வு செய்க', addItem: 'பொருளைச் சேர்', noSuppliers: 'முதலில் வாடிக்கையாளர் & சப்ளையர் பகுதியில் சப்ளையரைச் சேர்க்கவும்.', noProducts: 'முதலில் சரக்கு பகுதியில் பொருட்களைச் சேர்க்கவும்.',
    item: 'பொருள்', qty: 'எண்ணிக்கை', cost: 'வாங்கிய விலை ₹', total: 'மொத்தம்', remove: 'நீக்கு', date: 'கொள்முதல் தேதி', paid: 'இப்போது செலுத்தியது ₹', method: 'பணம் செலுத்தும் முறை', note: 'குறிப்பு',
    grand: 'கொள்முதல் மொத்தம்', balance: 'நிலுவை', create: 'கொள்முதலை சேமித்து சரக்கைச் சேர்க்கவும்', creating: 'சேமிக்கிறது…', emptyCart: 'சப்ளையரிடமிருந்து பெற்ற பொருட்களைச் சேர்க்கவும்.',
    purchases: 'கொள்முதல்கள்', purchased: 'மொத்த கொள்முதல்', totalPaid: 'செலுத்தியது', totalDue: 'நிலுவை', items: 'பொருட்கள்', cancel: 'கொள்முதலை ரத்து செய்க',
    saved: 'கொள்முதல் சேமிக்கப்பட்டு சரக்கு புதுப்பிக்கப்பட்டது.', cancelled: 'கொள்முதல் ரத்து செய்யப்பட்டு சரக்கு மீட்டமைக்கப்பட்டது.', confirm: 'இந்தக் கொள்முதலை ரத்து செய்து சரக்கை நீக்கவா?', loading: 'கொள்முதல் திறக்கிறது…',
    noHistory: 'இன்னும் கொள்முதல் பதிவு இல்லை.', invalid: 'சப்ளையர், சரியான பொருள் எண்ணிக்கை மற்றும் விலையை உள்ளிடவும்.', status: { Paid: 'செலுத்தியது', Partial: 'பகுதி செலுத்தியது', Pending: 'நிலுவை' },
  },
};

function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function rupee(value) { return `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`; }

export default function PurchasesPanel({ colors, language = 'en', notify, onLedgerChanged }) {
  const t = COPY[language];
  const [products, setProducts] = useState([]); const [suppliers, setSuppliers] = useState([]); const [purchases, setPurchases] = useState([]);
  const [supplierId, setSupplierId] = useState(''); const [productId, setProductId] = useState(''); const [cart, setCart] = useState([]);
  const [purchaseDate, setPurchaseDate] = useState(today()); const [paidAmount, setPaidAmount] = useState('0'); const [paymentMethod, setPaymentMethod] = useState('Cash'); const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try { const [productRows, supplierRows, purchaseRows] = await Promise.all([listProducts(), listSuppliers(), listPurchases()]); setProducts(productRows); setSuppliers(supplierRows); setPurchases(purchaseRows); setError(''); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const rows = useMemo(() => cart.map((item) => ({ ...item, product: productMap.get(item.productId), lineTotal: item.quantity * item.unitCost })).filter((item) => item.product), [cart, productMap]);
  const total = rows.reduce((sum, item) => sum + item.lineTotal, 0); const paid = Math.min(Math.max(Number(paidAmount) || 0, 0), total); const balance = total - paid;
  const stats = useMemo(() => ({ total: purchases.reduce((sum, p) => sum + p.total, 0), paid: purchases.reduce((sum, p) => sum + p.paidAmount, 0), due: purchases.reduce((sum, p) => sum + p.balanceDue, 0) }), [purchases]);

  function addItem() {
    const product = productMap.get(productId); if (!product) return;
    setCart((current) => current.some((item) => item.productId === product.id) ? current : [...current, { productId: product.id, quantity: 1, unitCost: Number(product.costPrice) || 0 }]); setProductId('');
  }
  function updateItem(id, field, value) { setCart((current) => current.map((item) => item.productId === id ? { ...item, [field]: field === 'quantity' ? Math.max(1, Number(value) || 1) : Math.max(0, Number(value) || 0) } : item)); }
  function reset() { setSupplierId(''); setCart([]); setPurchaseDate(today()); setPaidAmount('0'); setPaymentMethod('Cash'); setNote(''); setError(''); }

  async function submit(event) {
    event.preventDefault();
    if (!supplierId || !rows.length || rows.some((item) => item.quantity < 1 || item.unitCost < 0) || total <= 0 || Number(paidAmount) > total) { setError(t.invalid); return; }
    setSaving(true);
    try {
      const purchase = await createPurchase({ supplierId, items: rows.map((item) => ({ productId: item.productId, quantity: item.quantity, unitCost: item.unitCost })), paidAmount: paid, paymentMethod, note, date: new Date(`${purchaseDate}T12:00:00`).toISOString() });
      setPurchases((current) => [purchase, ...current]); notify?.(t.saved); reset(); await load(); await onLedgerChanged?.();
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  async function remove(purchase) {
    if (!window.confirm(t.confirm)) return;
    try { await cancelPurchase(purchase.id); setPurchases((current) => current.filter((item) => item.id !== purchase.id)); notify?.(t.cancelled); await load(); await onLedgerChanged?.(); }
    catch (requestError) { setError(requestError.message); }
  }

  const inputStyle = { width: '100%', padding: '10px 11px', borderRadius: 9, border: `1px solid ${colors.border}`, background: colors.inputBg, color: colors.text, fontSize: '.82rem' };
  if (loading) return <div className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card, color: colors.textSoft }}>{t.loading}</div>;
  return <section>
    <div className="ll-commerce-head"><div><h2 style={{ margin: 0, color: colors.ink, fontFamily: language === 'ta' ? "'Noto Sans Tamil'" : "'Fraunces', serif", fontSize: '1.35rem' }}>{t.title}</h2><p style={{ margin: '.25rem 0 0', color: colors.textSoft, fontSize: '.8rem' }}>{t.subtitle}</p></div></div>
    <div className="ll-mini-stats ll-mini-stats-4"><div style={{ background: colors.card, borderColor: colors.border }}><span style={{ color: colors.textSoft }}>{t.purchases}</span><strong style={{ color: colors.ink }}>{purchases.length}</strong></div><div style={{ background: colors.card, borderColor: colors.border }}><span style={{ color: colors.textSoft }}>{t.purchased}</span><strong style={{ color: colors.ink }}>{rupee(stats.total)}</strong></div><div style={{ background: colors.greenBg, borderColor: colors.greenBorder }}><span style={{ color: colors.textSoft }}>{t.totalPaid}</span><strong style={{ color: colors.green }}>{rupee(stats.paid)}</strong></div><div style={{ background: colors.redBg, borderColor: colors.redBorder }}><span style={{ color: colors.textSoft }}>{t.totalDue}</span><strong style={{ color: colors.red }}>{rupee(stats.due)}</strong></div></div>
    <div className="ll-billing-grid">
      <form onSubmit={submit} className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card }}>
        <div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.newPurchase}</strong></div>
        {suppliers.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>♙<span>{t.noSuppliers}</span></div> : <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} style={inputStyle}><option value="">{t.supplier}</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select>}
        {products.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>▦<span>{t.noProducts}</span></div> : <div className="ll-add-product-row"><select value={productId} onChange={(e) => setProductId(e.target.value)} style={inputStyle}><option value="">{t.product}</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.sku || '—'}</option>)}</select><button type="button" onClick={addItem} disabled={!productId} className="ll-primary-button" style={{ background: colors.green, color: colors.paper, opacity: productId ? 1 : .5 }}>{t.addItem}</button></div>}
        {rows.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>＋<span>{t.emptyCart}</span></div> : <div className="ll-commerce-table-wrap"><table className="ll-commerce-table ll-cart-table"><thead><tr style={{ color: colors.textSoft }}><th>{t.item}</th><th>{t.qty}</th><th>{t.cost}</th><th>{t.total}</th><th></th></tr></thead><tbody>{rows.map((row) => <tr key={row.productId} style={{ borderColor: colors.border }}><td><strong style={{ color: colors.text }}>{row.product.name}</strong><small style={{ color: colors.textSoft }}>{row.product.sku || '—'}</small></td><td><input type="number" min="1" value={row.quantity} onChange={(e) => updateItem(row.productId, 'quantity', e.target.value)} style={{ ...inputStyle, width: 70 }} /></td><td><input type="number" min="0" step="0.01" value={row.unitCost} onChange={(e) => updateItem(row.productId, 'unitCost', e.target.value)} style={{ ...inputStyle, width: 105 }} /></td><td style={{ color: colors.ink, fontWeight: 700 }}>{rupee(row.lineTotal)}</td><td><button type="button" className="ll-text-button" onClick={() => setCart((current) => current.filter((item) => item.productId !== row.productId))} style={{ color: colors.red }}>{t.remove}</button></td></tr>)}</tbody></table></div>}
        <div className="ll-form-row ll-form-row-3"><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.date}</span><input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} style={inputStyle} /></label><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.paid}</span><input type="number" min="0" max={total} step="0.01" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} style={inputStyle} /></label><label className="ll-field"><span style={{ color: colors.textSoft }}>{t.method}</span><select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={inputStyle}><option>Cash</option><option>UPI</option><option>Card</option></select></label></div>
        <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.note}</span><input value={note} onChange={(e) => setNote(e.target.value)} style={inputStyle} /></label>
        <div className="ll-bill-totals" style={{ borderColor: colors.border, background: colors.inputBg }}><div className="ll-bill-grand" style={{ borderColor: colors.border }}><span style={{ color: colors.ink }}>{t.grand}</span><strong style={{ color: colors.ink }}>{rupee(total)}</strong></div><div><span style={{ color: colors.textSoft }}>{t.totalPaid}</span><strong style={{ color: colors.green }}>{rupee(paid)}</strong></div><div><span style={{ color: colors.textSoft }}>{t.balance}</span><strong style={{ color: colors.red }}>{rupee(balance)}</strong></div></div>
        {error && <p style={{ margin: 0, color: colors.red, fontSize: '.78rem' }}>{error}</p>}
        <button disabled={saving || !rows.length} className="ll-primary-button" style={{ background: colors.ink, color: colors.paper, opacity: saving || !rows.length ? .55 : 1 }}>{saving ? t.creating : t.create}</button>
      </form>
      <div className="ll-commerce-card ll-invoice-history" style={{ borderColor: colors.border, background: colors.card }}><div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.history}</strong><span style={{ color: colors.textSoft, fontSize: '.72rem' }}>{purchases.length}</span></div>{purchases.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>▤<span>{t.noHistory}</span></div> : <div className="ll-invoice-list">{purchases.map((purchase) => <article key={purchase.id} className="ll-invoice-row" style={{ borderColor: colors.border, background: colors.inputBg }}><div className="ll-invoice-top"><div><strong style={{ color: colors.ink }}>{purchase.purchaseNumber}</strong><small style={{ color: colors.textSoft }}>{purchase.supplierName} · {new Date(purchase.date).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN')}</small></div><strong style={{ color: colors.ink }}>{rupee(purchase.total)}</strong></div><div className="ll-invoice-meta" style={{ color: colors.textSoft }}><span>{purchase.items.length} {t.items}</span><span style={{ color: purchase.paymentStatus === 'Paid' ? colors.green : colors.red }}>{t.status[purchase.paymentStatus]}</span><span>{t.balance}: {rupee(purchase.balanceDue)}</span></div><div className="ll-action-row"><button onClick={() => remove(purchase)} style={{ color: colors.red }}>{t.cancel}</button></div></article>)}</div>}</div>
    </div>
  </section>;
}
