import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ScanLine, History, CalendarPlus, LogOut, Clock, Menu } from 'lucide-react'

export default function EmployeeLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/login') }
  const initials = user?.nom?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const navItems = [
    { to: '/employe/pointage', icon: <ScanLine size={16} />, label: 'Mon Pointage' },
    { to: '/employe/historique', icon: <History size={16} />, label: 'Historique' },
    { to: '/employe/conges', icon: <CalendarPlus size={16} />, label: 'Mes Congés' },
  ]

  const now = new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 99 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon"><Clock size={20} /></div>
          <div>
            <div className="logo-text">Pointage Pro</div>
            <div className="logo-sub">Espace Employé</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-label">Menu</div>
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user?.nom}</div>
              <div className="user-role">{user?.poste || 'Employé'}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={15} /> Déconnexion
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="main-header">
          <button
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Ouvrir le menu"
          >
            <Menu size={22} />
          </button>
          <div className="header-left">
            <div className="header-title">Bonjour, {user?.nom?.split(' ')[0]} 👋</div>
            <div className="header-sub">{now}</div>
          </div>
          <div className="header-right">
            <div className="header-avatar">{initials}</div>
          </div>
        </header>

        <main className="page-content fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
