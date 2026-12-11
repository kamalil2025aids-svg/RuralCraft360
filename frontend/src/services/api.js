const RAW_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_ORIGIN = RAW_BASE;
const API_BASE = RAW_BASE ? `${RAW_BASE}/api` : '/api';

export function resolveAssetUrl(url) {
  if (!url) return '';
  if (url.startsWith('/uploads/') && API_ORIGIN) {
    return `${API_ORIGIN}${url}`;
  }
  return url;
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('rural_erp_token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const err = new Error(data?.message || 'Request failed');
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}
