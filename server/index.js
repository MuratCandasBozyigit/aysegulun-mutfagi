import './env.js'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { db, initDb } from './db.js'
import { createSessionToken, requireAuth } from './auth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.join(__dirname, '..')
const uploadsDir = path.join(rootDir, 'uploads')
const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod')

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
    cb(null, `${Date.now()}-${nanoid(8)}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)
    cb(ok ? null : new Error('Sadece resim yüklenebilir'), ok)
  },
})

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: true, credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.use('/uploads', express.static(uploadsDir))

function sortProducts(list) {
  return [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

function publicSettings() {
  const s = db.data.settings
  return {
    qrImage: s.qrImage || '',
    phones: {
      whatsapp: s.phones?.whatsapp || '',
      call: s.phones?.call || '',
    },
  }
}

function publicProduct(p) {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    price: p.price,
    unit: p.unit || 'adet',
    image: p.image,
    active: p.active,
    order: p.order,
  }
}

// --- Public ---
app.get('/api/products', async (_req, res) => {
  await db.read()
  const items = sortProducts(db.data.products.filter((p) => p.active)).map(publicProduct)
  res.json(items)
})

app.get('/api/settings', async (_req, res) => {
  await db.read()
  res.json(publicSettings())
})

// --- Auth ---
app.post('/api/auth/login', async (req, res) => {
  await db.read()
  const password = String(req.body?.password || '')
  const hash = db.data.settings.adminPasswordHash

  if (!hash) {
    return res.status(503).json({ error: 'Admin şifresi tanımlı değil' })
  }

  const ok = await bcrypt.compare(password, hash)
  if (!ok) {
    return res.status(401).json({ error: 'Şifre hatalı' })
  }

  const token = createSessionToken()
  res.cookie('admin_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 7,
  })
  res.json({ ok: true })
})

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('admin_session')
  res.json({ ok: true })
})

app.get('/api/auth/me', requireAuth, (_req, res) => {
  res.json({ ok: true, role: 'admin' })
})

// --- Admin: products ---
app.get('/api/admin/products', requireAuth, async (_req, res) => {
  await db.read()
  res.json(sortProducts(db.data.products).map(publicProduct))
})

app.post('/api/admin/products', requireAuth, async (req, res) => {
  await db.read()
  const { name, description, price, image, active, order, unit } = req.body || {}
  if (!name || price === undefined || price === null || price === '') {
    return res.status(400).json({ error: 'İsim ve fiyat zorunlu' })
  }

  const product = {
    id: `prd_${nanoid(10)}`,
    name: String(name).trim(),
    description: String(description || '').trim(),
    price: Number(price),
    unit: String(unit || 'adet').trim() || 'adet',
    image: String(image || ''),
    active: active !== false,
    order: Number.isFinite(Number(order)) ? Number(order) : db.data.products.length + 1,
  }

  db.data.products.push(product)
  await db.write()
  res.status(201).json(publicProduct(product))
})

app.put('/api/admin/products/:id', requireAuth, async (req, res) => {
  await db.read()
  const idx = db.data.products.findIndex((p) => p.id === req.params.id)
  if (idx === -1) return res.status(404).json({ error: 'Ürün bulunamadı' })

  const current = db.data.products[idx]
  const { name, description, price, image, active, order, unit } = req.body || {}

  db.data.products[idx] = {
    ...current,
    name: name !== undefined ? String(name).trim() : current.name,
    description: description !== undefined ? String(description).trim() : current.description,
    price: price !== undefined ? Number(price) : current.price,
    unit: unit !== undefined ? String(unit).trim() || 'adet' : current.unit || 'adet',
    image: image !== undefined ? String(image) : current.image,
    active: active !== undefined ? Boolean(active) : current.active,
    order: order !== undefined ? Number(order) : current.order,
  }

  await db.write()
  res.json(publicProduct(db.data.products[idx]))
})

app.delete('/api/admin/products/:id', requireAuth, async (req, res) => {
  await db.read()
  const before = db.data.products.length
  db.data.products = db.data.products.filter((p) => p.id !== req.params.id)
  if (db.data.products.length === before) {
    return res.status(404).json({ error: 'Ürün bulunamadı' })
  }
  await db.write()
  res.json({ ok: true })
})

// --- Admin: settings ---
app.get('/api/admin/settings', requireAuth, async (_req, res) => {
  await db.read()
  res.json(publicSettings())
})

app.put('/api/admin/settings', requireAuth, async (req, res) => {
  await db.read()
  const { qrImage, phones } = req.body || {}

  if (qrImage !== undefined) {
    db.data.settings.qrImage = String(qrImage)
  }
  if (phones) {
    if (phones.whatsapp !== undefined) {
      db.data.settings.phones.whatsapp = String(phones.whatsapp).replace(/\D/g, '')
    }
    if (phones.call !== undefined) {
      db.data.settings.phones.call = String(phones.call).replace(/\D/g, '')
    }
  }

  await db.write()
  res.json(publicSettings())
})

app.post('/api/admin/upload', requireAuth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Yükleme hatası' })
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Dosya yok' })
    }
    res.json({ url: `/uploads/${req.file.filename}` })
  })
})

app.put('/api/admin/password', requireAuth, async (req, res) => {
  await db.read()
  const next = String(req.body?.password || '')
  if (next.length < 6) {
    return res.status(400).json({ error: 'Şifre en az 6 karakter olmalı' })
  }
  db.data.settings.adminPasswordHash = await bcrypt.hash(next, 10)
  await db.write()
  res.json({ ok: true })
})

// Production: serve Vite build
if (isProd) {
  const dist = path.join(rootDir, 'dist')
  app.use(express.static(dist))
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(dist, 'index.html'))
  })
}

await initDb()

app.listen(PORT, () => {
  console.log(`API http://localhost:${PORT}`)
})
