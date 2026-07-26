import { useEffect, useState } from 'react'
import { api, formatPrice, waLink, telLink } from '../api'

function IconWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="fab-icon">
      <path
        fill="currentColor"
        d="M17.47 14.38c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.48-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z"
      />
      <path
        fill="currentColor"
        d="M12.04 2C6.58 2 2.15 6.43 2.15 11.89c0 1.75.46 3.45 1.32 4.95L2 22l5.3-1.39c1.45.79 3.08 1.21 4.74 1.21h.01c5.46 0 9.89-4.43 9.89-9.89C21.94 6.43 17.5 2 12.04 2zm0 18.07h-.01c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.15.82.84-3.07-.2-.32a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.28-8.25 8.28z"
      />
    </svg>
  )
}

function IconPhone() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="fab-icon">
      <path
        fill="currentColor"
        d="M6.62 10.79a15.15 15.15 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.4 21 3 13.6 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z"
      />
    </svg>
  )
}

async function shareQr(qrImage) {
  const title = "Ayşegül'ün Mutfağı"
  const text = 'Sipariş için QR / iletişim'
  const url = window.location.origin + '/#iletisim'

  try {
    if (qrImage && navigator.share && navigator.canShare) {
      const res = await fetch(qrImage)
      const blob = await res.blob()
      const ext = blob.type.split('/')[1] || 'png'
      const file = new File([blob], `aysegul-mutfak-qr.${ext}`, { type: blob.type || 'image/png' })
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text })
        return
      }
    }
    if (navigator.share) {
      await navigator.share({ title, text, url: qrImage ? new URL(qrImage, window.location.origin).href : url })
      return
    }
    const link = qrImage ? new URL(qrImage, window.location.origin).href : url
    await navigator.clipboard.writeText(link)
    alert('QR linki panoya kopyalandı')
  } catch (err) {
    if (err?.name === 'AbortError') return
    try {
      const link = qrImage ? new URL(qrImage, window.location.origin).href : url
      await navigator.clipboard.writeText(link)
      alert('QR linki panoya kopyalandı')
    } catch {
      alert('Paylaşım desteklenmiyor')
    }
  }
}

function priceLabel(product) {
  const unit = product.unit || 'adet'
  return `${formatPrice(product.price)} / ${unit}`
}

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
      <main className="home">
        <section className="brand-bar">
          <div className="container brand-bar-inner">
            <div className="brand-mark">
              <img src="/logo.png" alt="Ayşegül'ün Mutfağı" className="hero-logo" />
            </div>
            <div className="brand-copy">
              <p className="brand-kicker">Talas / Kayseri</p>
              <h1 className="brand-title">
                Ayşegül<span>'ün</span> Mutfağı
              </h1>
              <p className="tagline">Siparişle ev yemekleri · taze, ev usulü</p>
            </div>
          </div>
        </section>

        <section className="section section-tight" id="menu">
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
                  <article className="product-card" key={p.id} style={{ animationDelay: `${i * 0.04}s` }}>
                    <div className="product-media">
                      {p.image ? <img src={p.image} alt={p.name} /> : <span>Görsel yakında</span>}
                    </div>
                    <div className="product-body">
                      <h3>{p.name}</h3>
                      <p>{p.description || 'Ev yapımı, siparişle hazırlanır.'}</p>
                      <div className="price">{priceLabel(p)}</div>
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
              <p>WhatsApp veya telefon ile ulaşın. QR’ı paylaşabilirsiniz.</p>
              <div className="hero-ctas">
                {wa ? (
                  <a
                    className="btn btn-wa"
                    href={waLink(wa, 'Merhaba, sipariş vermek istiyorum.')}
                    target="_blank"
                    rel="noreferrer"
                  >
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
            <button
              type="button"
              className="qr-wrap"
              disabled={!settings?.qrImage}
              onClick={() => settings?.qrImage && shareQr(settings.qrImage)}
              aria-label="QR kodunu paylaş"
            >
              {settings?.qrImage ? (
                <>
                  <img src={settings.qrImage} alt="Sipariş QR kodu" />
                  <span className="qr-hint">Paylaşmak için dokun</span>
                </>
              ) : (
                <span>QR kod admin panelinden yüklenecek</span>
              )}
            </button>
          </div>
        </section>
      </main>

      <div className="fab-stack fab-row">
        {wa ? (
          <a
            className="fab fab-wa"
            href={waLink(wa, 'Merhaba, sipariş vermek istiyorum.')}
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp ile yaz"
          >
            <IconWhatsApp />
          </a>
        ) : null}
        {call ? (
          <a className="fab fab-phone" href={telLink(call)} aria-label="Telefon et">
            <IconPhone />
          </a>
        ) : null}
      </div>

      <footer className="site-footer">
        <div className="container footer-row">
          <span>© {new Date().getFullYear()} Ayşegül'ün Mutfağı</span>
          <div className="footer-links">
            <a href="https://bytewavestudio.com" target="_blank" rel="noreferrer">
              ByteWave Studio
            </a>
          </div>
        </div>
      </footer>
    </>
  )
}
