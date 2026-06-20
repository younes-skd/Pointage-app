import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getConges, addConge } from '../../services/api'
import { Plus, CalendarDays, X, CheckCircle, XCircle, Clock } from 'lucide-react'

const typeLabels = { annuel: 'Congé annuel', maladie: 'Congé maladie', exceptionnel: 'Congé exceptionnel' }

function StatusBadge({ statut }) {
  const map = { en_attente: ['badge-warning', 'En attente', Clock], valide: ['badge-success', 'Validé', CheckCircle], refuse: ['badge-danger', 'Refusé', XCircle] }
  const [cls, label, Icon] = map[statut] || ['badge-gray', statut, Clock]
  return <span className={`badge ${cls}`}><Icon size={11} /> {label}</span>
}

function daysBetween(d1, d2) {
  return Math.ceil((new Date(d2) - new Date(d1)) / 86400000) + 1
}

export default function CongesPage() {
  const { user } = useAuth()
  const [conges, setConges] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ type: 'annuel', date_debut: '', date_fin: '', motif: '' })
  const [error, setError] = useState('')
  const today = new Date().toISOString().split('T')[0]

  const load = useCallback(() => getConges({ user_id: user._id }).then(setConges), [user._id])
  useEffect(() => { load() }, [load])

  const pending = conges.filter(c => c.statut === 'en_attente').length
  const approved = conges.filter(c => c.statut === 'valide').length
  const totalDays = conges.filter(c => c.statut === 'valide').reduce((acc, c) => acc + daysBetween(c.date_debut, c.date_fin), 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.date_fin < form.date_debut) {
      setError('La date de fin doit être après la date de début')
      return
    }
    setLoading(true)
    await addConge({ ...form, user_id: user._id })
    setLoading(false)
    setShowModal(false)
    setForm({ type: 'annuel', date_debut: '', date_fin: '', motif: '' })
    load()
  }

  const duration = form.date_debut && form.date_fin && form.date_fin >= form.date_debut
    ? daysBetween(form.date_debut, form.date_fin)
    : null

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mes demandes de congé</h1>
          <p className="page-sub">{pending} en attente · {approved} approuvées</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={15} /> Nouvelle demande
        </button>
      </div>

      {/* Mini stats */}
      <div className="stat-cards" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-icon yellow"><Clock size={20} /></div>
          <div>
            <div className="stat-val">{pending}</div>
            <div className="stat-label">En attente</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><CheckCircle size={20} /></div>
          <div>
            <div className="stat-val">{approved}</div>
            <div className="stat-label">Approuvées</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><CalendarDays size={20} /></div>
          <div>
            <div className="stat-val">{totalDays}</div>
            <div className="stat-label">Jours approuvés</div>
          </div>
        </div>
      </div>

      {/* List */}
      {conges.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <CalendarDays size={48} />
            <p>Aucune demande de congé</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={14} /> Faire une demande
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {conges.map(c => {
            const days = daysBetween(c.date_debut, c.date_fin)
            return (
              <div key={c._id} className="card" style={{ padding: 16 }}>
                <div className="flex-between">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                      background: c.type === 'annuel' ? 'var(--primary-light)' : c.type === 'maladie' ? 'var(--warning-bg)' : 'var(--info-bg)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <CalendarDays size={18} color={c.type === 'annuel' ? 'var(--primary)' : c.type === 'maladie' ? 'var(--warning)' : 'var(--info)'} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{typeLabels[c.type]}</div>
                      <div className="text-muted text-sm" style={{ marginTop: 2 }}>
                        {new Date(c.date_debut).toLocaleDateString('fr-FR')} → {new Date(c.date_fin).toLocaleDateString('fr-FR')}
                        &nbsp;·&nbsp;{days} jour{days > 1 ? 's' : ''}
                      </div>
                      {c.motif && (
                        <div className="text-muted text-sm" style={{ marginTop: 4, fontStyle: 'italic' }}>"{c.motif}"</div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                    <StatusBadge statut={c.statut} />
                    <div className="text-sm text-muted">Soumis le {new Date(c.created_at).toLocaleDateString('fr-FR')}</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">Nouvelle demande de congé</span>
              <button className="modal-close" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Type de congé</label>
                  <select className="form-select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                    <option value="annuel">Congé annuel</option>
                    <option value="maladie">Congé maladie</option>
                    <option value="exceptionnel">Congé exceptionnel</option>
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date de début</label>
                    <input type="date" className="form-input" required min={today}
                      value={form.date_debut} onChange={e => setForm(f => ({ ...f, date_debut: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date de fin</label>
                    <input type="date" className="form-input" required min={form.date_debut || today}
                      value={form.date_fin} onChange={e => setForm(f => ({ ...f, date_fin: e.target.value }))} />
                  </div>
                </div>
                {duration && (
                  <div style={{ background: 'var(--primary-light)', color: 'var(--primary)', padding: '8px 12px', borderRadius: 'var(--radius-sm)', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
                    Durée : {duration} jour{duration > 1 ? 's' : ''} de congé
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Motif</label>
                  <textarea className="form-textarea" placeholder="Précisez le motif de votre demande..."
                    value={form.motif} onChange={e => setForm(f => ({ ...f, motif: e.target.value }))} />
                </div>
                {error && (
                  <div style={{ color: 'var(--danger)', fontSize: 13, background: 'var(--danger-bg)', padding: '8px 12px', borderRadius: 'var(--radius-sm)' }}>{error}</div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Envoi...' : <><Plus size={14} /> Soumettre la demande</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
