"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
import AdvancedDashboard from './advanced-dashboard';
import AuthScreen from './auth-screen';
import BillingPanel from './billing-panel';
import ContactsPanel from './contacts-panel';
import InventoryPanel from './inventory-panel';
import ProfilePanel from './profile-panel';
import PurchasesPanel from './purchases-panel';
import { apiRequest, currentUser, getShopProfile, getToken, logoutUser } from './api-client';

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Credit'];
const EXPENSE_CATEGORIES = ['Stock', 'Rent', 'Electricity', 'Salary', 'Other'];
const THEME_KEY = 'shop-ledger:theme';
const TARGET_KEY = 'shop-ledger:daily-target';
const LANGUAGE_KEY = 'shop-ledger:language';
const GITHUB_URL = 'https://github.com/aashikaanbu-hue/shop-ledger';
const DEPLOYMENT_URL = 'https://shop-ledger-aashika-preview.steady-maple-2885.chatgpt.site';
const DEFAULT_PROFILE = {
  shopName: 'Shop Ledger', ownerName: '', address: '', phone: '', email: '', gstin: '',
  invoicePrefix: 'INV', defaultTaxRate: 0, currency: 'INR',
  invoiceFooter: 'Thank you for your business.', logoDataUrl: '',
};

const COPY = {
  en: {
    appName: 'Shop Ledger', today: 'Today', streak: 'day profit streak', live: 'LIVE',
    sales: 'Sales', expenses: 'Expenses', netProfit: 'Net profit', netLoss: 'Net loss',
    profitMargin: 'Profit margin', target: "TODAY'S SALES TARGET", of: 'of',
    ledger: 'Ledger', inventory: 'Inventory', billing: 'Billing', contacts: 'Customers & suppliers', purchases: 'Purchases', insights: 'Dashboard', reports: 'Reports', settings: 'Shop settings', export: 'Export CSV', editing: 'Editing entry', cancel: 'Cancel',
    moneyIn: 'Money in — sale', moneyOut: 'Money out — expense', quickAmount: 'Quick amount:',
    amount: 'Amount in ₹', note: 'Note (optional)', update: 'Update entry', add: 'Add entry',
    search: 'Search notes, method, category…', all: 'All', anyTime: 'Any time', todayFilter: 'Today',
    sevenDays: '7 days', thirtyDays: '30 days', entries: 'Entries', opening: 'Opening the ledger…',
    noEntries: 'No entries yet. Add your first sale or expense.', noMatch: 'Nothing matches this filter.',
    cashFlow: 'Net cash flow, last 14 days', notEnough: 'Not enough data yet.',
    expenseCategory: 'Expenses by category', noExpenses: 'No expenses logged yet.',
    salesMethod: 'Sales by payment method', noSales: 'No sales logged yet.',
    enterAmount: 'Enter an amount greater than 0.', updated: 'Entry updated.',
    saleAdded: 'Sale added.', expenseAdded: 'Expense added.', deleted: 'Entry deleted.', undo: 'Undo',
    dbError: 'Could not reach the database. Please refresh.', updateError: 'Could not update the entry.',
    saveError: 'Could not save the entry.', deleteError: 'Could not delete the entry.', restoreError: 'Could not restore the entry.',
    reportTitle: 'Daily & monthly report', dailyReport: 'Daily', monthlyReport: 'Monthly',
    chooseDate: 'Choose date', chooseMonth: 'Choose month', transactions: 'Transactions',
    selectedPeriod: 'Selected period', downloadReport: 'Download report', noReportData: 'No transactions in this period.',
    dailySummary: 'Transaction details', monthlySummary: 'Day-wise summary', date: 'Date', net: 'Net',
    theme: 'Toggle theme', language: 'தமிழ்', languageTitle: 'தமிழுக்கு மாற்றவும்', logout: 'Logout', sourceCode: 'GitHub source', liveDeployment: 'Live deployment', projectLinks: 'Project links',
    payment: { Cash: 'Cash', UPI: 'UPI', Card: 'Card', Credit: 'Credit' },
    category: { Stock: 'Stock', Rent: 'Rent', Electricity: 'Electricity', Salary: 'Salary', Other: 'Other' }
  },
  ta: {
    appName: 'கடை கணக்கு', today: 'இன்று', streak: 'நாள் லாபத் தொடர்', live: 'நேரலை',
    sales: 'விற்பனை', expenses: 'செலவுகள்', netProfit: 'நிகர லாபம்', netLoss: 'நிகர இழப்பு',
    profitMargin: 'லாப விகிதம்', target: 'இன்றைய விற்பனை இலக்கு', of: '/',
    ledger: 'கணக்குப் பதிவு', inventory: 'சரக்கு', billing: 'பில்லிங்', contacts: 'வாடிக்கையாளர் & சப்ளையர்', purchases: 'கொள்முதல்', insights: 'டாஷ்போர்டு', reports: 'அறிக்கைகள்', settings: 'கடை அமைப்புகள்', export: 'CSV பதிவிறக்கம்', editing: 'பதிவைத் திருத்துகிறீர்கள்', cancel: 'ரத்து',
    moneyIn: 'வரவு — விற்பனை', moneyOut: 'செலவு — வெளியேற்றம்', quickAmount: 'விரைவு தொகை:',
    amount: 'தொகை ₹', note: 'குறிப்பு (விருப்பம்)', update: 'பதிவைப் புதுப்பிக்கவும்', add: 'பதிவைச் சேர்க்கவும்',
    search: 'குறிப்பு, முறை, வகை தேடுக…', all: 'அனைத்தும்', anyTime: 'எந்த நேரமும்', todayFilter: 'இன்று',
    sevenDays: '7 நாட்கள்', thirtyDays: '30 நாட்கள்', entries: 'பதிவுகள்', opening: 'கணக்கைத் திறக்கிறது…',
    noEntries: 'இன்னும் பதிவு இல்லை. முதல் விற்பனை அல்லது செலவைச் சேர்க்கவும்.', noMatch: 'இந்தத் தேடலுக்கு பதிவு இல்லை.',
    cashFlow: 'கடந்த 14 நாட்களின் நிகர பணப்புழக்கம்', notEnough: 'போதுமான தகவல் இல்லை.',
    expenseCategory: 'வகை வாரியான செலவுகள்', noExpenses: 'இன்னும் செலவுகள் பதிவு செய்யப்படவில்லை.',
    salesMethod: 'கட்டண முறை வாரியான விற்பனை', noSales: 'இன்னும் விற்பனை பதிவு செய்யப்படவில்லை.',
    enterAmount: '0-ஐ விட அதிகமான தொகையை உள்ளிடவும்.', updated: 'பதிவு புதுப்பிக்கப்பட்டது.',
    saleAdded: 'விற்பனை சேர்க்கப்பட்டது.', expenseAdded: 'செலவு சேர்க்கப்பட்டது.', deleted: 'பதிவு நீக்கப்பட்டது.', undo: 'மீட்டெடு',
    dbError: 'தரவுத்தளத்தை அணுக முடியவில்லை. பக்கத்தை மீண்டும் ஏற்றவும்.', updateError: 'பதிவைப் புதுப்பிக்க முடியவில்லை.',
    saveError: 'பதிவைச் சேமிக்க முடியவில்லை.', deleteError: 'பதிவை நீக்க முடியவில்லை.', restoreError: 'பதிவை மீட்டெடுக்க முடியவில்லை.',
    reportTitle: 'தினசரி & மாதாந்திர அறிக்கை', dailyReport: 'தினசரி', monthlyReport: 'மாதாந்திர',
    chooseDate: 'தேதியைத் தேர்வு செய்க', chooseMonth: 'மாதத்தைத் தேர்வு செய்க', transactions: 'பரிவர்த்தனைகள்',
    selectedPeriod: 'தேர்ந்தெடுத்த காலம்', downloadReport: 'அறிக்கையைப் பதிவிறக்கவும்', noReportData: 'இந்தக் காலத்தில் பரிவர்த்தனைகள் இல்லை.',
    dailySummary: 'பரிவர்த்தனை விவரங்கள்', monthlySummary: 'நாள் வாரியான சுருக்கம்', date: 'தேதி', net: 'நிகரம்',
    theme: 'நிறத்தோற்றத்தை மாற்றவும்', language: 'EN', languageTitle: 'Switch to English', logout: 'வெளியேறு', sourceCode: 'GitHub மூலக் குறியீடு', liveDeployment: 'நேரடி இணையதளம்', projectLinks: 'திட்ட இணைப்புகள்',
    payment: { Cash: 'பணம்', UPI: 'UPI', Card: 'அட்டை', Credit: 'கடன்' },
    category: { Stock: 'சரக்கு', Rent: 'வாடகை', Electricity: 'மின்சாரம்', Salary: 'சம்பளம்', Other: 'மற்றவை' }
  }
};

function normalizeTransaction(transaction) {
  return { ...transaction, amount: Number(transaction.amount) };
}

async function listTransactions() {
  const result = await apiRequest('/transactions');
  return (result.transactions || []).map(normalizeTransaction);
}

async function createTransaction(transaction) {
  const result = await apiRequest('/transactions', {
    method: 'POST',
    body: JSON.stringify(transaction),
  });
  return normalizeTransaction(result.transaction);
}

async function updateTransaction(id, transaction) {
  const result = await apiRequest(`/transactions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(transaction),
  });
  return normalizeTransaction(result.transaction);
}

async function deleteTransaction(id) {
  await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
}

function formatRupee(n) {
  return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
}
function formatDate(iso, language = 'en') {
  const d = new Date(iso);
  const locale = language === 'ta' ? 'ta-IN' : 'en-IN';
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short' }) +
    ' · ' + d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}
function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function dayKey(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dayLabel(key, language = 'en') {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN', { day: 'numeric', month: 'short' });
}
function todayInputValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function monthInputValue(date = new Date()) {
  return todayInputValue(date).slice(0, 7);
}
function periodLabel(mode, value, language = 'en') {
  if (!value) return '—';
  const locale = language === 'ta' ? 'ta-IN' : 'en-IN';
  const parts = value.split('-').map(Number);
  const date = mode === 'daily'
    ? new Date(parts[0], parts[1] - 1, parts[2])
    : new Date(parts[0], parts[1] - 1, 1);
  return date.toLocaleDateString(locale, mode === 'daily'
    ? { day: 'numeric', month: 'long', year: 'numeric' }
    : { month: 'long', year: 'numeric' });
}

function BrandLogo({ src }) {
  return (
    <div className="ll-logo" aria-label="Shop Ledger logo">
      {src ? <img src={src} alt="Shop logo" /> : <svg viewBox="0 0 64 64" role="img" aria-hidden="true">
        <rect x="8" y="5" width="48" height="54" rx="13" fill="#173f35" />
        <path d="M19 18h25M19 26h14" stroke="#fff4d6" strokeWidth="4" strokeLinecap="round" />
        <circle cx="23" cy="42" r="9" fill="#f5b942" />
        <text x="23" y="46" textAnchor="middle" fontSize="13" fontWeight="800" fill="#173f35">₹</text>
        <path d="M36 47l5-6 5 3 5-10" fill="none" stroke="#78d6a4" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>}
    </div>
  );
}

export default function ShopLedger() {
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saveError, setSaveError] = useState('');
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState('ledger');
  const [dailyTarget, setDailyTarget] = useState(5000);
  const [clock, setClock] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [language, setLanguage] = useState('en');
  const [profile, setProfile] = useState(DEFAULT_PROFILE);

  const [type, setType] = useState('sale');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(PAYMENT_METHODS[0]);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [range, setRange] = useState('all');
  const [reportMode, setReportMode] = useState('daily');
  const [reportDate, setReportDate] = useState('');
  const [reportMonth, setReportMonth] = useState('');

  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const t = COPY[language];

  useEffect(() => {
    let active = true;
    const tokenFromUrl = new URLSearchParams(window.location.search).get('reset_token') || '';
    if (tokenFromUrl) {
      setResetToken(tokenFromUrl);
      setRecoveryMode(true);
    }

    if (!getToken()) {
      setAuthReady(true);
      return () => { active = false; };
    }

    currentUser()
      .then((user) => { if (active) setSession(user); })
      .catch(() => { if (active) logoutUser(); })
      .finally(() => { if (active) setAuthReady(true); });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!cancelled) setDark(localStorage.getItem(THEME_KEY) === 'dark');
        if (!cancelled) setLanguage(localStorage.getItem(LANGUAGE_KEY) === 'ta' ? 'ta' : 'en');
        const savedTarget = Number(localStorage.getItem(TARGET_KEY));
        if (!cancelled && savedTarget > 0) setDailyTarget(savedTarget);
      } catch {}
      if (!cancelled) {
        const now = new Date();
        setReportDate(todayInputValue(now));
        setReportMonth(monthInputValue(now));
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const userId = session?.id;
    if (!userId) {
      setEntries([]);
      setLoading(false);
      return () => { cancelled = true; };
    }

    setLoading(true);
    listTransactions()
      .then((transactions) => {
        if (!cancelled) {
          setEntries(transactions);
          setSaveError('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEntries([]);
          setSaveError(COPY[language].dbError);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [session?.id, language]);

  useEffect(() => {
    let cancelled = false;
    if (!session?.id) {
      return () => { cancelled = true; };
    }
    getShopProfile()
      .then((value) => { if (!cancelled) setProfile({ ...DEFAULT_PROFILE, ...value }); })
      .catch(() => { if (!cancelled) setProfile(DEFAULT_PROFILE); });
    return () => { cancelled = true; };
  }, [session?.id]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const locale = language === 'ta' ? 'ta-IN' : 'en-IN';
      setClock(now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }));
      setDateLabel(now.toLocaleDateString(locale, { day: 'numeric', month: 'short' }));
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, [language]);

  async function toggleTheme() {
    const next = !dark;
    setDark(next);
    try { localStorage.setItem(THEME_KEY, next ? 'dark' : 'light'); } catch {}
  }

  function handleLogout() {
    logoutUser();
    setSession(null);
    setEntries([]);
    setProfile(DEFAULT_PROFILE);
    setTab('ledger');
    resetForm();
  }

  async function refreshLedger() {
    try {
      const transactions = await listTransactions();
      setEntries(transactions);
      setSaveError('');
    } catch {
      setSaveError(COPY[language].dbError);
    }
  }

  function toggleLanguage() {
    const next = language === 'en' ? 'ta' : 'en';
    setLanguage(next);
    setSaveError((current) => current ? COPY[next].dbError : '');
    try { localStorage.setItem(LANGUAGE_KEY, next); } catch {}
  }

  function showToast(message, action) {
    setToast({ message, action });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  function resetForm() {
    setType('sale'); setAmount(''); setMethod(PAYMENT_METHODS[0]);
    setCategory(EXPENSE_CATEGORIES[0]); setNote(''); setFormError(''); setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!amount || numericAmount <= 0) {
      setFormError(t.enterAmount);
      return;
    }
    setFormError('');

    if (editingId) {
      try {
        const transaction = await updateTransaction(editingId, {
          type, amount: numericAmount,
          method: type === 'sale' ? method : null,
          category: type === 'expense' ? category : null,
          note: note.trim()
        });
        setEntries((current) => current.map((item) => item.id === editingId ? transaction : item));
        setSaveError('');
        showToast(t.updated);
        resetForm();
      } catch {
        setSaveError(t.updateError);
      }
      return;
    }

    try {
      const transaction = await createTransaction({
        type, amount: numericAmount,
        method: type === 'sale' ? method : null,
        category: type === 'expense' ? category : null,
        note: note.trim(),
        date: new Date().toISOString(),
      });
      setEntries((current) => [transaction, ...current]);
      setSaveError('');
      showToast(type === 'sale' ? t.saleAdded : t.expenseAdded);
      resetForm();
    } catch {
      setSaveError(t.saveError);
    }
  }

  function startEdit(t) {
    setEditingId(t.id);
    setType(t.type);
    setAmount(String(t.amount));
    setMethod(t.method || PAYMENT_METHODS[0]);
    setCategory(t.category || EXPENSE_CATEGORIES[0]);
    setNote(t.note || '');
    setFormError('');
  }

  async function handleDelete(id) {
    const removed = entries.find((t) => t.id === id);
    const next = entries.filter((t) => t.id !== id);
    try {
      await deleteTransaction(id);
      setEntries(next);
      setSaveError('');
      if (editingId === id) resetForm();
      showToast(t.deleted, {
        label: t.undo,
        run: async () => {
          try {
            const restored = await createTransaction({
              type: removed.type,
              amount: removed.amount,
              method: removed.method,
              category: removed.category,
              note: removed.note,
              date: removed.date,
            });
            setEntries((current) => [restored, ...current].sort((a, b) => new Date(b.date) - new Date(a.date)));
          } catch {
            setSaveError(t.restoreError);
          }
        }
      });
    } catch {
      setSaveError(t.deleteError);
    }
  }

  function exportCsv() {
    downloadCsv(entries, 'shop-ledger.csv');
  }

  function downloadCsv(items, filename) {
    const header = 'Date,Type,Method/Category,Amount,Note';
    const rows = items.map((t) =>
      [new Date(t.date).toISOString(), t.type, t.type === 'sale' ? t.method : t.category, t.amount,
        `"${(t.note || '').replace(/"/g, '""')}"`].join(','));
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  const { totalSales, totalExpenses, netProfit } = useMemo(() => {
    const totalSales = entries.filter((t) => t.type === 'sale').reduce((s, t) => s + Number(t.amount), 0);
    const totalExpenses = entries.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    return { totalSales, totalExpenses, netProfit: totalSales - totalExpenses };
  }, [entries]);
  const isProfit = netProfit >= 0;
  const profitMargin = totalSales > 0 ? Math.round((netProfit / totalSales) * 100) : 0;

  const todaySales = useMemo(() => {
    const now = new Date();
    return entries.filter((t) => t.type === 'sale' && isSameDay(new Date(t.date), now))
      .reduce((sum, t) => sum + Number(t.amount), 0);
  }, [entries]);
  const goalProgress = Math.min(100, Math.round((todaySales / Math.max(dailyTarget, 1)) * 100));

  const todayNet = useMemo(() => {
    const now = new Date();
    return entries.filter((t) => isSameDay(new Date(t.date), now))
      .reduce((s, t) => s + (t.type === 'sale' ? t.amount : -t.amount), 0);
  }, [entries]);

  const streak = useMemo(() => {
    const byDay = {};
    entries.forEach((t) => {
      const k = dayKey(t.date);
      byDay[k] = (byDay[k] || 0) + (t.type === 'sale' ? t.amount : -t.amount);
    });
    const days = Object.keys(byDay).sort().reverse();
    let count = 0;
    for (const d of days) {
      if (byDay[d] > 0) count++; else break;
    }
    return count;
  }, [entries]);

  const filtered = useMemo(() => {
    const now = new Date();
    return entries.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (search && !(t.note || '').toLowerCase().includes(search.toLowerCase()) &&
          !(t.method || t.category || '').toLowerCase().includes(search.toLowerCase())) return false;
      if (range !== 'all') {
        const d = new Date(t.date);
        const diffDays = (now - d) / 86400000;
        if (range === 'today' && !isSameDay(d, now)) return false;
        if (range === '7d' && diffDays > 7) return false;
        if (range === '30d' && diffDays > 30) return false;
      }
      return true;
    });
  }, [entries, filterType, search, range]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    entries.filter((t) => t.type === 'expense').forEach((t) => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return EXPENSE_CATEGORIES.map((c) => ({ name: COPY[language].category[c], value: map[c] || 0 })).filter((r) => r.value > 0);
  }, [entries, language]);

  const methodBreakdown = useMemo(() => {
    const map = {};
    entries.filter((t) => t.type === 'sale').forEach((t) => {
      map[t.method] = (map[t.method] || 0) + t.amount;
    });
    return PAYMENT_METHODS.map((m) => ({ name: COPY[language].payment[m], value: map[m] || 0 })).filter((r) => r.value > 0);
  }, [entries, language]);

  const trend = useMemo(() => {
    const map = {};
    entries.forEach((t) => {
      const k = dayKey(t.date);
      map[k] = (map[k] || 0) + (t.type === 'sale' ? t.amount : -t.amount);
    });
    return Object.keys(map).sort().slice(-14).map((k) => ({ day: dayLabel(k, language), net: Math.round(map[k]) }));
  }, [entries, language]);

  const reportEntries = useMemo(() => {
    const selected = reportMode === 'daily' ? reportDate : reportMonth;
    if (!selected) return [];
    return entries
      .filter((entry) => reportMode === 'daily'
        ? dayKey(entry.date) === selected
        : dayKey(entry.date).startsWith(selected))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [entries, reportMode, reportDate, reportMonth]);

  const reportTotals = useMemo(() => {
    const sales = reportEntries
      .filter((entry) => entry.type === 'sale')
      .reduce((sum, entry) => sum + Number(entry.amount), 0);
    const expenses = reportEntries
      .filter((entry) => entry.type === 'expense')
      .reduce((sum, entry) => sum + Number(entry.amount), 0);
    return { sales, expenses, net: sales - expenses, count: reportEntries.length };
  }, [reportEntries]);

  const monthlyRows = useMemo(() => {
    const byDay = {};
    reportEntries.forEach((entry) => {
      const key = dayKey(entry.date);
      if (!byDay[key]) byDay[key] = { key, sales: 0, expenses: 0, count: 0 };
      if (entry.type === 'sale') byDay[key].sales += Number(entry.amount);
      else byDay[key].expenses += Number(entry.amount);
      byDay[key].count += 1;
    });
    return Object.values(byDay)
      .sort((a, b) => b.key.localeCompare(a.key))
      .map((row) => ({ ...row, net: row.sales - row.expenses }));
  }, [reportEntries]);

  function exportReportCsv() {
    const selected = reportMode === 'daily' ? reportDate : reportMonth;
    downloadCsv(reportEntries, `shop-ledger-${reportMode}-${selected || 'report'}.csv`);
  }

  const c = dark ? colorsDark : colorsLight;

  if (!authReady) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#e9e2cf', color: '#2f6b45', fontFamily: "'IBM Plex Sans', sans-serif" }}>
        Opening Shop Ledger…
      </div>
    );
  }

  if (recoveryMode) {
    return <AuthScreen recoveryMode resetToken={resetToken} onRecoveryComplete={() => { setRecoveryMode(false); setResetToken(''); }} />;
  }

  if (!session) {
    return <AuthScreen onAuthenticated={setSession} />;
  }

  return (
    <div className={`ll-page ${language === 'ta' ? 'll-tamil' : ''}`} style={{ minHeight: '100vh', background: c.page, padding: '1rem', fontFamily: "'IBM Plex Sans', sans-serif", color: c.text, transition: 'background 0.3s, color 0.3s' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        .ll-tamil, .ll-tamil button, .ll-tamil input, .ll-tamil select { font-family: 'Noto Sans Tamil', 'IBM Plex Sans', sans-serif !important; }
        .ll-page { position: relative; overflow-x: hidden; background-image: radial-gradient(circle at 12% 10%, ${c.greenBg} 0, transparent 25%), radial-gradient(circle at 90% 15%, ${c.redBg} 0, transparent 24%), linear-gradient(135deg, ${c.page}, ${c.card}) !important; }
        .ll-page:before, .ll-page:after { content: ''; position: fixed; border-radius: 50%; filter: blur(2px); pointer-events: none; opacity: .55; }
        .ll-page:before { width: 170px; height: 170px; right: -65px; top: 28%; background: ${c.greenBg}; }
        .ll-page:after { width: 120px; height: 120px; left: -45px; bottom: 10%; background: ${c.redBg}; }
        .ll-book { position: relative; z-index: 1; backdrop-filter: blur(18px); transition: transform .3s, box-shadow .3s; }
        .ll-header { background: linear-gradient(115deg, ${c.card}, ${c.greenBg}); padding: 15px 17px; border: 1px solid ${c.border}; border-radius: 16px; }
        .ll-logo { width: 52px; height: 52px; flex: 0 0 52px; filter: drop-shadow(0 6px 10px rgba(23,63,53,.22)); transition: transform .25s ease; }
        .ll-logo:hover { transform: rotate(-3deg) scale(1.04); }
        .ll-logo svg { width: 100%; height: 100%; display: block; }
        .ll-logo img { width: 100%; height: 100%; display: block; object-fit: contain; border-radius: 13px; background: ${c.inputBg}; }
        .ll-language { min-width: 58px; padding: 0 11px !important; font-weight: 700; font-size: .72rem !important; }
        .ll-btn { transition: transform .18s ease, filter .18s ease, box-shadow .18s ease; }
        .ll-btn:hover { transform: translateY(-2px); filter: brightness(1.04); }
        .ll-btn:active { transform: translateY(1px); }
        .ll-del:hover { color: #c14c4c; }
        input::placeholder { color: ${c.placeholder}; }
        @keyframes llRowIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes llToastIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes llPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(47,107,69,.25); } 50% { box-shadow: 0 0 0 7px rgba(47,107,69,0); } }
        .ll-row { animation: llRowIn 0.25s ease both; border: 1px solid ${c.border} !important; border-radius: 12px; padding: 13px !important; margin-bottom: 8px; background: ${c.inputBg}; transition: transform .2s, box-shadow .2s; }
        .ll-row:hover { transform: translateX(4px); box-shadow: 0 8px 20px rgba(0,0,0,.08); }
        .ll-toast { animation: llToastIn 0.25s ease both; }
        .ll-tab { cursor: pointer; padding: 9px 15px; border-radius: 999px; font-size: 0.85rem; border: 1px solid ${c.border}; background: ${c.inputBg}; color: ${c.textSoft}; transition: .2s; }
        .ll-tab:hover { transform: translateY(-2px); border-color: ${c.green}; }
        .ll-tab.active { background: linear-gradient(135deg, ${c.green}, ${c.ink}); color: ${c.paper}; border-color: transparent; box-shadow: 0 6px 14px rgba(47,107,69,.22); }
        .ll-chip { cursor: pointer; padding: 5px 11px; border-radius: 999px; font-size: 0.75rem; border: 1px solid ${c.border}; background: transparent; color: ${c.textSoft}; }
        .ll-chip.active { background: ${c.accentSoft}; color: ${c.ink}; border-color: ${c.ink}; }
        .ll-stat { position: relative; overflow: hidden; transition: transform .22s, box-shadow .22s; min-height: 88px; }
        .ll-stat:after { content: ''; position: absolute; width: 58px; height: 58px; border-radius: 50%; right: -20px; top: -22px; background: currentColor; opacity: .08; }
        .ll-stat:hover { transform: translateY(-4px); box-shadow: 0 10px 22px rgba(0,0,0,.10); }
        .ll-goal { background: linear-gradient(125deg, ${c.ink}, ${c.green}); color: ${c.paper}; border-radius: 16px; padding: 16px 18px; margin-bottom: 1.25rem; box-shadow: 0 10px 24px rgba(32,55,40,.22); }
        .ll-goal-track { height: 9px; border-radius: 99px; background: rgba(255,255,255,.2); overflow: hidden; margin-top: 11px; }
        .ll-goal-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg,#ffd36a,#fff2b8); transition: width .7s cubic-bezier(.2,.8,.2,1); }
        .ll-live { display: inline-flex; align-items: center; gap: 6px; font: 500 .68rem 'IBM Plex Mono'; color: ${c.green}; background: ${c.greenBg}; padding: 5px 9px; border-radius: 99px; }
        .ll-live i { width: 7px; height: 7px; border-radius: 50%; background: ${c.green}; animation: llPulse 1.8s infinite; }
        .ll-quick { display: flex; gap: 7px; flex-wrap: wrap; margin: -2px 0 2px; }
        .ll-quick button { border: 1px dashed ${c.border}; color: ${c.textSoft}; background: ${c.inputBg}; border-radius: 8px; padding: 5px 10px; font: 500 .72rem 'IBM Plex Mono'; cursor: pointer; }
        .ll-quick button:hover { color: ${c.green}; border-color: ${c.green}; }
        .ll-form { border-radius: 16px !important; box-shadow: 0 8px 22px rgba(0,0,0,.06); }
        .ll-landscape-grid { display: grid; grid-template-columns: minmax(360px, .82fr) minmax(520px, 1.35fr); gap: 1.25rem; align-items: start; }
        .ll-entry-panel { min-width: 0; padding: 1rem; border: 1px solid ${c.border}; border-radius: 16px; background: ${c.card}; box-shadow: 0 8px 22px rgba(0,0,0,.05); }
        .ll-entry-scroll { max-height: calc(100vh - 440px); min-height: 235px; overflow-y: auto; padding-right: 5px; scrollbar-width: thin; scrollbar-color: ${c.border} transparent; }
        .ll-insights-grid { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem !important; }
        .ll-chart-card { min-width: 0; padding: 1rem; border: 1px solid ${c.border}; border-radius: 16px; background: ${c.card}; }
        .ll-report { border: 1px solid ${c.border}; border-radius: 16px; background: ${c.card}; padding: 1.1rem; }
        .ll-report-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
        .ll-report-controls { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }
        .ll-report-input { border: 1px solid ${c.border}; background: ${c.inputBg}; color: ${c.text}; border-radius: 9px; padding: 8px 10px; min-height: 38px; }
        .ll-report-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .8rem; margin-bottom: 1rem; }
        .ll-report-stat { border: 1px solid ${c.border}; background: ${c.inputBg}; border-radius: 12px; padding: .85rem; min-width: 0; }
        .ll-report-stat span { display: block; color: ${c.textSoft}; font-size: .72rem; margin-bottom: .3rem; }
        .ll-report-stat strong { display: block; font: 600 1.05rem 'IBM Plex Mono'; overflow-wrap: anywhere; }
        .ll-report-table-wrap { overflow-x: auto; border: 1px solid ${c.border}; border-radius: 12px; }
        .ll-report-table { width: 100%; border-collapse: collapse; min-width: 650px; }
        .ll-report-table th, .ll-report-table td { text-align: left; padding: 11px 13px; border-bottom: 1px solid ${c.border}; font-size: .82rem; }
        .ll-report-table th { color: ${c.textSoft}; font-size: .7rem; letter-spacing: .04em; text-transform: uppercase; background: ${c.inputBg}; }
        .ll-report-table tr:last-child td { border-bottom: none; }
        .ll-commerce-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
        .ll-commerce-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .75rem; margin-bottom: 1rem; }
        .ll-commerce-stat { display: flex; align-items: center; gap: .7rem; border: 1px solid; border-radius: 14px; padding: .8rem; min-width: 0; }
        .ll-commerce-stat small, .ll-commerce-stat strong { display: block; }
        .ll-commerce-stat small { font-size: .68rem; margin-bottom: .18rem; }
        .ll-commerce-stat strong { font: 600 1rem 'IBM Plex Mono'; overflow-wrap: anywhere; }
        .ll-commerce-icon { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; font-weight: 800; flex: 0 0 34px; }
        .ll-commerce-grid { display: grid; grid-template-columns: minmax(320px, .68fr) minmax(560px, 1.45fr); gap: 1rem; align-items: start; }
        .ll-billing-grid { display: grid; grid-template-columns: minmax(620px, 1.5fr) minmax(330px, .72fr); gap: 1rem; align-items: start; }
        .ll-commerce-card { border: 1px solid; border-radius: 16px; padding: 1rem; box-shadow: 0 8px 22px rgba(0,0,0,.05); display: flex; flex-direction: column; gap: .8rem; min-width: 0; }
        .ll-commerce-card-title { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 25px; }
        .ll-field { display: flex; flex-direction: column; gap: .32rem; min-width: 0; }
        .ll-field > span { font-size: .7rem; font-weight: 600; }
        .ll-form-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .7rem; }
        .ll-form-row-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .ll-primary-button { border: none; border-radius: 10px; padding: 10px 13px; font-weight: 700; cursor: pointer; transition: transform .18s, filter .18s; }
        .ll-primary-button:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.05); }
        .ll-text-button { border: none; background: transparent; padding: 3px; cursor: pointer; font-size: .75rem; text-decoration: underline; }
        .ll-commerce-table-card { max-height: 585px; overflow: hidden; }
        .ll-commerce-table-wrap { overflow: auto; min-width: 0; }
        .ll-commerce-table { width: 100%; min-width: 690px; border-collapse: collapse; }
        .ll-commerce-table th, .ll-commerce-table td { text-align: left; padding: 10px 11px; border-bottom: 1px solid; font-size: .78rem; vertical-align: middle; }
        .ll-commerce-table th { font-size: .66rem; text-transform: uppercase; letter-spacing: .04em; }
        .ll-commerce-table td small { display: block; margin-top: 3px; font-size: .67rem; }
        .ll-status-pill { display: inline-flex; padding: 4px 8px; border-radius: 999px; font-size: .66rem; font-weight: 700; white-space: nowrap; }
        .ll-action-row { display: flex; gap: .65rem; align-items: center; justify-content: flex-end; }
        .ll-action-row button { border: none; background: transparent; cursor: pointer; padding: 2px; font-size: .71rem; font-weight: 700; }
        .ll-commerce-empty { min-height: 120px; border: 1px dashed; border-radius: 12px; display: grid; place-items: center; align-content: center; gap: .45rem; text-align: center; padding: 1rem; font-size: 1.5rem; }
        .ll-commerce-empty span { font-size: .78rem; max-width: 360px; }
        .ll-add-product-row { display: grid; grid-template-columns: 1fr auto; gap: .65rem; }
        .ll-cart-table { min-width: 590px; }
        .ll-bill-totals { margin-left: auto; width: min(100%, 390px); border: 1px solid; border-radius: 12px; padding: .65rem .8rem; }
        .ll-bill-totals > div { display: flex; justify-content: space-between; gap: 1rem; padding: .34rem 0; font-size: .78rem; }
        .ll-bill-grand { border-top: 1px solid; margin-top: .28rem; padding-top: .6rem !important; font-size: .95rem !important; }
        .ll-invoice-history { max-height: 680px; }
        .ll-invoice-list { display: flex; flex-direction: column; gap: .65rem; overflow-y: auto; padding-right: 3px; }
        .ll-invoice-row { border: 1px solid; border-radius: 12px; padding: .8rem; }
        .ll-invoice-top { display: flex; align-items: flex-start; justify-content: space-between; gap: .7rem; }
        .ll-invoice-top small { display: block; margin-top: 3px; font-size: .67rem; }
        .ll-invoice-meta { display: flex; gap: .55rem; flex-wrap: wrap; margin: .65rem 0; font-size: .67rem; }
        .ll-invoice-meta span { padding: 3px 7px; border-radius: 999px; background: rgba(127,127,127,.09); }
        .ll-contact-switch { display: inline-flex; padding: 4px; border: 1px solid ${c.border}; background: ${c.inputBg}; border-radius: 999px; }
        .ll-contact-switch button { border: 0; background: transparent; color: ${c.textSoft}; border-radius: 999px; padding: 7px 12px; cursor: pointer; font-weight: 700; font-size: .74rem; }
        .ll-contact-switch button.active { background: ${c.green}; color: ${c.paper}; }
        .ll-mini-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; margin-bottom: 1rem; }
        .ll-mini-stats-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        .ll-mini-stats > div { border: 1px solid; border-radius: 13px; padding: .8rem; min-width: 0; }
        .ll-mini-stats span { display: block; font-size: .68rem; margin-bottom: .25rem; }
        .ll-mini-stats strong { display: block; font: 600 1rem 'IBM Plex Mono'; overflow-wrap: anywhere; }
        .ll-contacts-grid { display: grid; grid-template-columns: minmax(350px, .75fr) minmax(560px, 1.25fr); gap: 1rem; align-items: start; }
        .ll-contact-list-card { max-height: 700px; }
        .ll-contact-list { display: flex; flex-direction: column; gap: .65rem; overflow-y: auto; }
        .ll-contact-row { border: 1px solid; border-radius: 12px; padding: .8rem; }
        .ll-contact-top { display: flex; justify-content: space-between; gap: .75rem; }
        .ll-contact-top small { display: block; margin-top: 3px; font-size: .67rem; }
        .ll-contact-meta { display: flex; gap: .5rem; flex-wrap: wrap; margin: .65rem 0; font-size: .68rem; }
        .ll-payment-row { display: grid; grid-template-columns: 1fr 110px auto; gap: .5rem; padding: .65rem 0; border-top: 1px solid; }
        .ll-payment-row button { border: 0; border-radius: 9px; padding: 8px 10px; cursor: pointer; font-weight: 700; }
        .ll-project-footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; border-top: 1px solid ${c.border}; margin-top: 1.6rem; padding-top: 1rem; color: ${c.textSoft}; font-size: .72rem; }
        .ll-project-links { display: flex; gap: .55rem; flex-wrap: wrap; }
        .ll-project-links a { color: ${c.green}; background: ${c.greenBg}; border: 1px solid ${c.greenBorder}; border-radius: 999px; padding: 7px 11px; text-decoration: none; font-weight: 700; }
        .ll-project-links a:hover { filter: brightness(1.04); transform: translateY(-1px); }
        .ll-analytics-actions { display: flex; gap: .55rem; flex-wrap: wrap; }
        .ll-analytics-actions button { border: 1px solid; border-radius: 999px; padding: 8px 12px; cursor: pointer; font-size: .72rem; font-weight: 700; }
        .ll-analytics-filter { border: 1px solid; border-radius: 14px; padding: .75rem; margin-bottom: 1rem; display: flex; align-items: center; gap: .8rem; justify-content: space-between; flex-wrap: wrap; }
        .ll-preset-row { display: flex; gap: .4rem; flex-wrap: wrap; }
        .ll-preset-row button { border: 1px solid ${c.border}; background: ${c.inputBg}; color: ${c.textSoft}; border-radius: 999px; padding: 7px 11px; cursor: pointer; font-size: .7rem; }
        .ll-preset-row button.active { background: ${c.green}; color: ${c.paper}; border-color: ${c.green}; }
        .ll-custom-range { display: flex; gap: .5rem; align-items: flex-end; flex-wrap: wrap; }
        .ll-custom-range label { display: flex; flex-direction: column; gap: .2rem; font-size: .65rem; }
        .ll-custom-range input { border: 1px solid; border-radius: 8px; padding: 7px 8px; }
        .ll-custom-range button { border: 0; border-radius: 8px; padding: 8px 12px; cursor: pointer; font-weight: 700; }
        .ll-profit-hero { border-radius: 18px; padding: 1.15rem 1.3rem; margin-bottom: 1rem; display: grid; grid-template-columns: minmax(220px,.55fr) 1fr; gap: 1.2rem; align-items: center; box-shadow: 0 13px 28px rgba(0,0,0,.17); position: relative; overflow: hidden; }
        .ll-profit-hero:after { content: '₹'; position: absolute; right: 3%; top: -38px; font: 600 170px 'Fraunces'; opacity: .08; }
        .ll-profit-hero span, .ll-profit-hero small { display: block; opacity: .8; font-size: .7rem; }
        .ll-profit-hero strong { display: block; font: 600 2rem 'IBM Plex Mono'; margin: .2rem 0; }
        .ll-profit-hero p { margin: 0; font-size: .74rem; line-height: 1.55; max-width: 700px; opacity: .82; }
        .ll-analytics-kpis { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: .7rem; margin-bottom: 1rem; }
        .ll-analytics-kpis > div { border: 1px solid; border-radius: 14px; padding: .8rem; display: grid; grid-template-columns: 34px 1fr; column-gap: .55rem; min-width: 0; }
        .ll-analytics-icon { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; grid-row: span 2; font-weight: 800; }
        .ll-analytics-kpis small { font-size: .65rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ll-analytics-kpis strong { font: 600 .93rem 'IBM Plex Mono'; margin-top: .12rem; overflow-wrap: anywhere; }
        .ll-analytics-chart-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 1rem; margin-bottom: 1rem; }
        .ll-analytics-chart-grid h3 { font-family: 'Fraunces',serif; font-size: 1rem; margin: 0 0 .75rem; }
        .ll-analytics-chart { width: 100%; height: 270px; }
        .ll-analytics-table-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 1rem; align-items: start; }
        .ll-analytics-table-grid .ll-report-table { min-width: 430px; }
        .ll-analytics-table-grid td small { display: block; color: ${c.textSoft}; margin-top: 2px; font-size: .65rem; }
        .ll-profile-grid { display: grid; grid-template-columns: minmax(560px, 1.25fr) minmax(340px, .75fr); gap: 1rem; align-items: start; }
        .ll-logo-editor { display: flex; align-items: center; gap: .8rem; flex-wrap: wrap; }
        .ll-logo-preview { width: 76px; height: 76px; border: 1px dashed ${c.border}; border-radius: 16px; display: grid; place-items: center; overflow: hidden; background: ${c.inputBg}; color: ${c.textSoft}; font-size: .7rem; }
        .ll-logo-preview img { width: 100%; height: 100%; object-fit: contain; }
        .ll-upload-button { display: inline-flex; align-items: center; gap: .45rem; border: 1px solid ${c.border}; background: ${c.inputBg}; color: ${c.text}; border-radius: 10px; padding: 9px 12px; cursor: pointer; font-size: .74rem; font-weight: 700; }
        .ll-upload-button input { display: none; }
        .ll-profile-preview { border: 1px solid ${c.border}; border-radius: 16px; padding: 1rem; background: ${c.card}; position: sticky; top: 1rem; }
        .ll-paper-preview { background: #fffdf6; color: #292117; border: 1px solid #e2d4b9; border-radius: 12px; padding: 1rem; box-shadow: 0 12px 30px rgba(47,39,24,.1); }
        .ll-paper-head { display: flex; justify-content: space-between; gap: 1rem; padding-bottom: .8rem; border-bottom: 2px solid #2f6b45; }
        .ll-paper-brand { display: flex; gap: .65rem; align-items: flex-start; min-width: 0; }
        .ll-paper-brand img { width: 48px; height: 48px; object-fit: contain; border-radius: 9px; }
        .ll-paper-brand strong, .ll-paper-brand small { display: block; }
        .ll-paper-brand small { margin-top: 3px; white-space: pre-line; color: #6b5f45; font-size: .64rem; }
        .ll-paper-contact { text-align: right; font-size: .63rem; line-height: 1.55; color: #6b5f45; }
        .ll-paper-preview table { width: 100%; border-collapse: collapse; margin: 1rem 0; font-size: .68rem; }
        .ll-paper-preview th, .ll-paper-preview td { text-align: left; padding: 7px 4px; border-bottom: 1px solid #e7dcc6; }
        .ll-paper-preview th:last-child, .ll-paper-preview td:last-child { text-align: right; }
        .ll-paper-total { display: flex; justify-content: space-between; border-top: 2px solid #2f6b45; padding-top: .7rem; font: 600 .8rem 'IBM Plex Mono'; }
        .ll-paper-preview footer { text-align: center; color: #6b5f45; font-size: .62rem; margin-top: 1.1rem; }
        @media (max-width: 1100px) {
          .ll-landscape-grid { grid-template-columns: 1fr; }
          .ll-entry-scroll { max-height: none; }
          .ll-insights-grid { grid-template-columns: 1fr; }
          .ll-report-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .ll-commerce-grid, .ll-billing-grid, .ll-contacts-grid { grid-template-columns: 1fr; }
          .ll-commerce-table-card, .ll-invoice-history { max-height: none; }
          .ll-analytics-chart-grid { grid-template-columns: 1fr; }
          .ll-analytics-table-grid { grid-template-columns: 1fr; }
          .ll-profile-grid { grid-template-columns: 1fr; }
          .ll-profile-preview { position: static; }
        }
        @media (max-width: 700px) {
          .ll-page { padding: 0 !important; }
          .ll-book { border-radius: 0 !important; min-height: 100vh; }
          .ll-main { padding: 1.1rem !important; }
          .ll-stats { grid-template-columns: repeat(2, 1fr) !important; }
          .ll-header { border-radius: 12px; }
          .ll-header-time { display: none; }
          .ll-live { display: none; }
          .ll-account-email { display: none; }
          .ll-logo { width: 44px; height: 44px; flex-basis: 44px; }
          .ll-report-controls { width: 100%; }
          .ll-report-input { flex: 1; min-width: 150px; }
          .ll-commerce-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .ll-mini-stats-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .ll-form-row, .ll-form-row-3 { grid-template-columns: 1fr; }
          .ll-add-product-row { grid-template-columns: 1fr; }
          .ll-payment-row { grid-template-columns: 1fr; }
          .ll-profit-hero { grid-template-columns: 1fr; }
          .ll-analytics-kpis { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .ll-analytics-filter { align-items: stretch; }
          .ll-paper-head { flex-direction: column; }
          .ll-paper-contact { text-align: left; }
        }
      `}</style>

      <div className="ll-book" style={{ width: '100%', maxWidth: 1480, minHeight: 'calc(100vh - 2rem)', margin: '0 auto', display: 'flex', background: c.paper, borderRadius: 20, boxShadow: `0 1px 0 ${c.border}, 0 24px 65px rgba(0,0,0,0.22)`, overflow: 'hidden', border: `1px solid ${c.border}` }}>
        <div style={{ width: 12, background: 'linear-gradient(180deg, #173f35, #3f8869 52%, #f5b942)', flexShrink: 0 }} />

        <div className="ll-main" style={{ flex: 1, minWidth: 0, padding: '1.4rem 1.5rem 1.8rem' }}>
          <header className="ll-header" style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: '1.25rem' }}>
            <BrandLogo src={profile.logoDataUrl} />
            <div style={{ flex: 1 }}>
              <h1 style={{ fontFamily: language === 'ta' ? "'Noto Sans Tamil', sans-serif" : "'Fraunces', serif", fontSize: '1.7rem', fontWeight: 600, margin: 0, color: c.ink }}>{profile.shopName || t.appName}</h1>
              <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: c.textSoft }}>
                {t.today}: <span style={{ color: todayNet >= 0 ? c.green : c.red, fontWeight: 600 }}>{todayNet >= 0 ? '+' : '−'}{formatRupee(Math.abs(todayNet))}</span>
                {streak > 0 && <span> · {streak} {t.streak} 🔥</span>}
              </p>
            </div>
            <span className="ll-live"><i></i> {t.live}</span>
            <span className="ll-header-time" style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '.72rem', color: c.textSoft, textAlign: 'right' }}>
              {dateLabel}<br />{clock}
            </span>
            <button className="ll-btn ll-language" onClick={toggleLanguage} title={t.languageTitle} style={{ border: `1px solid ${c.border}`, background: c.inputBg, borderRadius: 999, height: 36, cursor: 'pointer', color: c.text }}>
              {t.language}
            </button>
            <button className="ll-btn" onClick={toggleTheme} title={t.theme} style={{ border: `1px solid ${c.border}`, background: 'transparent', borderRadius: 999, width: 36, height: 36, cursor: 'pointer', fontSize: 16, color: c.text }}>
              {dark ? '☀' : '☾'}
            </button>
            <div className="ll-account" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="ll-account-email" title={session.email} style={{ maxWidth: 155, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: c.textSoft, fontSize: '.72rem' }}>
                {session.name || session.email}
              </span>
              <button className="ll-btn" onClick={handleLogout} style={{ border: `1px solid ${c.border}`, background: c.inputBg, borderRadius: 999, height: 36, padding: '0 12px', cursor: 'pointer', color: c.text, fontSize: '.72rem', fontWeight: 600 }}>
                {t.logout}
              </button>
            </div>
          </header>

          <div className="ll-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: '1.25rem' }}>
            <div className="ll-stat" style={{ background: c.greenBg, border: `1px solid ${c.greenBorder}`, borderRadius: 12, padding: '0.9rem 0.8rem', color: c.green }}>
              <div style={{ fontSize: '0.72rem', fontFamily: "'IBM Plex Mono', monospace" }}>↗ {t.sales}</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace", color: c.green }}>{formatRupee(totalSales)}</div>
            </div>
            <div className="ll-stat" style={{ background: c.redBg, border: `1px solid ${c.redBorder}`, borderRadius: 12, padding: '0.9rem 0.8rem', color: c.red }}>
              <div style={{ fontSize: '0.72rem', fontFamily: "'IBM Plex Mono', monospace" }}>↘ {t.expenses}</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace", color: c.red }}>{formatRupee(totalExpenses)}</div>
            </div>
            <div className="ll-stat" style={{ background: isProfit ? c.greenBg : c.redBg, border: `1px solid ${isProfit ? c.greenBorder : c.redBorder}`, borderRadius: 12, padding: '0.9rem 0.8rem', color: isProfit ? c.green : c.red }}>
              <div style={{ fontSize: '0.72rem', color: c.textSoft, fontFamily: "'IBM Plex Mono', monospace" }}>{isProfit ? t.netProfit : t.netLoss}</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace", color: isProfit ? c.green : c.red }}>{formatRupee(Math.abs(netProfit))}</div>
            </div>
            <div className="ll-stat" style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: 12, padding: '0.9rem 0.8rem', color: c.ink }}>
              <div style={{ fontSize: '0.72rem', color: c.textSoft, fontFamily: "'IBM Plex Mono', monospace" }}>{t.profitMargin}</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace" }}>{profitMargin}%</div>
            </div>
          </div>

          <div className="ll-goal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <div style={{ font: "500 .68rem 'IBM Plex Mono'", opacity: .75, letterSpacing: '.08em' }}>{t.target}</div>
                <div style={{ fontFamily: language === 'ta' ? "'Noto Sans Tamil', sans-serif" : "'Fraunces', serif", fontSize: '1.15rem', marginTop: 3 }}>{formatRupee(todaySales)} {t.of} {formatRupee(dailyTarget)}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ font: "600 1.25rem 'IBM Plex Mono'" }}>{goalProgress}%</span>
                <input aria-label="Daily sales target" type="number" min="1" value={dailyTarget}
                  onChange={(e) => {
                    const value = Math.max(1, Number(e.target.value) || 1);
                    setDailyTarget(value);
                    try { localStorage.setItem(TARGET_KEY, String(value)); } catch {}
                  }}
                  style={{ width: 86, padding: '6px 8px', border: '1px solid rgba(255,255,255,.3)', borderRadius: 8, background: 'rgba(255,255,255,.12)', color: 'inherit', fontSize: '.75rem' }} />
              </div>
            </div>
            <div className="ll-goal-track"><div className="ll-goal-fill" style={{ width: `${goalProgress}%` }} /></div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <button className={`ll-tab ${tab === 'ledger' ? 'active' : ''}`} onClick={() => setTab('ledger')}>{t.ledger}</button>
            <button className={`ll-tab ${tab === 'inventory' ? 'active' : ''}`} onClick={() => setTab('inventory')}>{t.inventory}</button>
            <button className={`ll-tab ${tab === 'billing' ? 'active' : ''}`} onClick={() => setTab('billing')}>{t.billing}</button>
            <button className={`ll-tab ${tab === 'contacts' ? 'active' : ''}`} onClick={() => setTab('contacts')}>{t.contacts}</button>
            <button className={`ll-tab ${tab === 'purchases' ? 'active' : ''}`} onClick={() => setTab('purchases')}>{t.purchases}</button>
            <button className={`ll-tab ${tab === 'insights' ? 'active' : ''}`} onClick={() => setTab('insights')}>{t.insights}</button>
            <button className={`ll-tab ${tab === 'reports' ? 'active' : ''}`} onClick={() => setTab('reports')}>{t.reports}</button>
            <button className={`ll-tab ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>⚙ {t.settings}</button>
            <div style={{ flex: 1 }} />
            <button className="ll-tab" onClick={exportCsv}>{t.export}</button>
          </div>

          {tab === 'ledger' ? (
            <div className="ll-landscape-grid">
              <div>
              <form className="ll-form" onSubmit={handleSubmit} style={{ background: `linear-gradient(135deg, ${c.card}, ${c.inputBg})`, border: `1px solid ${c.border}`, borderRadius: 8, padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: '1.5rem' }}>
                {editingId && (
                  <div style={{ fontSize: '0.78rem', color: c.textSoft, display: 'flex', justifyContent: 'space-between' }}>
                    <span>{t.editing}</span>
                    <span style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={resetForm}>{t.cancel}</span>
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="ll-btn" onClick={() => setType('sale')}
                    style={{ flex: 1, padding: 10, borderRadius: 6, border: `1px solid ${c.border}`, cursor: 'pointer', fontSize: '0.85rem', background: type === 'sale' ? c.green : c.paper, color: type === 'sale' ? c.paper : c.text, borderColor: type === 'sale' ? c.green : c.border }}>
                    {t.moneyIn}
                  </button>
                  <button type="button" className="ll-btn" onClick={() => setType('expense')}
                    style={{ flex: 1, padding: 10, borderRadius: 6, border: `1px solid ${c.border}`, cursor: 'pointer', fontSize: '0.85rem', background: type === 'expense' ? c.red : c.paper, color: type === 'expense' ? c.paper : c.text, borderColor: type === 'expense' ? c.red : c.border }}>
                    {t.moneyOut}
                  </button>
                </div>

                <div className="ll-quick">
                  <span style={{ fontSize: '.72rem', color: c.textSoft, alignSelf: 'center' }}>{t.quickAmount}</span>
                  {[100, 500, 1000, 2000].map((value) => (
                    <button type="button" key={value} onClick={() => setAmount(String(value))}>+₹{value}</button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="number" placeholder={t.amount} value={amount} onChange={(e) => setAmount(e.target.value)} min="0" step="0.01"
                    style={{ flex: 1, padding: 10, borderRadius: 6, border: `1px solid ${c.border}`, background: c.inputBg, fontSize: '0.9rem', color: c.text, width: '100%' }} />
                  {type === 'sale' ? (
                    <select value={method} onChange={(e) => setMethod(e.target.value)}
                      style={{ flex: 1, padding: 10, borderRadius: 6, border: `1px solid ${c.border}`, background: c.inputBg, fontSize: '0.9rem', color: c.text, width: '100%' }}>
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{t.payment[m]}</option>)}
                    </select>
                  ) : (
                    <select value={category} onChange={(e) => setCategory(e.target.value)}
                      style={{ flex: 1, padding: 10, borderRadius: 6, border: `1px solid ${c.border}`, background: c.inputBg, fontSize: '0.9rem', color: c.text, width: '100%' }}>
                      {EXPENSE_CATEGORIES.map((cc) => <option key={cc} value={cc}>{t.category[cc]}</option>)}
                    </select>
                  )}
                </div>

                <input type="text" placeholder={t.note} value={note} onChange={(e) => setNote(e.target.value)}
                  style={{ padding: 10, borderRadius: 6, border: `1px solid ${c.border}`, background: c.inputBg, fontSize: '0.9rem', color: c.text, width: '100%' }} />

                {formError && <p style={{ color: c.red, fontSize: '0.82rem', margin: 0 }}>{formError}</p>}

                <button type="submit" className="ll-btn" style={{ padding: 11, borderRadius: 6, border: 'none', background: c.ink, color: c.paper, fontSize: '0.9rem', cursor: 'pointer', fontWeight: 500 }}>
                  {editingId ? t.update : t.add}
                </button>
              </form>
              </div>

              <section className="ll-entry-panel">
              {saveError && <p style={{ color: c.red, fontSize: '0.82rem' }}>{saveError}</p>}

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
                <input type="text" placeholder={t.search} value={search} onChange={(e) => setSearch(e.target.value)}
                  style={{ flex: '1 1 180px', padding: 8, borderRadius: 6, border: `1px solid ${c.border}`, background: c.inputBg, fontSize: '0.82rem', color: c.text }} />
                {['all', 'sale', 'expense'].map((f) => (
                  <button key={f} className={`ll-chip ${filterType === f ? 'active' : ''}`} onClick={() => setFilterType(f)}>
                    {f === 'all' ? t.all : f === 'sale' ? t.sales : t.expenses}
                  </button>
                ))}
                {['all', 'today', '7d', '30d'].map((r) => (
                  <button key={r} className={`ll-chip ${range === r ? 'active' : ''}`} onClick={() => setRange(r)}>
                    {r === 'all' ? t.anyTime : r === 'today' ? t.todayFilter : r === '7d' ? t.sevenDays : t.thirtyDays}
                  </button>
                ))}
              </div>

              <h2 style={{ fontFamily: language === 'ta' ? "'Noto Sans Tamil', sans-serif" : "'Fraunces', serif", fontSize: '1.05rem', fontWeight: 600, margin: '0 0 0.75rem', color: c.ink }}>
                {t.entries} {filtered.length !== entries.length && <span style={{ fontSize: '0.75rem', color: c.textSoft, fontWeight: 400 }}>({filtered.length} {t.of} {entries.length})</span>}
              </h2>

              <div className="ll-entry-scroll">
              {loading ? (
                <p style={{ color: c.textSoft, textAlign: 'center', padding: '1.75rem 0', fontSize: '0.9rem' }}>{t.opening}</p>
              ) : filtered.length === 0 ? (
                <p style={{ color: c.textSoft, textAlign: 'center', padding: '1.75rem 0', fontSize: '0.9rem' }}>
                  {entries.length === 0 ? t.noEntries : t.noMatch}
                </p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {filtered.map((t) => (
                    <li key={t.id} className="ll-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 4px', borderBottom: `1px solid ${c.border}` }}>
                      <div onClick={() => { if (!t.source || t.source === 'manual') startEdit(t); }} style={{ display: 'flex', flexDirection: 'column', gap: 3, cursor: !t.source || t.source === 'manual' ? 'pointer' : 'default' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 600, width: 'fit-content', padding: '2px 8px', borderRadius: 999, fontFamily: "'IBM Plex Mono', monospace", background: t.type === 'sale' ? c.greenBg : c.redBg, color: t.type === 'sale' ? c.green : c.red }}>
                          {t.type === 'sale' ? COPY[language].payment[t.method] : COPY[language].category[t.category]}
                        </span>
                        <span style={{ fontSize: '0.85rem', color: c.text }}>{t.note || '—'}</span>
                        <span style={{ fontSize: '0.72rem', color: c.textSoft, fontFamily: "'IBM Plex Mono', monospace" }}>{formatDate(t.date, language)}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.95rem', color: t.type === 'sale' ? c.green : c.red }}>
                          {t.type === 'sale' ? '+' : '−'}{formatRupee(t.amount)}
                        </span>
                        {(!t.source || t.source === 'manual') && <button className="ll-del" onClick={() => handleDelete(t.id)} aria-label="Delete entry" style={{ border: 'none', background: 'transparent', fontSize: '1.2rem', color: c.textSoft, cursor: 'pointer', lineHeight: 1 }}>×</button>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              </div>
              </section>
            </div>
          ) : tab === 'inventory' ? (
            <InventoryPanel colors={c} language={language} notify={showToast} />
          ) : tab === 'billing' ? (
            <BillingPanel key={profile.defaultTaxRate} colors={c} language={language} notify={showToast} onLedgerChanged={refreshLedger} profile={profile} />
          ) : tab === 'contacts' ? (
            <ContactsPanel colors={c} language={language} notify={showToast} onLedgerChanged={refreshLedger} />
          ) : tab === 'purchases' ? (
            <PurchasesPanel colors={c} language={language} notify={showToast} onLedgerChanged={refreshLedger} />
          ) : tab === 'insights' ? (
            <AdvancedDashboard colors={c} language={language} />
          ) : tab === 'settings' ? (
            <ProfilePanel key={`${profile.id || 'profile'}-${profile.updatedAt || ''}`} colors={c} language={language} profile={profile} onProfileChange={setProfile} notify={showToast} />
          ) : (
            <section className="ll-report">
              <div className="ll-report-head">
                <div>
                  <h2 style={{ fontFamily: language === 'ta' ? "'Noto Sans Tamil', sans-serif" : "'Fraunces', serif", fontSize: '1.2rem', fontWeight: 600, margin: '0 0 .25rem', color: c.ink }}>
                    {t.reportTitle}
                  </h2>
                  <p style={{ margin: 0, color: c.textSoft, fontSize: '.8rem' }}>
                    {t.selectedPeriod}: {periodLabel(reportMode, reportMode === 'daily' ? reportDate : reportMonth, language)}
                  </p>
                </div>

                <div className="ll-report-controls">
                  <button className={`ll-chip ${reportMode === 'daily' ? 'active' : ''}`} onClick={() => setReportMode('daily')}>
                    {t.dailyReport}
                  </button>
                  <button className={`ll-chip ${reportMode === 'monthly' ? 'active' : ''}`} onClick={() => setReportMode('monthly')}>
                    {t.monthlyReport}
                  </button>
                  {reportMode === 'daily' ? (
                    <input className="ll-report-input" aria-label={t.chooseDate} title={t.chooseDate} type="date" value={reportDate} onChange={(event) => setReportDate(event.target.value)} />
                  ) : (
                    <input className="ll-report-input" aria-label={t.chooseMonth} title={t.chooseMonth} type="month" value={reportMonth} onChange={(event) => setReportMonth(event.target.value)} />
                  )}
                  <button className="ll-tab" onClick={exportReportCsv} disabled={reportEntries.length === 0} style={{ opacity: reportEntries.length === 0 ? .5 : 1, cursor: reportEntries.length === 0 ? 'not-allowed' : 'pointer' }}>
                    {t.downloadReport}
                  </button>
                </div>
              </div>

              <div className="ll-report-stats">
                <div className="ll-report-stat">
                  <span>↗ {t.sales}</span>
                  <strong style={{ color: c.green }}>{formatRupee(reportTotals.sales)}</strong>
                </div>
                <div className="ll-report-stat">
                  <span>↘ {t.expenses}</span>
                  <strong style={{ color: c.red }}>{formatRupee(reportTotals.expenses)}</strong>
                </div>
                <div className="ll-report-stat">
                  <span>{reportTotals.net >= 0 ? t.netProfit : t.netLoss}</span>
                  <strong style={{ color: reportTotals.net >= 0 ? c.green : c.red }}>{formatRupee(Math.abs(reportTotals.net))}</strong>
                </div>
                <div className="ll-report-stat">
                  <span>{t.transactions}</span>
                  <strong style={{ color: c.ink }}>{reportTotals.count}</strong>
                </div>
              </div>

              <h3 style={{ fontFamily: language === 'ta' ? "'Noto Sans Tamil', sans-serif" : "'Fraunces', serif", fontSize: '1rem', margin: '1.1rem 0 .7rem', color: c.ink }}>
                {reportMode === 'daily' ? t.dailySummary : t.monthlySummary}
              </h3>

              {reportEntries.length === 0 ? (
                <div style={{ padding: '2.2rem 1rem', textAlign: 'center', color: c.textSoft, border: `1px dashed ${c.border}`, borderRadius: 12 }}>
                  <div style={{ fontSize: '1.7rem', marginBottom: 6 }}>📊</div>
                  {t.noReportData}
                </div>
              ) : reportMode === 'daily' ? (
                <div className="ll-report-table-wrap">
                  <table className="ll-report-table">
                    <thead>
                      <tr><th>{t.date}</th><th>{t.entries}</th><th>{t.note}</th><th>{t.amount}</th></tr>
                    </thead>
                    <tbody>
                      {reportEntries.map((entry) => (
                        <tr key={entry.id}>
                          <td>{formatDate(entry.date, language)}</td>
                          <td>{entry.type === 'sale' ? t.sales : t.expenses} · {entry.type === 'sale' ? t.payment[entry.method] : t.category[entry.category]}</td>
                          <td>{entry.note || '—'}</td>
                          <td style={{ color: entry.type === 'sale' ? c.green : c.red, fontWeight: 600 }}>{entry.type === 'sale' ? '+' : '−'}{formatRupee(entry.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="ll-report-table-wrap">
                  <table className="ll-report-table">
                    <thead>
                      <tr><th>{t.date}</th><th>{t.sales}</th><th>{t.expenses}</th><th>{t.net}</th><th>{t.transactions}</th></tr>
                    </thead>
                    <tbody>
                      {monthlyRows.map((row) => (
                        <tr key={row.key}>
                          <td>{dayLabel(row.key, language)}</td>
                          <td style={{ color: c.green, fontWeight: 600 }}>{formatRupee(row.sales)}</td>
                          <td style={{ color: c.red, fontWeight: 600 }}>{formatRupee(row.expenses)}</td>
                          <td style={{ color: row.net >= 0 ? c.green : c.red, fontWeight: 600 }}>{row.net >= 0 ? '+' : '−'}{formatRupee(Math.abs(row.net))}</td>
                          <td>{row.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
          <footer className="ll-project-footer">
            <span>{t.projectLinks} · Shop Ledger © 2026</span>
            <div className="ll-project-links">
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">⌘ {t.sourceCode} ↗</a>
              <a href={DEPLOYMENT_URL} target="_blank" rel="noreferrer">● {t.liveDeployment} ↗</a>
            </div>
          </footer>
        </div>
      </div>

      {toast && (
        <div className="ll-toast" style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: c.ink, color: c.paper, padding: '10px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 14, fontSize: '0.85rem', boxShadow: '0 8px 20px rgba(0,0,0,0.3)', zIndex: 50 }}>
          <span>{toast.message}</span>
          {toast.action && (
            <button onClick={() => { toast.action.run(); setToast(null); }} style={{ background: 'transparent', border: 'none', color: c.paper, textDecoration: 'underline', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const colorsLight = {
  page: '#e9e2cf', paper: '#fbf6e9', card: '#f4ead2', inputBg: '#fffdf6',
  ink: '#241f16', text: '#2c261c', textSoft: '#6b5f45', placeholder: '#a89a7c',
  border: '#d8c9ad', marginBg: 'linear-gradient(#f9f2e0, #f4ead2)',
  green: '#2f6b45', greenBg: '#e2efd7', greenBorder: '#bcd9a4',
  red: '#8a2e2e', redBg: '#f4dcd6', redBorder: '#e6bcae', accentSoft: '#f4ead2'
};
const colorsDark = {
  page: '#151310', paper: '#211c15', card: '#2a2419', inputBg: '#211c15',
  ink: '#f0e6cf', text: '#e9dfc8', textSoft: '#a89a7c', placeholder: '#6b5f45',
  border: '#3d3524', marginBg: 'linear-gradient(#2a2419, #211c15)',
  green: '#7cc794', greenBg: '#28352a', greenBorder: '#3d5c44',
  red: '#e08a8a', redBg: '#3a2624', redBorder: '#5c3d3a', accentSoft: '#3d3524'
};
