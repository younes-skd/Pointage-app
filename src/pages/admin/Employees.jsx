import { useState, useEffect } from 'react'
import { getEmployees, addEmployee, deleteEmployee } from '../../services/api'
import { UserPlus, Trash2, Search, X } from 'lucide-react'

const DEPT_COLORS = {
  'Informatique': '#4F46E5',
  'Finance': '#10B981',
  'Management': '#F59E0B',
  'RH': '#3B82F6',
  'Marketing': '#EC4899',
}

const colorFor = (dept) => DEPT_COLORS[dept] || '#64748B'

export default function Employees() {
  const [employees, setEmployees] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ nom: '', email: '', password: '', poste: '', departement: '' })
  const [deleteId, setDeleteId] = useState(null)

  const load = () => getEmployees().then(setEmployees)

  useEffect(() => { load() }, [])

  const filtered = employees.filter(e =>
    e.nom.toLowerCase().includes(search.toLowerCase()) ||
    e.email.toLowerCase().includes(search.toLowerCase()) ||
    (e.departement || '').toLowerCase().includes(search.toLowerCase())
  )

  const handleAdd = async (e) => {
    e.preventDefault()
    setLoading(true)
    await addEmployee(form)
    setLoading(false)
    setShowModal(false)
    setForm({ nom: '', email: '', password: '', poste: '', departement: '' })
    load()
  }

  const handleDelete = async () => {
    await deleteEmployee(deleteId)
    setDeleteId(null)
    load()
  }

  const initials = (nom) => nom.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestion des employés</h1>
          <p className="page-sub">{employees.length} employé(s) enregistré(s)</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <UserPlus size={15} /> Ajouter un employé
        </button>
      </div>

      <div className="filters-bar">
        <div className="input-icon-wrap" style={{ flex: 1 }}>
          <Search size={15} className="input-icon" />
          <input
            className="form-input"
            placeholder="Rechercher par nom, email, département..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 40 }}
          />
        </div>
        {search && (
          <button className="btn btn-ghost btn-sm" onClick={() => setSearch('')}>
            <X size={14} /> Effacer
          </button>
        )}
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Employé</th>
                <th className="hide-sm">Poste</th>
                <th className="hide-sm">Département</th>
                <th className="hide-tablet">Email</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(emp => (
                <tr key={emp._id}>
                  <td>
                    <div className="emp-cell">
                      <div className="emp-av" style={{ background: colorFor(emp.departement) }}>
                        {initials(emp.nom)}
                      </div>
                      <div>
                        <div className="emp-name">{emp.nom}</div>
                      </div>
                    </div>
                  </td>
                  <td className="hide-sm">{emp.poste || '—'}</td>
                  <td className="hide-sm">
                    {emp.departement
                      ? <span className="badge badge-purple">{emp.departement}</span>
                      : <span className="text-muted">—</span>
                    }
                  </td>
                  <td className="text-muted hide-tablet">{emp.email}</td>
                  <td>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => setDeleteId(emp._id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="empty-state">
              <Search size={40} />
              <p>Aucun employé trouvé</p>
            </div>
          )}
        </div>
      </div>

      {/* Add modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">Nouvel employé</span>
              <button className="modal-close" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Nom complet *</label>
                  <input className="form-input" required value={form.nom}
                    onChange={e => setForm(f => ({ ...f, nom: e.target.value }))} placeholder="Prénom Nom" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input type="email" className="form-input" required value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@exemple.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mot de passe *</label>
                    <input type="password" className="form-input" required value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="••••••••" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Poste</label>
                    <input className="form-input" value={form.poste}
                      onChange={e => setForm(f => ({ ...f, poste: e.target.value }))} placeholder="ex: Développeur" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Département</label>
                    <select className="form-select" value={form.departement}
                      onChange={e => setForm(f => ({ ...f, departement: e.target.value }))}>
                      <option value="">Sélectionner...</option>
                      <option>Informatique</option>
                      <option>Finance</option>
                      <option>Management</option>
                      <option>RH</option>
                      <option>Marketing</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Ajout...' : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setDeleteId(null)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">Confirmer la suppression</span>
              <button className="modal-close" onClick={() => setDeleteId(null)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 14 }}>Êtes-vous sûr de vouloir supprimer cet employé ? Cette action est irréversible.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteId(null)}>Annuler</button>
              <button className="btn btn-danger" onClick={handleDelete}>Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
