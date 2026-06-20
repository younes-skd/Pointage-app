import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { getPointageQrToken } from '../../services/api'
import { QrCode, RefreshCw, ShieldCheck, TimerReset } from 'lucide-react'

export default function QrPointagePage() {
  const [qrData, setQrData] = useState(null)
  const [qrImage, setQrImage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [now, setNow] = useState(0)

  const refreshQr = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getPointageQrToken()
      setQrData(data)
    } catch (err) {
      setError(err.message || 'Impossible de générer le QR code')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshQr()
  }, [])

  useEffect(() => {
    if (!qrData?.qrValue) {
      setQrImage('')
      return
    }

    QRCode.toDataURL(qrData.qrValue, {
      width: 420,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#111827', light: '#FFFFFF' },
    }).then(setQrImage)
  }, [qrData])

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (!qrData?.expiresAt) return
    const msUntilRefresh = new Date(qrData.expiresAt).getTime() - Date.now() - 5000
    const timeoutId = window.setTimeout(refreshQr, Math.max(msUntilRefresh, 1000))
    return () => window.clearTimeout(timeoutId)
  }, [qrData?.expiresAt])

  const secondsLeft = !qrData?.expiresAt
    ? 0
    : Math.max(0, Math.ceil((new Date(qrData.expiresAt).getTime() - now) / 1000))

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">QR Pointage</h1>
          <p className="page-sub">Code temporaire a scanner par les employes pour valider le pointage</p>
        </div>
        <button className="btn btn-ghost" onClick={refreshQr} disabled={loading}>
          <RefreshCw size={15} /> {loading ? 'Actualisation...' : 'Regenerer'}
        </button>
      </div>

      <div className="qr-admin-layout">
        <section className="card qr-admin-main">
          <div className="card-title">
            QR actif
            <small>Rotation automatique toutes les {qrData?.expiresInSeconds || 90}s</small>
          </div>

          <div className="qr-admin-frame">
            {loading && !qrImage ? (
              <div className="qr-placeholder">
                <div className="spin" style={{ width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
              </div>
            ) : error ? (
              <div className="qr-placeholder">
                <p>{error}</p>
              </div>
            ) : qrImage ? (
              <img className="qr-admin-image" src={qrImage} alt="QR code de pointage" />
            ) : (
              <div className="qr-placeholder">
                <QrCode size={64} color="#CBD5E1" />
              </div>
            )}
          </div>

          <div className="qr-admin-status">
            <span className={`badge ${secondsLeft > 15 ? 'badge-success' : 'badge-warning'}`}>
              <TimerReset size={12} /> Expire dans {secondsLeft}s
            </span>
            {qrData?.expiresAt && (
              <span className="text-muted text-sm">
                Valide jusqu&apos;a {new Date(qrData.expiresAt).toLocaleTimeString('fr-FR')}
              </span>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-title">Fonctionnement</div>
          <div className="qr-info-list">
            <div className="qr-info-item">
              <div className="stat-icon purple"><ShieldCheck size={18} /></div>
              <div>
                <div className="fw-600">QR signe par le serveur</div>
                <div className="text-muted text-sm">Le token est verifie cote backend avant chaque pointage.</div>
              </div>
            </div>
            <div className="qr-info-item">
              <div className="stat-icon blue"><RefreshCw size={18} /></div>
              <div>
                <div className="fw-600">Rotation courte</div>
                <div className="text-muted text-sm">Le code se renouvelle automatiquement pour limiter la reutilisation.</div>
              </div>
            </div>
            <div className="qr-info-item">
              <div className="stat-icon green"><QrCode size={18} /></div>
              <div>
                <div className="fw-600">Compatible mobile</div>
                <div className="text-muted text-sm">Les employes peuvent scanner avec la camera depuis la page de pointage.</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
