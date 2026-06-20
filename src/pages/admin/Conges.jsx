import { useState, useEffect } from 'react'
import { getConges, updateCongeStatut, getEmployees } from '../../services/api'
import { Check, X, CalendarDays, Filter } from 'lucide-react'

const typeLabels = { annuel: 'Annuel', maladie: 'Maladie', exceptionnel: 'Exceptionnel' }
const typeColors = { annuel: 'badge-purple', maladie: 'badge-warning', exceptionnel: 'badge-info' }

function StatusBadge({ statut }) {
  const map = { en_attente: 'badge-warning', valide: 'badge-success', refuse: 'badge-danger' }
  const labels = { en_attente: 'En attente', valide: 'Validé', refuse: 'Refusé' }
  return <span className={`badge ${map[statut]}`}>{labels[statut]}</span>
}

function daysBetween(d1, d2) {
  const diff = new Date(d2) - new Date(d1)
  return Math.ceil(diff / 86400000) + 1
}

export default function AdminConges() {
  const [conges, setConges] = useState([])
  const [employees, setEmployees] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState({})

  const load = () => {
    getConges().then(setConges)
    getEmployees().then(setEmployees)
  }

  useEffect(() => { load() }, [])

  const getEmp = (id) => employees.find(e => e._id === id)

  const filtered = filter === 'all' ? conges : conges.filter(c => c.statut === filter)
  const pending = conges.filter(c => c.statut === 'en_attente').length

  const handleAction = async (id, action) => {
    setLoading(l => ({ ...l, [id]: action }))
    await updateCongeStatut(id, action)
    setLoading(l => ({ ...l, [id]: null }))
    load()
  }

  const initials = (nom) => nom?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestion des congés</h1>
          <p className="page-sub">{pending} demande(s) en attente de traitement</p>
        </div>
      </div>

      <div className="filters-bar">
        <Filter size={15} color="var(--text-muted)" />
        {[
          { val: 'all', label: 'Tous' },
          { val: 'en_attente', label: 'En attente' },
          { val: 'valide', label: 'Validés' },
          { val: 'refuse', label: 'Refusés' },
        ].map(f => (
          <button
            key={f.val}
            className={`btn btn-sm ${filter === f.val ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter(f.val)}
          >
            {f.label}
            {f.val === 'en_attente' && pending > 0 && (
              <span style={{ background: 'var(--danger)', color: '#fff', borderRadius: 10, padding: '0 5px', fontSize: 10, marginLeft: 4 }}>{pending}</span>
            )}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Employé</th>
                <th>Type</th>
                <th>Période</th>
                <th className="hide-sm">Durée</th>
                <th className="hide-tablet">Motif</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const emp = getEmp(c.user_id)
                const days = daysBetween(c.date_debut, c.date_fin)
                return (
                  <tr key={c._id}>
                    <td>
                      <div className="emp-cell">
                        <div className="emp-av" style={{ background: 'var(--primary)' }}>
                          {initials(emp?.nom)}
                        </div>
                        <div>
                          <div className="emp-name">{emp?.nom || 'Inconnu'}</div>
                          <div className="emp-email">{emp?.poste}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className={`badge ${typeColors[c.type]}`}>{typeLabels[c.type]}</span></td>
                    <td>
                      <div style={{ fontSize: 13 }}>
                        <div>{new Date(c.date_debut).toLocaleDateString('fr-FR')}</div>
                        <div className="text-muted text-sm">→ {new Date(c.date_fin).toLocaleDateString('fr-FR')}</div>
                      </div>
                    </td>
                    <td className="hide-sm">
                      <span className="badge badge-gray">{days} jour{days > 1 ? 's' : ''}</span>
                    </td>
                    <td className="text-muted hide-tablet" style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.motif || '—'}
                    </td>
                    <td><StatusBadge statut={c.statut} /></td>
                    <td>
                      {c.statut === 'en_attente' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleAction(c._id, 'valide')}
                            disabled={loading[c._id]}
                            title="Valider"
                          >
                            {loading[c._id] === 'valide' ? '...' : <Check size={13} />}
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleAction(c._id, 'refuse')}
                            disabled={loading[c._id]}
                            title="Refuser"
                          >
                            {loading[c._id] === 'refuse' ? '...' : <X size={13} />}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="empty-state">
              <CalendarDays size={40} />
              <p>Aucune demande de congé trouvée</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
