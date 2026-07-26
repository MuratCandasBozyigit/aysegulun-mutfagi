import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, formatPrice, waLink, telLink } from '../api'

export default function HomePage() {
  const [products, setProducts] = useState([])
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.getProducts(), api.getSettings()])
      .then(([p, s]) => {
        setProducts(p)
        setSettings(s)
      })
      .catch((e) => setError(e.message))
  }, [])

  const wa = settings?.phones?.whatsapp
  const call = settings?.phones?.call

  return (
    <>
      <header className="site-header">
        <div className="container inner">
          <div className="brand">
            Ayşegül<span>'ün</span> Mutfağı
          </div>
          <div className="nav-actions">
            <a className="btn btn-ghost" href="#menu">
              Menü
            </a>
            {wa ? (
              <a className="btn" href={waLink(wa, 'Merhaba, sipariş vermek istiyorum.')} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-copy">
            <div className="eyebrow">Talas / Kayseri</div>
            <h1>Ayşegül'ün Mutfağı</h1>
            <p>
              Siparişle ev yemekleri: mantı, içli köfte, su böreği, yaprak sarma ve tatlılar.
              Fiyat ve sipariş için yazın.
            </p>
            <div className="hero-ctas">
              <a className="btn" href="#menu">
                Ürünlere bak
              </a>
              {call ? (
                <a className="btn btn-ghost" href={telLink(call)}>
                  Ara
                </a>
              ) : null}
            </div>
          </div>
        </section>

        <section className="section" id="menu">
          <div className="container">
            <div className="section-head">
              <div>
                <h2>Menü</h2>
                <p>Güncel ürünler ve fiyatlar</p>
              </div>
            </div>

            {error ? <div className="msg error">{error}</div> : null}

            {!error && products.length === 0 ? (
              <p className="empty">Henüz aktif ürün yok.</p>
            ) : (
              <div className="product-grid">
                {products.map((p, i) => (
                  <article className="product-card" key={p.id} style={{ animationDelay: `${i * 0.06}s` }}>
                    <div className="product-media">
                      {p.image ? <img src={p.image} alt={p.name} /> : <span>Görsel yakında</span>}
                    </div>
                    <div className="product-body">
                      <h3>{p.name}</h3>
                      <p>{p.description || 'Ev yapımı, siparişle hazırlanır.'}</p>
                      <div className="price">{formatPrice(p.price)}</div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="section" id="iletisim">
          <div className="container contact-block">
            <div>
              <h2>Sipariş & iletişim</h2>
              <p>
                WhatsApp veya telefon ile ulaşın. QR kodu okutarak da hızlıca yazabilirsiniz.
              </p>
              <div className="hero-ctas">
                {wa ? (
                  <a className="btn" href={waLink(wa, 'Merhaba, sipariş vermek istiyorum.')} target="_blank" rel="noreferrer">
                    WhatsApp sipariş
                  </a>
                ) : null}
                {call ? (
                  <a className="btn btn-ghost" href={telLink(call)}>
                    {call.replace(/(\d{2})(\d{3})(\d{3})(\d{2})(\d{2})/, '+$1 $2 $3 $4 $5')}
                  </a>
                ) : null}
              </div>
            </div>
            <div className="qr-wrap">
              {settings?.qrImage ? (
                <img src={settings.qrImage} alt="Sipariş QR kodu" />
              ) : (
                <span>QR kod admin panelinden yüklenecek</span>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <span>© {new Date().getFullYear()} Ayşegül'ün Mutfağı</span>
          <Link to="/admin">Admin</Link>
        </div>
      </footer>
    </>
  )
}
