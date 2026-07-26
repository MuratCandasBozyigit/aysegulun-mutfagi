import crypto from 'crypto'

function getSecret() {
  return process.env.SESSION_SECRET || 'mavisicokseviomcanımbenim'
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 days

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url')
  return `${body}.${sig}`
}

function verify(token) {
  if (!token || !token.includes('.')) return null
  const [body, sig] = token.split('.')
  const expected = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (!payload.exp || Date.now() > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

export function createSessionToken() {
  return sign({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS })
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.admin_session
  const payload = verify(token)
  if (!payload) {
    return res.status(401).json({ error: 'Yetkisiz' })
  }
  req.admin = payload
  next()
}
