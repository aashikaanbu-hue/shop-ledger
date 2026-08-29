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
