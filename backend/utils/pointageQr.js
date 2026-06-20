import { createHmac, randomUUID, timingSafeEqual } from 'crypto'

const QR_PREFIX = 'pointageqr:'
const DEFAULT_EXPIRE_SECONDS = 90

function getQrSecret() {
  return process.env.QR_TOKEN_SECRET || process.env.JWT_SECRET
}

function getQrExpireSeconds() {
  const value = Number(process.env.QR_TOKEN_EXPIRE_SECONDS || DEFAULT_EXPIRE_SECONDS)
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_EXPIRE_SECONDS
}

function encodeBase64Url(value) {
  return Buffer.from(value).toString('base64url')
}

function decodeBase64Url(value) {
  return Buffer.from(value, 'base64url').toString('utf8')
}

function signPayload(payload) {
  return createHmac('sha256', getQrSecret()).update(payload).digest('base64url')
}

export function createPointageQrToken(adminUser) {
  const expiresInSeconds = getQrExpireSeconds()
  const expiresAtSeconds = Math.floor(Date.now() / 1000) + expiresInSeconds
  const payload = encodeBase64Url(JSON.stringify({
    t: 'p',
    e: expiresAtSeconds,
    j: randomUUID().replaceAll('-', ''),
    i: adminUser?._id?.toString?.() || '',
  }))
  const token = `${payload}.${signPayload(payload)}`

  return {
    token,
    qrValue: `${QR_PREFIX}${token}`,
    expiresInSeconds,
    expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
  }
}

export function extractPointageQrToken(value) {
  if (!value || typeof value !== 'string') return ''
  const trimmed = value.trim()
  return trimmed.startsWith(QR_PREFIX) ? trimmed.slice(QR_PREFIX.length) : trimmed
}

export function verifyPointageQrToken(token) {
  const [payload, signature] = token.split('.')
  if (!payload || !signature) {
    throw new Error('QR code invalide')
  }

  const expectedSignature = signPayload(payload)
  const received = Buffer.from(signature)
  const expected = Buffer.from(expectedSignature)

  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    throw new Error('QR code invalide')
  }

  const decoded = JSON.parse(decodeBase64Url(payload))
  if (decoded.t !== 'p' || !decoded.e || decoded.e * 1000 < Date.now()) {
    throw new Error('QR code invalide ou expiré')
  }

  return decoded
}
