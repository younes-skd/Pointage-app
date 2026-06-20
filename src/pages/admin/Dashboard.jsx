import { useState, useEffect } from 'react'
import { getDashboardStats, getPointages, getEmployees } from '../../services/api'
import { Users, UserCheck, UserX, Clock, CalendarCheck, TrendingUp } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer
} from 'recharts'

const PIE_COLORS = ['#4F46E5', '#10B981', '#F59E0B']
const congeLabels = { annuel: 'Annuel', maladie: 'Maladie', exceptionnel: 'Exceptionnel' }

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [recentPointages, setRecentPointages] = useState([])
  const [employees, setEmployees] = useState([])
  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    getDashboardStats().then(setStats)
    getPointages({ date: today }).then(pts => setRecentPointages(pts.slice(-10).reverse()))
    getEmployees().then(setEmployees)
  }, [today])

  const getEmpName = (id) => employees.find(e => e._id === id)?.nom || 'Inconnu'

  const pieData = stats
    ? Object.entries(stats.congesByType).map(([k, v]) => ({ name: congeLabels[k] || k, value: v }))
    : []

  if (!stats) return (
    <div className="flex-center" style={{ height: 300 }}>
      <div className="spin" style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
    </div>
  )

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          <p className="page-sub">Vue d'ensemble de la présence aujourd'hui</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-icon purple"><Users size={22} /></div>
          <div>
            <div className="stat-val">{stats.totalEmployees}</div>
            <div className="stat-label">Total employés</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><UserCheck size={22} /></div>
          <div>
            <div className="stat-val">{stats.presentToday}</div>
            <div className="stat-label">Présents aujourd'hui</div>
            <div className="stat-change up">↑ Taux : {stats.attendanceRate}%</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red"><UserX size={22} /></div>
          <div>
            <div className="stat-val">{stats.absentToday}</div>
            <div className="stat-label">Absents aujourd'hui</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon yellow"><Clock size={22} /></div>
          <div>
            <div className="stat-val">{stats.lateToday}</div>
            <div className="stat-label">Retards aujourd'hui</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue"><CalendarCheck size={22} /></div>
          <div>
            <div className="stat-val">{stats.pendingConges}</div>
            <div className="stat-label">Congés en attente</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><TrendingUp size={22} /></div>
          <div>
            <div className="stat-val">{stats.attendanceRate}%</div>
            <div className="stat-label">Taux de présence</div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2 mb-5">
        <div className="card">
          <div className="card-title">
            Présence — 7 derniers jours
            <small>Présents / Absents</small>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.last7Days} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="present" name="Présents" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" name="Absents" fill="#FCA5A5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            Répartition des congés
            <small>Par type</small>
          </div>
          {pieData.length > 0 ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state"><p>Aucun congé enregistré</p></div>
          )}
        </div>
      </div>

      {/* Recent Pointages */}
      <div className="card">
        <div className="card-title">
          Pointages d'aujourd'hui
          <small>{recentPointages.length} entrées</small>
        </div>
        {recentPointages.length > 0 ? (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Employé</th>
                  <th>Heure</th>
                  <th>Type</th>
                  <th className="hide-sm">Localisation</th>
                  <th className="hide-sm">Statut</th>
                </tr>
              </thead>
              <tbody>
                {recentPointages.map(p => (
                  <tr key={p._id}>
                    <td>
                      <div className="emp-cell">
                        <div className="emp-av" style={{ background: colorFromId(p.user_id) }}>
                          {getEmpName(p.user_id).slice(0, 2).toUpperCase()}
                        </div>
                        <span className="fw-600">{getEmpName(p.user_id)}</span>
                      </div>
                    </td>
                    <td className="fw-600">{p.heure}</td>
                    <td>
                      <span className={`badge ${p.type === 'entree' ? 'badge-success' : 'badge-danger'}`}>
                        {p.type === 'entree' ? '↑ Entrée' : '↓ Sortie'}
                      </span>
                    </td>
                    <td className="text-muted text-sm hide-sm">{p.latitude}, {p.longitude}</td>
                    <td className="hide-sm"><span className="badge badge-success">Validé</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <Clock size={40} />
            <p>Aucun pointage enregistré aujourd'hui</p>
          </div>
        )}
      </div>
    </div>
  )
}

function colorFromId(id) {
  const colors = ['#4F46E5', '#10B981', '#F59E0B', '#3B82F6', '#EC4899']
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) & 0xffff
  return colors[h % colors.length]
}
