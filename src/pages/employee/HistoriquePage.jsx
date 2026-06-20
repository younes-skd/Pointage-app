import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getPointages } from '../../services/api'
import { History, Filter, Clock, CheckCircle, AlertCircle } from 'lucide-react'

function parseMinutes(heure) {
  const [h, m] = heure.split(':').map(Number)
  return h * 60 + m
}

export default function HistoriquePage() {
  const { user } = useAuth()
  const [pointages, setPointages] = useState([])
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    getPointages({ user_id: user._id, month }).then(pts => {
      setPointages(pts)
      setLoading(false)
    })
  }, [user._id, month])

  // Group by date
  const grouped = pointages.reduce((acc, p) => {
    if (!acc[p.date]) acc[p.date] = []
    acc[p.date].push(p)
    return acc
  }, {})

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a))

  const calcDuration = (entries, exits) => {
    const e = entries[0]
    const x = exits[0]
    if (!e || !x) return null
    const mins = parseMinutes(x.heure) - parseMinutes(e.heure)
    if (mins <= 0) return null
    return `${Math.floor(mins / 60)}h${(mins % 60).toString().padStart(2, '0')}`
  }

  const monthStats = sortedDates.reduce((acc, d) => {
    const pts = grouped[d]
    const e = pts.find(p => p.type === 'entree')
    const x = pts.find(p => p.type === 'sortie')
    acc.total++
    if (e && e.heure > '08:30') acc.late++
    if (e && x) {
      const mins = parseMinutes(x.heure) - parseMinutes(e.heure)
      if (mins < 7 * 60) acc.insufficient++
    }
    return acc
  }, { total: 0, late: 0, insufficient: 0 })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Historique des pointages</h1>
          <p className="page-sub">{monthStats.total} jours de présence ce mois</p>
        </div>
      </div>

      {/* Mini stats */}
      <div className="stat-cards" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-icon green"><CheckCircle size={20} /></div>
          <div>
            <div className="stat-val">{monthStats.total}</div>
            <div className="stat-label">Jours présent</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon yellow"><Clock size={20} /></div>
          <div>
            <div className="stat-val">{monthStats.late}</div>
            <div className="stat-label">Retards</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red"><AlertCircle size={20} /></div>
          <div>
            <div className="stat-val">{monthStats.insufficient}</div>
            <div className="stat-label">Heures insuffisantes</div>
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <Filter size={15} color="var(--text-muted)" />
        <select className="form-select" value={month} onChange={e => setMonth(e.target.value)}>
          {Array.from({ length: 6 }, (_, i) => {
            const d = new Date()
            d.setMonth(d.getMonth() - i)
            const val = d.toISOString().slice(0, 7)
            return <option key={val} value={val}>{d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</option>
          })}
        </select>
      </div>

      {loading ? (
        <div className="flex-center" style={{ height: 200 }}>
          <div className="spin" style={{ width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
        </div>
      ) : sortedDates.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <History size={40} />
            <p>Aucun pointage pour ce mois</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sortedDates.map(date => {
            const pts = grouped[date]
            const entry = pts.find(p => p.type === 'entree')
            const exit = pts.find(p => p.type === 'sortie')
            const duration = calcDuration(
              pts.filter(p => p.type === 'entree'),
              pts.filter(p => p.type === 'sortie')
            )
            const isLate = entry && entry.heure > '08:30'
            const isInsufficient = duration && parseInt(duration) < 7

            return (
              <div key={date} className="card" style={{ padding: 16 }}>
                <div className="flex-between" style={{ marginBottom: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {new Date(date).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {duration && (
                      <span className="badge badge-info"><Clock size={11} /> {duration}</span>
                    )}
                    {isLate && <span className="badge badge-warning">Retard</span>}
                    {isInsufficient && <span className="badge badge-danger">Insuffisant</span>}
                    {duration && !isLate && !isInsufficient && (
                      <span className="badge badge-success"><CheckCircle size={11} /> OK</span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ background: 'var(--success-bg)', borderRadius: 'var(--radius-sm)', padding: '10px 14px' }}>
                    <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 700, marginBottom: 4 }}>↑ ENTRÉE</div>
                    {entry
                      ? <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)' }}>{entry.heure}</div>
                      : <div className="text-muted" style={{ fontSize: 13 }}>Non enregistré</div>
                    }
                  </div>
                  <div style={{ background: 'var(--danger-bg)', borderRadius: 'var(--radius-sm)', padding: '10px 14px' }}>
                    <div style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 700, marginBottom: 4 }}>↓ SORTIE</div>
                    {exit
                      ? <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)' }}>{exit.heure}</div>
                      : <div className="text-muted" style={{ fontSize: 13 }}>Non enregistré</div>
                    }
                  </div>
                </div>

                {entry && (
                  <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Filter size={10} />
                    {entry.latitude}, {entry.longitude} — Zone validée
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
