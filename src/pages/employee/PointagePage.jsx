import { useState, useEffect, useRef } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { useAuth } from '../../context/AuthContext'
import { getTodayPointageForUser, addPointage, getEmployeeStats, verifyPointageQr } from '../../services/api'
import { CheckCircle, Clock, AlertCircle, LogIn, TrendingUp, Calendar, Camera, ShieldCheck, RefreshCw } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const COMPANY_LAT = 33.5731
const COMPANY_LNG = -7.5898
const ALLOWED_RADIUS_KM = 10
const QR_REGION_ID = 'pointage-qr-reader'

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function LiveClock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-1px', color: 'var(--text)' }}>
        {time.toLocaleTimeString('fr-FR')}
      </div>
      <div className="text-muted text-sm" style={{ marginTop: 4 }}>
        {time.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
      </div>
    </div>
  )
}

export default function PointagePage() {
  const { user } = useAuth()
  const [todayPts, setTodayPts] = useState([])
  const [stats, setStats] = useState(null)
  const [geo, setGeo] = useState({ status: 'loading', lat: null, lng: null, inZone: false })
  const [qrStatus, setQrStatus] = useState('idle')
  const [qrVerification, setQrVerification] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null)
  const [nowTs, setNowTs] = useState(0)
  const scannerRef = useRef(null)
  const verifyingRef = useRef(false)

  const today = new Date().toISOString().split('T')[0]
  const hasEntry = todayPts.some(p => p.type === 'entree')
  const hasExit = todayPts.some(p => p.type === 'sortie')
  const lastEntry = todayPts.find(p => p.type === 'entree')
  const lastExit = todayPts.find(p => p.type === 'sortie')

  const nextAction = !hasEntry ? 'entree' : !hasExit ? 'sortie' : 'done'
  const qrIsValid = qrVerification && new Date(qrVerification.expiresAt).getTime() > nowTs

  async function stopScanner() {
    const scanner = scannerRef.current
    if (!scanner) return

    try {
      await scanner.stop()
    } catch {
      // Ignore cleanup issues if the scanner already stopped.
    }

    try {
      await scanner.clear()
    } catch {
      // Ignore cleanup issues if the scanner DOM is already cleared.
    }

    scannerRef.current = null
  }

  const loadData = () => {
    getTodayPointageForUser().then(setTodayPts)
    getEmployeeStats().then(setStats)
  }

  useEffect(() => {
    setNowTs(Date.now())
    loadData()
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        const dist = haversine(latitude, longitude, COMPANY_LAT, COMPANY_LNG)
        setGeo({ status: 'ok', lat: latitude.toFixed(4), lng: longitude.toFixed(4), inZone: dist <= ALLOWED_RADIUS_KM })
      },
      () => setGeo({ status: 'error', lat: null, lng: null, inZone: false })
    )

    return () => {
      stopScanner()
    }
  }, [])

  useEffect(() => {
    const intervalId = window.setInterval(() => setNowTs(Date.now()), 1000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (!qrVerification?.expiresAt) return
    const timeoutId = window.setTimeout(() => {
      setQrVerification(null)
      setQrStatus('idle')
    }, Math.max(new Date(qrVerification.expiresAt).getTime() - Date.now(), 0))

    return () => window.clearTimeout(timeoutId)
  }, [qrVerification])

  const startQR = async () => {
    if (qrStatus === 'scanning') return
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage({ type: 'error', text: 'La camera n’est pas disponible sur cet appareil' })
      setQrStatus('error')
      return
    }

    await stopScanner()
    verifyingRef.current = false
    setQrStatus('scanning')
    setQrVerification(null)

    const scanner = new Html5Qrcode(QR_REGION_ID)
    scannerRef.current = scanner

    try {
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 15, qrbox: { width: 260, height: 260 }, aspectRatio: 1 },
        async (decodedText) => {
          if (verifyingRef.current) return
          verifyingRef.current = true

          try {
            const verification = await verifyPointageQr(decodedText)
            setQrVerification(verification)
            setQrStatus('success')
            setMessage({ type: 'success', text: 'QR code valide. Vous pouvez maintenant pointer.' })
            setTimeout(() => setMessage(null), 3000)
            await stopScanner()
          } catch (err) {
            setQrStatus('error')
            setMessage({ type: 'error', text: err.message || 'QR code invalide ou expire' })
            setTimeout(() => setMessage(null), 3000)
            verifyingRef.current = false
          }
        },
        () => {}
      )
    } catch (err) {
      setQrStatus('error')
      setMessage({ type: 'error', text: err.message || 'Impossible d’ouvrir la camera' })
      setTimeout(() => setMessage(null), 3000)
      await stopScanner()
    }
  }

  const handlePointer = async () => {
    if (nextAction === 'done') return
    if (!qrIsValid) {
      setMessage({ type: 'error', text: 'Veuillez scanner un QR code valide avant de pointer' })
      setTimeout(() => setMessage(null), 3000)
      return
    }
    setLoading(true)
    const now = new Date()
    try {
      await addPointage({
        user_id: user._id,
        date: today,
        heure: now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        type: nextAction,
        latitude: geo.lat || COMPANY_LAT.toString(),
        longitude: geo.lng || COMPANY_LNG.toString(),
        qrToken: qrVerification.token,
      })
      setQrStatus('idle')
      setQrVerification(null)
      setMessage({ type: 'success', text: nextAction === 'entree' ? 'Entrée enregistrée avec succès !' : 'Sortie enregistrée avec succès !' })
      setTimeout(() => setMessage(null), 4000)
      loadData()
    } catch (err) {
      setQrStatus('error')
      setQrVerification(null)
      setMessage({ type: 'error', text: err.message || 'Le pointage a échoué' })
      setTimeout(() => setMessage(null), 4000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mon Pointage</h1>
          <p className="page-sub">Enregistrez votre présence quotidienne</p>
        </div>
      </div>

      {message && (
        <div style={{
          padding: '12px 16px', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: 14, fontWeight: 600,
          background: message.type === 'success' ? 'var(--success-bg)' : 'var(--danger-bg)',
          color: message.type === 'success' ? 'var(--success)' : 'var(--danger)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      <div className="pointage-grid">
        {/* Left: action card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="pointage-center">
              <LiveClock />

              <div className={`clock-ring ${nextAction === 'done' ? 'sortie' : hasEntry ? 'entree' : 'idle'}`}>
                {nextAction === 'done' ? (
                  <><CheckCircle size={28} /><span style={{ fontSize: 11 }}>Journée<br/>complète</span></>
                ) : nextAction === 'sortie' ? (
                  <><LogIn size={28} /><span style={{ fontSize: 11 }}>Entré à<br/>{lastEntry?.heure}</span></>
                ) : (
                  <><Clock size={28} /><span style={{ fontSize: 11 }}>Non<br/>pointé</span></>
                )}
              </div>

              {nextAction !== 'done' && (
                <button
                  className={`big-pointer ${nextAction === 'entree' ? 'in' : 'out'}`}
                  onClick={handlePointer}
                  disabled={loading || qrStatus !== 'success'}
                >
                  {loading ? 'Enregistrement...' : nextAction === 'entree' ? '↑ Pointer l\'entrée' : '↓ Pointer la sortie'}
                </button>
              )}

              {nextAction === 'done' && (
                <div style={{ textAlign: 'center' }}>
                  <div className="badge badge-success" style={{ padding: '6px 16px', fontSize: 13 }}>
                    <CheckCircle size={13} /> Journée enregistrée
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Geo status */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>Localisation GPS</div>
            <div className="geo-row">
              <div className={`geo-dot ${geo.status === 'ok' ? 'ok' : geo.status === 'loading' ? 'loading' : 'error'}`} />
              {geo.status === 'loading' && <span>Détection en cours...</span>}
              {geo.status === 'ok' && (
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, color: geo.inZone ? 'var(--success)' : 'var(--danger)' }}>
                    {geo.inZone ? '✓ Zone autorisée' : '✗ Hors zone'}
                  </div>
                  <div className="text-muted text-sm">{geo.lat}, {geo.lng}</div>
                </div>
              )}
              {geo.status === 'error' && <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>GPS non disponible (mode démo actif)</span>}
            </div>
          </div>
        </div>

        {/* Right: QR + history */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>
              <span>Scanner le QR Code</span>
              {qrIsValid && <span className="badge badge-success"><ShieldCheck size={11} /> Validé</span>}
            </div>
            <div className="qr-box">
              <div className="qr-frame qr-frame-live">
                <div className="qr-corner tl" />
                <div className="qr-corner tr" />
                <div className="qr-corner bl" />
                <div className="qr-corner br" />
                {qrStatus === 'scanning' && <div className="qr-line" />}
                <div id={QR_REGION_ID} className={`qr-reader ${qrStatus === 'scanning' ? 'active' : ''}`} />
                {qrStatus !== 'scanning' && (
                  <div className="qr-reader-overlay">
                    {qrIsValid ? <CheckCircle size={48} color="var(--success)" /> : <Camera size={52} color="#CBD5E1" />}
                  </div>
                )}
              </div>
              {!qrIsValid ? (
                <button
                  className="btn btn-primary mt-4"
                  onClick={startQR}
                  disabled={qrStatus === 'scanning'}
                  style={{ borderRadius: 50 }}
                >
                  {qrStatus === 'scanning'
                    ? <><span className="spin" style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} /> Camera active...</>
                    : <><Camera size={15} /> Ouvrir la camera</>
                  }
                </button>
              ) : (
                <div className="qr-success"><CheckCircle size={14} /> QR Code de l&apos;entreprise valide jusqu&apos;a {new Date(qrVerification.expiresAt).toLocaleTimeString('fr-FR')}</div>
              )}
              <p className="text-muted text-sm" style={{ marginTop: 8 }}>
                {nextAction === 'done' ? 'Journée terminée' : qrStatus === 'scanning' ? 'Cadrez le QR code dans la zone de lecture' : 'Scannez le QR code temporaire puis cliquez sur Pointer'}
              </p>
              {qrStatus === 'error' && !qrIsValid && (
                <button className="btn btn-ghost btn-sm" onClick={startQR}>
                  <RefreshCw size={14} /> Reessayer
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>Aujourd'hui</div>
            {todayPts.length > 0 ? (
              <div>
                {todayPts.map(p => (
                  <div key={p._id} className="timeline-item">
                    <div className={`tl-dot ${p.type === 'entree' ? 'in' : 'out'}`} />
                    <div>
                      <div className="tl-time">{p.heure}</div>
                      <div className="tl-label">{p.type === 'entree' ? '↑ Entrée' : '↓ Sortie'} enregistrée</div>
                    </div>
                  </div>
                ))}
                {lastEntry && lastExit && (
                  <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--success-bg)', borderRadius: 'var(--radius-sm)', fontSize: 13, color: 'var(--success)', fontWeight: 600 }}>
                    Durée travaillée : {(() => {
                      const [eh, em] = lastEntry.heure.split(':').map(Number)
                      const [xh, xm] = lastExit.heure.split(':').map(Number)
                      const total = xh * 60 + xm - (eh * 60 + em)
                      return `${Math.floor(total / 60)}h${(total % 60).toString().padStart(2, '0')}`
                    })()}
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 20 }}>
                <Clock size={32} />
                <p>Aucun pointage aujourd'hui</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Monthly stats */}
      {stats && (
        <div className="grid-2 mt-5">
          <div className="card">
            <div className="card-title">Ce mois-ci</div>
            <div className="mini-stats">
              <div className="mini-stat">
                <div className="stat-icon green"><Calendar size={16} /></div>
                <div>
                  <div className="stat-val">{stats.presenceDays}</div>
                  <div className="stat-label">Jours présent</div>
                </div>
              </div>
              <div className="mini-stat">
                <div className="stat-icon red"><AlertCircle size={16} /></div>
                <div>
                  <div className="stat-val">{stats.absentDays}</div>
                  <div className="stat-label">Jours absent</div>
                </div>
              </div>
              <div className="mini-stat">
                <div className="stat-icon yellow"><Clock size={16} /></div>
                <div>
                  <div className="stat-val">{stats.lateDays}</div>
                  <div className="stat-label">Retards</div>
                </div>
              </div>
              <div className="mini-stat">
                <div className="stat-icon purple"><TrendingUp size={16} /></div>
                <div>
                  <div className="stat-val">{stats.workDays > 0 ? Math.round((stats.presenceDays / stats.workDays) * 100) : 0}%</div>
                  <div className="stat-label">Taux présence</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Heures — 7 derniers jours</div>
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.hoursData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[0, 10]} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={v => [`${v}h`, 'Heures']} />
                  <Bar dataKey="heures" name="Heures" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
