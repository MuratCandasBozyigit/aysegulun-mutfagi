import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, formatPrice } from '../api'

const emptyForm = {
  name: '',
  description: '',
  price: '',
  unit: 'adet',
  image: '',
  active: true,
  order: 1,
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false)
  const [checking, setChecking] = useState(true)
  const [password, setPassword] = useState('')
  const [tab, setTab] = useState('products')
  const [products, setProducts] = useState([])
  const [settings, setSettings] = useState({ qrImage: '', phones: { whatsapp: '', call: '' } })
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    const [p, s] = await Promise.all([api.adminProducts(), api.adminSettings()])
    setProducts(p)
    setSettings(s)
  }

  useEffect(() => {
    api
      .me()
      .then(async () => {
        setAuthed(true)
        await refresh()
      })
      .catch(() => setAuthed(false))
      .finally(() => setChecking(false))
  }, [])

  async function handleLogin(e) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      await api.login(password)
      setAuthed(true)
      await refresh()
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    await api.logout()
    setAuthed(false)
  }

  function startEdit(p) {
    setEditingId(p.id)
    setForm({
      name: p.name,
      description: p.description || '',
      price: p.price,
      unit: p.unit || 'adet',
      image: p.image || '',
      active: p.active,
      order: p.order,
    })
    setTab('products')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setEditingId(null)
    setForm({ ...emptyForm, order: products.length + 1 })
  }

  async function uploadImage(file, target) {
    if (!file) return
    setBusy(true)
    setErr('')
    try {
      const { url } = await api.upload(file)
      if (target === 'product') {
        setForm((f) => ({ ...f, image: url }))
      } else {
        const next = { ...settings, qrImage: url }
        setSettings(next)
        await api.updateSettings({ qrImage: url })
        setMsg('QR güncellendi')
      }
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusy(false)
    }
  }

  async function saveProduct(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    setMsg('')
    try {
      const body = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        unit: form.unit || 'adet',
        image: form.image,
        active: Boolean(form.active),
        order: Number(form.order),
      }
      if (editingId) {
        await api.updateProduct(editingId, body)
        setMsg('Ürün güncellendi')
      } else {
        await api.createProduct(body)
        setMsg('Ürün eklendi')
      }
      resetForm()
      await refresh()
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeProduct(id) {
    if (!confirm('Bu ürün silinsin mi?')) return
    setBusy(true)
    try {
      await api.deleteProduct(id)
      setMsg('Ürün silindi')
      if (editingId === id) resetForm()
      await refresh()
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusy(false)
    }
  }

  async function saveSettings(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      const next = await api.updateSettings({
        qrImage: settings.qrImage,
        phones: settings.phones,
      })
      setSettings(next)
      setMsg('Ayarlar kaydedildi')
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setBusy(false)
    }
  }

  if (checking) {
    return (
      <div className="login-wrap">
        <div className="admin-card">Kontrol ediliyor…</div>
      </div>
    )
  }

  if (!authed) {
    return (
      <div className="login-wrap">
        <form className="admin-card" onSubmit={handleLogin}>
          <h1>Admin giriş</h1>
          <p style={{ color: 'var(--muted)', marginTop: 0 }}>Ayşegül'ün Mutfağı yönetim paneli</p>
          <div className="form-grid">
            <label>
              Şifre
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
              />
            </label>
            {err ? <div className="msg error">{err}</div> : null}
            <button className="btn" type="submit" disabled={busy}>
              Giriş yap
            </button>
            <Link className="btn btn-ghost" to="/">
              Siteye dön
            </Link>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="admin-shell">
      <div className="container">
        <div className="admin-top">
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', margin: 0 }}>Admin panel</h1>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--muted)' }}>Ürünler, QR ve numaralar</p>
          </div>
          <div className="nav-actions">
            <Link className="btn btn-ghost" to="/">
              Siteyi gör
            </Link>
            <button className="btn btn-danger" type="button" onClick={handleLogout}>
              Çıkış
            </button>
          </div>
        </div>

        <div className="tabs">
          <button className={`tab ${tab === 'products' ? 'active' : ''}`} type="button" onClick={() => setTab('products')}>
            Ürünler
          </button>
          <button className={`tab ${tab === 'settings' ? 'active' : ''}`} type="button" onClick={() => setTab('settings')}>
            QR & Numaralar
          </button>
        </div>

        {msg ? <div className="msg">{msg}</div> : null}
        {err ? <div className="msg error">{err}</div> : null}

        {tab === 'products' ? (
          <div className="admin-card" style={{ display: 'grid', gap: '1.5rem' }}>
            <form className="form-grid" onSubmit={saveProduct}>
              <h2>{editingId ? 'Ürün düzenle' : 'Yeni ürün'}</h2>
              <div className="form-grid two">
                <label>
                  İsim
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Fiyat (₺)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </label>
              </div>
              <label>
                Birim
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  style={{
                    width: '100%',
                    border: '1px solid var(--line)',
                    background: 'rgba(0, 0, 0, 0.22)',
                    color: 'var(--ink)',
                    borderRadius: '12px',
                    padding: '0.7rem 0.8rem',
                  }}
                >
                  <option value="adet">adet</option>
                  <option value="kg">kg</option>
                  <option value="borcam">borcam</option>
                </select>
              </label>
              <label>
                Açıklama
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>
              <div className="form-grid two">
                <label>
                  Sıra
                  <input
                    type="number"
                    value={form.order}
                    onChange={(e) => setForm({ ...form, order: e.target.value })}
                  />
                </label>
                <label className="checkbox-row" style={{ alignSelf: 'end', paddingBottom: '0.7rem' }}>
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  />
                  Aktif (sitede görünsün)
                </label>
              </div>
              <label>
                Resim
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadImage(e.target.files?.[0], 'product')}
                />
              </label>
              {form.image ? <img className="thumb" src={form.image} alt="" /> : null}
              <div className="row-actions">
                <button className="btn" type="submit" disabled={busy}>
                  {editingId ? 'Kaydet' : 'Ekle'}
                </button>
                {editingId ? (
                  <button className="btn btn-ghost" type="button" onClick={resetForm}>
                    Vazgeç
                  </button>
                ) : null}
              </div>
            </form>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Görsel</th>
                    <th>Ürün</th>
                    <th>Fiyat</th>
                    <th>Sıra</th>
                    <th>Durum</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.image ? <img className="thumb" src={p.image} alt="" /> : '—'}</td>
                      <td>
                        <strong>{p.name}</strong>
                        <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{p.description}</div>
                      </td>
                      <td>
                        {formatPrice(p.price)} / {p.unit || 'adet'}
                      </td>
                      <td>{p.order}</td>
                      <td>{p.active ? 'Aktif' : 'Pasif'}</td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-ghost" type="button" onClick={() => startEdit(p)}>
                            Düzenle
                          </button>
                          <button className="btn btn-danger" type="button" onClick={() => removeProduct(p.id)}>
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {products.length === 0 ? <p className="empty">Henüz ürün yok.</p> : null}
            </div>
          </div>
        ) : (
          <form className="admin-card form-grid" onSubmit={saveSettings}>
            <h2>QR & numaralar</h2>
            <label>
              WhatsApp numarası (ülke kodu ile, örn. 90555…)
              <input
                value={settings.phones?.whatsapp || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    phones: { ...settings.phones, whatsapp: e.target.value },
                  })
                }
              />
            </label>
            <label>
              Arama numarası
              <input
                value={settings.phones?.call || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    phones: { ...settings.phones, call: e.target.value },
                  })
                }
              />
            </label>
            <label>
              QR kod görseli
              <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0], 'qr')} />
            </label>
            {settings.qrImage ? (
              <div className="qr-wrap" style={{ maxWidth: 240 }}>
                <img src={settings.qrImage} alt="QR" />
              </div>
            ) : null}
            <button className="btn" type="submit" disabled={busy}>
              Ayarları kaydet
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
