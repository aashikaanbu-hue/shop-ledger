"use client";

import { useEffect, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { loadAnalytics } from './api-client';

const COPY = {
  en: {
    title: 'Business intelligence dashboard', subtitle: 'Understand profit, cash movement, stock and business relationships at a glance.',
    thirty: '30 days', ninety: '90 days', sixMonths: '6 months', year: '1 year', custom: 'Custom', from: 'From', to: 'To', apply: 'Apply',
    exportCsv: 'Export analytics CSV', printPdf: 'Print / Save PDF', loading: 'Calculating business performance…', noData: 'No data available for this period.',
    sales: 'Sales revenue', grossProfit: 'Gross profit', netProfit: 'Net profit', netLoss: 'Net loss', operating: 'Operating expenses',
    purchases: 'Purchase cost', receivables: 'Customer receivables', payables: 'Supplier payables', inventory: 'Inventory cost value', retail: 'Inventory retail value',
    trend: 'Sales vs cash expenses', salesLabel: 'Sales', expenseLabel: 'Cash expenses', netLabel: 'Net cash', bestProducts: 'Best-selling products',
    topCustomers: 'Top customers', lowStock: 'Low-stock watchlist', categorySales: 'Sales by category', product: 'Product', sku: 'SKU', units: 'Units sold',
    revenue: 'Revenue', customer: 'Customer', invoices: 'Invoices', stock: 'Stock', alertAt: 'Alert at', category: 'Category', healthy: 'No low-stock products.',
    period: 'Selected period', profitNote: 'Gross profit uses item cost. Net profit subtracts operating expenses and avoids counting supplier payments twice.',
    records: 'business records analysed', refresh: 'Refresh', rangeError: 'Choose a valid date range.',
  },
  ta: {
    title: 'மேம்பட்ட வணிக டாஷ்போர்டு', subtitle: 'லாபம், பணப்புழக்கம், சரக்கு மற்றும் வணிக உறவுகளை ஒரே பார்வையில் அறியவும்.',
    thirty: '30 நாட்கள்', ninety: '90 நாட்கள்', sixMonths: '6 மாதங்கள்', year: '1 ஆண்டு', custom: 'தனிப்பயன்', from: 'தொடக்கம்', to: 'முடிவு', apply: 'பயன்படுத்து',
    exportCsv: 'Analytics CSV பதிவிறக்கம்', printPdf: 'அச்சு / PDF சேமிப்பு', loading: 'வணிக செயல்திறன் கணக்கிடப்படுகிறது…', noData: 'இந்த காலத்தில் தரவு இல்லை.',
    sales: 'விற்பனை வருவாய்', grossProfit: 'மொத்த லாபம்', netProfit: 'நிகர லாபம்', netLoss: 'நிகர இழப்பு', operating: 'இயக்க செலவுகள்',
    purchases: 'கொள்முதல் செலவு', receivables: 'வாடிக்கையாளர் வரவு', payables: 'சப்ளையர் நிலுவை', inventory: 'சரக்கு வாங்கிய மதிப்பு', retail: 'சரக்கு விற்பனை மதிப்பு',
    trend: 'விற்பனை vs பணச் செலவு', salesLabel: 'விற்பனை', expenseLabel: 'பணச் செலவு', netLabel: 'நிகர பணம்', bestProducts: 'அதிகம் விற்பனையான பொருட்கள்',
    topCustomers: 'சிறந்த வாடிக்கையாளர்கள்', lowStock: 'குறைந்த சரக்கு பட்டியல்', categorySales: 'வகை வாரியான விற்பனை', product: 'பொருள்', sku: 'SKU', units: 'விற்ற எண்ணிக்கை',
    revenue: 'வருவாய்', customer: 'வாடிக்கையாளர்', invoices: 'பில்கள்', stock: 'இருப்பு', alertAt: 'எச்சரிக்கை', category: 'வகை', healthy: 'குறைந்த சரக்கு பொருட்கள் இல்லை.',
    period: 'தேர்ந்தெடுத்த காலம்', profitNote: 'மொத்த லாபம் பொருளின் வாங்கிய விலையைப் பயன்படுத்துகிறது. நிகர லாபம் இயக்க செலவுகளை கழிக்கிறது.',
    records: 'வணிக பதிவுகள் பகுப்பாய்வு செய்யப்பட்டன', refresh: 'புதுப்பி', rangeError: 'சரியான தேதி வரம்பைத் தேர்வு செய்க.',
  },
};

function inputDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function presetRange(preset) {
  const to = new Date();
  const from = new Date(to);
  if (preset === '30d') from.setDate(from.getDate() - 29);
  else if (preset === '90d') from.setDate(from.getDate() - 89);
  else if (preset === '6m') from.setMonth(from.getMonth() - 6);
  else from.setFullYear(from.getFullYear() - 1);
  return { from: inputDate(from), to: inputDate(to) };
}

function rupee(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
}

function downloadCsv(data, from, to) {
  const rows = [
    ['SHOP LEDGER BUSINESS ANALYTICS'], ['Period', from, to], [],
    ['KPI', 'Value'],
    ['Sales revenue', data.kpis.salesRevenue], ['Gross profit', data.kpis.grossProfit], ['Operating expenses', data.kpis.operatingExpenses],
    ['Net profit', data.kpis.netProfit], ['Purchase cost', data.kpis.purchaseCost], ['Customer receivables', data.kpis.receivables],
    ['Supplier payables', data.kpis.payables], ['Inventory cost value', data.kpis.inventoryCostValue], ['Inventory retail value', data.kpis.inventoryRetailValue],
    [], ['BEST-SELLING PRODUCTS'], ['Product', 'SKU', 'Units sold', 'Revenue'],
    ...data.bestProducts.map((row) => [row.name, row.sku, row.quantity, row.revenue]),
    [], ['TOP CUSTOMERS'], ['Customer', 'Invoices', 'Revenue'],
    ...data.topCustomers.map((row) => [row.name, row.invoices, row.revenue]),
    [], ['TREND'], ['Period', 'Sales', 'Expenses', 'Net cash'],
    ...data.trend.map((row) => [row.period, row.sales, row.expenses, row.net]),
  ];
  const blob = new Blob([rows.map((row) => row.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `shop-ledger-analytics-${from}-to-${to}.csv`; link.click(); URL.revokeObjectURL(link.href);
}

function printReport(data, from, to) {
  const popup = window.open('', '_blank', 'width=900,height=900');
  if (!popup) return;
  popup.opener = null;
  const productRows = data.bestProducts.map((row) => `<tr><td>${escapeHtml(row.name)}</td><td>${escapeHtml(row.sku || '—')}</td><td>${row.quantity}</td><td>${escapeHtml(rupee(row.revenue))}</td></tr>`).join('');
  const customerRows = data.topCustomers.map((row) => `<tr><td>${escapeHtml(row.name)}</td><td>${row.invoices}</td><td>${escapeHtml(rupee(row.revenue))}</td></tr>`).join('');
  popup.document.write(`<!doctype html><html><head><title>Shop Ledger Analytics</title><style>body{font-family:Arial,sans-serif;color:#241f16;margin:32px}header{border-bottom:3px solid #2f6b45;padding-bottom:14px;margin-bottom:22px}h1{margin:0;color:#2f6b45}.muted{color:#6b5f45;font-size:12px}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.kpi{border:1px solid #d8c9ad;border-radius:10px;padding:10px}.kpi span{font-size:10px;color:#6b5f45;display:block}.kpi strong{font-size:16px;display:block;margin-top:5px}table{width:100%;border-collapse:collapse;margin:10px 0 24px}th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left;font-size:12px}th{color:#6b5f45;text-transform:uppercase;font-size:10px}h2{font-size:16px;margin-top:25px}@media print{body{margin:18px}.kpis{grid-template-columns:repeat(3,1fr)}}</style></head><body><header><h1>Shop Ledger · Business Analytics</h1><div class="muted">${escapeHtml(from)} to ${escapeHtml(to)}</div></header><div class="kpis"><div class="kpi"><span>Sales revenue</span><strong>${escapeHtml(rupee(data.kpis.salesRevenue))}</strong></div><div class="kpi"><span>Gross profit</span><strong>${escapeHtml(rupee(data.kpis.grossProfit))}</strong></div><div class="kpi"><span>Net profit</span><strong>${escapeHtml(rupee(data.kpis.netProfit))}</strong></div><div class="kpi"><span>Operating expenses</span><strong>${escapeHtml(rupee(data.kpis.operatingExpenses))}</strong></div><div class="kpi"><span>Purchases</span><strong>${escapeHtml(rupee(data.kpis.purchaseCost))}</strong></div><div class="kpi"><span>Receivables</span><strong>${escapeHtml(rupee(data.kpis.receivables))}</strong></div><div class="kpi"><span>Payables</span><strong>${escapeHtml(rupee(data.kpis.payables))}</strong></div><div class="kpi"><span>Inventory value</span><strong>${escapeHtml(rupee(data.kpis.inventoryCostValue))}</strong></div></div><h2>Best-selling products</h2><table><thead><tr><th>Product</th><th>SKU</th><th>Units</th><th>Revenue</th></tr></thead><tbody>${productRows || '<tr><td colspan="4">No product sales</td></tr>'}</tbody></table><h2>Top customers</h2><table><thead><tr><th>Customer</th><th>Invoices</th><th>Revenue</th></tr></thead><tbody>${customerRows || '<tr><td colspan="3">No customer sales</td></tr>'}</tbody></table><script>window.onload=()=>window.print();</script></body></html>`);
  popup.document.close();
}

export default function AdvancedDashboard({ colors, language = 'en' }) {
  const t = COPY[language];
  const initial = presetRange('90d');
  const [preset, setPreset] = useState('90d');
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [draftFrom, setDraftFrom] = useState(initial.from);
  const [draftTo, setDraftTo] = useState(initial.to);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load(fromDate = from, toDate = to) {
    setLoading(true);
    try { setData(await loadAnalytics(fromDate, toDate)); setError(''); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(initial.from, initial.to); }, []);

  function choosePreset(next) {
    setPreset(next);
    if (next === 'custom') return;
    const range = presetRange(next); setFrom(range.from); setTo(range.to); setDraftFrom(range.from); setDraftTo(range.to); load(range.from, range.to);
  }
  function applyCustom() {
    if (!draftFrom || !draftTo || draftFrom > draftTo) { setError(t.rangeError); return; }
    setFrom(draftFrom); setTo(draftTo); load(draftFrom, draftTo);
  }

  const tooltipStyle = { background: colors.card, border: `1px solid ${colors.border}`, borderRadius: 10, fontSize: 12 };
  const recordCount = data ? data.kpis.invoiceCount + data.kpis.purchaseCount : 0;

  return <section className="ll-advanced-dashboard">
    <div className="ll-commerce-head">
      <div><h2 style={{ margin: 0, color: colors.ink, fontFamily: language === 'ta' ? "'Noto Sans Tamil'" : "'Fraunces', serif", fontSize: '1.4rem' }}>{t.title}</h2><p style={{ margin: '.25rem 0 0', color: colors.textSoft, fontSize: '.8rem' }}>{t.subtitle}</p></div>
      <div className="ll-analytics-actions">{data && <><button onClick={() => downloadCsv(data, from, to)} style={{ borderColor: colors.border, background: colors.inputBg, color: colors.text }}>⇩ {t.exportCsv}</button><button onClick={() => printReport(data, from, to)} style={{ borderColor: colors.greenBorder, background: colors.greenBg, color: colors.green }}>🖨 {t.printPdf}</button></>}</div>
    </div>

    <div className="ll-analytics-filter" style={{ background: colors.card, borderColor: colors.border }}>
      <div className="ll-preset-row">{[['30d', t.thirty], ['90d', t.ninety], ['6m', t.sixMonths], ['1y', t.year], ['custom', t.custom]].map(([key, label]) => <button key={key} className={preset === key ? 'active' : ''} onClick={() => choosePreset(key)}>{label}</button>)}</div>
      {preset === 'custom' && <div className="ll-custom-range"><label><span style={{ color: colors.textSoft }}>{t.from}</span><input type="date" value={draftFrom} onChange={(e) => setDraftFrom(e.target.value)} style={{ borderColor: colors.border, background: colors.inputBg, color: colors.text }} /></label><label><span style={{ color: colors.textSoft }}>{t.to}</span><input type="date" value={draftTo} onChange={(e) => setDraftTo(e.target.value)} style={{ borderColor: colors.border, background: colors.inputBg, color: colors.text }} /></label><button onClick={applyCustom} style={{ background: colors.green, color: colors.paper }}>{t.apply}</button></div>}
      <span style={{ color: colors.textSoft, fontSize: '.7rem' }}>{t.period}: {new Date(`${from}T12:00:00`).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN')} — {new Date(`${to}T12:00:00`).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN')}</span>
    </div>

    {loading ? <div className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card, color: colors.textSoft }}>{t.loading}</div> : error ? <div className="ll-commerce-card" style={{ borderColor: colors.redBorder, background: colors.redBg, color: colors.red }}>{error}<button className="ll-primary-button" onClick={() => load()} style={{ background: colors.ink, color: colors.paper }}>{t.refresh}</button></div> : data && <>
      <div className="ll-profit-hero" style={{ background: `linear-gradient(130deg, ${colors.ink}, ${data.kpis.netProfit >= 0 ? colors.green : colors.red})`, color: colors.paper }}><div><span>{data.kpis.netProfit >= 0 ? t.netProfit : t.netLoss}</span><strong>{rupee(Math.abs(data.kpis.netProfit))}</strong><small>{recordCount} {t.records}</small></div><p>{t.profitNote}</p></div>
      <div className="ll-analytics-kpis">{[
        [t.sales, data.kpis.salesRevenue, '↗', colors.green], [t.grossProfit, data.kpis.grossProfit, '◆', colors.green], [t.operating, data.kpis.operatingExpenses, '↘', colors.red],
        [t.purchases, data.kpis.purchaseCost, '▦', colors.ink], [t.receivables, data.kpis.receivables, '◎', colors.green], [t.payables, data.kpis.payables, '◈', colors.red],
        [t.inventory, data.kpis.inventoryCostValue, '▤', colors.ink], [t.retail, data.kpis.inventoryRetailValue, '◇', colors.green],
      ].map(([label, value, icon, color]) => <div key={label} style={{ background: colors.card, borderColor: colors.border }}><span className="ll-analytics-icon" style={{ background: colors.accentSoft, color }}>{icon}</span><small style={{ color: colors.textSoft }}>{label}</small><strong style={{ color }}>{rupee(value)}</strong></div>)}</div>

      <div className="ll-analytics-chart-grid">
        <div className="ll-chart-card"><h3 style={{ color: colors.ink }}>{t.trend}</h3>{data.trend.length === 0 ? <p style={{ color: colors.textSoft }}>{t.noData}</p> : <div className="ll-analytics-chart"><ResponsiveContainer><LineChart data={data.trend}><CartesianGrid stroke={colors.border} strokeDasharray="3 3" /><XAxis dataKey="period" tick={{ fontSize: 10, fill: colors.textSoft }} /><YAxis tick={{ fontSize: 10, fill: colors.textSoft }} width={55} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} /><Tooltip formatter={(value) => rupee(value)} contentStyle={tooltipStyle} /><Line type="monotone" dataKey="sales" name={t.salesLabel} stroke={colors.green} strokeWidth={3} dot={{ r: 3 }} /><Line type="monotone" dataKey="expenses" name={t.expenseLabel} stroke={colors.red} strokeWidth={2} dot={false} /><Line type="monotone" dataKey="net" name={t.netLabel} stroke={colors.ink} strokeDasharray="5 4" dot={false} /></LineChart></ResponsiveContainer></div>}</div>
        <div className="ll-chart-card"><h3 style={{ color: colors.ink }}>{t.categorySales}</h3>{data.categorySales.length === 0 ? <p style={{ color: colors.textSoft }}>{t.noData}</p> : <div className="ll-analytics-chart"><ResponsiveContainer><BarChart data={data.categorySales.slice(0, 8)}><CartesianGrid stroke={colors.border} strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fontSize: 10, fill: colors.textSoft }} /><YAxis tick={{ fontSize: 10, fill: colors.textSoft }} width={55} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} /><Tooltip formatter={(value) => rupee(value)} contentStyle={tooltipStyle} /><Bar dataKey="value" name={t.revenue} radius={[7, 7, 0, 0]}>{data.categorySales.slice(0, 8).map((row, index) => <Cell key={row.name} fill={index % 2 ? colors.ink : colors.green} />)}</Bar></BarChart></ResponsiveContainer></div>}</div>
      </div>

      <div className="ll-analytics-table-grid">
        <div className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card }}><div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.bestProducts}</strong></div>{data.bestProducts.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>▦<span>{t.noData}</span></div> : <div className="ll-report-table-wrap"><table className="ll-report-table"><thead><tr><th>{t.product}</th><th>{t.units}</th><th>{t.revenue}</th></tr></thead><tbody>{data.bestProducts.map((row) => <tr key={`${row.name}-${row.sku}`}><td><strong>{row.name}</strong><small>{row.sku || '—'}</small></td><td>{row.quantity}</td><td style={{ color: colors.green, fontWeight: 700 }}>{rupee(row.revenue)}</td></tr>)}</tbody></table></div>}</div>
        <div className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card }}><div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.topCustomers}</strong></div>{data.topCustomers.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.textSoft, borderColor: colors.border }}>◎<span>{t.noData}</span></div> : <div className="ll-report-table-wrap"><table className="ll-report-table"><thead><tr><th>{t.customer}</th><th>{t.invoices}</th><th>{t.revenue}</th></tr></thead><tbody>{data.topCustomers.map((row) => <tr key={row.name}><td><strong>{row.name}</strong></td><td>{row.invoices}</td><td style={{ color: colors.green, fontWeight: 700 }}>{rupee(row.revenue)}</td></tr>)}</tbody></table></div>}</div>
        <div className="ll-commerce-card" style={{ borderColor: colors.border, background: colors.card }}><div className="ll-commerce-card-title"><strong style={{ color: colors.ink }}>{t.lowStock}</strong></div>{data.lowStock.length === 0 ? <div className="ll-commerce-empty" style={{ color: colors.green, borderColor: colors.greenBorder }}>✓<span>{t.healthy}</span></div> : <div className="ll-report-table-wrap"><table className="ll-report-table"><thead><tr><th>{t.product}</th><th>{t.category}</th><th>{t.stock}</th><th>{t.alertAt}</th></tr></thead><tbody>{data.lowStock.map((row) => <tr key={row.id}><td><strong>{row.name}</strong><small>{row.sku || '—'}</small></td><td>{row.category}</td><td style={{ color: colors.red, fontWeight: 800 }}>{row.stockQuantity}</td><td>{row.lowStockThreshold}</td></tr>)}</tbody></table></div>}</div>
      </div>
    </>}
  </section>;
}
