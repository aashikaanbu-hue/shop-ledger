const TOKEN_KEY = 'shop-ledger:access-token';
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://shop-ledger-4e08.onrender.com/api';

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function saveToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const body = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) saveToken(null);
    throw new Error(body?.error || 'Could not reach the server.');
  }
  return body;
}

export async function registerUser(details) {
  const result = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(details),
  });
  saveToken(result.token);
  return result.user;
}

export async function loginUser(details) {
  const result = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(details),
  });
  saveToken(result.token);
  return result.user;
}

export async function currentUser() {
  const result = await apiRequest('/auth/me');
  return result.user;
}

export async function requestPasswordReset(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token, password) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
}

export function logoutUser() {
  saveToken(null);
}

export async function getShopProfile() {
  const result = await apiRequest('/profile');
  return result.profile;
}

export async function updateShopProfile(profile) {
  const result = await apiRequest('/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
  return result.profile;
}

export async function listProducts() {
  const result = await apiRequest('/products');
  return result.products || [];
}

export async function createProduct(product) {
  const result = await apiRequest('/products', {
    method: 'POST',
    body: JSON.stringify(product),
  });
  return result.product;
}

export async function updateProduct(id, product) {
  const result = await apiRequest(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(product),
  });
  return result.product;
}

export async function deleteProduct(id) {
  await apiRequest(`/products/${id}`, { method: 'DELETE' });
}

export async function listInvoices() {
  const result = await apiRequest('/invoices');
  return result.invoices || [];
}

export async function createInvoice(invoice) {
  return apiRequest('/invoices', {
    method: 'POST',
    body: JSON.stringify(invoice),
  });
}

export async function cancelInvoice(id) {
  await apiRequest(`/invoices/${id}`, { method: 'DELETE' });
}

export async function listCustomers() {
  const result = await apiRequest('/customers');
  return result.customers || [];
}

export async function createCustomer(customer) {
  const result = await apiRequest('/customers', {
    method: 'POST', body: JSON.stringify(customer),
  });
  return result.customer;
}

export async function updateCustomer(id, customer) {
  const result = await apiRequest(`/customers/${id}`, {
    method: 'PATCH', body: JSON.stringify(customer),
  });
  return result.customer;
}

export async function deleteCustomer(id) {
  await apiRequest(`/customers/${id}`, { method: 'DELETE' });
}

export async function recordCustomerPayment(id, payment) {
  const result = await apiRequest(`/customers/${id}/payment`, {
    method: 'POST', body: JSON.stringify(payment),
  });
  return result.customer;
}

export async function listSuppliers() {
  const result = await apiRequest('/suppliers');
  return result.suppliers || [];
}

export async function createSupplier(supplier) {
  const result = await apiRequest('/suppliers', {
    method: 'POST', body: JSON.stringify(supplier),
  });
  return result.supplier;
}

export async function updateSupplier(id, supplier) {
  const result = await apiRequest(`/suppliers/${id}`, {
    method: 'PATCH', body: JSON.stringify(supplier),
  });
  return result.supplier;
}

export async function deleteSupplier(id) {
  await apiRequest(`/suppliers/${id}`, { method: 'DELETE' });
}

export async function recordSupplierPayment(id, payment) {
  const result = await apiRequest(`/suppliers/${id}/payment`, {
    method: 'POST', body: JSON.stringify(payment),
  });
  return result.supplier;
}

export async function listPurchases() {
  const result = await apiRequest('/purchases');
  return result.purchases || [];
}

export async function createPurchase(purchase) {
  const result = await apiRequest('/purchases', {
    method: 'POST', body: JSON.stringify(purchase),
  });
  return result.purchase;
}

export async function cancelPurchase(id) {
  await apiRequest(`/purchases/${id}`, { method: 'DELETE' });
}

export async function loadAnalytics(from, to) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiRequest(`/analytics?${params.toString()}`);
}
