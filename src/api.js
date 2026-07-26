const jsonHeaders = { 'Content-Type': 'application/json' }

async function request(url, options = {}) {
  const res = await fetch(url, { credentials: 'include', ...options })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || 'İstek başarısız')
  }
  return data
}

export const api = {
  getProducts: () => request('/api/products'),
  getSettings: () => request('/api/settings'),
  login: (password) =>
    request('/api/auth/login', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ password }),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  adminProducts: () => request('/api/admin/products'),
  createProduct: (body) =>
    request('/api/admin/products', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(body),
    }),
  updateProduct: (id, body) =>
    request(`/api/admin/products/${id}`, {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(body),
    }),
  deleteProduct: (id) =>
    request(`/api/admin/products/${id}`, { method: 'DELETE' }),
  adminSettings: () => request('/api/admin/settings'),
  updateSettings: (body) =>
    request('/api/admin/settings', {
      method: 'PUT',
      headers: jsonHeaders,
      body: JSON.stringify(body),
    }),
  upload: async (file) => {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      credentials: 'include',
      body: form,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Yükleme hatası')
    return data
  },
}

export function formatPrice(price) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(Number(price) || 0)
}

export function waLink(phone, text = '') {
  const n = String(phone || '').replace(/\D/g, '')
  if (!n) return '#'
  const q = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${n}${q}`
}

export function telLink(phone) {
  const n = String(phone || '').replace(/\D/g, '')
  return n ? `tel:+${n}` : '#'
}
