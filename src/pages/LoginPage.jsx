import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Clock, Mail, Lock, LogIn, CheckCircle, MapPin, QrCode, BarChart3 } from 'lucide-react'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      navigate(user.role === 'admin' ? '/admin/dashboard' : '/employe/pointage', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (email) => setForm({ email, password: email === 'admin@pointage.ma' ? 'admin123' : 'emp123' })

  return (
    <div className="login-page">
      <div className="login-panel">
        <div className="login-card">
          <div className="login-brand">
            <div className="brand-icon"><Clock size={22} /></div>
            <div>
              <div className="brand-name">Pointage Pro</div>
              <div className="brand-sub">Gestion du temps de travail</div>
            </div>
          </div>

          <h1 className="login-title">Connexion</h1>
          <p className="login-sub">Entrez vos identifiants pour accéder à votre espace</p>

          <div className="demo-box">
            <div className="demo-title">Comptes de démonstration</div>
            <div className="demo-row">
              <span>Admin</span>
              <button
                type="button"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-pressed)', fontWeight: 600, fontSize: 12, fontFamily: 'JetBrains Mono, ui-monospace, monospace' }}
                onClick={() => fillDemo('admin@pointage.ma')}
              >
                admin@pointage.ma
              </button>
            </div>
            <div className="demo-row">
              <span>Employé</span>
              <button
                type="button"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-pressed)', fontWeight: 600, fontSize: 12, fontFamily: 'JetBrains Mono, ui-monospace, monospace' }}
                onClick={() => fillDemo('ali@pointage.ma')}
              >
                ali@pointage.ma
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Adresse email</label>
              <div className="input-icon-wrap">
                <Mail size={15} className="input-icon" />
                <input
                  type="email"
                  className="form-input"
                  placeholder="votre@email.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Mot de passe</label>
              <div className="input-icon-wrap">
                <Lock size={15} className="input-icon" />
                <input
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  required
                />
              </div>
            </div>

            {error && (
              <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 13, marginBottom: 16 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
              {loading
                ? <span className="spin" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} />
                : <><LogIn size={16} /> Se connecter</>
              }
            </button>
          </form>
        </div>
      </div>

      <div className="login-info">
        <div style={{
          width: 64, height: 64, borderRadius: 18, marginBottom: 24,
          background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 10px 30px rgba(99, 102, 241, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
        }}>
          <Clock size={30} color="#fff" />
        </div>
        <h2>
          La gestion du <span className="accent">temps de travail</span><br />
          simplifiée et intelligente
        </h2>
        <p>Suivez les présences, gérez les congés et analysez les performances de vos équipes en temps réel avec une plateforme moderne et sécurisée.</p>

        <div className="feature-list">
          {[
            { icon: <MapPin size={16} />, text: 'Vérification GPS automatique de la zone' },
            { icon: <QrCode size={16} />, text: 'Pointage sécurisé par QR Code dynamique' },
            { icon: <BarChart3 size={16} />, text: 'Tableau de bord analytique en temps réel' },
            { icon: <CheckCircle size={16} />, text: 'Workflow de congés digitalisé' },
          ].map((f, i) => (
            <div key={i} className="feature-item">
              <div className="feature-icon">{f.icon}</div>
              <span>{f.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
