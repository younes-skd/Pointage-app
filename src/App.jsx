import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AdminLayout from './components/Layout/AdminLayout'
import EmployeeLayout from './components/Layout/EmployeeLayout'
import LoginPage from './pages/LoginPage'
import AdminDashboard from './pages/admin/Dashboard'
import Employees from './pages/admin/Employees'
import AdminConges from './pages/admin/Conges'
import Rapport from './pages/admin/Rapport'
import QrPointagePage from './pages/admin/QrPointagePage'
import PointagePage from './pages/employee/PointagePage'
import HistoriquePage from './pages/employee/HistoriquePage'
import CongesPage from './pages/employee/CongesPage'

function RootRedirect() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/employe/pointage'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RootRedirect />} />

          <Route path="/admin" element={
            <ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>
          }>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="employes" element={<Employees />} />
            <Route path="conges" element={<AdminConges />} />
            <Route path="rapport" element={<Rapport />} />
            <Route path="qr-pointage" element={<QrPointagePage />} />
          </Route>

          <Route path="/employe" element={
            <ProtectedRoute role="employe"><EmployeeLayout /></ProtectedRoute>
          }>
            <Route index element={<Navigate to="pointage" replace />} />
            <Route path="pointage" element={<PointagePage />} />
            <Route path="historique" element={<HistoriquePage />} />
            <Route path="conges" element={<CongesPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
