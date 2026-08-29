"use client";

import { useEffect, useMemo, useState } from 'react';
import { cancelInvoice, createInvoice, listCustomers, listInvoices, listProducts } from './api-client';

const COPY = {
  en: {
    title: 'Billing & invoices', subtitle: 'Create itemised bills and update stock automatically.',
    newInvoice: 'New invoice', history: 'Invoice history', product: 'Choose product', addItem: 'Add item',
    savedCustomer: 'Saved customer (optional)', walkInOption: 'Walk-in / enter manually', customer: 'Customer name (optional)', phone: 'Phone number (optional)', date: 'Invoice date', payment: 'Payment method',
    discount: 'Discount ₹', tax: 'GST / Tax %', note: 'Invoice note (optional)', item: 'Item', qty: 'Qty', rate: 'Rate', total: 'Total',
    subtotal: 'Subtotal', taxAmount: 'Tax', grandTotal: 'Grand total', create: 'Create invoice', creating: 'Creating invoice…',
    emptyCart: 'Choose a product to start the bill.', noProducts: 'Add products in Inventory before creating a bill.',
    stock: 'in stock', remove: 'Remove', invoiceCreated: 'Invoice created and stock updated.', print: 'Print / PDF', cancel: 'Cancel invoice',
    noInvoices: 'No invoices yet.', walkIn: 'Walk-in customer', confirmCancel: 'Cancel this invoice and restore its stock?',
    loading: 'Opening billing desk…', items: 'items', profit: 'Gross profit', invoice: 'Invoice',
    invalid: 'Add at least one product and check all quantities.',
  },
  ta: {
    title: 'பில்லிங் & இன்வாய்ஸ்', subtitle: 'பொருள் வாரியான பில் உருவாக்கி சரக்கை தானாகப் புதுப்பிக்கவும்.',
    newInvoice: 'புதிய இன்வாய்ஸ்', history: 'இன்வாய்ஸ் வரலாறு', product: 'பொருளைத் தேர்வு செய்க', addItem: 'பொருளைச் சேர்க்கவும்',
    savedCustomer: 'சேமித்த வாடிக்கையாளர் (விருப்பம்)', walkInOption: 'நேரடி / கைமுறையாக உள்ளிடவும்', customer: 'வாடிக்கையாளர் பெயர் (விருப்பம்)', phone: 'தொலைபேசி எண் (விருப்பம்)', date: 'இன்வாய்ஸ் தேதி', payment: 'கட்டண முறை',
    discount: 'தள்ளுபடி ₹', tax: 'GST / வரி %', note: 'இன்வாய்ஸ் குறிப்பு (விருப்பம்)', item: 'பொருள்', qty: 'அளவு', rate: 'விலை', total: 'மொத்தம்',
    subtotal: 'கூட்டுத்தொகை', taxAmount: 'வரி', grandTotal: 'இறுதி மொத்தம்', create: 'இன்வாய்ஸ் உருவாக்கவும்', creating: 'இன்வாய்ஸ் உருவாகிறது…',
    emptyCart: 'பில்லைத் தொடங்க ஒரு பொருளைத் தேர்வு செய்க.', noProducts: 'பில் உருவாக்கும் முன் சரக்கு பகுதியில் பொருட்களைச் சேர்க்கவும்.',
    stock: 'இருப்பில்', remove: 'நீக்கு', invoiceCreated: 'இன்வாய்ஸ் உருவாக்கப்பட்டு சரக்கு புதுப்பிக்கப்பட்டது.', print: 'அச்சு / PDF', cancel: 'இன்வாய்ஸை ரத்து செய்க',
    noInvoices: 'இன்னும் இன்வாய்ஸ் இல்லை.', walkIn: 'நேரடி வாடிக்கையாளர்', confirmCancel: 'இந்த இன்வாய்ஸை ரத்து செய்து சரக்கை மீட்டெடுக்கவா?',
    loading: 'பில்லிங் திறக்கிறது…', items: 'பொருட்கள்', profit: 'மொத்த லாபம்', invoice: 'இன்வாய்ஸ்',
    invalid: 'குறைந்தது ஒரு பொருளைச் சேர்த்து அளவுகளைச் சரிபார்க்கவும்.',
  },
};

const METHODS = ['Cash', 'UPI', 'Card', 'Credit'];

function rupee(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function todayValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  }[character]));
}

function printInvoice(invoice, currentProfile = {}) {
  const popup = window.open('', '_blank', 'width=760,height=900');
  if (!popup) return;
  popup.opener = null;
  const branding = {
    ...currentProfile,
    ...(invoice.shopProfile || {}),
    logoDataUrl: currentProfile.logoDataUrl || '',
  };
  const shopName = branding.shopName || 'Shop Ledger';
  const contactLine = [branding.phone, branding.email].filter(Boolean).map(escapeHtml).join(' · ');
  const logo = branding.logoDataUrl
    ? `<img src="${escapeHtml(branding.logoDataUrl)}" alt="" style="width:58px;height:58px;object-fit:contain;border-radius:10px">`
    : '<div style="width:52px;height:52px;border-radius:12px;background:#173f35;color:#f5b942;display:grid;place-items:center;font-size:24px;font-weight:800">₹</div>';
  const rows = invoice.items.map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${escapeHtml(rupee(item.unitPrice))}</td><td>${escapeHtml(rupee(item.lineTotal))}</td></tr>`).join('');
  popup.document.write(`<!doctype html><html><head><title>${escapeHtml(invoice.invoiceNumber)}</title><style>
    body{font-family:Arial,sans-serif;color:#241f16;margin:36px}h1{margin:0;color:#2f6b45}.top{display:flex;justify-content:space-between;border-bottom:3px solid #2f6b45;padding-bottom:18px;margin-bottom:12px}.brand{display:flex;gap:12px;align-items:center}.muted{color:#6b5f45;font-size:13px;white-space:pre-line}.business-meta{display:flex;gap:14px;flex-wrap:wrap;color:#6b5f45;font-size:12px;padding-bottom:13px;border-bottom:1px solid #ddd}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{text-align:left;padding:10px;border-bottom:1px solid #ddd}th{font-size:12px;text-transform:uppercase;color:#6b5f45}.totals{margin:22px 0 0 auto;width:300px}.totals div{display:flex;justify-content:space-between;padding:7px}.grand{font-size:19px;font-weight:700;border-top:2px solid #241f16}.thanks{text-align:center;margin-top:50px;color:#6b5f45}@media print{button{display:none}}
  </style></head><body><div class="top"><div class="brand">${logo}<div><h1>${escapeHtml(shopName)}</h1><div class="muted">${escapeHtml(branding.address || 'Simple accounts. Clear decisions.')}</div></div></div><div style="text-align:right"><strong>${escapeHtml(invoice.invoiceNumber)}</strong><div class="muted">${escapeHtml(new Date(invoice.date).toLocaleDateString('en-IN'))}</div></div></div><div class="business-meta">${contactLine ? `<span>${contactLine}</span>` : ''}${branding.gstin ? `<span><strong>GSTIN:</strong> ${escapeHtml(branding.gstin)}</span>` : ''}</div><p><strong>Bill to:</strong> ${escapeHtml(invoice.customerName)}${invoice.customerPhone ? `<br><span class="muted">${escapeHtml(invoice.customerPhone)}</span>` : ''}</p><table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><div class="totals"><div><span>Subtotal</span><strong>${escapeHtml(rupee(invoice.subtotal))}</strong></div><div><span>Discount</span><strong>−${escapeHtml(rupee(invoice.discount))}</strong></div><div><span>Tax (${invoice.taxRate}%)</span><strong>${escapeHtml(rupee(invoice.taxAmount))}</strong></div><div class="grand"><span>Grand total</span><strong>${escapeHtml(rupee(invoice.total))}</strong></div></div><p class="muted"><strong>Payment:</strong> ${escapeHtml(invoice.paymentMethod)}${invoice.note ? `<br><strong>Note:</strong> ${escapeHtml(invoice.note)}` : ''}</p><div class="thanks">${escapeHtml(branding.invoiceFooter || 'Thank you for your business.')}</div><script>window.onload=()=>window.print();</script></body></html>`);
  popup.document.close();
}

export default function BillingPanel({ colors, language = 'en', notify, onLedgerChanged, profile = {} }) {
  const t = COPY[language];
  const [products, setProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(todayValue());
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [discount, setDiscount] = useState('0');
  const [taxRate, setTaxRate] = useState(String(profile.defaultTaxRate || 0));
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [lastInvoice, setLastInvoice] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const [productRows, invoiceRows, customerRows] = await Promise.all([listProducts(), listInvoices(), listCustomers()]);
      setProducts(productRows);
      setInvoices(invoiceRows);
      setCustomers(customerRows);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);
  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const cartRows = useMemo(() => cart.map((item) => {
    const product = productMap.get(item.productId);
    return product ? { ...item, product, lineTotal: Number(product.sellingPrice) * item.quantity } : null;
  }).filter(Boolean), [cart, productMap]);
  const subtotal = useMemo(() => cartRows.reduce((sum, row) => sum + row.lineTotal, 0), [cartRows]);
  const safeDiscount = Math.min(Math.max(Number(discount) || 0, 0), subtotal);
  const safeTaxRate = Math.min(Math.max(Number(taxRate) || 0, 0), 100);
  const taxAmount = (subtotal - safeDiscount) * safeTaxRate / 100;
  const grandTotal = subtotal - safeDiscount + taxAmount;

  function addItem() {
    const product = productMap.get(selectedProductId);
    if (!product || product.stockQuantity <= 0) return;
    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (!existing) return [...current, { productId: product.id, quantity: 1 }];
      return current.map((item) => item.productId === product.id
        ? { ...item, quantity: Math.min(item.quantity + 1, product.stockQuantity) }
        : item);
    });
    setSelectedProductId('');
    setError('');
  }

  function setQuantity(productId, value) {
    const product = productMap.get(productId);
    const quantity = Math.max(1, Math.min(Number(value) || 1, product?.stockQuantity || 1));
    setCart((current) => current.map((item) => item.productId === productId ? { ...item, quantity } : item));
  }

  function resetInvoice() {
    setCart([]); setCustomerId(''); setCustomerName(''); setCustomerPhone(''); setInvoiceDate(todayValue());
    setPaymentMethod('Cash'); setDiscount('0'); setTaxRate(String(profile.defaultTaxRate || 0)); setNote(''); setError('');
  }

  async function submit(event) {
    event.preventDefault();
    if (!cartRows.length || cartRows.some((row) => row.quantity < 1 || row.quantity > row.product.stockQuantity)) {
      setError(t.invalid);
      return;
    }
    setSaving(true);
    try {
      const result = await createInvoice({
        customerId, customerName, customerPhone, paymentMethod, discount: safeDiscount, taxRate: safeTaxRate, note,
        date: new Date(`${invoiceDate}T12:00:00`).toISOString(),
        items: cartRows.map((row) => ({ productId: row.product.id, quantity: row.quantity })),
      });
      setLastInvoice(result.invoice);
      setInvoices((current) => [result.invoice, ...current]);
      setProducts((current) => current.map((product) => {
        const sold = cartRows.find((row) => row.product.id === product.id);
        if (!sold) return product;
        const stockQuantity = product.stockQuantity - sold.quantity;
        return { ...product, stockQuantity, lowStock: stockQuantity <= product.lowStockThreshold };
      }));
      resetInvoice();
      notify?.(t.invoiceCreated);
      await onLedgerChanged?.();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeInvoice(invoice) {
    if (!window.confirm(t.confirmCancel)) return;
    try {
      await cancelInvoice(invoice.id);
      setInvoices((current) => current.filter((item) => item.id !== invoice.id));
      if (lastInvoice?.id === invoice.id) setLastInvoice(null);
      await load();
      await onLedgerChanged?.();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const inputStyle = {
    width: '100%', padding: '10px 11px', borderRadius: 9, border: `1px solid ${colors.border}`,
    background: colors.inputBg, color: colors.text, fontSize: '.84rem',
  };

  if (loading) return <div className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card, color: colors.textSoft }}>{t.loading}</div>;

  return (
    <section>
      <div className="ll-commerce-head">
        <div>
          <h2 style={{ margin: 0, color: colors.ink, fontFamily: language === 'ta' ? "'Noto Sans Tamil'" : "'Fraunces', serif", fontSize: '1.35rem' }}>{t.title}</h2>
          <p style={{ margin: '.25rem 0 0', color: colors.textSoft, fontSize: '.8rem' }}>{t.subtitle}</p>
        </div>
        {lastInvoice && <button className="ll-primary-button" onClick={() => printInvoice(lastInvoice, profile)} style={{ background: colors.green, color: colors.paper }}>🖨 {t.print} · {lastInvoice.invoiceNumber}</button>}
      </div>

      <div className="ll-billing-grid">
        <form onSubmit={submit} className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card }}>
          <div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.newInvoice}</strong></div>
          {products.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>▦<span>{t.noProducts}</span></div> : (
            <>
              <div className="ll-add-product-row">
                <select value={selectedProductId} onChange={(event) => setSelectedProductId(event.target.value)} style={inputStyle}>
                  <option value="">{t.product}</option>
                  {products.filter((product) => product.stockQuantity > 0).map((product) => <option key={product.id} value={product.id}>{product.name} · {product.stockQuantity} {t.stock} · {rupee(product.sellingPrice)}</option>)}
                </select>
                <button type="button" onClick={addItem} disabled={!selectedProductId} className="ll-primary-button" style={{ background: colors.green, color: colors.paper, opacity: selectedProductId ? 1 : .5 }}>{t.addItem}</button>
              </div>

              {cartRows.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>＋<span>{t.emptyCart}</span></div> : (
                <div className="ll-commerce-table-wrap">
                  <table className="ll-commerce-table ll-cart-table">
                    <thead><tr style={{ color: colors.textSoft }}><th>{t.item}</th><th>{t.qty}</th><th>{t.rate}</th><th>{t.total}</th><th></th></tr></thead>
                    <tbody>{cartRows.map((row) => <tr key={row.product.id} style={{ borderColor: colors.border }}>
                      <td><strong style={{ color: colors.text }}>{row.product.name}</strong><small style={{ color: colors.textSoft }}>{row.product.stockQuantity} {t.stock}</small></td>
                      <td><input type="number" min="1" max={row.product.stockQuantity} value={row.quantity} onChange={(event) => setQuantity(row.product.id, event.target.value)} style={{ ...inputStyle, width: 75 }} /></td>
                      <td style={{ color: colors.text }}>{rupee(row.product.sellingPrice)}</td><td style={{ color: colors.ink, fontWeight: 700 }}>{rupee(row.lineTotal)}</td>
                      <td><button type="button" className="ll-text-button" onClick={() => setCart((current) => current.filter((item) => item.productId !== row.product.id))} style={{ color: colors.red }}>{t.remove}</button></td>
                    </tr>)}</tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {customers.length > 0 && <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.savedCustomer}</span><select value={customerId} onChange={(event) => {
            const id = event.target.value; setCustomerId(id);
            const customer = customers.find((item) => item.id === id);
            if (customer) { setCustomerName(customer.name); setCustomerPhone(customer.phone || ''); }
            else { setCustomerName(''); setCustomerPhone(''); }
          }} style={inputStyle}><option value="">{t.walkInOption}</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.phone ? ` · ${customer.phone}` : ''}{customer.balanceDue > 0 ? ` · ${rupee(customer.balanceDue)} due` : ''}</option>)}</select></label>}
          <div className="ll-form-row">
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.customer}</span><input value={customerName} onChange={(e) => { setCustomerId(''); setCustomerName(e.target.value); }} style={inputStyle} /></label>
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.phone}</span><input value={customerPhone} onChange={(e) => { setCustomerId(''); setCustomerPhone(e.target.value); }} style={inputStyle} /></label>
          </div>
          <div className="ll-form-row ll-form-row-3">
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.date}</span><input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} style={inputStyle} /></label>
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.payment}</span><select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={inputStyle}>{METHODS.map((method) => <option key={method}>{method}</option>)}</select></label>
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.discount}</span><input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} style={inputStyle} /></label>
          </div>
          <div className="ll-form-row">
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.tax}</span><input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} style={inputStyle} /></label>
            <label className="ll-field"><span style={{ color: colors.textSoft }}>{t.note}</span><input value={note} onChange={(e) => setNote(e.target.value)} style={inputStyle} /></label>
          </div>

          <div className="ll-bill-totals" style={{ borderColor: colors.border, background: colors.inputBg }}>
            <div><span style={{ color: colors.textSoft }}>{t.subtotal}</span><strong style={{ color: colors.text }}>{rupee(subtotal)}</strong></div>
            <div><span style={{ color: colors.textSoft }}>{t.discount}</span><strong style={{ color: colors.red }}>−{rupee(safeDiscount)}</strong></div>
            <div><span style={{ color: colors.textSoft }}>{t.taxAmount}</span><strong style={{ color: colors.text }}>{rupee(taxAmount)}</strong></div>
            <div className="ll-bill-grand" style={{ borderColor: colors.border }}><span style={{ color: colors.ink }}>{t.grandTotal}</span><strong style={{ color: colors.green }}>{rupee(grandTotal)}</strong></div>
          </div>
          {error && <p style={{ margin: 0, color: colors.red, fontSize: '.78rem' }}>{error}</p>}
          <button type="submit" disabled={saving || cartRows.length === 0} className="ll-primary-button" style={{ background: colors.ink, color: colors.paper, opacity: saving || !cartRows.length ? .55 : 1 }}>{saving ? t.creating : t.create}</button>
        </form>

        <div className="ll-commerce-card ll-invoice-history" style={{ borderColor: colors.border, background: colors.card }}>
          <div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.history}</strong><span style={{ color: colors.textSoft, fontSize: '.72rem' }}>{invoices.length} {t.invoice}</span></div>
          {invoices.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>▤<span>{t.noInvoices}</span></div> : (
            <div className="ll-invoice-list">{invoices.map((invoice) => (
              <article key={invoice.id} className="ll-invoice-row" style={{ borderColor: colors.border, background: colors.inputBg }}>
                <div className="ll-invoice-top"><div><strong style={{ color: colors.ink }}>{invoice.invoiceNumber}</strong><small style={{ color: colors.textSoft }}>{invoice.customerName || t.walkIn} · {new Date(invoice.date).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN')}</small></div><strong style={{ color: colors.green }}>{rupee(invoice.total)}</strong></div>
                <div className="ll-invoice-meta" style={{ color: colors.textSoft }}><span>{invoice.items.length} {t.items}</span><span>{invoice.paymentMethod}</span><span>{t.profit}: {rupee(invoice.grossProfit)}</span></div>
                <div className="ll-action-row"><button onClick={() => printInvoice(invoice, profile)} style={{ color: colors.green }}>{t.print}</button><button onClick={() => removeInvoice(invoice)} style={{ color: colors.red }}>{t.cancel}</button></div>
              </article>
            ))}</div>
          )}
        </div>
      </div>
    </section>
  );
}
